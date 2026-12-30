import axios, { type AxiosInstance } from "axios";
import type {
  CreateRequest,
  CreateResponse,
  FindOneResponse,
  FindRequest,
  FindResponse,
  UpdateRequest,
} from "./dto";
import type { Account } from "@/domain/entities";
import {
  type AccountPage,
  type AccountQuery,
  type AccountRepository,
  type CreateAccountInput,
  type UpdateAccountInput,
  AccountAlreadyExistsError,
  AccountNotFoundError,
  AccountValidationError,
} from "@/application/ports/account-repository";
import { toAccount } from "./mapper";

export class HttpAccountRepository implements AccountRepository {
  private httpClient: AxiosInstance;

  constructor(httpClient: AxiosInstance) {
    this.httpClient = httpClient;
  }

  public async create(input: CreateAccountInput): Promise<string> {
    const request: CreateRequest = {
      name: input.name,
      type: input.type,
    };
    if (input.icon) {
      request.icon = input.icon;
    }

    try {
      const response = await this.httpClient.post<CreateResponse>(
        "/accounts",
        request,
      );

      return response.data.id;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 400) {
        throw new AccountValidationError(
          "Check the account details and try again.",
          { cause: error },
        );
      }
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        throw new AccountAlreadyExistsError(input.name, { cause: error });
      }

      throw error;
    }
  }

  public async findOne(id: string): Promise<Account> {
    try {
      const response = await this.httpClient.get<FindOneResponse>(
        `/accounts/${id}`,
      );
      return toAccount(response.data);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        throw new AccountNotFoundError(id, { cause: error });
      }
      throw error;
    }
  }

  public async find(query?: AccountQuery): Promise<AccountPage> {
    const requestParams: FindRequest = {};
    if (query?.name) {
      requestParams.name = query.name;
    }
    if (query?.cursor) {
      requestParams.cursor = query.cursor;
    }
    const response = await this.httpClient.get<FindResponse>(`/accounts`, {
      params: requestParams,
    });

    return {
      items: response.data.items.map(toAccount),
      nextCursor: response.data.next_cursor,
    };
  }

  public async update(id: string, input: UpdateAccountInput): Promise<void> {
    const request: UpdateRequest = {};
    if (input.name !== undefined) {
      request.name = input.name;
    }
    if (input.icon !== undefined) {
      request.icon = input.icon;
    }

    try {
      await this.httpClient.patch<unknown>(`/accounts/${id}`, request);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 400) {
        throw new AccountValidationError(
          "Check the account details and try again.",
          { cause: error },
        );
      }
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        throw new AccountAlreadyExistsError(input.name ?? "", {
          cause: error,
        });
      }
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        throw new AccountNotFoundError(id, { cause: error });
      }

      throw error;
    }
  }

  public async delete(id: string): Promise<void> {
    try {
      await this.httpClient.delete(`/accounts/${id}`);
    } catch (error) {
      if (
        axios.isAxiosError(error) &&
        (error.response?.status === 404 || error.response?.status === 409)
      ) {
        throw new AccountNotFoundError(id, { cause: error });
      }

      throw error;
    }
  }
}
