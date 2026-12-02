import { describe, expect, it } from "bun:test";
import {
  checkPasswordStrength,
  sanitizeSchoolId,
  validateParentStepOne,
} from "../src/components/auth/parentAuthValidation";

describe("parentAuthValidation", () => {
  it("strips non-digits and caps national school ID at 16 digits", () => {
    expect(sanitizeSchoolId("1234-5678 abcd 90123456999")).toBe("1234567890123456");
  });

  it("validates parent step 1 required fields and formats", () => {
    expect(validateParentStepOne({ fullName: "", phone: "0555123456", email: "a@b.com" })).toBeTruthy();
    expect(validateParentStepOne({ fullName: "أحمد", phone: "123", email: "a@b.com" })).toBeTruthy();
    expect(validateParentStepOne({ fullName: "أحمد", phone: "0555123456", email: "invalid" })).toBeTruthy();
    expect(validateParentStepOne({ fullName: "أحمد بن علي", phone: "0555123456", email: "parent@example.com" })).toBeNull();
  });

  it("classifies password strength accurately", () => {
    expect(checkPasswordStrength("abc").strength).toBe("weak");
    expect(checkPasswordStrength("abcdefgh").strength).toBe("medium");
    expect(checkPasswordStrength("Abcdef12").strength).toBe("strong");
  });
});