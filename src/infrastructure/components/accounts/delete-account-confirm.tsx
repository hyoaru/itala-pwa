import { useEffect, useRef } from "react";

interface DeleteAccountConfirmProps {
  pending?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const DeleteAccountConfirm = ({
  pending = false,
  onCancel,
  onConfirm,
}: DeleteAccountConfirmProps) => {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      className="delete-confirm"
      role="alertdialog"
      aria-labelledby="delete-account-title"
      aria-describedby="delete-account-copy"
      onKeyDown={(event) => {
        if (event.key === "Escape" && !pending) onCancel();
      }}
    >
      <p className="delete-confirm__title" id="delete-account-title">
        Delete this account?
      </p>
      <p className="delete-confirm__copy" id="delete-account-copy">
        It will be hidden from Home, Browse and pickers. Its history stays.
      </p>
      <div className="delete-confirm__actions">
        <button
          ref={cancelRef}
          type="button"
          className="it-btn it-btn--quiet"
          disabled={pending}
          onClick={onCancel}
        >
          Keep account
        </button>
        <button
          type="button"
          className="it-btn it-btn--quiet it-btn--danger"
          disabled={pending}
          onClick={onConfirm}
        >
          {pending ? "Deleting..." : "Delete account"}
        </button>
      </div>
    </section>
  );
};
