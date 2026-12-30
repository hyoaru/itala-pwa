import { IdentityProviderInvalidCodeError } from "./invalid-code-error";

export class IdentityProviderExpiredCodeError extends IdentityProviderInvalidCodeError {
  constructor(options?: ErrorOptions) {
    super(options);
    this.name = "IdentityProviderExpiredCodeError";
    this.message = "Expired confirmation code";
    Object.setPrototypeOf(this, IdentityProviderExpiredCodeError.prototype);
  }
}
