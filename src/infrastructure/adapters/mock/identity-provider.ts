import type { IdentityProvider } from "@/application/ports/identity-provider";
import { AuthenticatedSession } from "@/domain/entities";

// Unsigned JWT. jwt-decode reads the payload without verifying a signature,
// so this is enough for the session provider to build a User.
const header = "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0";
const payload =
  "eyJzdWIiOiJtb2NrLXVzZXItMSIsImVtYWlsIjoiaml5YUBleGFtcGxlLmNvbSIsImN1c3RvbTpmaXJzdF9uYW1lIjoiSml5YSIsImN1c3RvbTpsYXN0X25hbWUiOiJTYW50b3MifQ";
const mockIdToken = `${header}.${payload}.mock-signature`;

const mockSession = (): AuthenticatedSession =>
  new AuthenticatedSession({
    accessToken: "mock-access-token",
    idToken: mockIdToken,
    refreshToken: "mock-refresh-token",
  });

export class MockIdentityProvider implements IdentityProvider {
  public async signUp(
    _email: string,
    _firstName: string,
    _lastName: string,
    _password: string,
  ): Promise<void> {}

  public async signIn(
    _email: string,
    _password: string,
  ): Promise<AuthenticatedSession> {
    return mockSession();
  }

  public async refresh(_refreshToken: string): Promise<AuthenticatedSession> {
    return mockSession();
  }

  public async revoke(_refreshToken: string): Promise<void> {}

  public async verify(_email: string, _code: string): Promise<void> {}

  public async sendVerification(_email: string): Promise<void> {}

  public async requestPasswordReset(_email: string): Promise<void> {}

  public async resetPassword(
    _email: string,
    _code: string,
    _newPassword: string,
  ): Promise<void> {}
}
