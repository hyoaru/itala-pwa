import type { Account } from "@/domain/entities";
import { useAccountActions } from "@/infrastructure/hooks";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { AccountIconKey } from "../ui/account-icon-key";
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
}

const ManageAccountContent = ({ account }: ManageAccountContentProps) => {
  const navigate = useNavigate();
  const { updateAccount, deleteAccount } = useAccountActions();
  const updateMutation = useMutation(updateAccount());
  const deleteMutation = useMutation(deleteAccount());
  const view = buildManageAccountView(account);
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

const ManageAccountMissing = () => (
  <div className="account-screen">
    <div className="account-scroll">
      <div className="account-pad">
        <p className="greeting">Account</p>
        <AccountScreenHeader title="Not found" />
        <div className="state-block">
          <p className="state-title">We couldn't find that account.</p>
          <p className="state-copy">
            It may have been removed, or the link is out of date.
          </p>
          <Link
            to="/transactions"
            search={{ view: "accounts" }}
            className="it-btn state-action"
          >
            Back to Browse
          </Link>
        </div>
      </div>
    </div>
  </div>
);

export const ManageAccountScreen = ({ accountId }: { accountId: string }) => {
  const { findAccount } = useAccountActions();
  const accountQuery = useQuery(findAccount({ id: accountId }));

  if (accountQuery.isPending) {
    return (
      <div className="account-screen">
        <div className="account-scroll">
          <div className="account-pad">
            <p className="greeting">Account</p>
            <AccountScreenHeader title="Manage account" />
            <p className="state-block" role="status" aria-live="polite">
              Loading account...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (accountQuery.isError || !accountQuery.data) {
    return <ManageAccountMissing />;
  }

  return (
    <ManageAccountContent
      key={accountQuery.data.id}
      account={accountQuery.data}
    />
  );
};
