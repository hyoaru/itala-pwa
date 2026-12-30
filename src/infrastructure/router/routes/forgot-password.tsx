import {
  ResetPasswordScreen,
  type ResetPasswordFieldErrors,
  submitResetRequest,
  validateResetEmail,
} from "@/infrastructure/components";
import { useIdentityActions } from "@/infrastructure/hooks/identity";
import {
  clearResetPasswordNotice,
  readResetPasswordNotice,
  rememberPasswordResetEmail,
} from "@/infrastructure/stores/auth-flow";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/forgot-password")({
  beforeLoad: ({ context }) => {
    if (context.authenticationSession.isAuthenticated) {
      throw redirect({ to: "/dashboard" });
    }
  },
  component: RouteComponent,
});

// eslint-disable-next-line react-refresh/only-export-components
function RouteComponent() {
  const navigate = useNavigate();
  const { sendPasswordReset } = useIdentityActions();
  const sendPasswordResetMutation = useMutation(sendPasswordReset());

  const [email, setEmail] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ResetPasswordFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice] = useState(() => readResetPasswordNotice());

  useEffect(() => {
    clearResetPasswordNotice();
  }, []);

  const clearFieldError = (field: keyof ResetPasswordFieldErrors) => {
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

  const handleBlur = () => {
    const result = validateResetEmail({ email });
    setFieldErrors((current) => {
      const next = { ...current };
      if (!result.valid && result.errors.email) {
        next.email = result.errors.email;
      } else {
        delete next.email;
      }
      return next;
    });
  };

  const handleSubmit = async () => {
    setFormError(null);
    const result = await submitResetRequest(
      { email },
      {
        sendPasswordReset: (request) =>
          sendPasswordResetMutation.mutateAsync(request),
        rememberEmail: rememberPasswordResetEmail,
        navigateNewPassword: (to) => navigate({ to }),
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
    if (result.status === "sent") {
      setFieldErrors({});
    }
  };

  return (
    <ResetPasswordScreen
      email={email}
      pending={sendPasswordResetMutation.isPending}
      fieldErrors={fieldErrors}
      formError={formError}
      notice={notice}
      onEmailChange={handleEmailChange}
      onEmailBlur={handleBlur}
      onSubmit={handleSubmit}
    />
  );
}
