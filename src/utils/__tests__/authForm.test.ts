import { describe, expect, it } from "@jest/globals";
import {
  canSubmitChangePassword,
  canSubmitLogin,
  canSubmitSignUp,
  getPasswordStrength,
  isValidEmail,
} from "../authForm";

describe("isValidEmail", () => {
  it("accepts a normal email", () => {
    expect(isValidEmail("you@example.com")).toBe(true);
  });

  it("trims whitespace", () => {
    expect(isValidEmail("  you@example.com  ")).toBe(true);
  });

  it("rejects incomplete addresses", () => {
    expect(isValidEmail("you@")).toBe(false);
    expect(isValidEmail("you@example")).toBe(false);
    expect(isValidEmail("not-an-email")).toBe(false);
    expect(isValidEmail("")).toBe(false);
  });
});

describe("getPasswordStrength", () => {
  it("is empty when there is no password", () => {
    expect(getPasswordStrength("")).toBe("empty");
  });

  it("is weak under 8 characters", () => {
    expect(getPasswordStrength("abc")).toBe("weak");
    expect(getPasswordStrength("Ab1!")).toBe("weak");
  });

  it("is moderate for a long enough simple password", () => {
    expect(getPasswordStrength("abcdefgh")).toBe("moderate");
    expect(getPasswordStrength("abcdefg1")).toBe("moderate");
  });

  it("is strong with mixed variety or extra length", () => {
    expect(getPasswordStrength("Abcdefg1")).toBe("strong");
    expect(getPasswordStrength("abcdefghijkl")).toBe("strong");
  });
});

describe("canSubmitSignUp", () => {
  it("requires a valid email, username, 8+ character password, and a match", () => {
    expect(
      canSubmitSignUp("you@example.com", "password", "password", "seanseun"),
    ).toBe(true);
  });

  it("rejects incomplete forms", () => {
    expect(canSubmitSignUp("you@", "password", "password", "seanseun")).toBe(
      false,
    );
    expect(
      canSubmitSignUp("you@example.com", "short", "short", "seanseun"),
    ).toBe(false);
    expect(
      canSubmitSignUp("you@example.com", "password", "different", "seanseun"),
    ).toBe(false);
    expect(
      canSubmitSignUp("you@example.com", "password", "password", "ab"),
    ).toBe(false);
  });
});

describe("canSubmitLogin", () => {
  it("requires a valid email and a password", () => {
    expect(canSubmitLogin("you@example.com", "secret")).toBe(true);
  });

  it("rejects incomplete forms", () => {
    expect(canSubmitLogin("you@", "secret")).toBe(false);
    expect(canSubmitLogin("you@example.com", "")).toBe(false);
  });
});

describe("canSubmitChangePassword", () => {
  it("requires current password and a different matching new password", () => {
    expect(
      canSubmitChangePassword("oldpass12", "newpass12", "newpass12"),
    ).toBe(true);
  });

  it("rejects incomplete or invalid forms", () => {
    expect(canSubmitChangePassword("", "newpass12", "newpass12")).toBe(false);
    expect(canSubmitChangePassword("oldpass12", "short", "short")).toBe(false);
    expect(
      canSubmitChangePassword("oldpass12", "newpass12", "different"),
    ).toBe(false);
    expect(
      canSubmitChangePassword("samepass1", "samepass1", "samepass1"),
    ).toBe(false);
  });
});
