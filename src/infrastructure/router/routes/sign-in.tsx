import {
  readKeepSignedIn,
  SIGN_IN_VERIFY_PATH,
  SignInScreen,
  type SignInFieldErrors,
  type SignInNotice,
  submitSignIn,
  UNVERIFIED_EMAIL_NOTICE,
  validateSignIn,
  writeKeepSignedIn,
} from "@/infrastructure/components";
import { appEnv } from "@/infrastructure/config/env";
import { initialSignInFields } from "@/infrastructure/config/test-auth";
import { useAuthenticationSessionContext } from "@/infrastructure/contexts/authentication-session";
import { useIdentityActions } from "@/infrastructure/hooks/identity";
import {
  clearSignInNotice,
  readSignInNotice,
  rememberPendingSignUp,
  rememberVerifyNotice,
  takeSignInReturnPath,
} from "@/infrastructure/stores/auth-flow";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/sign-in")({
  beforeLoad: ({ context }) => {
    if (context.authenticationSession.isAuthenticated) {
      throw redirect({ to: "/dashboard" });
    }
  },
  component: RouteComponent,
});

// eslint-disable-next-line react-refresh/only-export-components
function RouteComponent() {
  const { setSession } = useAuthenticationSessionContext();
  const navigate = useNavigate();
  const { signIn } = useIdentityActions();
  const signInMutation = useMutation(signIn());

  const [email, setEmail] = useState(() => initialSignInFields(appEnv).email);
  const [password, setPassword] = useState(
    () => initialSignInFields(appEnv).password,
  );
  const [keepSignedIn, setKeepSignedIn] = useState(() => readKeepSignedIn());
  const [fieldErrors, setFieldErrors] = useState<SignInFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice] = useState<SignInNotice | null>(() => readSignInNotice());

  useEffect(() => {
    clearSignInNotice();
  }, []);

  const clearFieldError = (field: keyof SignInFieldErrors) => {
    setFieldErrors((current) => {
      if (!(field in current)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setFormError(null);
    clearFieldError("email");
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    setFormError(null);
    clearFieldError("password");
  };

  const handleBlur = (field: keyof SignInFieldErrors) => {
    const result = validateSignIn({ email, password });
    setFieldErrors((current) => {
      const next = { ...current };
      if (!result.valid && result.errors[field]) {
        next[field] = result.errors[field];
      } else {
        delete next[field];
      }
      return next;
    });
  };

  const handleSubmit = async () => {
    setFormError(null);
    const result = await submitSignIn(
      { email, password, keepSignedIn },
      {
        signIn: (request) => signInMutation.mutateAsync(request),
        setSession,
        navigate: (to) => {
          if (to === SIGN_IN_VERIFY_PATH) {
            rememberVerifyNotice(UNVERIFIED_EMAIL_NOTICE);
          }
          navigate({ href: to });
        },
        writeKeepSignedIn,
        rememberPendingVerification: rememberPendingSignUp,
        consumeReturnPath: takeSignInReturnPath,
      },
    );

    if (result.status === "invalid") {
      setFieldErrors(result.errors);
      return;
    }
    if (result.status === "error") {
      setFormError(result.message);
      return;
    }
    if (result.status === "signed-in") {
      setFieldErrors({});
      setEmail("");
      setPassword("");
    }
  };

  return (
    <SignInScreen
      email={email}
      password={password}
      keepSignedIn={keepSignedIn}
      pending={signInMutation.isPending}
      fieldErrors={fieldErrors}
      formError={formError}
      notice={notice}
      onEmailChange={handleEmailChange}
      onPasswordChange={handlePasswordChange}
      onEmailBlur={() => handleBlur("email")}
      onPasswordBlur={() => handleBlur("password")}
      onKeepSignedInChange={setKeepSignedIn}
      onSubmit={handleSubmit}
    />
  );
}
