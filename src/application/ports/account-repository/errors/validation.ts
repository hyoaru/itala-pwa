import { AccountRepositoryError } from "./error";

export class AccountValidationError extends AccountRepositoryError {
  constructor(message = "Invalid account details", options?: ErrorOptions) {
    super(message, options);
    this.name = "AccountValidationError";
    Object.setPrototypeOf(this, AccountValidationError.prototype);
  }
}
