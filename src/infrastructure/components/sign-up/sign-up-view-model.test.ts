import {
  IdentityProviderCodeDeliveryFailureError,
  IdentityProviderEmailAlreadyExistsError,
  IdentityProviderError,
  IdentityProviderInvalidEmailError,
  IdentityProviderInvalidPasswordError,
} from "@/application/ports/identity-provider";
import { describe, expect, it, vi } from "vitest";
import { CREATE_ACCOUNT_COPY } from "../auth-copy";
import {
  describeSignUpError,
  submitSignUp,
  validateSignUp,
} from "./sign-up-view-model";

const validInput = {
  email: "  jiya@example.com ",
  firstName: " Jiya ",
  lastName: " Reyes ",
  password: "Password1!",
};

describe("create account validation", () => {
  it("requires every field in plain words", () => {
    expect(
      validateSignUp({
        email: "",
        firstName: "",
        lastName: "",
        password: "",
      }),
    ).toEqual({
      valid: false,
      errors: {
        email: "Enter your email address.",
        firstName: "Enter your first name.",
        lastName: "Enter your last name.",
        password: "Enter a password.",
      },
    });
  });

  it("rejects an invalid email address", () => {
    expect(validateSignUp({ ...validInput, email: "jiya" })).toEqual({
      valid: false,
      errors: { email: "Enter a valid email address." },
    });
  });

  it("matches the hint: 8+ characters, a capital, a number and a symbol", () => {
    const passwordError = CREATE_ACCOUNT_COPY.passwordHint;

    expect(validateSignUp({ ...validInput, password: "Pass1!" })).toEqual({
      valid: false,
      errors: { password: passwordError },
    });
    expect(validateSignUp({ ...validInput, password: "password1!" })).toEqual({
      valid: false,
      errors: { password: passwordError },
    });
    expect(validateSignUp({ ...validInput, password: "Password!" })).toEqual({
      valid: false,
      errors: { password: passwordError },
    });
    expect(validateSignUp({ ...validInput, password: "Password1" })).toEqual({
      valid: false,
      errors: { password: passwordError },
    });
    expect(validateSignUp({ ...validInput, password: "Password1!" })).toEqual({
      valid: true,
      email: "jiya@example.com",
      firstName: "Jiya",
      lastName: "Reyes",
      password: "Password1!",
    });
  });

  it("trims email and names and accepts a valid form", () => {
    expect(validateSignUp(validInput)).toEqual({
      valid: true,
      email: "jiya@example.com",
      firstName: "Jiya",
      lastName: "Reyes",
      password: "Password1!",
    });
  });
});

describe("submitSignUp", () => {
  it("signs up, keeps credentials in memory, and moves to Verify email", async () => {
    const signUp = vi.fn().mockResolvedValue(undefined);
    const rememberCredentials = vi.fn();
    const navigate = vi.fn();

    const result = await submitSignUp(validInput, {
      signUp,
      rememberCredentials,
      navigate,
    });

    expect(result).toEqual({ status: "verifying" });
    expect(signUp).toHaveBeenCalledWith({
      email: "jiya@example.com",
      firstName: "Jiya",
      lastName: "Reyes",
      password: "Password1!",
    });
    expect(rememberCredentials).toHaveBeenCalledWith({
      email: "jiya@example.com",
      password: "Password1!",
    });
    expect(navigate).toHaveBeenCalledWith("/verify");
  });

  it("does not call Cognito when the form is invalid", async () => {
    const signUp = vi.fn();
    const rememberCredentials = vi.fn();
    const navigate = vi.fn();

    const result = await submitSignUp(
      { email: "", firstName: "", lastName: "", password: "" },
      { signUp, rememberCredentials, navigate },
    );

    expect(result).toEqual({
      status: "invalid",
      errors: {
        email: "Enter your email address.",
        firstName: "Enter your first name.",
        lastName: "Enter your last name.",
        password: "Enter a password.",
      },
    });
    expect(signUp).not.toHaveBeenCalled();
    expect(rememberCredentials).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("returns plain-words errors for Cognito sign-up failures", async () => {
    const rememberCredentials = vi.fn();
    const navigate = vi.fn();

    const result = await submitSignUp(validInput, {
      signUp: vi
        .fn()
        .mockRejectedValue(
          new IdentityProviderEmailAlreadyExistsError("jiya@example.com"),
        ),
      rememberCredentials,
      navigate,
    });

    expect(result).toEqual({
      status: "error",
      message: "An account with this email already exists. Sign in instead.",
    });
    expect(rememberCredentials).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("uses plain words for invalid email, invalid password, delivery and unexpected errors", () => {
    expect(
      describeSignUpError(
        new IdentityProviderInvalidEmailError("jiya@example.com"),
      ),
    ).toBe("Enter a valid email address.");
    expect(
      describeSignUpError(new IdentityProviderInvalidPasswordError()),
    ).toBe(CREATE_ACCOUNT_COPY.passwordHint);
    expect(
      describeSignUpError(
        new IdentityProviderCodeDeliveryFailureError("jiya@example.com"),
      ),
    ).toBe(
      "We couldn't send your verification code right now. Try again in a moment.",
    );

    const unexpected = describeSignUpError(
      new IdentityProviderError("Internal server failure"),
    );
    expect(unexpected).toBe(
      "We couldn't create your account right now. Try again in a moment.",
    );
    expect(unexpected).not.toContain("Internal server failure");
  });
});
