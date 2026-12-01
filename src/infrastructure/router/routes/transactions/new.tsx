import {
  TransactionValidationError,
  TransactionLockedError,
  TransactionRepositoryError,
} from "@/application/ports/transaction-repository";
import { AccountSelect, NewAccountModal } from "@/infrastructure/components";
import { AsyncBoundary } from "@/infrastructure/components/ui/async-boundary";
import { getFieldError } from "@/infrastructure/forms";
import {
  formatMinor,
  signedMinor,
  toMinor,
} from "@/infrastructure/forms/money";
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
import { ArrowLeft } from "lucide-react";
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

const postingSchema = z.object({
  accountId: z.string().min(1, "Choose an account"),
  direction: z.enum(["out", "in"]),
  amount: amountSchema,
});

const formSchema = z.object({
  description: z.string().nonempty("Add a short description").max(60),
  occurredAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date"),
  postings: z.array(postingSchema).min(2).max(32),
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

const emptyLeg = (direction: "out" | "in") => ({
  accountId: "",
  direction,
  amount: "",
});

// eslint-disable-next-line react-refresh/only-export-components
function RouteComponent() {
  const [accountSelectOpen, setAccountSelectOpen] = useState<
    Record<number, boolean>
  >({});
  const [pendingLegIndex, setPendingLegIndex] = useState(0);
  const [lastEditedLeg, setLastEditedLeg] = useState(0);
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
      postings: [emptyLeg("out"), emptyLeg("in")],
    } as FormValues,
    validators: { onChange: formSchema },
    onSubmit: async ({ value }) => {
      if (failedMutationSnapshot && !isEqual(value, failedMutationSnapshot)) {
        setIdempotencyKey(null);
      }

      const key = idempotencyKey ?? crypto.randomUUID();
      setIdempotencyKey(key);

      try {
        await createTransactionMutation.mutateAsync({
          description: value.description,
          occurredAt: value.occurredAt,
          postings: value.postings.map((leg) => ({
            accountId: leg.accountId,
            amount: leg.direction === "out" ? `-${leg.amount}` : leg.amount,
          })),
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
                    className="border-default bg-secondary field-sizing-content min-h-[44px] w-full rounded-lg border px-3 text-sm"
                  />
                  {errorMessage && (
                    <p className="text-danger mt-1 text-xs">{errorMessage}</p>
                  )}
                </div>
              );
            }}
          </form.AppField>

          <form.Field name="postings" mode="array">
            {(legsField) => (
              <div>
                <p className="mb-1 text-xs font-medium">
                  Split it up — money out must equal money in
                </p>
                {legsField.state.value.map((_, index) => (
                  <div
                    key={index}
                    className="border-default mb-2 rounded-2xl border p-3"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold tracking-wide">
                        Part {index + 1}
                      </p>
                      {legsField.state.value.length > 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            legsField.removeValue(index);
                            setLastEditedLeg(0);
                          }}
                          className="text-muted min-h-[44px] px-2 text-xs"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <form.Field name={`postings[${index}].accountId`}>
                      {(accountField) => {
                        const { isInvalid, errorMessage } =
                          getFieldError(accountField);
                        return (
                          <div className="mt-2">
                            <label
                              htmlFor={accountField.name}
                              className="mb-1 block text-xs"
                            >
                              Account
                            </label>
                            <AsyncBoundary>
                              <AccountSelect
                                id={accountField.name}
                                isInvalid={isInvalid}
                                value={accountField.state.value}
                                onBlur={accountField.handleBlur}
                                onChange={(value) => {
                                  accountField.handleChange(value as string);
                                  setLastEditedLeg(index);
                                }}
                                isOpen={!!accountSelectOpen[index]}
                                onOpenChange={(open) => {
                                  setAccountSelectOpen((prev) => ({
                                    ...prev,
                                    [index]: open,
                                  }));
                                }}
                                onCreateAccount={() => {
                                  setAccountSelectOpen((prev) => ({
                                    ...prev,
                                    [index]: false,
                                  }));
                                  setPendingLegIndex(index);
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

                    <form.Field name={`postings[${index}].direction`}>
                      {(directionField) => (
                        <div className="mt-2">
                          <span
                            id={`${directionField.name}-label`}
                            className="mb-1 block text-xs"
                          >
                            Direction
                          </span>
                          <div
                            role="group"
                            aria-labelledby={`${directionField.name}-label`}
                            className="bg-default flex gap-1 rounded-xl p-1"
                          >
                            {(
                              [
                                ["out", "Money out"],
                                ["in", "Money in"],
                              ] as const
                            ).map(([value, label]) => (
                              <button
                                key={value}
                                type="button"
                                aria-pressed={
                                  directionField.state.value === value
                                }
                                onClick={() => {
                                  directionField.handleChange(value);
                                  setLastEditedLeg(index);
                                }}
                                className={`min-h-[44px] flex-1 rounded-lg text-xs font-semibold ${
                                  directionField.state.value === value
                                    ? "bg-background text-foreground shadow-sm"
                                    : "text-muted"
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </form.Field>

                    <form.Field name={`postings[${index}].amount`}>
                      {(amountField) => {
                        const { isInvalid, errorMessage } =
                          getFieldError(amountField);
                        return (
                          <div className="mt-2">
                            <label
                              htmlFor={amountField.name}
                              className="mb-1 block text-xs"
                            >
                              Amount (always positive)
                            </label>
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
                                  id={amountField.name}
                                  name={amountField.name}
                                  value={amountField.state.value}
                                  onBlur={amountField.handleBlur}
                                  onChange={(e) => {
                                    amountField.handleChange(e.target.value);
                                    setLastEditedLeg(index);
                                  }}
                                />
                              </InputGroup>
                            </TextField>
                            {errorMessage ? (
                              <p className="text-danger mt-1 text-xs">
                                {errorMessage}
                              </p>
                            ) : (
                              <form.Subscribe
                                selector={(state) =>
                                  state.values
                                    .postings as FormValues["postings"]
                                }
                              >
                                {(postings) => {
                                  try {
                                    const total = postings.reduce(
                                      (sum, leg) =>
                                        sum +
                                        signedMinor(
                                          leg.direction,
                                          leg.amount || "0",
                                        ),
                                      0n,
                                    );
                                    if (
                                      postings.some(
                                        (leg) =>
                                          !leg.amount ||
                                          toMinor(leg.amount) === 0n,
                                      )
                                    )
                                      return null;
                                    if (total === 0n) return null;
                                    if (index !== lastEditedLeg) return null;
                                    return (
                                      <p className="text-danger mt-1 text-xs">
                                        Adjust this part by {formatMinor(total)}{" "}
                                        to balance
                                      </p>
                                    );
                                  } catch {
                                    return null;
                                  }
                                }}
                              </form.Subscribe>
                            )}
                          </div>
                        );
                      }}
                    </form.Field>
                  </div>
                ))}

                {legsField.state.value.length < 32 && (
                  <button
                    type="button"
                    onClick={() =>
                      legsField.pushValue(
                        emptyLeg(
                          legsField.state.value.length === 0 ? "out" : "in",
                        ),
                      )
                    }
                    className="text-muted min-h-[44px] w-full text-center text-sm font-semibold"
                  >
                    + add another account
                  </button>
                )}
              </div>
            )}
          </form.Field>
        </div>

        <div className="bg-background sticky bottom-0 shrink-0 pt-2">
          <form.Subscribe
            selector={(state) => ({
              postings: state.values.postings as FormValues["postings"],
              isValid: state.isValid,
            })}
          >
            {({ postings, isValid }) => {
              let total = 0n;
              let hasBlank = false;
              try {
                for (const leg of postings) {
                  if (!leg.amount || toMinor(leg.amount) === 0n) {
                    hasBlank = true;
                    break;
                  }
                  total += signedMinor(leg.direction, leg.amount);
                }
              } catch {
                hasBlank = true;
              }
              const ready = isValid && !hasBlank && total === 0n;
              return (
                <>
                  <p
                    role="status"
                    className={`rounded-xl px-3 py-2 text-center text-xs font-semibold ${
                      ready
                        ? "text-foreground bg-[#f2f9c8]"
                        : "border-default text-muted border border-dashed bg-transparent"
                    }`}
                  >
                    {hasBlank
                      ? "Each part needs an amount over ₱0.00"
                      : ready
                        ? `Sums to ₱0.00 — ready (${postings.length} parts)`
                        : `Sums to ${formatMinor(total)} — off by ${formatMinor(total)}`}
                  </p>
                  <form.AppForm>
                    <form.Button
                      type="submit"
                      className="mt-2 min-h-[44px] w-full"
                      isDisabled={!ready || createTransactionMutation.isPending}
                    >
                      Save transaction
                    </form.Button>
                  </form.AppForm>
                </>
              );
            }}
          </form.Subscribe>
          <p className="text-muted mt-1 text-center text-xs">
            Safe to retry — tapping Save twice won’t duplicate this.
          </p>
        </div>
      </Form>

      <NewAccountModal
        isOpen={createAccountModalState.isOpen}
        onOpenChange={createAccountModalState.setOpen}
        onCreate={(id) =>
          form.setFieldValue(`postings[${pendingLegIndex}].accountId`, id)
        }
      />
    </>
  );
}
