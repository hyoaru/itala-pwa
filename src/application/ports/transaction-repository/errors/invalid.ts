import { TransactionRepositoryError } from "./error";

export class TransactionValidationError extends TransactionRepositoryError {
  public readonly field?: string;

  constructor(message: string, field?: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "TransactionValidationError";
    this.field = field;
    Object.setPrototypeOf(this, TransactionValidationError.prototype);
  }
}
