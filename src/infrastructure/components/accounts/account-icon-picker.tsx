import { AccountIcon } from "../ui/account-icon";
import { ACCOUNT_ICON_KEYS, type AccountIconKey } from "../ui/account-icon-key";
import {
  ACCOUNT_ICON_LABELS,
  toggleAccountIconSelection,
} from "./account-form-view-model";

interface AccountIconPickerProps {
  selected: AccountIconKey | null;
  onSelect: (icon: AccountIconKey | null) => void;
  label?: string;
}

export const AccountIconPicker = ({
  selected,
  onSelect,
  label = "Account icon",
}: AccountIconPickerProps) => (
  <div className="it-icon-picker" role="group" aria-label={label}>
    {ACCOUNT_ICON_KEYS.map((key) => (
      <button
        key={key}
        type="button"
        className="it-icon-option"
        aria-pressed={selected === key}
        aria-label={ACCOUNT_ICON_LABELS[key]}
        onClick={() => onSelect(toggleAccountIconSelection(selected, key))}
      >
        <AccountIcon icon={key} />
      </button>
    ))}
  </div>
);
