import { LOADING_COPY } from "../state-copy";

interface BrowseAccountPreviewLoadingProps {
  name?: string;
}

export const BrowseAccountPreviewLoading = ({
  name,
}: BrowseAccountPreviewLoadingProps) => (
  <section
    className="browse-account-preview browse-account-preview--loading"
    role="status"
    aria-live="polite"
    aria-busy="true"
    aria-label={name ? `${name} preview loading` : undefined}
  >
    <p className="it-visually-hidden">{LOADING_COPY.accountPreview}</p>
    <span className="it-skeleton it-sk-icon" aria-hidden="true" />
    <div className="browse-account-preview__copy" aria-hidden="true">
      <div className="browse-account-preview__top">
        <span className="it-skeleton it-sk-line" style={{ width: "96px" }} />
        <span className="it-skeleton it-sk-line" style={{ width: "40px" }} />
      </div>
      <span
        className="it-skeleton it-sk-line"
        style={{ width: "112px", height: "20px", marginTop: "5px" }}
      />
      <span
        className="it-skeleton it-sk-line"
        style={{ width: "168px", marginTop: "4px" }}
      />
      <span
        className="it-skeleton it-sk-line"
        style={{ width: "84px", marginTop: "7px" }}
      />
    </div>
  </section>
);
