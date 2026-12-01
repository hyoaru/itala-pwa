import { flushSync } from "react-dom";
import {
  AccountBalanceCarousel,
  AsyncBoundary,
} from "@/infrastructure/components";
import { TransactionTile } from "@/infrastructure/components/transaction-tile";
import { useTransactionActions } from "@/infrastructure/hooks";
import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { useAuthenticationSessionContext } from "@/infrastructure/contexts/authentication-session";
import {
  useGreeting,
  useIdentityActions,
  useThemeMode,
} from "@/infrastructure/hooks";
import { Button, Popover, useOverlayState } from "@heroui/react";
import { useMutation } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  redirect,
  useRouter,
} from "@tanstack/react-router";
import { LogOut, Monitor, Moon, Sun } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/dashboard")({
  beforeLoad: ({ context }) => {
    if (!context.authenticationSession.isAuthenticated) {
      throw redirect({ to: "/sign-in" });
    }
  },
  component: RouteComponent,
});

// eslint-disable-next-line react-refresh/only-export-components
function RouteComponent() {
  const { user, clearSession } = useAuthenticationSessionContext();
  const {
    modes,
    isAllowedUser,
    currentMode,
    onModeChange,
    onLightDarkChange,
    isLightDarkActive,
  } = useThemeMode();
  const popoverState = useOverlayState();
  const greeting = useGreeting();
  const initials = (user?.firstName ?? "A")?.[0] + user?.lastName?.[0];
  const router = useRouter();
  const { signOut } = useIdentityActions();
  const signOutMutation = useMutation(signOut());

  const [selectedAccountId, setSelectedAccountId] = useState<
    string | undefined
  >();

  const onSignOut = async () => {
    popoverState.close();
    try {
      await signOutMutation.mutateAsync();
    } finally {
      flushSync(() => clearSession());
      router.navigate({ to: "/sign-in" });
    }
  };

  return (
    <>
      <div className="flex h-full w-full flex-col space-y-3 lg:grid lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start lg:gap-8 lg:space-y-0">
        <div className="flex flex-col space-y-3">
          <div className="flex w-full items-center justify-between">
            <p className="text-sm">
              {greeting}, {isAllowedUser ? "my love" : user?.firstName}
            </p>

            <Popover>
              <Button isIconOnly size="sm" variant="primary" className="">
                <p className="p-1 text-xs font-semibold">{initials ?? "@"}</p>
              </Button>
              <Popover.Content placement="left top" className="max-w-34">
                <Popover.Dialog className="p-1">
                  <Popover.Arrow />
                  {isAllowedUser && modes.length > 1 && (
                    <div className="flex gap-1 rounded-2xl px-1 pb-1">
                      {modes.map((mode) => (
                        <Button
                          key={mode.id}
                          size="sm"
                          variant={
                            currentMode === mode.id ? "primary" : "ghost"
                          }
                          className="flex-1 justify-center"
                          onClick={() => onModeChange(mode.id)}
                        >
                          {mode.label}
                        </Button>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-1 rounded-2xl px-1 pb-1">
                    {[
                      { id: "system" as const, icon: Monitor },
                      { id: "light" as const, icon: Sun },
                      { id: "dark" as const, icon: Moon },
                    ].map(({ id, icon: Icon }) => (
                      <Button
                        key={id}
                        size="sm"
                        variant={isLightDarkActive(id) ? "primary" : "ghost"}
                        className="flex-1 justify-center gap-1"
                        onClick={() => {
                          onLightDarkChange(id);
                          popoverState.close();
                        }}
                      >
                        <Icon className="" />
                      </Button>
                    ))}
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-danger w-full justify-start gap-3"
                    onClick={onSignOut}
                  >
                    <LogOut />
                    Sign out
                  </Button>
                </Popover.Dialog>
              </Popover.Content>
            </Popover>
          </div>
          <div className="h-30">
            <AsyncBoundary>
              <AccountBalanceCarousel onSelect={setSelectedAccountId} />
            </AsyncBoundary>
          </div>
          <div className="flex justify-between gap-3">
            <Popover>
              <Button
                variant="ghost"
                className="bg-default w-full font-semibold"
              >
                View insights
              </Button>
              <Popover.Content placement="right" className="max-w-48">
                <Popover.Dialog className="p-2 px-3">
                  <Popover.Arrow />
                  <Popover.Heading>Coming soon</Popover.Heading>
                </Popover.Dialog>
              </Popover.Content>
            </Popover>
            <Link
              to="/transactions/new"
              className="button button--primary w-full font-semibold"
            >
              Record
            </Link>
          </div>
        </div>
        <div className="flex flex-1 flex-col space-y-3 lg:min-h-[70vh]">
          <p className="font-heading shrink text-sm font-medium">
            Recent activity
          </p>
          <AsyncBoundary>
            <RecentActivityPreview accountId={selectedAccountId} />
          </AsyncBoundary>
        </div>
      </div>
    </>
  );
}

function RecentActivityPreview(props: { accountId?: string }) {
  const { findTransactionsInfinite } = useTransactionActions();
  const { data } = useSuspenseInfiniteQuery(
    findTransactionsInfinite(
      props.accountId ? { accountId: props.accountId } : undefined,
    ),
  );
  const transactions = data.pages.flatMap((page) => page.items).slice(0, 5);
  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-8">
        <p className="text-muted text-sm">No activity yet</p>
        <p className="text-muted text-center text-xs">
          Your transactions will appear here and on the Dashboard preview.
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {transactions.map((transaction) => (
        <TransactionTile
          key={transaction.id}
          transaction={transaction}
          onEdit={() => {}}
          onDelete={() => {}}
        />
      ))}
    </div>
  );
}
