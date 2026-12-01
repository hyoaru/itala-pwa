import { AccountTile } from "./account-tile";
import { EditAccountModal } from "./edit-account-modal";
import { useAccountActions } from "@/infrastructure/hooks";
import {
  Button,
  Modal,
  ScrollShadow,
  toast,
  useOverlayState,
} from "@heroui/react";
import { useMutation, useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { Trash } from "lucide-react";
import { useState } from "react";
import type { Account } from "@/domain/entities";

interface AccountListProps {
  onCreate?: () => void;
}

export const AccountList = ({ onCreate }: AccountListProps) => {
  const editAccountModalState = useOverlayState();
  const deleteConfirmState = useOverlayState();

  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);

  const { findAccountsInfinite, deleteAccount } = useAccountActions();

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useSuspenseInfiniteQuery(findAccountsInfinite());
  const accounts = data.pages.flatMap((page) => page.items);

  const deleteAccountMutation = useMutation(deleteAccount());

  const handleEdit = (account: Account) => {
    setSelectedAccount(account);
    editAccountModalState.open();
  };

  const handleDeleteClick = (account: Account) => {
    setSelectedAccount(account);
    deleteConfirmState.open();
  };

  const handleDeleteConfirm = async () => {
    if (!selectedAccount) return;

    try {
      await deleteAccountMutation.mutateAsync({ id: selectedAccount.id });
      toast("Account deleted", { variant: "success" });
      deleteConfirmState.close();
      setSelectedAccount(null);
    } catch {
      toast("An unexpected error has occured", { variant: "danger" });
    }
  };

  // Group by type for mock seed — matches direction board 4 accounts · 3 types
  // In real backend, type would come from Account.type; here we infer from name to keep PWA-only
  const getType = (name: string): string => {
    const lower = name.toLowerCase();
    if (lower === "cash") return "asset";
    if (lower === "salary") return "income";
    if (lower === "groceries" || lower === "transport") return "expense";
    return "asset";
  };
  const grouped = {
    asset: accounts.filter((a) => getType(a.name) === "asset"),
    income: accounts.filter((a) => getType(a.name) === "income"),
    expense: accounts.filter((a) => getType(a.name) === "expense"),
    liability: accounts.filter((a) => getType(a.name) === "liability"),
  };

  if (accounts.length === 0) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-y-4 py-8">
        <div className="flex flex-col items-center gap-1">
          <p className="font-heading text-xl font-semibold">
            Start with an account
          </p>
          <p className="text-muted text-center text-sm">
            Create Cash to record your first transaction.
          </p>
        </div>
        <Button
          variant="primary"
          className="w-full max-w-xs font-semibold"
          onClick={onCreate}
        >
          + New account
        </Button>
        <div className="bg-default flex w-full max-w-xs flex-col items-center rounded-lg px-4 py-6">
          <p className="text-muted text-sm">No activity yet</p>
          <p className="text-muted text-center text-xs">
            Your transactions will appear here and on the Dashboard preview.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {grouped.asset.length > 0 && (
          <div>
            <p className="text-muted text-xs font-medium tracking-wide uppercase">
              Assets
            </p>
            <div className="mt-2 space-y-2">
              {grouped.asset.map((account) => (
                <AccountTile
                  key={account.id}
                  account={account}
                  onEdit={handleEdit}
                  onDelete={handleDeleteClick}
                />
              ))}
            </div>
          </div>
        )}
        {grouped.income.length > 0 && (
          <div>
            <p className="text-muted text-xs font-medium tracking-wide uppercase">
              Income
            </p>
            <div className="mt-2 space-y-2">
              {grouped.income.map((account) => (
                <AccountTile
                  key={account.id}
                  account={account}
                  onEdit={handleEdit}
                  onDelete={handleDeleteClick}
                />
              ))}
            </div>
          </div>
        )}
        {grouped.expense.length > 0 && (
          <div>
            <p className="text-muted text-xs font-medium tracking-wide uppercase">
              Expenses
            </p>
            <div className="mt-2 space-y-2">
              {grouped.expense.map((account) => (
                <AccountTile
                  key={account.id}
                  account={account}
                  onEdit={handleEdit}
                  onDelete={handleDeleteClick}
                />
              ))}
            </div>
          </div>
        )}
        {grouped.liability.length > 0 && (
          <div>
            <p className="text-muted text-xs font-medium tracking-wide uppercase">
              Liabilities
            </p>
            <div className="mt-2 space-y-2">
              {grouped.liability.map((account) => (
                <AccountTile
                  key={account.id}
                  account={account}
                  onEdit={handleEdit}
                  onDelete={handleDeleteClick}
                />
              ))}
            </div>
          </div>
        )}
      </div>
      <ScrollShadow
        size={80}
        onScroll={(e) => {
          const { scrollTop, clientHeight, scrollHeight } = e.currentTarget;
          if (
            hasNextPage &&
            !isFetchingNextPage &&
            scrollHeight - scrollTop - clientHeight < 40
          ) {
            fetchNextPage();
          }
        }}
        hideScrollBar
        className="hidden h-full space-y-2"
      >
        <span />
      </ScrollShadow>

      <EditAccountModal
        key={selectedAccount?.id}
        isOpen={editAccountModalState.isOpen}
        onOpenChange={editAccountModalState.setOpen}
        account={selectedAccount}
      />

      <Modal.Backdrop
        isOpen={deleteConfirmState.isOpen}
        onOpenChange={deleteConfirmState.setOpen}
      >
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-90">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Icon className="bg-default text-foreground">
                <Trash className="size-5" />
              </Modal.Icon>
              <Modal.Heading>Delete account?</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <p className="text-muted text-sm">
                Are you sure you want to delete this account? This action cannot
                be undone.
              </p>
            </Modal.Body>
            <Modal.Footer>
              <Button
                variant="ghost"
                className="w-full"
                onClick={deleteConfirmState.close}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="bg-danger text-danger-foreground w-full"
                onClick={handleDeleteConfirm}
              >
                Delete
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  );
};
