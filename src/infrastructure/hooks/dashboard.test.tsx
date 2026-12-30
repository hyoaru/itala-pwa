import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../container", () => ({ container: {} }));

import { useAccountActions } from "./account";
import { dashboardBaseKey, useDashboardActions } from "./dashboard";
import { useTransactionActions } from "./transaction";

interface HookProbe {
  dashboardKey: readonly unknown[];
  createAccount: ReturnType<
    ReturnType<typeof useAccountActions>["createAccount"]
  >;
  updateAccount: ReturnType<
    ReturnType<typeof useAccountActions>["updateAccount"]
  >;
  deleteAccount: ReturnType<
    ReturnType<typeof useAccountActions>["deleteAccount"]
  >;
  createTransaction: ReturnType<
    ReturnType<typeof useTransactionActions>["createTransaction"]
  >;
  updateTransaction: ReturnType<
    ReturnType<typeof useTransactionActions>["updateTransaction"]
  >;
  deleteTransaction: ReturnType<
    ReturnType<typeof useTransactionActions>["deleteTransaction"]
  >;
  reverseTransaction: ReturnType<
    ReturnType<typeof useTransactionActions>["reverseTransaction"]
  >;
}

const renderProbe = () => {
  const queryClient = new QueryClient();
  const invalidate = vi
    .spyOn(queryClient, "invalidateQueries")
    .mockResolvedValue();
  let probe: HookProbe | undefined;

  const Probe = () => {
    const account = useAccountActions();
    const transaction = useTransactionActions();
    const dashboard = useDashboardActions();
    probe = {
      dashboardKey: dashboard.findDashboard().queryKey,
      createAccount: account.createAccount(),
      updateAccount: account.updateAccount(),
      deleteAccount: account.deleteAccount(),
      createTransaction: transaction.createTransaction(),
      updateTransaction: transaction.updateTransaction(),
      deleteTransaction: transaction.deleteTransaction(),
      reverseTransaction: transaction.reverseTransaction(),
    };
    return null;
  };

  renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      <Probe />
    </QueryClientProvider>,
  );
  if (!probe) throw new Error("Probe did not render");
  return { probe, invalidate };
};

const runSuccess = (
  options: { onSuccess?: (...args: never[]) => unknown } | undefined,
  variables?: unknown,
) => {
  const onSuccess = options?.onSuccess as
    | ((data: unknown, variables: unknown, context: unknown) => unknown)
    | undefined;
  if (!onSuccess) throw new Error("Missing onSuccess");
  onSuccess(undefined, variables, undefined);
};

const invalidatedKeys = (invalidate: {
  mock: { calls: unknown[][] };
}): (readonly unknown[] | undefined)[] =>
  invalidate.mock.calls.map((call) => {
    const arg = call[0] as { queryKey?: readonly unknown[] } | undefined;
    return arg?.queryKey;
  });

describe("dashboard query and invalidation wiring", () => {
  it("uses the dashboard query key", () => {
    const { probe } = renderProbe();
    expect(probe.dashboardKey).toEqual([dashboardBaseKey]);
  });

  it("refreshes dashboard/Home/Manage after account mutations", () => {
    const { probe, invalidate } = renderProbe();
    runSuccess(probe.createAccount, {});
    runSuccess(probe.updateAccount, { id: "a" });
    runSuccess(probe.deleteAccount, { id: "a" });
    const keys = invalidatedKeys(invalidate);
    expect(keys.filter((key) => key?.[0] === dashboardBaseKey)).toHaveLength(3);
  });

  it("refreshes dashboard/Home/Manage after transaction and reversal mutations", () => {
    const { probe, invalidate } = renderProbe();
    runSuccess(probe.createTransaction, {});
    runSuccess(probe.updateTransaction, { id: "t" });
    runSuccess(probe.deleteTransaction, { id: "t" });
    runSuccess(probe.reverseTransaction, { id: "t" });
    const keys = invalidatedKeys(invalidate);
    expect(keys.filter((key) => key?.[0] === dashboardBaseKey)).toHaveLength(4);
  });
});
