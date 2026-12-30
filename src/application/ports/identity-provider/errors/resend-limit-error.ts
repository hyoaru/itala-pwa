import { IdentityProviderCodeDeliveryFailureError } from "./code-delivery-failure-error";

export class IdentityProviderResendLimitError extends IdentityProviderCodeDeliveryFailureError {
  constructor(email: string, options?: ErrorOptions) {
    super(email, options);
    this.name = "IdentityProviderResendLimitError";
    this.message = `Too many verification codes requested for ${email}`;
    Object.setPrototypeOf(this, IdentityProviderResendLimitError.prototype);
  }
}
