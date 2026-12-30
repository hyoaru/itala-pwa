export type AuthNotice = {
  title: string;
  message: string;
};

export const SESSION_ENDED_NOTICE: AuthNotice = {
  title: "Your session ended",
  message: "Sign in again to pick up where you left off.",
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
