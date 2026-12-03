import { afterAll, describe, expect, it } from "bun:test";
import postgres from "postgres";

const connection = process.env.SUPABASE_DB_URL;
if (!connection) throw new Error("A database connection is required for policy tests");
const sql = postgres(connection, { max: 1, prepare: false });
afterAll(() => sql.end());

// Evaluate the deployed policy expressions with concrete synthetic rows and
// transaction-local claims. This connection cannot impersonate database roles.
async function schedulePredicate() {
  const rows = await sql`select qual, roles from pg_policies where schemaname='storage' and tablename='objects' and policyname='Authorized users can read accessible schedule files'`;
  expect(rows).toHaveLength(1);
  expect(rows[0]?.roles).toEqual(["authenticated"]);
  const predicate = rows[0]?.qual;
  if (typeof predicate !== "string") throw new Error("Missing deployed policy");
  // The managed auth schema is unavailable to the test connection. Substitute
  // only its caller-id accessor with the equivalent transaction-local claim.
  return predicate.replaceAll("storage.objects.name", "fixture.name")
    .replaceAll("objects.name", "fixture.name")
    .replaceAll("auth.uid()", "(current_setting('request.jwt.claims', true)::jsonb->>'sub')::uuid");
}

describe("selected security policy regressions", () => {
  it("public countdown policy exposes enabled rows but not hidden rows", async () => {
    const policies = await sql`select qual from pg_policies where schemaname='public' and tablename='results_countdown' and cmd='SELECT' and ('anon'=any(roles) or 'public'=any(roles))`;
    expect(policies).toHaveLength(1);
    const predicate = policies[0]?.qual;
    if (typeof predicate !== "string") throw new Error("Missing countdown policy");
    const rows = await sql.unsafe(`select is_enabled, (${predicate}) as allowed from (values (true), (false)) as fixture(is_enabled) order by is_enabled desc`);
    expect(rows.map(row => row.allowed)).toEqual([true, false]);
  });

  it("both broad schedule read rules are removed", async () => {
    const rows = await sql`select policyname from pg_policies where schemaname='storage' and tablename='objects' and policyname in ('Anyone can view schedules', 'Authenticated users can view schedules')`;
    expect(rows).toHaveLength(0);
    await schedulePredicate();
  });

  it("unapproved callers cannot read a concrete schedule file", async () => {
    const predicate = await schedulePredicate();
    await sql.begin(async tx => {
      const claims = JSON.stringify({ role: "authenticated", sub: crypto.randomUUID() });
      await tx`select set_config('request.jwt.claims', ${claims}, true)`;
      const rows = await tx.unsafe(`select coalesce((${predicate}), false) as allowed from (values ('schedules'::text, 'security-fixture.jpg'::text)) as fixture(bucket_id, name)`);
      expect(rows[0]?.allowed).toBe(false);
    });
  });

  it("administrators can read schedule uploads before publication", async () => {
    const predicate = await schedulePredicate();
    await sql.begin(async tx => {
      const admins = await tx`select user_id from public.user_roles where role='admin' limit 1`;
      expect(admins).toHaveLength(1);
      const claims = JSON.stringify({ role: "authenticated", sub: admins[0]?.user_id });
      await tx`select set_config('request.jwt.claims', ${claims}, true)`;
      const rows = await tx.unsafe(`select (${predicate}) as allowed from (values ('schedules'::text, 'security-fixture.jpg'::text)) as fixture(bucket_id, name)`);
      expect(rows[0]?.allowed).toBe(true);
    });
  });
});
