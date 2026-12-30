import { cn } from "@heroui/styles";
import type { SkeletonRowSpec } from "./skeleton-rows";

interface SkeletonListProps {
  ariaLabel: string;
  rows: readonly SkeletonRowSpec[];
  className?: string;
}

export const SkeletonList = ({
  ariaLabel,
  rows,
  className,
}: SkeletonListProps) => (
  <ul
    className={cn("it-skeleton-list", className)}
    aria-label={ariaLabel}
    aria-busy="true"
  >
    {rows.map((row, index) => (
      <li className="it-sk-row" key={index}>
        <span className="it-skeleton it-sk-icon" aria-hidden="true" />
        <span className="it-sk-copy" aria-hidden="true">
          <span
            className="it-skeleton it-sk-line"
            style={{ width: `${row.titleWidth}px` }}
          />
          <span
            className="it-skeleton it-sk-line"
            style={{ width: `${row.metaWidth}px` }}
          />
        </span>
        <span
          className="it-skeleton it-sk-line"
          style={{ width: `${row.amountWidth}px` }}
          aria-hidden="true"
        />
      </li>
    ))}
  </ul>
);
