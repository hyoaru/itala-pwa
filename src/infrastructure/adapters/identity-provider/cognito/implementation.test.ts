import {
  AliasExistsException,
  CodeDeliveryFailureException,
  type CognitoIdentityProviderClient,
  CodeMismatchException,
  ConfirmForgotPasswordCommand,
  ConfirmSignUpCommand,
  ExpiredCodeException,
  ForgotPasswordCommand,
  InitiateAuthCommand,
  InvalidEmailRoleAccessPolicyException,
  InvalidParameterException,
  InvalidPasswordException,
  LimitExceededException,
  NotAuthorizedException,
  PasswordResetRequiredException,
  ResendConfirmationCodeCommand,
  RevokeTokenCommand,
  SignUpCommand,
  UsernameExistsException,
  UserNotConfirmedException,
  UserNotFoundException,
} from "@aws-sdk/client-cognito-identity-provider";
import { describe, expect, it, vi } from "vitest";

import { AuthenticatedSession } from "@/domain/entities";
import { CognitoIdentityProvider } from "./implementation";
import {
  IdentityProviderCodeDeliveryFailureError,
  IdentityProviderEmailAlreadyExistsError,
  IdentityProviderError,
  IdentityProviderExpiredCodeError,
  IdentityProviderInvalidCodeError,
  IdentityProviderInvalidCredentialsError,
  IdentityProviderInvalidEmailError,
  IdentityProviderInvalidPasswordError,
  IdentityProviderPasswordResetRequiredError,
  IdentityProviderResendLimitError,
  IdentityProviderUserNotFoundError,
  IdentityProviderUserNotVerifiedError,
} from "@/application/ports/identity-provider";

