import {
  AccountList,
  AsyncBoundary,
  NewAccountModal,
} from "@/infrastructure/components";
import { Button, useOverlayState } from "@heroui/react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/accounts/")({
  beforeLoad: ({ context }) => {
    if (!context.authenticationSession.isAuthenticated) {
      throw redirect({ to: "/sign-in" });
    }
  },
  component: RouteComponent,
});

// eslint-disable-next-line react-refresh/only-export-components
function RouteComponent() {
  const createAccountModalState = useOverlayState();

  return (
    <>
      <div className="mx-auto flex h-full w-full max-w-2xl flex-col gap-y-3">
        <div className="flex w-full items-center justify-between">
          <Link to="/" className="button button--icon button--secondary">
            <ArrowLeft className="" />
          </Link>
          <span className="w-10" />
        </div>

        <div className="flex w-full flex-1 flex-col gap-y-3">
          <div className="flex min-h-0 flex-col items-start">
            <h1 className="font-heading text-2xl font-semibold">Accounts</h1>
            <p className="text-muted text-sm">
              4 accounts · 3 types · mock seed
            </p>
            <Button
              onClick={createAccountModalState.open}
              variant="primary"
              className="mt-4 w-full font-semibold"
            >
              + New account
            </Button>
          </div>

          <div className="relative h-full flex-1">
            <div className="absolute h-full min-h-0 w-full">
              <AsyncBoundary>
                <AccountList onCreate={createAccountModalState.open} />
              </AsyncBoundary>
            </div>
          </div>
        </div>
      </div>

      <NewAccountModal
        isOpen={createAccountModalState.isOpen}
        onOpenChange={createAccountModalState.setOpen}
      />
    </>
  );
}
