import {
  TransactionValidationError,
  TransactionLockedError,
  TransactionRepositoryError,
} from "@/application/ports/transaction-repository";
import { AccountSelect, NewAccountModal } from "@/infrastructure/components";
import { AsyncBoundary } from "@/infrastructure/components/ui/async-boundary";
import { getFieldError } from "@/infrastructure/forms";
import { toMinor, toPlain } from "@/infrastructure/forms/money";
import { useTransactionActions } from "@/infrastructure/hooks";
import {
  Button,
  Form,
  InputGroup,
  TextField,
  toast,
  useOverlayState,
} from "@heroui/react";
import { createFormHook, createFormHookContexts } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import isEqual from "lodash/isEqual";
import { ArrowLeft, ArrowLeftRight } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

export const Route = createFileRoute("/transactions/new")({
  beforeLoad: ({ context }) => {
    if (!context.authenticationSession.isAuthenticated) {
      throw redirect({ to: "/sign-in" });
    }
  },
  component: RouteComponent,
});

const { fieldContext, formContext } = createFormHookContexts();

const amountSchema = z
  .string()
  .regex(/^\d+(\.\d{1,2})?$/, "Enter an amount like 250 or 250.00")
  .refine((value) => parseFloat(value) > 0, "Amount must be over ₱0.00");

const todayLocal = (): string => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

const toSchema = z.object({
  accountId: z.string().min(1, "Choose an account"),
  amount: amountSchema,
});

const formSchema = z
  .object({
    description: z.string().nonempty("Add a short description").max(60),
    occurredAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date"),
    fromAccountId: z.string().min(1, "Choose where the money comes from"),
    toLegs: z.array(toSchema).min(1).max(31),
  })
  .superRefine((value, context) => {
    if (value.toLegs.some((leg) => leg.accountId === value.fromAccountId)) {
      context.addIssue({
        code: "custom",
        path: ["fromAccountId"],
        message: "Money can't go to the same account it came from",
      });
    }
  });

const { useAppForm } = createFormHook({
  fieldComponents: {
    TextField,
    AccountSelect,
  },
  formComponents: {
    Button,
  },
  fieldContext,
  formContext,
});

type FormValues = z.infer<typeof formSchema>;

const emptyTo = () => ({ accountId: "", amount: "" });

