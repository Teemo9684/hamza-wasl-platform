import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf8');
const app = read('src/App.tsx');
const audience = read('src/config/appAudience.ts');
const capacitor = read('capacitor.config.ts');
const updater = read('src/utils/liveUpdate.ts');
const updateHook = read('src/hooks/useSmartUpdate.ts');
const updateProvider = read('src/components/SmartUpdateProvider.tsx');
assert.ok(app.includes('APP_AUDIENCE === "parent" ? 5 * 1000'), 'Parents must check OTA every 5 seconds in foreground');
assert.ok(updateHook.includes('APP_AUDIENCE === "parent" ? 5 * 1000'), 'Parent update throttle must allow 5-second checks');
assert.ok(updateHook.includes('if (checkInProgress.current)'), 'Concurrent update checks must be rejected');
assert.ok(updateProvider.includes('document.visibilityState !== "visible"'), 'Never poll updates while app is hidden');
assert.ok(updateProvider.includes('!navigator.onLine'), 'Never poll updates while offline');
assert.ok(updater.includes('latest.json?check='), 'Parent OTA manifest should bypass CDN cache');
const protectedRoute = read('src/components/ProtectedRoute.tsx');
const manifestPath = 'dist-parent/manifest.webmanifest';
const versionBadge = read('src/components/ParentVersionBadge.tsx');
const indexCss = read('src/index.css');
assert.ok(versionBadge.includes('createPortal(') && versionBadge.includes('document.body'), 'Parent version marker must escape transformed app wrapper');
assert.ok(versionBadge.includes('max(24px, env(safe-area-inset-bottom'), 'Parent version marker must clear native bottom overlay');
assert.ok(versionBadge.includes('text-white/50 text-xs font-mono'), 'Parent version marker must match official unboxed footer');
assert.ok(indexCss.includes('html.capacitor-android.parent-audience::after'), 'Bottom native overlay requires version marker offset');
assert.ok(app.includes('SmartUpdateProvider'), 'Native OTA update provider must remain mounted');

assert.ok(existsSync(manifestPath), 'Parent web manifest must exist');
const manifest = JSON.parse(read(manifestPath));
assert.equal(manifest.name, 'همزة وصل – الأولياء');
assert.equal(manifest.dir, 'rtl');
const serviceWorker = read('dist-parent/sw.js');
assert.ok(!serviceWorker.includes('api-cache'), 'Parent service worker must not cache Supabase API responses');
assert.ok(!serviceWorker.includes('images-cache'), 'Parent service worker must not cache student images');
assert.ok(audience.includes('buildMode === "parent"'), 'Explicit parent build mode is required');
assert.ok(app.includes('isAudienceEnabled("parent")'), 'Parent routes must be present');
assert.ok(app.includes('isAudienceEnabled("teacher")'), 'Staff routes must be audience gated');
assert.ok(app.includes('isAudienceEnabled("admin")'), 'Admin routes must be audience gated');
assert.ok(capacitor.includes('app.hamzawasl.parents'), 'Standalone Android package ID required');
assert.ok(capacitor.includes("audience === 'parent' && process.env.PARENT_OTA_ENABLED === 'true'"), 'Android OTA must be opt-in');
assert.ok(updater.includes('APP_AUDIENCE === "parent" && import.meta.env.VITE_PARENT_OTA_ENABLED === "true"'), 'Parent OTA feed must be opt-in');
assert.ok(updater.includes('bundleUrl !== `${parentsFeed}/bundles/${version}.zip`'), 'Parent OTA installer must reject other feeds');
assert.ok(protectedRoute.includes('profile?.is_approved === true'), 'Parent restored sessions must check approval');
assert.ok(protectedRoute.includes('APP_AUDIENCE !== "parent" && cached'), 'Parent authorization must not reuse stale approval cache');
assert.ok(protectedRoute.includes('APP_AUDIENCE === "parent" && requiredRole !== "parent"'), 'Parent app must reject cross-audience protected screens');

