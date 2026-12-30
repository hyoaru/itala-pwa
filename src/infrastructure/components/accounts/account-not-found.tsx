import { NOT_FOUND_COPY } from "../state-copy";
import { NotFoundState } from "../ui/not-found-state";
import { AccountScreenHeader } from "./account-screen-header";

export const AccountNotFound = () => (
  <div className="account-screen">
    <div className="account-scroll">
      <div className="account-pad">
        <p className="greeting">Account</p>
        <AccountScreenHeader title={NOT_FOUND_COPY.title} />
        <NotFoundState kind="account" />
      </div>
    </div>
  </div>
);
