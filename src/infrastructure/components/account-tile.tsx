import type { Account } from "@/domain/entities";
import { Button, Popover, useOverlayState } from "@heroui/react";
import { Archive, Ellipsis, Pencil } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { AccountIcon } from "./ui/account-icon";
import { accountIconKeyFor } from "./ui/account-icon-key";

interface AccountTileProps {
  account: Account;
  onEdit: (account: Account) => void;
  onDelete: (account: Account) => void;
}

export const AccountTile = (props: AccountTileProps) => {
  const popoverState = useOverlayState();
  const getType = (name: string) => {
    const lower = name.toLowerCase();
    if (lower === "cash") return "asset";
    if (lower === "salary") return "income";
    if (lower === "groceries" || lower === "transport") return "expense";
    return "asset";
  };
  const type = getType(props.account.name);
  const balance = Number(props.account.balance).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div className="it-row">
      <Link
        to="/accounts/$accountId"
        params={{ accountId: props.account.id }}
        className="flex min-w-0 flex-1 items-center gap-3"
      >
        <AccountIcon icon={accountIconKeyFor(props.account.name)} />
        <span className="it-row__copy">
          <span className="it-row__title">{props.account.name}</span>
          <span className="it-row__meta capitalize">{type}</span>
        </span>
        <span className="it-row__amount">₱{balance}</span>
      </Link>

      <Popover isOpen={popoverState.isOpen} onOpenChange={popoverState.setOpen}>
        <Button
          className="shrink"
          isIconOnly
          size="sm"
          variant="secondary"
          onClick={(e) => e.stopPropagation()}
        >
          <Ellipsis className="h-[1.5em] w-[1.5em]" />
        </Button>
        <Popover.Content placement="left" className="max-w-40">
          <Popover.Dialog className="p-1">
            <Popover.Arrow />
            <Button
              size="sm"
              variant="ghost"
              className="w-full justify-start gap-2"
              onClick={() => {
                popoverState.close();
                props.onEdit(props.account);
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
                props.onDelete(props.account);
              }}
            >
              <Archive className="size-4" />
              Delete
            </Button>
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
    </div>
  );
};
