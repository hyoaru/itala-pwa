import type { AuthNotice } from "../components/auth-copy";

export type SignUpCredentials = {
  email: string;
  password: string;
};

// Pending sign-up credentials stay in memory only; a reload clears them and
// sends the person back to Sign in with a polite notice.
let pendingSignUp: SignUpCredentials | null = null;
let signInNotice: AuthNotice | null = null;
let verifyNotice: AuthNotice | null = null;

export const rememberPendingSignUp = (credentials: SignUpCredentials): void => {
  pendingSignUp = { ...credentials };
};

export const readPendingSignUp = (): SignUpCredentials | null => pendingSignUp;

export const clearPendingSignUp = (): void => {
  pendingSignUp = null;
};

export const rememberSignInNotice = (notice: AuthNotice): void => {
  signInNotice = { ...notice };
};

export const readSignInNotice = (): AuthNotice | null => signInNotice;

export const clearSignInNotice = (): void => {
  signInNotice = null;
};

export const takeSignInNotice = (): AuthNotice | null => {
  const notice = signInNotice;
  signInNotice = null;
  return notice;
};

export const rememberVerifyNotice = (notice: AuthNotice): void => {
  verifyNotice = { ...notice };
};

export const readVerifyNotice = (): AuthNotice | null => verifyNotice;

export const clearVerifyNotice = (): void => {
  verifyNotice = null;
};

export const takeVerifyNotice = (): AuthNotice | null => {
  const notice = verifyNotice;
  verifyNotice = null;
  return notice;
};

export const resetAuthFlow = (): void => {
  pendingSignUp = null;
  signInNotice = null;
  verifyNotice = null;
};
