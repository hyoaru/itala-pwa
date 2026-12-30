import {
  SignUpScreen,
  type SignUpFieldErrors,
  submitSignUp,
  validateSignUp,
} from "@/infrastructure/components";
import { useIdentityActions } from "@/infrastructure/hooks/identity";
import { rememberPendingSignUp } from "@/infrastructure/stores/auth-flow";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/sign-up")({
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
  const { signUp } = useIdentityActions();
  const signUpMutation = useMutation(signUp());

  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<SignUpFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const clearFieldError = (field: keyof SignUpFieldErrors) => {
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

  const handleFirstNameChange = (value: string) => {
    setFirstName(value);
    setFormError(null);
    clearFieldError("firstName");
  };

  const handleLastNameChange = (value: string) => {
    setLastName(value);
    setFormError(null);
    clearFieldError("lastName");
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    setFormError(null);
    clearFieldError("password");
  };

  const handleBlur = (field: keyof SignUpFieldErrors) => {
    const result = validateSignUp({ email, firstName, lastName, password });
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
    const result = await submitSignUp(
      { email, firstName, lastName, password },
      {
        signUp: (request) => signUpMutation.mutateAsync(request),
        rememberCredentials: rememberPendingSignUp,
        navigate: (to) => navigate({ to }),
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
    if (result.status === "verifying") {
      setFieldErrors({});
    }
  };

  return (
    <SignUpScreen
      email={email}
      firstName={firstName}
      lastName={lastName}
      password={password}
      pending={signUpMutation.isPending}
      fieldErrors={fieldErrors}
      formError={formError}
      onEmailChange={handleEmailChange}
      onFirstNameChange={handleFirstNameChange}
      onLastNameChange={handleLastNameChange}
      onPasswordChange={handlePasswordChange}
      onEmailBlur={() => handleBlur("email")}
      onFirstNameBlur={() => handleBlur("firstName")}
      onLastNameBlur={() => handleBlur("lastName")}
      onPasswordBlur={() => handleBlur("password")}
      onSubmit={handleSubmit}
    />
  );
}
