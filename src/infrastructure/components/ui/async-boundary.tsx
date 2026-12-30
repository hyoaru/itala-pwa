import { Suspense, type ComponentProps } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { ErrorTile } from "./error-tile";
import { LoadingTile } from "./loading-tile";

type AsyncBoundaryProps = {
  children: React.ReactNode;
  classNames?: {
    base?: ComponentProps<"div">["className"];
    icon?: ComponentProps<"div">["className"];
    skeleton?: ComponentProps<"div">["className"];
  };
  fallback?: React.ReactNode;
};

export const AsyncBoundary = ({
  classNames,
  fallback,
  children,
}: AsyncBoundaryProps) => {
  return (
    <ErrorBoundary fallback={<ErrorTile classNames={classNames} />}>
      <Suspense fallback={fallback ?? <LoadingTile classNames={classNames} />}>
        {children}
      </Suspense>
    </ErrorBoundary>
  );
};
