import { CognitoIdentityProviderClient } from "@aws-sdk/client-cognito-identity-provider";
import { queryOptions } from "@tanstack/react-query";
import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { RefreshQueue } from "./auth/refresh-queue";
import { getSessionEpoch, readAccessToken } from "./auth/session-tokens";
import {
  DecoratedAccountRepository,
  HttpAccountRepository,
} from "./adapters/account-repository";
import {
  DecoratedDashboardRepository,
  HttpDashboardRepository,
} from "./adapters/dashboard-repository";
import {
  DecoratedAccountStatementRepository,
  HttpAccountStatementRepository,
} from "./adapters/account-statement-repository";
import {
  CreateAccount,
  CreateCategory,
  CreateTransaction,
  DeleteAccount,
  DeleteCategory,
  DeleteTransaction,
  FindAccount,
  FindAccountEntries,
  FindAccounts,
  FindDashboard,
  FindCategories,
  FindCategory,
  FindReversedTransactions,
  FindTransaction,
  FindTransactions,
  RefreshSession,
  ResetPassword,
  ReverseTransaction,
  SendAccountVerification,
  SendPasswordReset,
  SignIn,
  SignOut,
  SignUp,
  UpdateAccount,
  UpdateCategory,
  UpdateTransaction,
  VerifyAccount,
} from "@/application/use-cases";
import {
  DecoratedCategoryRepository,
  HttpCategoryRepository,
} from "./adapters/category-repository";
import {
  DecoratedTransactionRepository,
  HttpTransactionRepository,
} from "./adapters/transaction-repository";
import {
  CognitoIdentityProvider,
  DecoratedIdentityProvider,
  withTestAuth,
} from "./adapters/identity-provider";
import {
  MockAccountRepository,
  MockAccountStatementRepository,
  MockCategoryRepository,
  MockDashboardRepository,
  MockIdentityProvider,
  MockTransactionRepository,
} from "./adapters/mock";
import { appEnv } from "./config/env";
import { resolveTestAuth } from "./config/test-auth";
import { sessionEvents } from "./events/session";

// Local seed data, no network. Enable with VITE_MOCK_ENABLED=true.
const isMockEnabled = appEnv.mockEnabled;
const isMockEmpty = appEnv.mockEmpty;

// Identity. Mock mode stays untouched. In real mode, test auth wraps the real
// Cognito provider (using test credentials only for signIn) when configured;
// missing test credentials fall back to the normal sign-in path.
const testAuth = resolveTestAuth(appEnv);
const identityProvider = isMockEnabled
  ? new DecoratedIdentityProvider(new MockIdentityProvider())
  : new DecoratedIdentityProvider(
      withTestAuth(
        new CognitoIdentityProvider(
          new CognitoIdentityProviderClient({
            region: appEnv.awsRegion,
          }),
          appEnv.awsUserPoolClientId,
        ),
        testAuth,
      ),
    );

const signIn = new SignIn(identityProvider);
const signOut = new SignOut(identityProvider);
const refreshSession = new RefreshSession(identityProvider);
const signUp = new SignUp(identityProvider);
const verifyAccount = new VerifyAccount(identityProvider);
const sendAccountVerification = new SendAccountVerification(identityProvider);
const sendPasswordReset = new SendPasswordReset(identityProvider);
const resetPassword = new ResetPassword(identityProvider);

// API Client
const apiHttpClient = axios.create({
  baseURL: appEnv.apiBaseUrl,
});

apiHttpClient.interceptors.request.use((config) => {
  const accessToken = readAccessToken();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

const refreshQueue = new RefreshQueue({
  refresh: (refreshToken) => refreshSession.execute({ refreshToken }),
  onRefreshed: (session) => sessionEvents.emit("refreshed", session),
  onExpired: () => sessionEvents.emit("expired"),
});

apiHttpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    if (error.response?.status !== 401) throw error;
    if (originalRequest._retry) throw error;
    originalRequest._retry = true;

    const requestEpoch = getSessionEpoch();
    const refreshed = await refreshQueue.refreshForRequest(requestEpoch);
    if (!refreshed) throw error;

    const accessToken = readAccessToken();
    if (!accessToken) throw error;
    originalRequest.headers.Authorization = `Bearer ${accessToken}`;

    return apiHttpClient(originalRequest);
  },
);

