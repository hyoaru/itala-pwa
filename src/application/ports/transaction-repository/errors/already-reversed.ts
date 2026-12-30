import { TransactionRepositoryError } from "./error";

export class TransactionAlreadyReversedError extends TransactionRepositoryError {
  constructor(options?: ErrorOptions) {
    super("Already reversed", options);
    this.name = "TransactionAlreadyReversedError";
    Object.setPrototypeOf(this, TransactionAlreadyReversedError.prototype);
  }
}
