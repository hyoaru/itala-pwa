import { Fragment, useEffect, useRef } from "react";
import { AccountIcon } from "../ui/account-icon";
import {
  BrowseAccountPreview,
  BrowseAccountPreviewDeleted,
} from "./browse-account-preview";
import { BrowseAccountPreviewLoading } from "./browse-account-preview-loading";
import {
  accountPreviewFor,
  shouldDismissAccountPreviewOnFocusLeave,
  shouldDismissAccountPreviewOnKey,
  type BrowseAccountGroupView,
} from "./browse-accounts-view-model";

interface BrowseAccountListProps {
  groups: BrowseAccountGroupView[];
  selectedAccountId: string | null;
  previewLoading?: boolean;
  onSelectAccount: (accountId: string) => void;
  onClosePreview: () => void;
}

export const BrowseAccountList = ({
  groups,
  selectedAccountId,
  previewLoading = false,
  onSelectAccount,
  onClosePreview,
}: BrowseAccountListProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rowButtonRefs = useRef(new Map<string, HTMLButtonElement>());
  const preview = accountPreviewFor(groups, selectedAccountId);

  useEffect(() => {
    if (selectedAccountId == null) return;

    const selectedRow = rowButtonRefs.current.get(selectedAccountId) ?? null;
    const previewElement = () =>
      containerRef.current?.querySelector(".browse-account-preview") ?? null;
    const staysWithPreview = (node: Node) =>
      Boolean(selectedRow?.contains(node) || previewElement()?.contains(node));

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!shouldDismissAccountPreviewOnKey(selectedAccountId, event.key)) {
        return;
      }
      selectedRow?.focus();
      onClosePreview();
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".browse-account-row, .browse-account-preview"))
        return;
      onClosePreview();
    };

    const handleFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget;
      if (!(next instanceof Node)) return;
      if (
        shouldDismissAccountPreviewOnFocusLeave(
          selectedAccountId,
          staysWithPreview(next),
        )
      ) {
        onClosePreview();
      }
    };

    const container = containerRef.current;
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    container?.addEventListener("focusout", handleFocusOut);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
      container?.removeEventListener("focusout", handleFocusOut);
    };
  }, [selectedAccountId, onClosePreview]);

  return (
    <div ref={containerRef}>
      {groups.map((group) => (
        <Fragment key={group.type}>
          <p className="cap browse-date-group">{group.heading}</p>
          <ul className="browse-account-list" aria-label={group.listLabel}>
            {group.rows.map((row) => {
              const selected = selectedAccountId === row.id;
              return (
                <li key={row.id}>
                  <button
                    ref={(element) => {
                      if (element) {
                        rowButtonRefs.current.set(row.id, element);
                      } else {
                        rowButtonRefs.current.delete(row.id);
                      }
                    }}
                    type="button"
                    className="browse-account-row"
                    aria-pressed={selected}
                    onClick={() => onSelectAccount(row.id)}
                  >
                    <AccountIcon icon={row.icon} />
                    <span className="browse-account-copy">
                      <span className="browse-account-name">{row.name}</span>
                      <span className="browse-account-meta">
                        {row.typeLabel}
                      </span>
                    </span>
                    <span
                      className={
                        row.incoming
                          ? "browse-account-amount browse-account-amount--in"
                          : "browse-account-amount"
                      }
                    >
                      {row.amountLabel}
                      {row.spentLabel && <small> spent</small>}
                    </span>
                  </button>
                  {selected &&
                    (previewLoading ? (
                      <BrowseAccountPreviewLoading name={row.name} />
                    ) : (
                      <BrowseAccountPreview row={row} />
                    ))}
                </li>
              );
            })}
          </ul>
        </Fragment>
      ))}
      {preview?.kind === "deleted" && <BrowseAccountPreviewDeleted />}
    </div>
  );
};
