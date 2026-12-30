import { Link } from "@tanstack/react-router";
import { CREATE_ACCOUNT_COPY } from "../auth-copy";
import { Field } from "../ui/field";
import type { SignUpFieldErrors } from "./sign-up-view-model";

export interface SignUpScreenProps {
  email?: string;
  firstName?: string;
  lastName?: string;
  password?: string;
  pending?: boolean;
  fieldErrors?: SignUpFieldErrors;
  formError?: string | null;
  onEmailChange?: (value: string) => void;
  onFirstNameChange?: (value: string) => void;
  onLastNameChange?: (value: string) => void;
  onPasswordChange?: (value: string) => void;
  onEmailBlur?: () => void;
  onFirstNameBlur?: () => void;
  onLastNameBlur?: () => void;
  onPasswordBlur?: () => void;
  onSubmit?: () => void;
}

export const SignUpScreen = ({
  email = "",
  firstName = "",
  lastName = "",
  password = "",
  pending = false,
  fieldErrors = {},
  formError = null,
  onEmailChange = () => undefined,
  onFirstNameChange = () => undefined,
  onLastNameChange = () => undefined,
  onPasswordChange = () => undefined,
  onEmailBlur = () => undefined,
  onFirstNameBlur = () => undefined,
  onLastNameBlur = () => undefined,
  onPasswordBlur = () => undefined,
  onSubmit = () => undefined,
}: SignUpScreenProps) => (
  <main className="sign-in-screen" aria-labelledby="sign-up-title">
    <div className="sign-in-scroll">
      <div className="login-pad">
        <div className="brand-row">
          <span className="wordmark">{CREATE_ACCOUNT_COPY.wordmark}</span>
        </div>
        <div className="login-hero">
          <p className="greeting">{CREATE_ACCOUNT_COPY.eyebrow}</p>
          <h1 id="sign-up-title" className="login-title">
            {CREATE_ACCOUNT_COPY.title}
          </h1>
          <p className="login-intro">{CREATE_ACCOUNT_COPY.intro}</p>
        </div>
        <form
          className="login-form signup-form"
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
            label={CREATE_ACCOUNT_COPY.emailLabel}
            placeholder={CREATE_ACCOUNT_COPY.emailPlaceholder}
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            error={fieldErrors.email}
            onChange={(event) => onEmailChange(event.currentTarget.value)}
            onBlur={onEmailBlur}
          />
          <div className="field-row">
            <Field
              id="first-name"
              name="firstName"
              type="text"
              label={CREATE_ACCOUNT_COPY.firstNameLabel}
              placeholder={CREATE_ACCOUNT_COPY.firstNamePlaceholder}
              autoComplete="given-name"
              value={firstName}
              error={fieldErrors.firstName}
              onChange={(event) => onFirstNameChange(event.currentTarget.value)}
              onBlur={onFirstNameBlur}
            />
            <Field
              id="last-name"
              name="lastName"
              type="text"
              label={CREATE_ACCOUNT_COPY.lastNameLabel}
              placeholder={CREATE_ACCOUNT_COPY.lastNamePlaceholder}
              autoComplete="family-name"
              value={lastName}
              error={fieldErrors.lastName}
              onChange={(event) => onLastNameChange(event.currentTarget.value)}
              onBlur={onLastNameBlur}
            />
          </div>
          <Field
            id="password"
            name="password"
            type="password"
            label={CREATE_ACCOUNT_COPY.passwordLabel}
            placeholder={CREATE_ACCOUNT_COPY.passwordPlaceholder}
            autoComplete="new-password"
            value={password}
            error={fieldErrors.password}
            onChange={(event) => onPasswordChange(event.currentTarget.value)}
            onBlur={onPasswordBlur}
          />
          <p className="field-hint">{CREATE_ACCOUNT_COPY.passwordHint}</p>
          <button
            className="it-btn it-btn--lime"
            type="submit"
            disabled={pending}
            aria-busy={pending || undefined}
          >
            {pending
              ? CREATE_ACCOUNT_COPY.submitting
              : CREATE_ACCOUNT_COPY.submit}
          </button>
          {formError && (
            <p className="login-status is-error" role="alert">
              {formError}
            </p>
          )}
        </form>
        <p className="login-foot">
          {CREATE_ACCOUNT_COPY.signInPrompt}{" "}
          <Link to="/sign-in" className="text-action">
            {CREATE_ACCOUNT_COPY.signInAction}
          </Link>
        </p>
      </div>
    </div>
  </main>
);
