import axios, { type AxiosInstance } from "axios";
import { AccountNotFoundError } from "@/application/ports/account-repository";
import type {
  CreateRequest,
  CreateResponse,
  FindOneResponse,
  FindRequest,
  FindResponse,
  ReversedRequest,
  ReversedResponse,
  ReverseRequest,
  ReverseResponse,
  UpdateRequest,
} from "./dto";
import type { Transaction } from "@/domain/entities";
import {
  type CreatedTransactionSummary,
  type CreateTransactionInput,
  type ReversedTransactionPage,
  type ReversedTransactionQuery,
  type ReversedTransactionSummary,
  type ReverseTransactionInput,
  type TransactionDisplayKind,
  type TransactionPage,
  type TransactionQuery,
  type TransactionRepository,
  TransactionAlreadyReversedError,
  TransactionConflictError,
  TransactionLockedError,
  TransactionNotFoundError,
  TransactionValidationError,
} from "@/application/ports/transaction-repository";
import {
  toReversedTransaction,
  toTransaction,
  transactionTypeToServer,
} from "./mapper";

export class HttpTransactionRepository implements TransactionRepository {
  private httpClient: AxiosInstance;

  constructor(httpClient: AxiosInstance) {
    this.httpClient = httpClient;
  }

  private handle409(error: unknown): never {
    if (axios.isAxiosError(error) && error.response?.data) {
      const { code } = error.response.data as { code?: string };
      if (code === "RESOURCE_LOCKED") {
        throw new TransactionLockedError({ cause: error });
      }
    }
    throw new TransactionConflictError(
      "Cannot complete transaction: conflict occurred",
      { cause: error },
    );
  }

  public async create(
    input: CreateTransactionInput,
  ): Promise<CreatedTransactionSummary> {
    try {
      const response = await this.httpClient.post<CreateResponse>(
        "/transactions",
        {
          description: input.description,
          occurred_at: input.occurredAt,
          postings: input.postings.map((posting) => ({
            account_id: posting.accountId,
            amount: posting.amount,
          })),
        } satisfies CreateRequest,
        {
          headers: {
            "Idempotency-Key": input.idempotencyKey,
          },
        },
      );

      return {
        id: response.data.id,
        description: response.data.description,
        occurredAt: response.data.occurred_at,
        displayAmount: response.data.display_amount,
        displayAccountId: response.data.display_account_id,
        displayKind: response.data.display_kind as TransactionDisplayKind,
        displayAccountCount: response.data.display_account_count,
      };
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        this.handle409(error);
      }
      if (axios.isAxiosError(error) && error.response?.status === 400) {
        const data = error.response.data as {
          message?: string;
          field?: string;
        };
        throw new TransactionValidationError(
          data.message ?? "Invalid transaction",
          data.field,
          { cause: error },
        );
      }

      throw error;
    }
  }

  public async findOne(id: string, occurredAt?: string): Promise<Transaction> {
    try {
      const url = `/transactions/${id}`;
      const response = occurredAt
        ? await this.httpClient.get<FindOneResponse>(url, {
            params: { occurred_at: occurredAt },
          })
        : await this.httpClient.get<FindOneResponse>(url);
      return toTransaction(response.data);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        throw new TransactionNotFoundError(id);
      }
      if (axios.isAxiosError(error) && error.response?.status === 400) {
        const data = (error.response.data ?? {}) as {
          message?: string;
          field?: string;
        };
        throw new TransactionValidationError(
          data.message ?? "Invalid transaction lookup",
          data.field,
          { cause: error },
        );
      }
      throw error;
    }
  }

  public async find(query?: TransactionQuery): Promise<TransactionPage> {
    const requestParams: FindRequest = {};
    if (query?.type) {
      requestParams.type = transactionTypeToServer[query.type];
    }
    if (query?.accountId) {
      requestParams.account_id = query.accountId;
    }
    if (query?.categoryId) {
      requestParams.category_id = query.categoryId;
    }
    if (query?.from) {
      requestParams.from = query.from;
    }
    if (query?.to) {
      requestParams.to = query.to;
    }
    if (query?.cursor) {
      requestParams.cursor = query.cursor;
    }
    const response = await this.httpClient.get<FindResponse>("/transactions", {
      params: requestParams,
    });

    return {
      items: response.data.items.map(toTransaction),
      nextCursor: response.data.next_cursor,
    };
  }

  public async findReversed(
    query?: ReversedTransactionQuery,
  ): Promise<ReversedTransactionPage> {
    const requestParams: ReversedRequest = {};
    if (query?.limit !== undefined) {
      requestParams.limit = query.limit;
    }
    if (query?.cursor) {
      requestParams.cursor = query.cursor;
    }
    try {
      const response = await this.httpClient.get<ReversedResponse>(
        "/transactions/reversed",
        { params: requestParams },
      );
      return {
        items: response.data.items.map(toReversedTransaction),
        nextCursor: response.data.next_cursor,
      };
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 400) {
        const data = (error.response.data ?? {}) as {
          message?: string;
          field?: string;
        };
        throw new TransactionValidationError(
          data.message ?? "Invalid reversed activity request",
          data.field,
          { cause: error },
        );
      }
      throw error;
    }
  }

  public async update(
    id: string,
    amount: string,
    accountId: string,
    categoryId: string,
    description: string,
    occurredAt: Date,
    idempotencyKey: string,
  ): Promise<void> {
    try {
      await this.httpClient.put(
        `/transactions/${id}`,
        {
          amount,
          account_id: accountId,
          category_id: categoryId,
          description,
          occurred_at: occurredAt.toISOString(),
        } satisfies UpdateRequest,
        {
          headers: {
            "Idempotency-Key": idempotencyKey,
          },
        },
      );
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        this.handle409(error);
      }
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        throw new TransactionNotFoundError(id);
      }

      throw error;
    }
  }

  public async delete(id: string): Promise<void> {
    try {
      await this.httpClient.delete(`/transactions/${id}`);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        throw new TransactionNotFoundError(id);
      }

      throw error;
    }
  }

  public async reverse(
    input: ReverseTransactionInput,
  ): Promise<ReversedTransactionSummary> {
    try {
      const response = await this.httpClient.post<ReverseResponse>(
        `/transactions/${input.id}/reversal`,
        { occurred_at: input.occurredAt } satisfies ReverseRequest,
        { params: { occurred_at: input.originalOccurredAt } },
      );
      return { id: response.data.id };
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        const data = (error.response.data ?? {}) as { message?: string };
        if ((data.message ?? "").toLowerCase().includes("account")) {
          throw new AccountNotFoundError(input.id, { cause: error });
        }
        throw new TransactionNotFoundError(input.id);
      }
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        const { code } = (error.response.data ?? {}) as { code?: string };
        if (code === "RESOURCE_LOCKED") {
          throw new TransactionLockedError({ cause: error });
        }
        throw new TransactionAlreadyReversedError({ cause: error });
      }
      if (axios.isAxiosError(error) && error.response?.status === 400) {
        const data = (error.response.data ?? {}) as {
          message?: string;
          field?: string;
        };
        throw new TransactionValidationError(
          data.message ?? "Invalid reversal",
          data.field,
          { cause: error },
        );
      }

      throw error;
    }
  }
}
