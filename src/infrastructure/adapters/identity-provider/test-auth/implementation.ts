import type { IdentityProvider } from "@/application/ports/identity-provider";
import type { AuthenticatedSession } from "@/domain/entities";
import {
  TEST_AUTH_MISSING_CREDENTIALS_ERROR,
  type TestAuthConfig,
  type TestAuthCredentials,
} from "@/infrastructure/config/test-auth";

export class TestAuthConfigurationError extends Error {
  public constructor(message = TEST_AUTH_MISSING_CREDENTIALS_ERROR) {
    super(message);
    this.name = "TestAuthConfigurationError";
  }
}

// Local/test-only identity decorator. It replaces the credentials typed on
// Sign in with the configured staging QA account and delegates to the real
// Cognito provider, so tokens are always real. It never logs or fabricates
// credentials or tokens.
export class TestAuthIdentityProvider implements IdentityProvider {
  private inner: IdentityProvider;
  private credentials: TestAuthCredentials;

  public constructor(
    inner: IdentityProvider,
    credentials: TestAuthCredentials,
  ) {
    this.inner = inner;
    this.credentials = credentials;
  }

  public async signUp(
    email: string,
    firstName: string,
    lastName: string,
    password: string,
  ): Promise<void> {
    return await this.inner.signUp(email, firstName, lastName, password);
  }

  public async signIn(
    _email: string,
    _password: string,
  ): Promise<AuthenticatedSession> {
    if (!this.credentials.email || !this.credentials.password) {
      throw new TestAuthConfigurationError();
    }
    return await this.inner.signIn(
      this.credentials.email,
      this.credentials.password,
    );
  }

  public async refresh(refreshToken: string): Promise<AuthenticatedSession> {
    return await this.inner.refresh(refreshToken);
  }

  public async revoke(refreshToken: string): Promise<void> {
    return await this.inner.revoke(refreshToken);
  }

  public async verify(email: string, code: string): Promise<void> {
    return await this.inner.verify(email, code);
  }

  public async sendVerification(email: string): Promise<void> {
    return await this.inner.sendVerification(email);
  }

  public async requestPasswordReset(email: string): Promise<void> {
    return await this.inner.requestPasswordReset(email);
  }

  public async resetPassword(
    email: string,
    code: string,
    newPassword: string,
  ): Promise<void> {
    return await this.inner.resetPassword(email, code, newPassword);
  }
}

export const withTestAuth = (
  inner: IdentityProvider,
  config: TestAuthConfig,
): IdentityProvider => {
  if (!config.enabled || !config.configured) return inner;
  return new TestAuthIdentityProvider(inner, config.credentials);
};
