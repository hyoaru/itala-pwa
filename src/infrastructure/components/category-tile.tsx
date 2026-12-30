import type { Category } from "@/domain/entities";
import { Button, Popover, useOverlayState } from "@heroui/react";
import { Archive, Ellipsis, Pencil } from "lucide-react";

interface CategoryTileProps {
  category: Category;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
}

export const CategoryTile = (props: CategoryTileProps) => {
  const popoverState = useOverlayState();

  return (
    <div className="rounded-control flex min-h-11 items-center justify-between gap-8 px-4 py-1">
      <div className="flex min-w-0 items-center gap-2">
        <p className="truncate font-medium">{props.category.name}</p>
        <p className="cap text-muted shrink">
          {props.category.transactionType}
        </p>
      </div>

      <Popover isOpen={popoverState.isOpen} onOpenChange={popoverState.setOpen}>
        <Button className="shrink" isIconOnly size="sm" variant="secondary">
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
                props.onEdit(props.category);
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
                props.onDelete(props.category);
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
