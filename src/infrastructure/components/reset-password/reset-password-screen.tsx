import { Link } from "@tanstack/react-router";
import { type AuthNotice, RESET_PASSWORD_COPY } from "../auth-copy";
import { Field } from "../ui/field";
import type { ResetPasswordFieldErrors } from "./reset-password-view-model";

export interface ResetPasswordScreenProps {
  email?: string;
  pending?: boolean;
  fieldErrors?: ResetPasswordFieldErrors;
  formError?: string | null;
  notice?: AuthNotice | null;
  onEmailChange?: (value: string) => void;
  onEmailBlur?: () => void;
  onSubmit?: () => void;
}

export const ResetPasswordScreen = ({
  email = "",
  pending = false,
  fieldErrors = {},
  formError = null,
  notice = null,
  onEmailChange = () => undefined,
  onEmailBlur = () => undefined,
  onSubmit = () => undefined,
}: ResetPasswordScreenProps) => (
  <main className="sign-in-screen" aria-labelledby="reset-password-title">
    <div className="sign-in-scroll">
      <div className="login-pad">
        <div className="brand-row">
          <span className="wordmark">{RESET_PASSWORD_COPY.wordmark}</span>
        </div>
        <div className="login-hero">
          <p className="greeting">{RESET_PASSWORD_COPY.eyebrow}</p>
          <h1 id="reset-password-title" className="login-title">
            {RESET_PASSWORD_COPY.title}
          </h1>
          <p className="login-intro">{RESET_PASSWORD_COPY.intro}</p>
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
            id="email"
            name="email"
            type="email"
            label={RESET_PASSWORD_COPY.emailLabel}
            placeholder={RESET_PASSWORD_COPY.emailPlaceholder}
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            error={fieldErrors.email}
            onChange={(event) => onEmailChange(event.currentTarget.value)}
            onBlur={onEmailBlur}
          />
          <button
            className="it-btn it-btn--lime"
            type="submit"
            disabled={pending}
            aria-busy={pending || undefined}
          >
            {pending
              ? RESET_PASSWORD_COPY.submitting
              : RESET_PASSWORD_COPY.submit}
          </button>
          {formError && (
            <p className="login-status is-error" role="alert">
              {formError}
            </p>
          )}
        </form>
        <p className="login-foot">
          <Link to="/sign-in" className="text-action">
            {RESET_PASSWORD_COPY.backToSignIn}
          </Link>
        </p>
      </div>
    </div>
  </main>
);
