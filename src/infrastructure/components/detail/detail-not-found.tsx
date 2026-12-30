import { NOT_FOUND_COPY } from "../state-copy";
import { NotFoundState } from "../ui/not-found-state";
import { DetailHeader } from "./detail-content";

export const DetailNotFound = () => (
  <>
    <DetailHeader title={NOT_FOUND_COPY.title} />
    <NotFoundState kind="transaction" />
  </>
);
