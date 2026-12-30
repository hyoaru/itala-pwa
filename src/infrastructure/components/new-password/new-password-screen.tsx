import { Link } from "@tanstack/react-router";
import { type AuthNotice, NEW_PASSWORD_COPY } from "../auth-copy";
import { Field } from "../ui/field";
import {
  type NewPasswordFieldErrors,
  PASSWORD_RESET_CODE_LENGTH,
} from "./new-password-view-model";

export interface NewPasswordScreenProps {
  email: string;
  code?: string;
  newPassword?: string;
  confirmPassword?: string;
  pending?: boolean;
  resending?: boolean;
  fieldErrors?: NewPasswordFieldErrors;
  formError?: string | null;
  resendStatus?: string | null;
  resendError?: string | null;
  notice?: AuthNotice | null;
  onCodeChange?: (value: string) => void;
  onNewPasswordChange?: (value: string) => void;
  onConfirmPasswordChange?: (value: string) => void;
  onCodeBlur?: () => void;
  onNewPasswordBlur?: () => void;
  onConfirmPasswordBlur?: () => void;
  onSubmit?: () => void;
  onResend?: () => void;
  onSignIn?: () => void;
}

export const NewPasswordScreen = ({
  email,
  code = "",
  newPassword = "",
  confirmPassword = "",
  pending = false,
  resending = false,
  fieldErrors = {},
  formError = null,
  resendStatus = null,
  resendError = null,
  notice = null,
  onCodeChange = () => undefined,
  onNewPasswordChange = () => undefined,
  onConfirmPasswordChange = () => undefined,
  onCodeBlur = () => undefined,
  onNewPasswordBlur = () => undefined,
  onConfirmPasswordBlur = () => undefined,
  onSubmit = () => undefined,
  onResend = () => undefined,
  onSignIn = () => undefined,
}: NewPasswordScreenProps) => (
  <main className="sign-in-screen" aria-labelledby="new-password-title">
    <div className="sign-in-scroll">
      <div className="login-pad">
        <div className="brand-row">
          <span className="wordmark">{NEW_PASSWORD_COPY.wordmark}</span>
        </div>
        <div className="login-hero">
          <p className="greeting">{NEW_PASSWORD_COPY.eyebrow}</p>
          <h1 id="new-password-title" className="login-title">
            {NEW_PASSWORD_COPY.title}
          </h1>
          <p className="login-intro">{NEW_PASSWORD_COPY.intro(email)}</p>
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
            maxLength={PASSWORD_RESET_CODE_LENGTH}
            label={NEW_PASSWORD_COPY.codeLabel}
            placeholder={NEW_PASSWORD_COPY.codePlaceholder}
            value={code}
            error={fieldErrors.code}
            onChange={(event) => onCodeChange(event.currentTarget.value)}
            onBlur={onCodeBlur}
          />
          <Field
            id="new-password"
            name="newPassword"
            type="password"
            label={NEW_PASSWORD_COPY.newPasswordLabel}
            placeholder={NEW_PASSWORD_COPY.newPasswordPlaceholder}
            autoComplete="new-password"
            value={newPassword}
            error={fieldErrors.newPassword}
            onChange={(event) => onNewPasswordChange(event.currentTarget.value)}
            onBlur={onNewPasswordBlur}
          />
          <Field
            id="confirm-password"
            name="confirmPassword"
            type="password"
            label={NEW_PASSWORD_COPY.confirmPasswordLabel}
            placeholder={NEW_PASSWORD_COPY.confirmPasswordPlaceholder}
            autoComplete="new-password"
            value={confirmPassword}
            error={fieldErrors.confirmPassword}
            onChange={(event) =>
              onConfirmPasswordChange(event.currentTarget.value)
            }
            onBlur={onConfirmPasswordBlur}
          />
          <p className="field-hint">{NEW_PASSWORD_COPY.passwordHint}</p>
          <button
            className="it-btn it-btn--lime"
            type="submit"
            disabled={pending}
            aria-busy={pending || undefined}
          >
            {pending ? NEW_PASSWORD_COPY.submitting : NEW_PASSWORD_COPY.submit}
          </button>
          {formError && (
            <p className="login-status is-error" role="alert">
              {formError}
            </p>
          )}
        </form>
        <p className="resend-row">
          {NEW_PASSWORD_COPY.resendPrompt}{" "}
          <button
            type="button"
            className="text-action"
            disabled={resending}
            onClick={onResend}
          >
            {resending
              ? NEW_PASSWORD_COPY.resending
              : NEW_PASSWORD_COPY.resendAction}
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
          <Link to="/sign-in" className="text-action" onClick={onSignIn}>
            {NEW_PASSWORD_COPY.backToSignIn}
          </Link>
        </p>
      </div>
    </div>
  </main>
);
