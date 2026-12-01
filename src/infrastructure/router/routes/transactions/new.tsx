import {
  TransactionLockedError,
  TransactionRepositoryError,
} from "@/application/ports/transaction-repository";
import { TransactionType } from "@/domain/value-objects";
import {
  AccountSelect,
  CategorySelect,
  NewAccountModal,
  NewCategoryModal,
} from "@/infrastructure/components";
import { AsyncBoundary } from "@/infrastructure/components/ui/async-boundary";
import { getFieldError } from "@/infrastructure/forms";
import { useTransactionActions } from "@/infrastructure/hooks";
import {
  Button,
  Calendar,
  DateField,
  DatePicker,
  Form,
  InputGroup,
  Label,
  NumberField,
  TextField,
  TimeField,
  toast,
  ToggleButton,
  useOverlayState,
} from "@heroui/react";
import { CalendarDateTime, Time } from "@internationalized/date";
import { createFormHook, createFormHookContexts } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import isEqual from "lodash/isEqual";
import { ArrowLeft, CalendarDays, Pilcrow } from "lucide-react";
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

const nowAsCalendarDateTime = () => {
  const now = new Date();
  return new CalendarDateTime(
    now.getFullYear(),
    now.getMonth() + 1,
    now.getDate(),
    now.getHours(),
    now.getMinutes(),
  );
};

const { useAppForm } = createFormHook({
  fieldComponents: {
    TextField,
    CategorySelect,
    AccountSelect,
    ToggleButton,
    NumberField,
    DatePicker,
  },
  formComponents: {
    Button,
  },
  fieldContext,
  formContext,
});