// eslint-disable-next-line react-refresh/only-export-components
function RouteComponent() {
  const [fromSelectOpen, setFromSelectOpen] = useState(false);
  const [toSelectOpen, setToSelectOpen] = useState<Record<number, boolean>>({});
  const [pendingTarget, setPendingTarget] = useState<
    { section: "from" } | { section: "to"; index: number }
  >({ section: "from" });
  const createAccountModalState = useOverlayState();
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);
  const { createTransaction } = useTransactionActions();
  const createTransactionMutation = useMutation(createTransaction());
  const [failedMutationSnapshot, setFailedMutationSnapshot] =
    useState<Record<string, unknown>>();

  const form = useAppForm({
    defaultValues: {
      description: "",
      occurredAt: todayLocal(),
      fromAccountId: "",
      toLegs: [emptyTo()],
    } as FormValues,
    validators: { onChange: formSchema },
    onSubmit: async ({ value }) => {
      if (failedMutationSnapshot && !isEqual(value, failedMutationSnapshot)) {
        setIdempotencyKey(null);
      }

      const key = idempotencyKey ?? crypto.randomUUID();
      setIdempotencyKey(key);

      try {
        const total = value.toLegs.reduce(
          (sum, leg) => sum + toMinor(leg.amount),
          0n,
        );
        await createTransactionMutation.mutateAsync({
          description: value.description,
          occurredAt: value.occurredAt,
          postings: [
            { accountId: value.fromAccountId, amount: `-${toPlain(total)}` },
            ...value.toLegs.map((leg) => ({
              accountId: leg.accountId,
              amount: leg.amount,
            })),
          ],
          idempotencyKey: key,
        });

        setIdempotencyKey(null);
        form.reset();
        toast("Transaction saved", { variant: "success" });
      } catch (error) {
        setFailedMutationSnapshot(value);
        if (error instanceof TransactionLockedError) {
          toast("Operation in progress, please try again", {
            variant: "warning",
          });
        } else if (error instanceof TransactionValidationError) {
          toast(error.message, { variant: "danger" });
        } else if (error instanceof TransactionRepositoryError) {
          toast(`An unexpected error has occured: ${error.message}`, {
            variant: "danger",
          });
        } else {
          toast("An unexpected error has occured", { variant: "danger" });
        }
      }
    },
  });

  return (
    <>
      <Form
        className="mx-auto flex h-full w-full max-w-xl flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit(e);
        }}
      >
        <div className="flex w-full shrink-0 items-center justify-between pb-2">
          <Link
            to="/dashboard"
            className="button button--icon button--secondary"
            aria-label="Back to dashboard"
          >
            <ArrowLeft className="" />
          </Link>
          <p className="text-sm font-semibold">Record transaction</p>
          <span className="w-10" />
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto py-3">
          <form.AppField name="description">
            {(field) => {
              const { isInvalid, errorMessage } = getFieldError(field);
              return (
                <div>
                  <label
                    htmlFor={field.name}
                    className="mb-1 block text-xs font-medium"
                  >
                    Description
                  </label>
                  <field.TextField
                    isInvalid={isInvalid}
                    variant="secondary"
                    fullWidth
                  >
                    <InputGroup>
                      <InputGroup.Input
                        placeholder="What is this transaction for?"
                        id={field.name}
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                    </InputGroup>
                  </field.TextField>
                  {errorMessage && (
                    <p className="text-danger mt-1 text-xs">{errorMessage}</p>
                  )}
                </div>
              );
            }}
          </form.AppField>

          <form.AppField name="occurredAt">
            {(field) => {
              const { isInvalid, errorMessage } = getFieldError(field);
              return (
                <div>
                  <label
                    htmlFor={field.name}
                    className="mb-1 block text-xs font-medium"
                  >
                    Date
                  </label>
                  <input
                    type="date"
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    className="border-default bg-secondary min-h-[44px] w-full rounded-xl border px-3 text-sm"
                  />
                  {errorMessage && (
                    <p className="text-danger mt-1 text-xs">{errorMessage}</p>
                  )}
                </div>
              );
            }}
          </form.AppField>

          <div className="border-default rounded-2xl border p-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold tracking-wide">
                Money out of
              </p>
              <form.Subscribe
                selector={(state) => ({
                  from: state.values.fromAccountId as string,
                  toLegs: state.values.toLegs as FormValues["toLegs"],
                })}
              >
                {({ from, toLegs }) => (
                  <button
                    type="button"
                    aria-label="Swap direction"
                    disabled={
                      !from || toLegs.length !== 1 || !toLegs[0]?.accountId
                    }
                    onClick={() => {
                      const toId = toLegs[0]?.accountId ?? "";
                      const toAmount = toLegs[0]?.amount ?? "";
                      form.setFieldValue("fromAccountId", toId);
                      form.setFieldValue("toLegs", [
                        { accountId: from, amount: toAmount },
                      ]);
                    }}
                    className="text-muted flex min-h-[44px] items-center gap-1 px-2 text-xs font-semibold disabled:opacity-30"
                  >
                    <ArrowLeftRight className="size-4" />
                    Swap
                  </button>
                )}
              </form.Subscribe>
            </div>
            <form.AppField name="fromAccountId">
              {(field) => {
                const { isInvalid, errorMessage } = getFieldError(field);
                return (
                  <div className="mt-1">
                    <AsyncBoundary>
                      <AccountSelect
                        id={field.name}
                        aria-label="Money out of account"
                        isInvalid={isInvalid}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(value) =>
                          field.handleChange(value as string)
                        }
                        isOpen={fromSelectOpen}
                        onOpenChange={setFromSelectOpen}
                        onCreateAccount={() => {
                          setFromSelectOpen(false);
                          setPendingTarget({ section: "from" });
                          createAccountModalState.open();
                        }}
                      />
                    </AsyncBoundary>
                    {errorMessage && (
                      <p className="text-danger mt-1 text-xs">{errorMessage}</p>
                    )}
                  </div>
                );
              }}
            </form.AppField>

            <form.Field name="toLegs" mode="array">
              {(toField) => (
                <div className="mt-3">
                  <p className="mb-1 text-xs font-semibold tracking-wide">
                    Money into
                  </p>
                  {toField.state.value.map((_, index) => (
                    <div
                      key={index}
                      className="bg-default/60 mb-2 rounded-2xl p-3"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-muted text-xs">
                          {toField.state.value.length > 1
                            ? `Split ${index + 1}`
                            : "Destination"}
                        </p>
                        {toField.state.value.length > 1 && (
                          <button
                            type="button"
                            onClick={() => toField.removeValue(index)}
                            className="text-muted min-h-[44px] px-2 text-xs"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <form.Field name={`toLegs[${index}].accountId`}>
                        {(accountField) => {
                          const { isInvalid, errorMessage } =
                            getFieldError(accountField);
                          return (
                            <div className="mt-1">
                              <AsyncBoundary>
                                <AccountSelect
                                  id={accountField.name}
                                  aria-label={`Destination ${index + 1} account`}
                                  isInvalid={isInvalid}
                                  value={accountField.state.value}
                                  onBlur={accountField.handleBlur}
                                  onChange={(value) =>
                                    accountField.handleChange(value as string)
                                  }
                                  isOpen={!!toSelectOpen[index]}
                                  onOpenChange={(open) => {
                                    setToSelectOpen((prev) => ({
                                      ...prev,
                                      [index]: open,
                                    }));
                                  }}
                                  onCreateAccount={() => {
                                    setToSelectOpen((prev) => ({
                                      ...prev,
                                      [index]: false,
                                    }));
                                    setPendingTarget({ section: "to", index });
                                    createAccountModalState.open();
                                  }}
                                />
                              </AsyncBoundary>
                              {errorMessage && (
                                <p className="text-danger mt-1 text-xs">
                                  {errorMessage}
                                </p>
                              )}
                            </div>
                          );
                        }}
                      </form.Field>
                      <form.Field name={`toLegs[${index}].amount`}>
                        {(amountField) => {
                          const { isInvalid, errorMessage } =
                            getFieldError(amountField);
                          return (
                            <div className="mt-2">
                              <TextField
                                isInvalid={isInvalid}
                                variant="secondary"
                                fullWidth
                              >
                                <InputGroup>
                                  <InputGroup.Prefix className="">
                                    ₱
                                  </InputGroup.Prefix>
                                  <InputGroup.Input
                                    placeholder="0.00"
                                    inputMode="decimal"
                                    aria-label={`Destination ${index + 1} amount`}
                                    id={amountField.name}
                                    name={amountField.name}
                                    value={amountField.state.value}
                                    onBlur={amountField.handleBlur}
                                    onChange={(e) =>
                                      amountField.handleChange(e.target.value)
                                    }
                                  />
                                </InputGroup>
                              </TextField>
                              {errorMessage && (
                                <p className="text-danger mt-1 text-xs">
                                  {errorMessage}
                                </p>
                              )}
                            </div>
                          );
                        }}
                      </form.Field>
                    </div>
                  ))}
                  {toField.state.value.length < 31 && (
                    <button
                      type="button"
                      onClick={() => toField.pushValue(emptyTo())}
                      className="text-muted min-h-[44px] w-full text-center text-sm font-semibold"
                    >
                      + split with another account
                    </button>
                  )}
                </div>
              )}
            </form.Field>
          </div>
        </div>

        <div className="bg-background sticky bottom-0 shrink-0 pt-2">
          <form.AppForm>
            <form.Button
              type="submit"
              className="mt-2 min-h-[44px] w-full"
              isDisabled={createTransactionMutation.isPending}
            >
              Save transaction
            </form.Button>
          </form.AppForm>
          <p className="text-muted mt-1 text-center text-xs">
            Safe to retry — tapping Save twice won’t duplicate this.
          </p>
        </div>
      </Form>

      <NewAccountModal
        isOpen={createAccountModalState.isOpen}
        onOpenChange={createAccountModalState.setOpen}
        onCreate={(id) => {
          if (pendingTarget.section === "from") {
            form.setFieldValue("fromAccountId", id);
          } else {
            form.setFieldValue(`toLegs[${pendingTarget.index}].accountId`, id);
          }
        }}
      />
    </>
  );
}
