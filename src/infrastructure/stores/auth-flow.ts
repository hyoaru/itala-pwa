import type { AuthNotice } from "../components/auth-copy";

export type SignUpCredentials = {
  email: string;
  password: string;
};

// Pending sign-up credentials stay in memory only; a reload clears them and
// sends the person back to Sign in with a polite notice.
let pendingSignUp: SignUpCredentials | null = null;
let pendingPasswordResetEmail: string | null = null;
let signInNotice: AuthNotice | null = null;
let signInReturnPath: string | null = null;
let verifyNotice: AuthNotice | null = null;
let resetPasswordNotice: AuthNotice | null = null;

export const rememberPendingSignUp = (credentials: SignUpCredentials): void => {
  pendingSignUp = { ...credentials };
};

export const readPendingSignUp = (): SignUpCredentials | null => pendingSignUp;

export const clearPendingSignUp = (): void => {
  pendingSignUp = null;
};

export const rememberPasswordResetEmail = (email: string): void => {
  pendingPasswordResetEmail = email;
};

export const readPasswordResetEmail = (): string | null =>
  pendingPasswordResetEmail;

export const clearPasswordResetEmail = (): void => {
  pendingPasswordResetEmail = null;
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

export const rememberSignInReturnPath = (
  path: string | null | undefined,
): void => {
  signInReturnPath = path ?? null;
};

export const readSignInReturnPath = (): string | null => signInReturnPath;

export const takeSignInReturnPath = (): string | null => {
  const path = signInReturnPath;
  signInReturnPath = null;
  return path;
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

export const rememberResetPasswordNotice = (notice: AuthNotice): void => {
  resetPasswordNotice = { ...notice };
};

export const readResetPasswordNotice = (): AuthNotice | null =>
  resetPasswordNotice;

export const clearResetPasswordNotice = (): void => {
  resetPasswordNotice = null;
};

export const takeResetPasswordNotice = (): AuthNotice | null => {
  const notice = resetPasswordNotice;
  resetPasswordNotice = null;
  return notice;
};

export const resetAuthFlow = (): void => {
  pendingSignUp = null;
  pendingPasswordResetEmail = null;
  signInNotice = null;
  signInReturnPath = null;
  verifyNotice = null;
  resetPasswordNotice = null;
};