// eslint-disable-next-line react-refresh/only-export-components
function RouteComponent() {
  const [isCategorySelectOpen, setIsCategorySelectOpen] = useState(false);
  const [isAccountSelectOpen, setIsAccountSelectOpen] = useState(false);
  const createCategoryModalState = useOverlayState();
  const createAccountModalState = useOverlayState();
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);
  const { createTransaction } = useTransactionActions();
  const createTransactionMutation = useMutation(createTransaction());
  const [failedMutationSnapshot, setFailedMutationSnapshot] =
    useState<Record<string, unknown>>();

  const form = useAppForm({
    defaultValues: {
      amount: 0,
      transactionType: TransactionType.Expense as TransactionType,
      description: "",
      occurredAt: nowAsCalendarDateTime(),
      categoryId: "",
      accountId: "",
    },
    validators: {
      onChange: z.object({
        amount: z.number().min(0),
        transactionType: z.enum(TransactionType),
        description: z.string().nonempty().max(60),
        occurredAt: z.instanceof(CalendarDateTime),
        categoryId: z.string().nonempty(),
        accountId: z.string().nonempty(),
      }),
    },
    onSubmit: async ({ value }) => {
      if (failedMutationSnapshot && !isEqual(value, failedMutationSnapshot)) {
        setIdempotencyKey(null);
      }

      const key = idempotencyKey ?? crypto.randomUUID();
      setIdempotencyKey(key);

      try {
        await createTransactionMutation.mutateAsync({
          amount: String(value.amount),
          accountId: value.accountId,
          categoryId: value.categoryId,
          description: value.description,
          occurredAt: new Date(
            value.occurredAt.year,
            value.occurredAt.month - 1,
            value.occurredAt.day,
            value.occurredAt.hour,
            value.occurredAt.minute,
          ),
          idempotencyKey: key,
        });

        setIdempotencyKey(null);
        form.resetField("amount");
        form.resetField("description");
        toast("Transaction saved", { variant: "success" });
      } catch (error) {
        setFailedMutationSnapshot(value);
        if (error instanceof TransactionLockedError) {
          toast("Operation in progress, please try again", {
            variant: "warning",
          });
        } else if (error instanceof TransactionRepositoryError) {
          toast(`An unexpected error has occured: ${error.message}`, {
            variant: "danger",
          });
        } else {
          toast("An unexpected error has occured", {
            variant: "danger",
          });
        }
      }
    },
  });

  return (
    <>
      <Form
        className="mx-auto h-full w-full max-w-xl"
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit(e);
        }}
      >
        <div className="flex w-full items-center justify-between">
          <Link
            to="/dashboard"
            className="button button--icon button--secondary"
          >
            <ArrowLeft className="" />
          </Link>
          <form.AppField name="transactionType">
            {(field) => (
              <field.ToggleButton
                id={field.name}
                onClick={(e) => {
                  e.preventDefault();
                  const next =
                    field.state.value == TransactionType.Income
                      ? TransactionType.Expense
                      : TransactionType.Income;
                  field.handleChange(next);
                  field.form.resetField("categoryId");
                }}
                className="data-[selected=true]:text-foreground button--secondary text-sm font-semibold uppercase"
              >
                {field.state.value}
              </field.ToggleButton>
            )}
          </form.AppField>
        </div>
        <div className="w-full space-y-3">
          <div className="space-y-1 rounded-3xl p-5 text-center">
            <form.Subscribe selector={(state) => state.values.transactionType}>
              {(transactionType) => (
                <p className="text-muted text-sm">
                  {transactionType === TransactionType.Income
                    ? "How much did you receive?"
                    : "How much did you spend?"}
                </p>
              )}
            </form.Subscribe>
            <form.AppField name="amount">
              {(field) => {
                const { isInvalid } = getFieldError(field);
                return (
                  <field.NumberField
                    minValue={0}
                    maxValue={1000000}
                    variant="secondary"
                    isInvalid={isInvalid}
                    className="font-heading selection:bg-default m-0 p-0 font-semibold selection:text-inherit"
                    fullWidth
                    formatOptions={{
                      currency: "PHP",
                      currencySign: "standard",
                      style: "currency",
                    }}
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(value) => field.handleChange(value)}
                    onFocus={(e) => {
                      const input = e.currentTarget as HTMLInputElement;
                      input.select();
                    }}
                  >
                    <NumberField.Input className="m-0 p-0 text-center text-4xl" />
                  </field.NumberField>
                );
              }}
            </form.AppField>
          </div>

          <form.AppField name="description">
            {(field) => {
              const { isInvalid } = getFieldError(field);
              return (
                <field.TextField
                  isInvalid={isInvalid}
                  variant="secondary"
                  fullWidth
                >
                  <InputGroup className="">
                    <InputGroup.Prefix className="">
                      <Pilcrow className="h-[1.2em] w-[1.2em]" />
                    </InputGroup.Prefix>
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
              );
            }}
          </form.AppField>

          <form.AppField name="occurredAt">
            {(field) => {
              const { isInvalid } = getFieldError(field);
              return (
                <field.DatePicker
                  className="w-full"
                  isInvalid={isInvalid}
                  granularity="minute"
                  onChange={(value) =>
                    field.handleChange(value as CalendarDateTime)
                  }
                  id={field.name}
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                >
                  {(values) => (
                    <>
                      <div className="relative w-full">
                        <DateField.Group
                          className="px-3"
                          variant="secondary"
                          fullWidth
                        >
                          <div className=" ">
                            <CalendarDays className="text-muted h-[1.2em] w-[1.2em]" />
                          </div>

                          <DateField.Input>
                            {(segment) => (
                              <DateField.Segment segment={segment} />
                            )}
                          </DateField.Input>
                        </DateField.Group>
                        <DatePicker.Trigger className="absolute inset-0 h-full w-full cursor-pointer"></DatePicker.Trigger>
                      </div>
                      <DatePicker.Popover className="flex flex-col gap-3">
                        <Calendar aria-label="Event date">
                          <Calendar.Header>
                            <Calendar.YearPickerTrigger>
                              <Calendar.YearPickerTriggerHeading />
                              <Calendar.YearPickerTriggerIndicator />
                            </Calendar.YearPickerTrigger>
                            <Calendar.NavButton slot="previous" />
                            <Calendar.NavButton slot="next" />
                          </Calendar.Header>
                          <Calendar.Grid>
                            <Calendar.GridHeader>
                              {(day) => (
                                <Calendar.HeaderCell>{day}</Calendar.HeaderCell>
                              )}
                            </Calendar.GridHeader>
                            <Calendar.GridBody>
                              {(date) => <Calendar.Cell date={date} />}
                            </Calendar.GridBody>
                          </Calendar.Grid>
                          <Calendar.YearPickerGrid>
                            <Calendar.YearPickerGridBody>
                              {({ year }) => (
                                <Calendar.YearPickerCell year={year} />
                              )}
                            </Calendar.YearPickerGridBody>
                          </Calendar.YearPickerGrid>
                        </Calendar>
                        <div className="flex items-center justify-between">
                          <Label>Time</Label>
                          <TimeField
                            hourCycle={24}
                            hideTimeZone={true}
                            shouldForceLeadingZeros={true}
                            granularity={"minute"}
                            value={values.state.timeValue ?? new Time(0, 0)}
                            onChange={(time) => {
                              if (time) values.state.setTimeValue(time);
                            }}
                          >
                            <TimeField.Group variant="secondary">
                              <TimeField.Input>
                                {(segment) => (
                                  <TimeField.Segment segment={segment} />
                                )}
                              </TimeField.Input>
                            </TimeField.Group>
                          </TimeField>
                        </div>
                      </DatePicker.Popover>
                    </>
                  )}
                </field.DatePicker>
              );
            }}
          </form.AppField>

          <form.AppField name="categoryId">
            {(field) => {
              const { isInvalid } = getFieldError(field);
              return (
                <AsyncBoundary classNames={{ base: "h-9", icon: "size-6" }}>
                  <form.Subscribe
                    selector={(state) => state.values.transactionType}
                  >
                    {(transactionType) => (
                      <field.CategorySelect
                        isInvalid={isInvalid}
                        variant="secondary"
                        placeholder="Choose a category"
                        fullWidth
                        id={field.name}
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(value) =>
                          field.handleChange(value as string)
                        }
                        isOpen={isCategorySelectOpen}
                        onOpenChange={setIsCategorySelectOpen}
                        transactionType={transactionType}
                        onCreateCategory={() => {
                          setIsCategorySelectOpen(false);
                          createCategoryModalState.open();
                        }}
                      />
                    )}
                  </form.Subscribe>
                </AsyncBoundary>
              );
            }}
          </form.AppField>

          <form.AppField name="accountId">
            {(field) => {
              const { isInvalid } = getFieldError(field);
              return (
                <AsyncBoundary classNames={{ base: "h-9", icon: "size-6" }}>
                  <field.AccountSelect
                    isInvalid={isInvalid}
                    variant="secondary"
                    placeholder="Choose an account"
                    fullWidth
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(value) => field.handleChange(value as string)}
                    isOpen={isAccountSelectOpen}
                    onOpenChange={setIsAccountSelectOpen}
                    onCreateAccount={() => {
                      setIsAccountSelectOpen(false);
                      createAccountModalState.open();
                    }}
                  />
                </AsyncBoundary>
              );
            }}
          </form.AppField>

          <form.AppForm>
            <form.Button
              type="submit"
              className="w-full"
              isDisabled={createTransactionMutation.isPending}
            >
              Save transaction
            </form.Button>
          </form.AppForm>
        </div>
      </Form>

      <form.Subscribe selector={(state) => state.values.transactionType}>
        {(transactionType) => (
          <NewCategoryModal
            isOpen={createCategoryModalState.isOpen}
            onOpenChange={createCategoryModalState.setOpen}
            defaultValues={{ transactionType: transactionType }}
            onCreate={(id) => form.setFieldValue("categoryId", id)}
          />
        )}
      </form.Subscribe>

      <NewAccountModal
        isOpen={createAccountModalState.isOpen}
        onOpenChange={createAccountModalState.setOpen}
        onCreate={(id) => form.setFieldValue("accountId", id)}
      />
    </>
  );
}
