import {
  type AuthNotice,
  VERIFY_EMAIL_COPY,
  VERIFY_REQUIRED_NOTICE,
  VerifyEmailScreen,
  resendVerificationCode,
  submitVerification,
  validateVerifyCode,
} from "@/infrastructure/components";
import { useAuthenticationSessionContext } from "@/infrastructure/contexts/authentication-session";
import { useIdentityActions } from "@/infrastructure/hooks/identity";
import {
  clearPendingSignUp,
  clearVerifyNotice,
  readPendingSignUp,
  readVerifyNotice,
  rememberSignInNotice,
} from "@/infrastructure/stores/auth-flow";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/verify")({
  beforeLoad: ({ context }) => {
    if (context.authenticationSession.isAuthenticated) {
      throw redirect({ to: "/dashboard" });
    }
    if (!readPendingSignUp()) {
      rememberSignInNotice(VERIFY_REQUIRED_NOTICE);
      throw redirect({ to: "/sign-in" });
    }
  },
  component: RouteComponent,
});

// eslint-disable-next-line react-refresh/only-export-components
function RouteComponent() {
  const pending = readPendingSignUp();
  const email = pending?.email ?? "";
  const password = pending?.password ?? "";
  const { setSession } = useAuthenticationSessionContext();
  const navigate = useNavigate();
  const { verifyAccount, sendAccountVerification, signIn } =
    useIdentityActions();
  const verifyMutation = useMutation(verifyAccount());
  const resendMutation = useMutation(sendAccountVerification());
  const signInMutation = useMutation(signIn());

  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [notice] = useState<AuthNotice | null>(() => readVerifyNotice());

  useEffect(() => {
    clearVerifyNotice();
  }, []);

  const handleCodeChange = (value: string) => {
    setCode(value);
    setCodeError(undefined);
    setFormError(null);
  };

  const handleCodeBlur = () => {
    const result = validateVerifyCode({ code });
    setCodeError(result.valid ? undefined : result.errors.code);
  };

  const handleSubmit = async () => {
    setFormError(null);
    setResendStatus(null);
    setResendError(null);
    const result = await submitVerification(
      { email, password, code },
      {
        verifyAccount: (request) => verifyMutation.mutateAsync(request),
        signIn: (request) => signInMutation.mutateAsync(request),
        setSession,
        navigateHome: () => navigate({ to: "/dashboard" }),
        navigateSignIn: (nextNotice) => {
          rememberSignInNotice(nextNotice);
          navigate({ to: "/sign-in" });
        },
        clearPending: clearPendingSignUp,
      },
    );

    if (result.status === "invalid") {
      setCodeError(result.errors.code);
      return;
    }
    if (result.status === "error") {
      setFormError(result.message);
      return;
    }
    if (result.status === "signed-in") {
      setCodeError(undefined);
      setCode("");
    }
  };

  const handleResend = async () => {
    setResendStatus(null);
    setResendError(null);
    setFormError(null);
    const result = await resendVerificationCode(email, {
      sendVerification: (request) => resendMutation.mutateAsync(request),
    });
    if (result.status === "sent") {
      setResendStatus(VERIFY_EMAIL_COPY.resendSent(email));
      return;
    }
    setResendError(result.message);
  };

  return (
    <VerifyEmailScreen
      email={email}
      code={code}
      pending={verifyMutation.isPending || signInMutation.isPending}
      resending={resendMutation.isPending}
      fieldError={codeError}
      formError={formError}
      resendStatus={resendStatus}
      resendError={resendError}
      notice={notice}
      onCodeChange={handleCodeChange}
      onCodeBlur={handleCodeBlur}
      onSubmit={handleSubmit}
      onResend={handleResend}
      onSignIn={clearPendingSignUp}
    />
  );
}
