import { Link } from "@tanstack/react-router";
import { Field } from "../ui/field";
import type { SignInFieldErrors } from "./sign-in-view-model";

export interface SignInNotice {
  title: string;
  message: string;
}

export interface SignInScreenProps {
  email?: string;
  password?: string;
  keepSignedIn?: boolean;
  pending?: boolean;
  fieldErrors?: SignInFieldErrors;
  formError?: string | null;
  notice?: SignInNotice | null;
  onEmailChange?: (value: string) => void;
  onPasswordChange?: (value: string) => void;
  onEmailBlur?: () => void;
  onPasswordBlur?: () => void;
  onKeepSignedInChange?: (checked: boolean) => void;
  onSubmit?: () => void;
}

export const SignInScreen = ({
  email = "",
  password = "",
  keepSignedIn = true,
  pending = false,
  fieldErrors = {},
  formError = null,
  notice = null,
  onEmailChange = () => undefined,
  onPasswordChange = () => undefined,
  onEmailBlur = () => undefined,
  onPasswordBlur = () => undefined,
  onKeepSignedInChange = () => undefined,
  onSubmit = () => undefined,
}: SignInScreenProps) => (
  <main className="sign-in-screen" aria-labelledby="sign-in-title">
    <div className="sign-in-scroll">
      <div className="login-pad">
        <div className="brand-row">
          <span className="wordmark">Itala</span>
        </div>
        <div className="login-hero">
          <p className="greeting">A moment for your money</p>
          <h1 id="sign-in-title" className="login-title">
            Good morning, Jiya.
          </h1>
          <p className="login-intro">
            Welcome back. Let's see where you are, then take the day one step at
            a time.
          </p>
        </div>
        {notice && (
          <div className="notice-block" role="status" aria-live="polite">
            <p className="notice-title">{notice.title}</p>
            <p className="notice-copy">{notice.message}</p>
          </div>
        )}
        <form
          className="login-form"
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
            label="Email"
            placeholder="jiya@example.com"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            error={fieldErrors.email}
            onChange={(event) => onEmailChange(event.currentTarget.value)}
            onBlur={onEmailBlur}
          />
          <Field
            id="password"
            name="password"
            type="password"
            label="Password"
            placeholder="Your password"
            autoComplete="current-password"
            value={password}
            error={fieldErrors.password}
            onChange={(event) => onPasswordChange(event.currentTarget.value)}
            onBlur={onPasswordBlur}
          />
          <div className="login-links">
            <label className="remember" htmlFor="keep-signed-in">
              <input
                id="keep-signed-in"
                name="remember"
                type="checkbox"
                checked={keepSignedIn}
                onChange={(event) =>
                  onKeepSignedInChange(event.currentTarget.checked)
                }
              />
              <span>Keep me signed in</span>
            </label>
            <Link to="/forgot-password" className="text-action">
              Reset password
            </Link>
          </div>
          <button
            className="it-btn it-btn--lime"
            type="submit"
            disabled={pending}
            aria-busy={pending || undefined}
          >
            {pending ? "Signing in..." : "Sign in"}
          </button>
          {formError && (
            <p className="login-status is-error" role="alert">
              {formError}
            </p>
          )}
        </form>
        <p className="login-foot">
          New to Itala?{" "}
          <Link to="/sign-up" className="text-action">
            Create account
          </Link>
        </p>
      </div>
    </div>
  </main>
);
