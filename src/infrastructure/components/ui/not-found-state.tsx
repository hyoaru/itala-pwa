import { Link } from "@tanstack/react-router";
import { NOT_FOUND_COPY } from "../state-copy";

export type NotFoundKind = "transaction" | "account";

interface NotFoundStateProps {
  kind: NotFoundKind;
}

export const NotFoundState = ({ kind }: NotFoundStateProps) => (
  <>
    <section className="state-block" role="status" aria-live="polite">
      <h2 className="state-title">
        {kind === "transaction"
          ? NOT_FOUND_COPY.transactionTitle
          : NOT_FOUND_COPY.accountTitle}
      </h2>
      <p className="state-copy">{NOT_FOUND_COPY.message}</p>
    </section>
    <Link to="/transactions" className="it-btn state-action">
      {NOT_FOUND_COPY.backAction}
    </Link>
  </>
);
