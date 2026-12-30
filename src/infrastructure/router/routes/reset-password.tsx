import {
  NEW_PASSWORD_COPY,
  NewPasswordScreen,
  type NewPasswordFieldErrors,
  PASSWORD_RESET_START_AGAIN_NOTICE,
  resendNewPasswordCode,
  submitNewPassword,
  validateNewPassword,
} from "@/infrastructure/components";
import { useIdentityActions } from "@/infrastructure/hooks/identity";
import {
  clearPasswordResetEmail,
  readPasswordResetEmail,
  rememberResetPasswordNotice,
  rememberSignInNotice,
} from "@/infrastructure/stores/auth-flow";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/reset-password")({
  beforeLoad: ({ context }) => {
    if (context.authenticationSession.isAuthenticated) {
      throw redirect({ to: "/dashboard" });
    }
    if (!readPasswordResetEmail()) {
      rememberResetPasswordNotice(PASSWORD_RESET_START_AGAIN_NOTICE);
      throw redirect({ to: "/forgot-password" });
    }
  },
  component: RouteComponent,
});

// eslint-disable-next-line react-refresh/only-export-components
function RouteComponent() {
  const email = readPasswordResetEmail() ?? "";
  const navigate = useNavigate();
  const { resetPassword, sendPasswordReset } = useIdentityActions();
  const resetPasswordMutation = useMutation(resetPassword());
  const resendMutation = useMutation(sendPasswordReset());

  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<NewPasswordFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);

  const clearFieldError = (field: keyof NewPasswordFieldErrors) => {
    setFieldErrors((current) => {
      if (!(field in current)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handleCodeChange = (value: string) => {
    setCode(value);
    setFormError(null);
    clearFieldError("code");
  };

  const handleNewPasswordChange = (value: string) => {
    setNewPassword(value);
    setFormError(null);
    clearFieldError("newPassword");
  };

  const handleConfirmPasswordChange = (value: string) => {
    setConfirmPassword(value);
    setFormError(null);
    clearFieldError("confirmPassword");
  };

  const handleBlur = (field: keyof NewPasswordFieldErrors) => {
    const result = validateNewPassword({
      code,
      newPassword,
      confirmPassword,
    });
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
    setResendStatus(null);
    setResendError(null);
    const result = await submitNewPassword(
      { email, code, newPassword, confirmPassword },
      {
        resetPassword: (request) => resetPasswordMutation.mutateAsync(request),
        clearEmail: clearPasswordResetEmail,
        navigateSignIn: (notice) => {
          rememberSignInNotice(notice);
          navigate({ to: "/sign-in" });
        },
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
    if (result.status === "reset") {
      setFieldErrors({});
      setCode("");
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  const handleResend = async () => {
    setResendStatus(null);
    setResendError(null);
    setFormError(null);
    const result = await resendNewPasswordCode(email, {
      sendPasswordReset: (request) => resendMutation.mutateAsync(request),
    });
    if (result.status === "sent") {
      setResendStatus(NEW_PASSWORD_COPY.resendSent(email));
      return;
    }
    setResendError(result.message);
  };

  return (
    <NewPasswordScreen
      email={email}
      code={code}
      newPassword={newPassword}
      confirmPassword={confirmPassword}
      pending={resetPasswordMutation.isPending}
      resending={resendMutation.isPending}
      fieldErrors={fieldErrors}
      formError={formError}
      resendStatus={resendStatus}
      resendError={resendError}
      onCodeChange={handleCodeChange}
      onNewPasswordChange={handleNewPasswordChange}
      onConfirmPasswordChange={handleConfirmPasswordChange}
      onCodeBlur={() => handleBlur("code")}
      onNewPasswordBlur={() => handleBlur("newPassword")}
      onConfirmPasswordBlur={() => handleBlur("confirmPassword")}
      onSubmit={handleSubmit}
      onResend={handleResend}
      onSignIn={clearPasswordResetEmail}
    />
  );
}
