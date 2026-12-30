import {
  TEST_AUTH_MISSING_CREDENTIALS_ERROR,
  TEST_AUTH_SIGN_IN_FAILED_ERROR,
} from "@/infrastructure/config/test-auth";

export type AuthNotice = {
  title: string;
  message: string;
};

export const SESSION_ENDED_NOTICE: AuthNotice = {
  title: "Your session ended",
  message: "Sign in again to pick up where you left off.",
};

export const TEST_AUTH_CONFIG_NOTICE: AuthNotice = {
  title: "Test sign-in needs setup",
  message: TEST_AUTH_MISSING_CREDENTIALS_ERROR,
};

export const TEST_AUTH_SIGN_IN_FAILED_NOTICE: AuthNotice = {
  title: "Test sign-in didn't work",
  message: TEST_AUTH_SIGN_IN_FAILED_ERROR,
};

export const UNVERIFIED_EMAIL_NOTICE: AuthNotice = {
  title: "Check your email",
  message: "This email isn't verified yet. Check your inbox for the code.",
};

export const VERIFY_REQUIRED_NOTICE: AuthNotice = {
  title: "Verify your email",
  message: "Sign in again to finish verifying your email.",
};

export const VERIFIED_SIGN_IN_NOTICE: AuthNotice = {
  title: "Email verified",
  message: "Sign in to continue.",
};

export const PASSWORD_RESET_COMPLETE_NOTICE: AuthNotice = {
  title: "Password updated",
  message: "Sign in with your new password.",
};

export const PASSWORD_RESET_START_AGAIN_NOTICE: AuthNotice = {
  title: "Start with your email",
  message: "Enter your email for a fresh 6-digit code.",
};

export const CREATE_ACCOUNT_COPY = {
  wordmark: "Itala",
  eyebrow: "A clear beginning",
  title: "Start with Itala.",
  intro: "A few details, then a clear place for your money.",
  emailLabel: "Email",
  emailPlaceholder: "jiya@example.com",
  firstNameLabel: "First name",
  firstNamePlaceholder: "Jiya",
  lastNameLabel: "Last name",
  lastNamePlaceholder: "Reyes",
  passwordLabel: "Password",
  passwordPlaceholder: "At least 8 characters",
  passwordHint:
    "Use 8 or more characters with a capital, a number and a symbol.",
  submit: "Create account",
  submitting: "Creating account...",
  signInPrompt: "Already have an account?",
  signInAction: "Sign in",
  errors: {
    emailRequired: "Enter your email address.",
    emailInvalid: "Enter a valid email address.",
    emailExists: "An account with this email already exists. Sign in instead.",
    firstNameRequired: "Enter your first name.",
    firstNameTooLong: "Keep your first name to 50 characters or fewer.",
    lastNameRequired: "Enter your last name.",
    lastNameTooLong: "Keep your last name to 100 characters or fewer.",
    passwordRequired: "Enter a password.",
    passwordRule:
      "Use 8 or more characters with a capital, a number and a symbol.",
    codeDelivery:
      "We couldn't send your verification code right now. Try again in a moment.",
    unexpected:
      "We couldn't create your account right now. Try again in a moment.",
  },
} as const;

export const VERIFY_EMAIL_COPY = {
  wordmark: "Itala",
  eyebrow: "Check your email",
  title: "Verify your email.",
  intro: (email: string) => `We sent a 6-digit code to ${email}.`,
  codeLabel: "Code",
  codePlaceholder: "6-digit code",
  codeError: "Enter the 6-digit code from your email.",
  expiryNote:
    "Codes expire after 24 hours. You can send up to 5 new codes an hour.",
  submit: "Verify email",
  submitting: "Verifying...",
  resendPrompt: "Didn’t get it?",
  resendAction: "Send a new code",
  resending: "Sending a new code...",
  resendSent: (email: string) => `We sent a new 6-digit code to ${email}.`,
  alreadyVerifiedPrompt: "Already verified?",
  signInAction: "Sign in",
  errors: {
    codeIncorrect: "That code isn't right. Check the 6 digits and try again.",
    codeExpired: "That code has expired. Send a new code and try again.",
    resendLimit:
      "You can send up to 5 new codes an hour. Try again a little later.",
    resendDelivery:
      "We couldn't send a new code right now. Try again in a moment.",
    userNotFound: "We couldn't find that account. Go back and sign in instead.",
    unexpected:
      "We couldn't verify your email right now. Try again in a moment.",
  },
} as const;

export const RESET_PASSWORD_COPY = {
  wordmark: "Itala",
  eyebrow: "A small reset",
  title: "Reset your password.",
  intro: "Enter your email for a 6-digit code.",
  emailLabel: "Email",
  emailPlaceholder: "jiya@example.com",
  submit: "Send reset code",
  submitting: "Sending reset code...",
  backToSignIn: "Back to sign in",
  errors: {
    emailRequired: "Enter your email address.",
    emailInvalid: "Enter a valid email address.",
    userNotFound:
      "We couldn't find an account for that email. Check the address and try again.",
    limitExceeded: "Too many codes requested. Try again a little later.",
    delivery: "We couldn't send a reset code right now. Try again in a moment.",
    unexpected:
      "We couldn't send a reset code right now. Try again in a moment.",
  },
} as const;

export const NEW_PASSWORD_COPY = {
  wordmark: "Itala",
  eyebrow: "Check your email",
  title: "Pick a new password.",
  intro: (email: string) => `We sent a 6-digit code to ${email}.`,
  codeLabel: "Code",
  codePlaceholder: "6-digit code",
  newPasswordLabel: "New password",
  newPasswordPlaceholder: "At least 8 characters",
  confirmPasswordLabel: "Confirm new password",
  confirmPasswordPlaceholder: "Same password again",
  passwordHint:
    "Use 8 or more characters with a capital, a number and a symbol.",
  submit: "Reset password",
  submitting: "Resetting password...",
  resendPrompt: "Didn’t get it?",
  resendAction: "Send a new code",
  resending: "Sending a new code...",
  resendSent: (email: string) => `We sent a new 6-digit code to ${email}.`,
  backToSignIn: "Back to sign in",
  errors: {
    codeRequired: "Enter the 6-digit code from your email.",
    passwordRequired: "Enter a new password.",
    passwordRule:
      "Use 8 or more characters with a capital, a number and a symbol.",
    confirmRequired: "Confirm your new password.",
    passwordMismatch:
      "The passwords don't match. Type the same password again.",
    codeIncorrect: "That code isn't right. Check the 6 digits and try again.",
    codeExpired: "That code has expired. Send a new code and try again.",
    invalidPassword:
      "Use 8 or more characters with a capital, a number and a symbol.",
    limitExceeded: "Too many attempts. Try again a little later.",
    resendLimit: "Too many codes requested. Try again a little later.",
    userNotFound:
      "We couldn't find that account. Start the reset again from Sign in.",
    resendDelivery:
      "We couldn't send a new code right now. Try again in a moment.",
    unexpected:
      "We couldn't reset your password right now. Try again in a moment.",
  },
} as const;

export const SETTINGS_COPY = {
  eyebrow: "Your space",
  title: "Settings",
  backLabel: "Back to home",
  profileLabel: "Profile",
  personalModeLabel: "Personal mode",
  modeTitle: "Jiya mode",
  modeCopy: "Pink accent and Baloo 2 titles for your space.",
  modeGroupLabel: "Jiya mode",
  modes: {
    default: "Default",
    jiya: "Jiya",
  },
  signOut: "Sign out",
  signingOut: "Signing out...",
} as const;
