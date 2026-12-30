# Itala - Personal Finance PWA

Progressive Web App frontend for the [Itala](https://github.com/hyoaru/itala-pwa) personal finance platform. Built with React 19, TypeScript, and Vite. Manages accounts, categories, and transactions with a clean architecture approach. Part of the Itala ecosystem alongside the [API backend](https://github.com/hyoaru/itala-api), [workers](https://github.com/hyoaru/itala-workers), and [infrastructure](https://github.com/hyoaru/itala-infrastructure).

<table>
  <tr>
    <td width="33%"><img src="docs/assets/Dashboard.png" alt="Dashboard"></td>
    <td width="33%"><img src="docs/assets/Manage%20Categories.png" alt="Manage Categories"></td>
    <td width="33%"><img src="docs/assets/Manage%20Accounts.png" alt="Manage Accounts"></td>
  </tr>
</table>

## Architecture

The codebase follows clean architecture (hexagonal) with domain, application, and infrastructure layers under `src/`. Domain entities and use cases are framework-free. Infrastructure adapters handle Cognito authentication, HTTP API communication, routing, state management, and UI rendering with HeroUI components.

Decorator patterns wrap adapters with logging and error handling. TanStack Query provides server state caching with infinite queries for cursor-based pagination. An Axios interceptor handles automatic token refresh on 401 responses.

Development follows trunk-based development with `master` as the single long-lived branch. All work is committed directly to `master` or merged via short-lived PRs. [Semantic-release](https://github.com/semantic-release/semantic-release) automates versioning based on conventional commits. Pushing to `master` deploys to staging; publishing a GitHub release promotes to production.

### Platform Architecture

![Itala Infrastructure](docs/assets/Itala%20Infrastructure.png)

## Project Structure

```
itala-pwa/
├── src/
│   ├── main.tsx                      # App entry point
│   ├── domain/
│   │   ├── entities/                 # User, Account, Category, Transaction, AuthenticatedSession
│   │   └── value-objects/            # TransactionType
│   ├── application/
│   │   ├── use-cases/                # One per operation (sign-in, create-account, etc.)
│   │   └── ports/
│   │       ├── identity-provider/    # Auth interface + error types
│   │       ├── account-repository/   # Account CRUD interface
│   │       ├── category-repository/  # Category CRUD interface
│   │       └── transaction-repository/ # Transaction CRUD interface
│   └── infrastructure/
│       ├── adapters/
│       │   ├── identity-provider/    # Cognito adapter + decorators
│       │   ├── account-repository/   # HTTP adapter + decorators
│       │   ├── category-repository/  # HTTP adapter + decorators
│       │   └── transaction-repository/ # HTTP adapter + decorators
│       ├── router/                   # TanStack Router config + routes
│       ├── contexts/                 # Authentication session provider
│       ├── stores/                   # Zustand (balance visibility)
│       ├── hooks/                    # Custom hooks (identity, account, category, etc.)
│       ├── components/               # UI components
│       ├── forms/                    # Form utilities
│       ├── validators/               # Zod schemas
│       ├── events/                   # Session event emitter
│       ├── logger/                   # Console logger adapter
│       ├── container.ts              # Axios client with auth interceptor
│       ├── app.tsx                   # Root app component
│       ├── styles/                   # Itala design tokens + shared component classes
│       └── globals.css               # Tailwind + HeroUI + theme CSS
├── docs/assets/                    # Architecture diagrams
├── public/                           # PWA icons and static assets
├── .env.example                      # Required environment variables template
├── vite.config.ts                    # Vite + plugins config
├── tsconfig.json                     # TypeScript config
└── package.json
```

## Environment Variables

All frontend variables are public Vite build-time values prefixed with `VITE_`. Do not put secrets, AWS access keys, Cognito client secrets, or tokens in `.env` files committed to the repo.

| Variable                       | Description                                                                                                       |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `VITE_VERSION`                 | Client version displayed in footer (optional; injected by CI from the release tag)                                |
| `VITE_AWS_REGION`              | AWS region for the Cognito identity provider. Public owner value: `ap-southeast-1`                                |
| `VITE_AWS_USER_POOL_CLIENT_ID` | Cognito **app client ID** for the PWA (not the user pool ID). **Pending owner value**                             |
| `VITE_API_BASE_URL`            | Backend API base URL, e.g. `http://localhost:8080` locally or the API Gateway invoke URL. **Pending owner value** |
| `VITE_MOCK_ENABLED`            | Set to `true` for local in-memory mock adapters and seed data. Default/`false` uses real Cognito + HTTP adapters  |
| `VITE_MOCK_EMPTY`              | Only used when `VITE_MOCK_ENABLED=true`: starts mock adapters empty for first-run UX                              |
| `VITE_TEST_AUTH`               | Local/testing only. Set to `true` to sign in through real Cognito with the QA test account below. Default `false` |
| `VITE_TEST_AUTH_EMAIL`         | Local/testing only. Staging QA account email for test-auth. Put the real value in ignored `.env.local` only       |
| `VITE_TEST_AUTH_PASSWORD`      | Local/testing only. Staging QA account password for test-auth. Put the real value in ignored `.env.local` only    |

### Test-auth for staging QA (local/testing only)

Use test-auth only for local or testing builds that need staging QA without Cognito verification friction. It never creates fake or unsigned tokens: sign-in still goes through real Cognito `USER_PASSWORD_AUTH`, and all HTTP adapters stay real against the staging API.

Enable it locally:

1. Set `VITE_MOCK_ENABLED=false`.
2. Set real `VITE_AWS_REGION`, `VITE_AWS_USER_POOL_CLIENT_ID`, and `VITE_API_BASE_URL`.
3. Set `VITE_TEST_AUTH=true`.
4. Put the staging QA account in the gitignored `.env.local` file:
   `VITE_TEST_AUTH_EMAIL=<staging-qa-email>` and
   `VITE_TEST_AUTH_PASSWORD=<staging-qa-password>`.
5. Restart the dev server or rebuild so Vite picks up the local env.

Never commit `.env.local`, test credentials, tokens, or passwords. Do not enable `VITE_TEST_AUTH` in production builds; leave it `false` or omit it. With the flag on and no existing session, the app auto signs in once per browser tab session via `sessionStorage` so QA lands on the app. Sign out clears the real session and lands on Sign in with the test email and password prefilled for one-click sign-in; a refresh in that same tab stays signed out. Missing credentials show a plain configuration notice and fall back to normal sign-in. With the flag off (default), sign-in behavior is unchanged; mock mode (`VITE_MOCK_ENABLED=true`) is untouched.

### Real E2E / Staging Configuration Notes

Known public owner values (safe to document, not secrets):

| Value                  | Owner value / status                                      |
| ---------------------- | --------------------------------------------------------- |
| AWS region             | `ap-southeast-1`                                          |
| Cognito user pool ID   | `ap-southeast-1_lOHSMLFmY`                                |
| DynamoDB table name    | `itala`                                                   |
| PWA Cognito app client | **Pending owner** (set as `VITE_AWS_USER_POOL_CLIENT_ID`) |
| Backend API base URL   | **Pending owner** (set as `VITE_API_BASE_URL`)            |

The user pool ID and table name are backend/infrastructure configuration, not PWA `VITE_` variables:

- **itala-api** (`itala-api/.env.example`): `AWS_REGION` (`ap-southeast-1`), `COGNITO_USER_POOL_ID` (`ap-southeast-1_lOHSMLFmY`), `DYNAMODB_TABLE_NAME` (`itala`). Use the normal AWS credential chain locally; never commit credentials.
- **itala-infrastructure** (`itala-infrastructure/.env.example`): `APEX_DOMAIN`, `STAGING_ACCOUNT_ID`, `PRODUCTION_ACCOUNT_ID`. Deployment publishes SSM parameters under `/itala/*` such as `/itala/user-pool-id`, `/itala/user-pool-client-id`, `/itala/table-name`, `/itala/api-base-url`, and `/itala/worker/*/discord-webhook-url`.
- **itala-workers**: Lambda environment includes `ENVIRONMENT` and `DISCORD_WEBHOOK_URL` (the webhook values are supplied from SSM `/itala/worker/pre-confirmation-sign-up/discord-webhook-url` and `/itala/worker/post-confirmation-sign-up/discord-webhook-url`; keep webhook URLs out of the repo).
- **CORS**: the API currently allows `http://localhost:5173` for local dev. A deployed/staging PWA origin must be allowed by the API CORS config before real browser E2E.

With `VITE_MOCK_ENABLED=false`, the container wires real Cognito (`VITE_AWS_REGION`, `VITE_AWS_USER_POOL_CLIENT_ID`) and real Axios HTTP adapters (`VITE_API_BASE_URL`) with no mock seeding or fallback.

## Tech Stack

- **React 19** — UI framework
- **TypeScript 6** — type-safe JavaScript
- **Vite 8** — build tool and dev server
- **TanStack Router** — file-based routing with code splitting
- **TanStack Query** — server state management
- **TanStack Form** — form handling with Zod validation
- **HeroUI** — component library
- **Tailwind CSS v4** — utility-first styling
- **Zustand** — client state (balance visibility)
- **Axios** — HTTP client with auth interceptor
- **next-themes** — dark mode / theme switching
- **vite-plugin-pwa** — service worker and PWA manifest
- **Cognito** — authentication via `@aws-sdk/client-cognito-identity-provider`

## Prerequisites

- Node.js 24+
- npm
- A running [itala-api](https://github.com/hyoaru/itala-api) instance (local or deployed)
- Amazon Cognito User Pool with a configured client

## Development

### Git Hooks

Git hooks are managed with [Lefthook](https://github.com/evilmartians/lefthook) and [Cocogitto](https://github.com/cocogitto/cocogitto). Install both:

```bash
paru -S lefthook cocogitto
```

Hooks are activated automatically on `npm install` via the `prepare` script, or manually:

```bash
lefthook install
```

| Hook         | Action                                                                                    |
| ------------ | ----------------------------------------------------------------------------------------- |
| `pre-commit` | Runs `oxlint --fix` and `prettier --write` on staged files, re-staging changes            |
| `commit-msg` | Runs `cog verify` to enforce [Conventional Commits](https://www.conventionalcommits.org/) |

Commits must follow the conventional format, e.g. `feat: add category tabs` or `fix: date time render locally push utc`.

## Deployment

### CI/CD Pipeline

Deployments are fully automated via GitHub Actions. All pipelines use OIDC-based AWS authentication (no static credentials), fetch configuration from SSM Parameter Store, and notify Discord on completion.

#### Staging — `release.yml`

Triggered on push to `master`. Runs semantic-release to determine the next version, builds the Vite production bundle, and deploys to the staging CloudFront distribution.

```mermaid
flowchart TD
    T["push to master"] --> SETUP["setup\nstaging"]
    T --> VERSION["version\nsemantic-release → tag"]
    SETUP --> BUILD["build\nnpm ci\nfetch SSM config\nVite build → upload dist/"]
    VERSION --> BUILD
    BUILD --> DEPLOY["deploy\nAWS OIDC auth\nSSM config lookup\nS3 sync → CloudFront invalidation"]
    DEPLOY --> NOTIFY["notify\nDiscord (always)"]
    BUILD -.-> NOTIFY
```

#### Production — `publish.yml`

Triggered when a GitHub release is published. Builds from the release tag and deploys to the production CloudFront distribution.

```mermaid
flowchart TD
    T["release published"] --> SETUP["setup\nproduction"]
    SETUP --> BUILD["build\nnpm ci\nfetch SSM config\nVite build → upload dist/"]
    BUILD --> DEPLOY["deploy\nAWS OIDC auth\nSSM config lookup\nS3 sync → CloudFront invalidation"]
    DEPLOY --> NOTIFY["notify\nDiscord (always)"]
    BUILD -.-> NOTIFY
```
