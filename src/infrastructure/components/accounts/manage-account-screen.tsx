import type { Account } from "@/domain/entities";
import { useAccountActions, useDashboardActions } from "@/infrastructure/hooks";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { AccountIconKey } from "../ui/account-icon-key";
import { AccountNotFound } from "./account-not-found";
import {
  buildUpdateAccountRequest,
  describeAccountDeleteError,
  describeAccountSaveError,
  validateAccountName,
} from "./account-form-view-model";
import { AccountScreenHeader } from "./account-screen-header";
import {
  buildManageAccountView,
  initialManageIcon,
} from "./manage-account-view-model";
import { ManageAccountView } from "./manage-account-view";

interface ManageAccountContentProps {
  account: Account;
  balance: string;
}

const ManageAccountContent = ({
  account,
  balance,
}: ManageAccountContentProps) => {
  const navigate = useNavigate();
  const { updateAccount, deleteAccount } = useAccountActions();
  const updateMutation = useMutation(updateAccount());
  const deleteMutation = useMutation(deleteAccount());
  const view = buildManageAccountView(account, balance);
  const [name, setName] = useState(account.name);
  const [icon, setIcon] = useState<AccountIconKey | null>(() =>
    initialManageIcon(account),
  );
  const [nameError, setNameError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const goToAccounts = () => {
    navigate({ to: "/transactions", search: { view: "accounts" } });
  };

  const handleSubmit = async () => {
    const nextNameError = validateAccountName(name);
    setNameError(nextNameError);
    if (nextNameError) return;

    setFormError(null);
    try {
      await updateMutation.mutateAsync(
        buildUpdateAccountRequest({ id: account.id, name, icon }),
      );
      goToAccounts();
    } catch (error) {
      setFormError(describeAccountSaveError(error));
    }
  };

  const handleConfirmDelete = async () => {
    setFormError(null);
    try {
      await deleteMutation.mutateAsync({ id: account.id });
      goToAccounts();
    } catch (error) {
      setFormError(describeAccountDeleteError(error));
    }
  };

  return (
    <ManageAccountView
      view={view}
      name={name}
      icon={icon}
      nameError={nameError}
      formError={formError}
      pending={updateMutation.isPending}
      confirmingDelete={confirmingDelete}
      deleting={deleteMutation.isPending}
      onNameChange={(value) => {
        setName(value);
        setNameError(undefined);
        setFormError(null);
      }}
      onIconChange={(value) => {
        setIcon(value);
        setFormError(null);
      }}
      onSubmit={handleSubmit}
      onRequestDelete={() => {
        setFormError(null);
        setConfirmingDelete(true);
      }}
      onCancelDelete={() => setConfirmingDelete(false)}
      onConfirmDelete={handleConfirmDelete}
    />
  );
};

const ManageAccountState = ({
  children,
  role,
}: {
  children: string;
  role: "status" | "alert";
}) => (
  <div className="account-screen">
    <div className="account-scroll">
      <div className="account-pad">
        <p className="greeting">Account</p>
        <AccountScreenHeader title="Manage account" />
        <p
          className={role === "alert" ? "state-block is-error" : "state-block"}
          role={role}
          aria-live={role === "status" ? "polite" : undefined}
        >
          {children}
        </p>
      </div>
    </div>
  </div>
);

export const ManageAccountScreen = ({ accountId }: { accountId: string }) => {
  const { findAccount } = useAccountActions();
  const { findDashboard } = useDashboardActions();
  const accountQuery = useQuery(findAccount({ id: accountId }));
  const dashboardQuery = useQuery(findDashboard());

  if (accountQuery.isPending || dashboardQuery.isPending) {
    return (
      <ManageAccountState role="status">Loading account...</ManageAccountState>
    );
  }

  if (accountQuery.isError || !accountQuery.data) {
    return <AccountNotFound />;
  }

  if (dashboardQuery.isError) {
    return (
      <ManageAccountState role="alert">
        {"Couldn't load this account's balance. Try again."}
      </ManageAccountState>
    );
  }

  const dashboardAccount = dashboardQuery.data?.find(
    (account) => account.id === accountId,
  );
  if (!dashboardAccount) {
    return (
      <ManageAccountState role="alert">
        {"Couldn't load this account's balance. Try again."}
      </ManageAccountState>
    );
  }

  return (
    <ManageAccountContent
      key={accountQuery.data.id}
      account={accountQuery.data}
      balance={dashboardAccount.balance}
    />
  );
};
