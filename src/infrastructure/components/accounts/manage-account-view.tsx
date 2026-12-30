import type { AccountIconKey } from "../ui/account-icon-key";
import { Field } from "../ui/field";
import { AccountIconPicker } from "./account-icon-picker";
import { AccountScreenHeader } from "./account-screen-header";
import type { ManageAccountViewModel } from "./manage-account-view-model";
import { DeleteAccountConfirm } from "./delete-account-confirm";

export interface ManageAccountViewProps {
  view: ManageAccountViewModel;
  name: string;
  icon: AccountIconKey | null;
  nameError?: string;
  formError?: string | null;
  pending?: boolean;
  confirmingDelete?: boolean;
  deleting?: boolean;
  onNameChange: (value: string) => void;
  onIconChange: (icon: AccountIconKey | null) => void;
  onSubmit: () => void;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}

export const ManageAccountView = ({
  view,
  name,
  icon,
  nameError,
  formError = null,
  pending = false,
  confirmingDelete = false,
  deleting = false,
  onNameChange,
  onIconChange,
  onSubmit,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}: ManageAccountViewProps) => (
  <div className="account-screen">
    <div className="account-scroll">
      <div className="account-pad">
        <p className="greeting">{view.eyebrow}</p>
        <AccountScreenHeader title="Manage account" />
        <form
          className="account-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <Field
            id="account-name"
            name="name"
            label="Name"
            autoComplete="off"
            value={name}
            error={nameError}
            onChange={(event) => onNameChange(event.currentTarget.value)}
          />
          <p className="field-hint">Rename it the way you say it.</p>
          <dl className="detail-lines manage-lines">
            <div className="detail-line">
              <dt>Current balance</dt>
              <dd className="detail-line__amount">{view.balanceLabel}</dd>
            </div>
            <div className="detail-line">
              <dt>Type</dt>
              <dd>{view.typeLabel}</dd>
            </div>
          </dl>
          <fieldset className="icon-choice">
            <legend className="it-field__label">Icon</legend>
            <AccountIconPicker selected={icon} onSelect={onIconChange} />
          </fieldset>
          <div className="manage-actions">
            <button
              className="it-btn it-btn--lime"
              type="submit"
              disabled={pending || deleting}
            >
              {pending ? "Saving..." : "Save changes"}
            </button>
            <button
              className="it-btn it-btn--quiet it-btn--danger"
              type="button"
              disabled={pending || deleting}
              onClick={onRequestDelete}
            >
              Delete account
            </button>
          </div>
          <p className="danger-zone__copy">
            You'll be asked to confirm before this account is removed.
          </p>
          {confirmingDelete && (
            <DeleteAccountConfirm
              pending={deleting}
              onCancel={onCancelDelete}
              onConfirm={onConfirmDelete}
            />
          )}
          {formError && (
            <p className="account-status is-error" role="alert">
              {formError}
            </p>
          )}
        </form>
      </div>
    </div>
  </div>
);
