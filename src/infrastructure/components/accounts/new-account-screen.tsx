import { useAccountActions } from "@/infrastructure/hooks";
import type { AccountType } from "@/domain/value-objects";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { AccountIconKey } from "../ui/account-icon-key";
import {
  buildCreateAccountRequest,
  DEFAULT_ACCOUNT_TYPE,
  describeAccountSaveError,
  validateAccountName,
} from "./account-form-view-model";
import { NewAccountView } from "./new-account-view";

export const NewAccountScreen = () => {
  const navigate = useNavigate();
  const { createAccount } = useAccountActions();
  const createAccountMutation = useMutation(createAccount());
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>(DEFAULT_ACCOUNT_TYPE);
  const [icon, setIcon] = useState<AccountIconKey | null>(null);
  const [nameError, setNameError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const nextNameError = validateAccountName(name);
    setNameError(nextNameError);
    if (nextNameError) return;

    setFormError(null);
    try {
      await createAccountMutation.mutateAsync(
        buildCreateAccountRequest({ name, type, icon }),
      );
      navigate({ to: "/transactions", search: { view: "accounts" } });
    } catch (error) {
      setFormError(describeAccountSaveError(error));
    }
  };

  return (
    <NewAccountView
      name={name}
      type={type}
      icon={icon}
      nameError={nameError}
      formError={formError}
      pending={createAccountMutation.isPending}
      onNameChange={(value) => {
        setName(value);
        setNameError(undefined);
        setFormError(null);
      }}
      onTypeChange={(value) => {
        setType(value);
        setFormError(null);
      }}
      onIconChange={(value) => {
        setIcon(value);
        setFormError(null);
      }}
      onSubmit={handleSubmit}
    />
  );
};
