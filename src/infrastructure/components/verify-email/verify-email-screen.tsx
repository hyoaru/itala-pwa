import { Link } from "@tanstack/react-router";
import { type AuthNotice, VERIFY_EMAIL_COPY } from "../auth-copy";
import { Field } from "../ui/field";
import { VERIFICATION_CODE_LENGTH } from "./verify-email-view-model";

export interface VerifyEmailScreenProps {
  email: string;
  code?: string;
  pending?: boolean;
  resending?: boolean;
  fieldError?: string;
  formError?: string | null;
  resendStatus?: string | null;
  resendError?: string | null;
  notice?: AuthNotice | null;
  onCodeChange?: (value: string) => void;
  onCodeBlur?: () => void;
  onSubmit?: () => void;
  onResend?: () => void;
  onSignIn?: () => void;
}

export const VerifyEmailScreen = ({
  email,
  code = "",
  pending = false,
  resending = false,
  fieldError,
  formError = null,
  resendStatus = null,
  resendError = null,
  notice = null,
  onCodeChange = () => undefined,
  onCodeBlur = () => undefined,
  onSubmit = () => undefined,
  onResend = () => undefined,
  onSignIn = () => undefined,
}: VerifyEmailScreenProps) => (
  <main className="sign-in-screen" aria-labelledby="verify-email-title">
    <div className="sign-in-scroll">
      <div className="login-pad">
        <div className="brand-row">
          <span className="wordmark">{VERIFY_EMAIL_COPY.wordmark}</span>
        </div>
        <div className="login-hero">
          <p className="greeting">{VERIFY_EMAIL_COPY.eyebrow}</p>
          <h1 id="verify-email-title" className="login-title">
            {VERIFY_EMAIL_COPY.title}
          </h1>
          <p className="login-intro">{VERIFY_EMAIL_COPY.intro(email)}</p>
        </div>
        {notice && (
          <div className="notice-block" role="status" aria-live="polite">
            <p className="notice-title">{notice.title}</p>
            <p className="notice-copy">{notice.message}</p>
          </div>
        )}
        <form
          className="login-form stack-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <Field
            id="code"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={VERIFICATION_CODE_LENGTH}
            label={VERIFY_EMAIL_COPY.codeLabel}
            placeholder={VERIFY_EMAIL_COPY.codePlaceholder}
            value={code}
            error={fieldError}
            onChange={(event) => onCodeChange(event.currentTarget.value)}
            onBlur={onCodeBlur}
          />
          <p className="field-hint">{VERIFY_EMAIL_COPY.expiryNote}</p>
          <button
            className="it-btn it-btn--lime"
            type="submit"
            disabled={pending}
            aria-busy={pending || undefined}
          >
            {pending ? VERIFY_EMAIL_COPY.submitting : VERIFY_EMAIL_COPY.submit}
          </button>
          {formError && (
            <p className="login-status is-error" role="alert">
              {formError}
            </p>
          )}
        </form>
        <p className="resend-row">
          {VERIFY_EMAIL_COPY.resendPrompt}{" "}
          <button
            type="button"
            className="text-action"
            disabled={resending}
            onClick={onResend}
          >
            {resending
              ? VERIFY_EMAIL_COPY.resending
              : VERIFY_EMAIL_COPY.resendAction}
          </button>
        </p>
        {resendStatus && (
          <p
            className="login-status is-status"
            role="status"
            aria-live="polite"
          >
            {resendStatus}
          </p>
        )}
        {resendError && (
          <p className="login-status is-error" role="alert">
            {resendError}
          </p>
        )}
        <p className="login-foot">
          {VERIFY_EMAIL_COPY.alreadyVerifiedPrompt}{" "}
          <Link to="/sign-in" className="text-action" onClick={onSignIn}>
            {VERIFY_EMAIL_COPY.signInAction}
          </Link>
        </p>
      </div>
    </div>
  </main>
);