const parentCache = read('src/hooks/useOfflineCache.ts');
const parentSignup = read('src/pages/RegisterParent.tsx');
const parentLogin = read('src/pages/LoginParent.tsx');
const parentChildDialog = read('src/components/parent/AddChildDialog.tsx');
const parentSettings = read('src/components/parent/ParentSettings.tsx');
const parentDocs = read('src/components/parent/ParentDocumentRequests.tsx');
const parentMessages = read('src/components/parent/ParentMessages.tsx');
assert.ok(parentCache.includes('session.user.id + "_" + cacheKey'), 'Offline cache must be partitioned by parent account');
assert.ok(parentSignup.includes('national_school_id: formData.nationalSchoolId.trim()'), 'Parent signup must preserve school number for verified linking');
assert.ok(parentLogin.includes('pendingLinkError'), 'Parent confirmed-login path must handle pending link errors');
assert.ok(!parentChildDialog.includes("rpc('link_parent_to_student'"), 'Approved parent must not self-link a child by school number alone');
assert.ok(parentSettings.includes(".select('id')"), 'Unlink must verify an actual deleted record');
assert.ok(parentDocs.includes("if (!deleted?.length)"), 'Document delete must verify actual deletion');
assert.ok(parentMessages.includes("Push notification failed after message was saved"), 'FCM failure must not claim that persisted messages were lost');

const attachmentPreview = read('src/components/parent/ParentAttachmentPreview.tsx');
const parentHomework = read('src/components/parent/ParentHomework.tsx');
assert.ok(attachmentPreview.includes('createPortal(') && attachmentPreview.includes('document.body'), 'Attachment preview must escape news ticker stacking context');
assert.ok(attachmentPreview.includes('fixed inset-0 z-[100]'), 'Attachment preview must cover fixed header and ticker');
assert.ok(attachmentPreview.includes('aria-modal="true"'), 'Attachment preview must remain accessible');
assert.ok(parentHomework.includes('setPreviewAttachment({ url, label:'), 'Parent homework attachments must open the foreground viewer');
assert.ok(parentHomework.includes('<ParentAttachmentPreview'), 'Parent homework page must mount the viewer');

const postersCarousel = read('src/components/PostersCarousel.tsx');
assert.ok(postersCarousel.includes("createPortal(preview, document.body)"), 'Parent landing poster preview must escape the sticky header stacking context');
assert.ok(postersCarousel.includes("APP_AUDIENCE === 'parent' && typeof document !== 'undefined'"), 'Portal change must remain parents-only');
assert.ok(postersCarousel.includes('aria-modal="true"'), 'Parent poster fullscreen preview must be identified as a dialog');
const parentIndex = read('src/pages/Index.tsx');
const backHandler = read('src/components/BackButtonHandler.tsx');
assert.ok(app.includes('APP_AUDIENCE === "parent" ? <ParentAuth initialTab="login" />'), 'Standalone parent must use the latest Lovable login');
assert.ok(parentIndex.includes('location.pathname === "/login/parent"'), 'Parent login route must activate embedded login section');
assert.ok(parentIndex.includes('loginSectionRef.current?.scrollIntoView({ behavior: "smooth"'), 'Parent card must keep its original smooth in-page scroll');
assert.ok(!parentIndex.includes('navigate("/login/parent");'), 'Parent card must not open a separate login route');
assert.ok(backHandler.includes("currentPath === '/login/parent'"), 'Android back must explicitly leave unified parent login');
assert.ok(backHandler.includes("navigate('/', { replace: true })"), 'Android back must land on main parent homepage');
assert.ok(backHandler.includes("parents-close-embedded-login"), 'Android back must collapse embedded parent login');
assert.ok(parentIndex.includes('data.parentLoginOpen') || parentIndex.includes('dataset.parentLoginOpen'), 'Landing page must expose embedded login state for Android back');

assert.ok(parentIndex.includes('text-6xl font-bold text-white font-ruqaa leading-[0.9]'), 'Parent logo should retain its original white Ruqaa styling');
assert.ok(!read('src/index.css').includes('parent-chrome-original-logo'), 'Rejected chrome effect must not remain');


const premiumAuth = read('src/pages/ParentAuth.tsx');
const premiumRegister = read('src/components/auth/ParentRegisterForm.tsx');
const premiumLogin = read('src/components/auth/ParentLoginForm.tsx');
assert.ok(premiumAuth.includes('premium-auth-shell') && premiumAuth.includes('premium-header-ornament'), 'Lovable December premium header and form should be present');
assert.ok(premiumRegister.includes('national_school_id: formData.nationalSchoolId.trim()'), 'Secure student metadata must survive Lovable registration');
assert.ok(premiumRegister.includes('if (data.session)'), 'Never attempt linking a pupil without a valid auth session');
assert.ok(premiumLogin.includes('pendingLinkError'), 'Confirmed user must finish pending link before school approval');
assert.ok(indexCss.includes('.parent-premium .premium-auth-header'), 'Premium design styles must be included');

console.log('Parent isolation checks passed. These are source/build checks, not Android runtime or database RLS tests.');