// Account
const mockAccountRepository = isMockEnabled
  ? new MockAccountRepository(isMockEmpty ? [] : undefined)
  : null;
const mockCategoryRepository = isMockEnabled
  ? new MockCategoryRepository()
  : null;
const accountRepository = isMockEnabled
  ? new DecoratedAccountRepository(mockAccountRepository!)
  : new DecoratedAccountRepository(new HttpAccountRepository(apiHttpClient));
const createAccount = new CreateAccount(accountRepository);
const findAccounts = new FindAccounts(accountRepository);
const findOneAccount = new FindAccount(accountRepository);
const updateAccount = new UpdateAccount(accountRepository);
const deleteAccount = new DeleteAccount(accountRepository);

// Category
const categoryRepository = isMockEnabled
  ? new DecoratedCategoryRepository(mockCategoryRepository!)
  : new DecoratedCategoryRepository(new HttpCategoryRepository(apiHttpClient));
const createCategory = new CreateCategory(categoryRepository);
const findOneCategory = new FindCategory(categoryRepository);
const findCategories = new FindCategories(categoryRepository);
const updateCategory = new UpdateCategory(categoryRepository);
const deleteCategory = new DeleteCategory(categoryRepository);

// Transaction
const mockTransactionRepository = isMockEnabled
  ? new MockTransactionRepository(
      async (accountId) => mockAccountRepository!.getAccountType(accountId),
      isMockEmpty ? [] : undefined,
      async (accountId) => mockAccountRepository!.getDisplayAccount(accountId),
    )
  : null;
const transactionRepository = isMockEnabled
  ? new DecoratedTransactionRepository(mockTransactionRepository!)
  : new DecoratedTransactionRepository(
      new HttpTransactionRepository(apiHttpClient),
    );

const createTransaction = new CreateTransaction(transactionRepository);
const findOneTransaction = new FindTransaction(transactionRepository);
const findTransactions = new FindTransactions(transactionRepository);
const findReversedTransactions = new FindReversedTransactions(
  transactionRepository,
);
const updateTransaction = new UpdateTransaction(transactionRepository);
const deleteTransaction = new DeleteTransaction(transactionRepository);
const reverseTransaction = new ReverseTransaction(transactionRepository);

// Dashboard
const dashboardRepository = isMockEnabled
  ? new DecoratedDashboardRepository(
      new MockDashboardRepository(mockAccountRepository!),
    )
  : new DecoratedDashboardRepository(
      new HttpDashboardRepository(apiHttpClient),
    );
const findDashboard = new FindDashboard(dashboardRepository);

// Account statement (L3)
const accountStatementRepository = isMockEnabled
  ? new DecoratedAccountStatementRepository(
      new MockAccountStatementRepository(
        mockAccountRepository!,
        mockTransactionRepository!,
      ),
    )
  : new DecoratedAccountStatementRepository(
      new HttpAccountStatementRepository(apiHttpClient),
    );
const findAccountEntries = new FindAccountEntries(accountStatementRepository);

// Version
const getVersion = () =>
  queryOptions({
    queryKey: ["version"],
    queryFn: async () => {
      if (isMockEnabled) return "mock";
      const { data } = await apiHttpClient.get<{ version: string }>("/version");
      return data.version;
    },
  });

export const container = {
  identity: {
    signIn: signIn,
    signOut: signOut,
    refresh: refreshSession,
    signUp: signUp,
    verifyAccount: verifyAccount,
    sendAccountVerification: sendAccountVerification,
    sendPasswordReset: sendPasswordReset,
    resetPassword: resetPassword,
  },
  account: {
    create: createAccount,
    find: findAccounts,
    findOne: findOneAccount,
    update: updateAccount,
    delete: deleteAccount,
  },
  category: {
    create: createCategory,
    find: findCategories,
    findOne: findOneCategory,
    update: updateCategory,
    delete: deleteCategory,
  },
  transaction: {
    create: createTransaction,
    find: findTransactions,
    findReversed: findReversedTransactions,
    findOne: findOneTransaction,
    update: updateTransaction,
    delete: deleteTransaction,
    reverse: reverseTransaction,
  },
  dashboard: {
    find: findDashboard,
  },
  accountStatement: {
    findEntries: findAccountEntries,
  },
  version: {
    get: getVersion,
  },
};
