import type { Transaction } from "@/domain/entities";
import { TransactionType } from "@/domain/value-objects";
import { useAccountActions, useCategoryActions } from "@/infrastructure/hooks";
import { useBalanceVisibilityStore } from "@/infrastructure/stores/balance-visibility";
import { Button, Popover, useOverlayState } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { Archive, Pencil } from "lucide-react";
import { AccountIcon } from "./ui/account-icon";
import { accountIconKeyFor } from "./ui/account-icon-key";

interface TransactionTileProps {
  transaction: Transaction;
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}

export const TransactionTile = (props: TransactionTileProps) => {
  const popoverState = useOverlayState();
  const { findAccount } = useAccountActions();
  const { findCategory } = useCategoryActions();
  const isVisible = useBalanceVisibilityStore((s) => s.isVisible);

  const { data: account } = useQuery({
    ...findAccount({ id: props.transaction.accountId }),
    retry: 2,
  });
  const { data: category } = useQuery({
    ...findCategory({ id: props.transaction.categoryId }),
    retry: 2,
  });

  const formattedAmount = Number(props.transaction.amount).toLocaleString(
    undefined,
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  );
  const formattedDate = new Date(
    props.transaction.occurredAt,
  ).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const isIncome = props.transaction.type === TransactionType.Income;
  const amountLabel = isVisible
    ? `${isIncome ? "+" : "−"}₱${formattedAmount}`
    : "****";

  return (
    <Popover isOpen={popoverState.isOpen} onOpenChange={popoverState.setOpen}>
      <Button
        variant="ghost"
        className="h-auto w-full justify-start rounded-none px-0 py-0 text-left"
      >
        <span className="it-row w-full">
          <AccountIcon icon={accountIconKeyFor(account?.name)} />
          <span className="it-row__copy">
            <span className="it-row__title">
              {props.transaction.description}
            </span>
            <span className="it-row__meta">
              {formattedDate} · {account?.name ?? "Deleted"}
            </span>
          </span>
          <span
            className={
              isIncome ? "it-row__amount it-row__amount--in" : "it-row__amount"
            }
          >
            {amountLabel}
          </span>
        </span>
      </Button>
      <Popover.Content placement="bottom right" className="max-w-64">
        <Popover.Dialog className="p-3">
          <Popover.Arrow />
          <div className="space-y-3">
            <div className="space-y-1">
              <p className="text-sm font-semibold">
                {props.transaction.description}
              </p>
              <p className="text-muted text-xs font-medium">{formattedDate}</p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-muted text-xs">Amount</span>
                <span className="text-sm font-semibold">{amountLabel}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted text-xs">Account</span>
                <span className="text-xs font-medium">
                  {account?.name ?? "Deleted"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted text-xs">Category</span>
                <span className="text-xs font-medium">
                  {category?.name ?? "Deleted"}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="ghost"
                className="w-full justify-start gap-2"
                onClick={() => {
                  popoverState.close();
                  props.onEdit(props.transaction);
                }}
              >
                <Pencil className="size-4" />
                Edit
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-danger-ink w-full justify-start gap-2"
                onClick={() => {
                  popoverState.close();
                  props.onDelete(props.transaction);
                }}
              >
                <Archive className="size-4" />
                Delete
              </Button>
            </div>
          </div>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
};
