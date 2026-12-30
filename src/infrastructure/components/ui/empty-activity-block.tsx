import { cn } from "@heroui/styles";

export const EMPTY_ACTIVITY_TITLE = "No activity yet";
export const EMPTY_ACTIVITY_COPY =
  "Once you record money in or out, it will show up here.";

interface EmptyActivityBlockProps {
  title?: string;
  copy?: string | null;
  className?: string;
}

export const EmptyActivityBlock = ({
  title = EMPTY_ACTIVITY_TITLE,
  copy = EMPTY_ACTIVITY_COPY,
  className,
}: EmptyActivityBlockProps) => (
  <div className={cn("it-empty-block", className)}>
    <p className="it-empty-block__title">{title}</p>
    {copy && <p className="it-empty-block__copy">{copy}</p>}
  </div>
);
