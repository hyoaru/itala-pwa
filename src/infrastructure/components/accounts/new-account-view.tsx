import { cn } from "@heroui/styles";
import type { AccountType } from "@/domain/value-objects";
import { Field } from "../ui/field";
import type { AccountIconKey } from "../ui/account-icon-key";
import { ACCOUNT_TYPE_OPTIONS } from "./account-form-view-model";
import { AccountIconPicker } from "./account-icon-picker";
import { AccountScreenHeader } from "./account-screen-header";

export interface NewAccountViewProps {
  name: string;
  type: AccountType;
  icon: AccountIconKey | null;
  nameError?: string;
  formError?: string | null;
  pending?: boolean;
  onNameChange: (value: string) => void;
  onTypeChange: (type: AccountType) => void;
  onIconChange: (icon: AccountIconKey | null) => void;
  onSubmit: () => void;
}

export const NewAccountView = ({
  name,
  type,
  icon,
  nameError,
  formError = null,
  pending = false,
  onNameChange,
  onTypeChange,
  onIconChange,
  onSubmit,
}: NewAccountViewProps) => (
  <div className="account-screen">
    <div className="account-scroll">
      <div className="account-pad">
        <p className="greeting">Add a place for your money</p>
        <AccountScreenHeader title="New account" />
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
            placeholder="e.g. Cash"
            autoComplete="off"
            value={name}
            error={nameError}
            onChange={(event) => onNameChange(event.currentTarget.value)}
          />
          <fieldset className="type-choice">
            <legend className="it-field__label">Type</legend>
            <div className="type-grid" role="group" aria-label="Account type">
              {ACCOUNT_TYPE_OPTIONS.map((option) => {
                const selected = type === option.type;
                return (
                  <button
                    key={option.type}
                    type="button"
                    className={cn("type-option", selected && "is-selected")}
                    aria-pressed={selected}
                    onClick={() => onTypeChange(option.type)}
                  >
                    <span className="type-option__name">{option.label}</span>
                    <span className="type-option__hint">{option.hint}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
          <p className="field-hint">
            Type sets how this account shows up in Browse.
          </p>
          <fieldset className="icon-choice">
            <legend className="it-field__label">
              Icon <span className="it-optional">Optional</span>
            </legend>
            <AccountIconPicker selected={icon} onSelect={onIconChange} />
          </fieldset>
          <p className="field-hint">
            Optional. Uses the type default if you pick none.
          </p>
          {formError && (
            <p className="account-status is-error" role="alert">
              {formError}
            </p>
          )}
          <button
            className="it-btn it-btn--lime"
            type="submit"
            disabled={pending}
          >
            {pending ? "Saving..." : "Save account"}
          </button>
        </form>
      </div>
    </div>
  </div>
);
