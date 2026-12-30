import type { InputHTMLAttributes } from "react";

export interface FieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "id"
> {
  id: string;
  label: string;
  error?: string;
}

export const Field = ({ id, label, error, ...inputProps }: FieldProps) => {
  const errorId = `${id}-error`;

  return (
    <div className="it-field">
      <label className="it-field__label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="it-field__control"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...inputProps}
      />
      {error && (
        <p id={errorId} className="it-field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};
