import { Skeleton, Spinner } from "@heroui/react";
import { cn } from "@heroui/styles";

type LoadingTileProps = {
  classNames?: {
    base?: string;
    icon?: string;
    skeleton?: string;
  };
};

export const LoadingTile = ({ classNames }: LoadingTileProps) => {
  return (
    <div className={cn("relative h-full w-full", classNames?.base)}>
      <Spinner
        className={cn(
          "text-muted absolute inset-0 m-auto size-8",
          classNames?.icon,
        )}
      />
      <Skeleton
        className={cn(
          "bg-surface rounded-card h-full w-full",
          classNames?.skeleton,
        )}
      />
    </div>
  );
};
