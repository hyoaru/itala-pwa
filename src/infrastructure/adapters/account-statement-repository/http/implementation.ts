import axios, { type AxiosInstance } from "axios";
import {
  AccountNotFoundError,
  AccountValidationError,
} from "@/application/ports/account-repository";
import type {
  AccountStatementPage,
  AccountStatementQuery,
  AccountStatementRepository,
} from "@/application/ports/account-statement-repository";
import type {
  StatementEntriesRequestDTO,
  StatementEntriesResponseDTO,
} from "./dto";
import { toAccountStatementEntry } from "./mapper";

export class HttpAccountStatementRepository implements AccountStatementRepository {
  private httpClient: AxiosInstance;

  constructor(httpClient: AxiosInstance) {
    this.httpClient = httpClient;
  }

  public async findEntries(
    accountId: string,
    query?: AccountStatementQuery,
  ): Promise<AccountStatementPage> {
    const params: StatementEntriesRequestDTO = {};
    if (query?.limit !== undefined) {
      params.limit = query.limit;
    }
    if (query?.cursor) {
      params.cursor = query.cursor;
    }

    try {
      const response = await this.httpClient.get<StatementEntriesResponseDTO>(
        `/accounts/${accountId}/entries`,
        { params },
      );
      return {
        items: response.data.items.map(toAccountStatementEntry),
        nextCursor: response.data.next_cursor,
      };
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        throw new AccountNotFoundError(accountId, { cause: error });
      }
      if (axios.isAxiosError(error) && error.response?.status === 400) {
        const data = (error.response.data ?? {}) as {
          message?: string;
        };
        throw new AccountValidationError(
          data.message ?? "Invalid account statement request",
          { cause: error },
        );
      }
      throw error;
    }
  }
}