describe("CognitoIdentityProvider", () => {
  it("signs up with the expected Cognito command", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockResolvedValue({});

    await provider.signUp("ada@example.com", "Ada", "Lovelace", "Password1!");

    const command = sendMock.mock.calls[0][0] as SignUpCommand;
    expect(command).toBeInstanceOf(SignUpCommand);
    expect(command.input).toEqual({
      ClientId: "client-123",
      Username: "ada@example.com",
      Password: "Password1!",
      UserAttributes: [
        { Name: "email", Value: "ada@example.com" },
        { Name: "custom:first_name", Value: "Ada" },
        { Name: "custom:last_name", Value: "Lovelace" },
      ],
    });
  });

  it("throws an email-already-exists error when the username exists", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new UsernameExistsException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.signUp("ada@example.com", "Ada", "Lovelace", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderEmailAlreadyExistsError);
  });

  it("throws an email-already-exists error when the alias exists", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new AliasExistsException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.signUp("ada@example.com", "Ada", "Lovelace", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderEmailAlreadyExistsError);
  });

  it("throws an invalid-password error", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new InvalidPasswordException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.signUp("ada@example.com", "Ada", "Lovelace", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderInvalidPasswordError);
  });

  it("throws an invalid-email error for invalid parameters", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new InvalidParameterException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.signUp("ada@example.com", "Ada", "Lovelace", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderInvalidEmailError);
  });

  it("throws an invalid-email error for role access policy failures", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new InvalidEmailRoleAccessPolicyException({
        message: "x",
        $metadata: {},
      }),
    );

    await expect(
      provider.signUp("ada@example.com", "Ada", "Lovelace", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderInvalidEmailError);
  });

  it("throws a code-delivery-failure error when sign-up cannot send the code", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new CodeDeliveryFailureException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.signUp("ada@example.com", "Ada", "Lovelace", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderCodeDeliveryFailureError);
  });

  it("wraps unknown errors in a generic identity provider error", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(new Error("network"));

    await expect(
      provider.signUp("ada@example.com", "Ada", "Lovelace", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderError);
  });

  it("rethrows an existing identity provider error untouched", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    const original = new IdentityProviderError("boom");
    sendMock.mockRejectedValue(original);

    await expect(
      provider.signUp("ada@example.com", "Ada", "Lovelace", "Password1!"),
    ).rejects.toBe(original);
  });

  it("signs in and returns the authenticated session", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockResolvedValue({
      AuthenticationResult: {
        AccessToken: "access",
        IdToken: "id",
        RefreshToken: "refresh",
      },
    });

    const session = await provider.signIn("ada@example.com", "Password1!");

    expect(session).toBeInstanceOf(AuthenticatedSession);
    expect(session).toMatchObject({
      accessToken: "access",
      idToken: "id",
      refreshToken: "refresh",
    });

    const command = sendMock.mock.calls[0][0] as InitiateAuthCommand;
    expect(command).toBeInstanceOf(InitiateAuthCommand);
    expect(command.input.AuthFlow).toBe("USER_PASSWORD_AUTH");
    expect(command.input.AuthParameters).toEqual({
      USERNAME: "ada@example.com",
      PASSWORD: "Password1!",
    });
  });

  it("throws invalid-credentials when not authorized", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new NotAuthorizedException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.signIn("ada@example.com", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderInvalidCredentialsError);
  });

  it("throws invalid-credentials when the user is not found", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new UserNotFoundException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.signIn("ada@example.com", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderInvalidCredentialsError);
  });

  it("throws user-not-verified when the user is not confirmed", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new UserNotConfirmedException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.signIn("ada@example.com", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderUserNotVerifiedError);
  });

  it("throws password-reset-required when Cognito requires a reset", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new PasswordResetRequiredException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.signIn("ada@example.com", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderPasswordResetRequiredError);
  });

  it("throws a generic error when tokens are missing", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockResolvedValue({ AuthenticationResult: {} });

    await expect(
      provider.signIn("ada@example.com", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderError);
  });

  it("rethrows an existing identity provider error untouched", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    const original = new IdentityProviderError("boom");
    sendMock.mockRejectedValue(original);

    await expect(provider.signIn("ada@example.com", "Password1!")).rejects.toBe(
      original,
    );
  });

  it("refreshes the session and returns the new tokens", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockResolvedValue({
      AuthenticationResult: {
        AccessToken: "access",
        IdToken: "id",
        RefreshToken: "new-refresh",
      },
    });

    const session = await provider.refresh("old-refresh");

    expect(session).toBeInstanceOf(AuthenticatedSession);
    expect(session).toMatchObject({
      accessToken: "access",
      idToken: "id",
      refreshToken: "new-refresh",
    });

    const command = sendMock.mock.calls[0][0] as InitiateAuthCommand;
    expect(command).toBeInstanceOf(InitiateAuthCommand);
    expect(command.input.AuthFlow).toBe("REFRESH_TOKEN_AUTH");
    expect(command.input.AuthParameters).toEqual({
      REFRESH_TOKEN: "old-refresh",
    });
  });

  it("keeps the provided refresh token when Cognito omits a new one", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockResolvedValue({
      AuthenticationResult: { AccessToken: "access", IdToken: "id" },
    });

    const session = await provider.refresh("old-refresh");

    expect(session.refreshToken).toBe("old-refresh");
  });

  it("throws a generic error when tokens are missing", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockResolvedValue({ AuthenticationResult: {} });

    await expect(provider.refresh("old-refresh")).rejects.toBeInstanceOf(
      IdentityProviderError,
    );
  });

  it("wraps unknown errors in a generic identity provider error", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(new Error("network"));

    await expect(provider.refresh("old-refresh")).rejects.toBeInstanceOf(
      IdentityProviderError,
    );
  });

  it("rethrows an existing identity provider error untouched", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    const original = new IdentityProviderError("boom");
    sendMock.mockRejectedValue(original);

    await expect(provider.refresh("old-refresh")).rejects.toBe(original);
  });

  it("revokes the refresh token with the expected Cognito command", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockResolvedValue({});

    await provider.revoke("refresh-token");

    const command = sendMock.mock.calls[0][0] as RevokeTokenCommand;
    expect(command).toBeInstanceOf(RevokeTokenCommand);
    expect(command.input).toEqual({
      ClientId: "client-123",
      Token: "refresh-token",
    });
  });

  it("wraps unknown errors in a generic identity provider error", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(new Error("network"));

    await expect(provider.revoke("refresh-token")).rejects.toBeInstanceOf(
      IdentityProviderError,
    );
  });

  it("rethrows an existing identity provider error untouched", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    const original = new IdentityProviderError("boom");
    sendMock.mockRejectedValue(original);

    await expect(provider.revoke("refresh-token")).rejects.toBe(original);
  });

  it("verifies the account with the expected Cognito command", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockResolvedValue({});

    await provider.verify("ada@example.com", "123456");

    const command = sendMock.mock.calls[0][0] as ConfirmSignUpCommand;
    expect(command).toBeInstanceOf(ConfirmSignUpCommand);
    expect(command.input).toEqual({
      ClientId: "client-123",
      Username: "ada@example.com",
      ConfirmationCode: "123456",
    });
  });

  it("throws an invalid-code error when the code mismatches", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new CodeMismatchException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.verify("ada@example.com", "123456"),
    ).rejects.toBeInstanceOf(IdentityProviderInvalidCodeError);
  });

  it("throws an expired-code error when the code has expired", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new ExpiredCodeException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.verify("ada@example.com", "123456"),
    ).rejects.toBeInstanceOf(IdentityProviderExpiredCodeError);
  });

  it("throws a user-not-found error when the user is missing", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new UserNotFoundException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.verify("ada@example.com", "123456"),
    ).rejects.toBeInstanceOf(IdentityProviderUserNotFoundError);
  });

  it("wraps unknown errors in a generic identity provider error", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(new Error("network"));

    await expect(
      provider.verify("ada@example.com", "123456"),
    ).rejects.toBeInstanceOf(IdentityProviderError);
  });

  it("sends verification with the expected Cognito command", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockResolvedValue({});

    await provider.sendVerification("ada@example.com");

    const command = sendMock.mock.calls[0][0] as ResendConfirmationCodeCommand;
    expect(command).toBeInstanceOf(ResendConfirmationCodeCommand);
    expect(command.input).toEqual({
      ClientId: "client-123",
      Username: "ada@example.com",
    });
  });

  it("throws a code-delivery-failure error when delivery fails", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new CodeDeliveryFailureException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.sendVerification("ada@example.com"),
    ).rejects.toBeInstanceOf(IdentityProviderCodeDeliveryFailureError);
  });

  it("throws a resend-limit error when the resend is rate limited", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new LimitExceededException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.sendVerification("ada@example.com"),
    ).rejects.toBeInstanceOf(IdentityProviderResendLimitError);
  });

  it("throws a user-not-found error when the user is missing", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new UserNotFoundException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.sendVerification("ada@example.com"),
    ).rejects.toBeInstanceOf(IdentityProviderUserNotFoundError);
  });

  it("wraps unknown errors in a generic identity provider error", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(new Error("network"));

    await expect(
      provider.sendVerification("ada@example.com"),
    ).rejects.toBeInstanceOf(IdentityProviderError);
  });

  it("requests a password reset with the expected Cognito command", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockResolvedValue({});

    await provider.requestPasswordReset("ada@example.com");

    const command = sendMock.mock.calls[0][0] as ForgotPasswordCommand;
    expect(command).toBeInstanceOf(ForgotPasswordCommand);
    expect(command.input).toEqual({
      ClientId: "client-123",
      Username: "ada@example.com",
    });
  });

  it("throws a user-not-found error when the user is missing", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new UserNotFoundException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.requestPasswordReset("ada@example.com"),
    ).rejects.toBeInstanceOf(IdentityProviderUserNotFoundError);
  });

  it("throws a code-delivery-failure error when delivery fails", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new CodeDeliveryFailureException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.requestPasswordReset("ada@example.com"),
    ).rejects.toBeInstanceOf(IdentityProviderCodeDeliveryFailureError);
  });

  it("throws a code-delivery-failure error when rate limited", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new LimitExceededException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.requestPasswordReset("ada@example.com"),
    ).rejects.toBeInstanceOf(IdentityProviderResendLimitError);
  });

  it("throws an invalid-email error for invalid parameters", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new InvalidParameterException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.requestPasswordReset("ada@example.com"),
    ).rejects.toBeInstanceOf(IdentityProviderInvalidEmailError);
  });

  it("wraps unknown errors in a generic identity provider error", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(new Error("network"));

    await expect(
      provider.requestPasswordReset("ada@example.com"),
    ).rejects.toBeInstanceOf(IdentityProviderError);
  });

  it("resets the password with the expected Cognito command", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockResolvedValue({});

    await provider.resetPassword("ada@example.com", "123456", "Password1!");

    const command = sendMock.mock.calls[0][0] as ConfirmForgotPasswordCommand;
    expect(command).toBeInstanceOf(ConfirmForgotPasswordCommand);
    expect(command.input).toEqual({
      ClientId: "client-123",
      Username: "ada@example.com",
      ConfirmationCode: "123456",
      Password: "Password1!",
    });
  });

  it("throws an invalid-code error when the code mismatches", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new CodeMismatchException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.resetPassword("ada@example.com", "123456", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderInvalidCodeError);
  });

  it("throws an invalid-code error when the code has expired", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new ExpiredCodeException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.resetPassword("ada@example.com", "123456", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderInvalidCodeError);
  });

  it("throws an invalid-password error", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new InvalidPasswordException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.resetPassword("ada@example.com", "123456", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderInvalidPasswordError);
  });

  it("throws a user-not-found error when the user is missing", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new UserNotFoundException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.resetPassword("ada@example.com", "123456", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderUserNotFoundError);
  });

  it("throws a resend-limit error when confirm is rate limited", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(
      new LimitExceededException({ message: "x", $metadata: {} }),
    );

    await expect(
      provider.resetPassword("ada@example.com", "123456", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderResendLimitError);
  });

  it("wraps unknown errors in a generic identity provider error", async () => {
    const sendMock = vi.fn();
    const provider = new CognitoIdentityProvider(
      { send: sendMock } as unknown as CognitoIdentityProviderClient,
      "client-123",
    );
    sendMock.mockRejectedValue(new Error("network"));

    await expect(
      provider.resetPassword("ada@example.com", "123456", "Password1!"),
    ).rejects.toBeInstanceOf(IdentityProviderError);
  });
});
