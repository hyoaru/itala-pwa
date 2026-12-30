import { LOADING_COPY } from "../state-copy";
import { DetailHeader } from "./detail-content";

export const DetailLoading = () => (
  <div className="detail-loading-region" aria-busy="true">
    <p className="it-visually-hidden" role="status" aria-live="polite">
      {LOADING_COPY.detail}
    </p>
    <DetailHeader />
    <section
      className="it-skeleton it-sk-detail-hero"
      aria-label="Loading transaction"
      aria-busy="true"
    />
    <div className="it-sk-detail-lines" aria-hidden="true">
      <div className="it-sk-detail-row">
        <span className="it-skeleton it-sk-icon it-sk-icon--sm" />
        <span className="it-skeleton it-sk-line" style={{ width: "92px" }} />
        <span
          className="it-skeleton it-sk-line"
          style={{ width: "60px", marginLeft: "auto" }}
        />
      </div>
      <div className="it-sk-detail-row">
        <span className="it-skeleton it-sk-icon it-sk-icon--sm" />
        <span className="it-skeleton it-sk-line" style={{ width: "118px" }} />
        <span
          className="it-skeleton it-sk-line"
          style={{ width: "60px", marginLeft: "auto" }}
        />
      </div>
      <div className="it-sk-detail-row">
        <span className="it-skeleton it-sk-line" style={{ width: "34px" }} />
        <span
          className="it-skeleton it-sk-line"
          style={{ width: "52px", marginLeft: "auto" }}
        />
      </div>
      <div className="it-sk-detail-row">
        <span className="it-skeleton it-sk-line" style={{ width: "82px" }} />
        <span
          className="it-skeleton it-sk-line"
          style={{ width: "52px", marginLeft: "auto" }}
        />
      </div>
    </div>
    <span
      className="it-skeleton it-sk-line"
      style={{ width: "236px", margin: "14px 2px 16px" }}
      aria-hidden="true"
    />
    <span className="it-skeleton it-sk-btn" aria-hidden="true" />
  </div>
);
