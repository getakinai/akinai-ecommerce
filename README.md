# Akinai 

[![CI](https://github.com/getakinai/storefront/actions/workflows/ci.yml/badge.svg)](https://github.com/getakinai/storefront/actions/workflows/ci.yml)
[![Fork Status](https://img.shields.io/github/forks/getakinai/storefront.svg)](https://github.com/getakinai/storefront)
[![Star Status](https://img.shields.io/github/stars/getakinai/storefront.svg)](https://github.com/getakinai/storefront)

[Akinai](https://getakinai.com) is an open-source e-commerce app with a staff back office and a customer storefront.

It is a single monolith: AdonisJS serves the API and renders React pages through Inertia.js.

<img width="1358" height="708" alt="Screenshot 2026-10-17 at 11 04 06 PM" src="https://github.com/user-attachments/assets/6bbf11d6-b4ca-4451-be72-b55f381d9bd1" />

## How Akinai compares

Self-hosted, free open source commerce with Shopify-style themes and a modern AdonisJS stack — without SaaS fees or WordPress baggage.

| Capability | Akinai | WooCommerce | Shopify |
| --- | --- | --- | --- |
| License & cost | Free & open source | Free plugin; you pay for WordPress hosting | Paid SaaS plans + apps |
| Platform fees | None | None from WooCommerce | Monthly plan + transaction fees\* |
| Data & hosting | You own the stack | Self-host on WordPress | Locked to Shopify cloud |
| Stack | Modern AdonisJS + Inertia | WordPress / PHP plugin | Proprietary hosted platform |
| Themes | Edge themes (Shopify-like model) | WordPress theme + Woo templates | Liquid themes |
| Extensibility | First-class plugins & slots | WP plugins (mixed quality) | App Store (often paid) |
| Admin + storefront | One cohesive commerce app | Plugin bolted onto WordPress | Hosted admin + Online Store |
| Vendor lock-in | Low — export & self-host | Medium — WordPress ecosystem | High — platform-bound |
| Source code | Full access on GitHub | Open source plugin | Closed source |

\*Shopify transaction fees can be reduced when using Shopify Payments; plan fees still apply.

## Quick start

With Node 26.12.1+, Yarn 4 and Docker installed:

```bash
yarn setup   # install, create .env, start Docker, migrate, seed (clean or demo)
yarn dev     # http://localhost:3333
```

Then open http://localhost:3333/admin/setup to create your admin account. `yarn setup` prints the setup token the form asks for (it's also `SETUP_TOKEN` in `.env`). See [Create the first admin](#6-create-the-first-admin).

The rest of this page explains each step. See [Running locally](#running-locally) if `yarn setup` fails.

## New to the project?

Work through these in order. It takes about an hour.

1. **Get it running**: follow the quick start above, then click around the back office (Products, Options, Locations, Customers, Team & Permissions) and sign up as a customer at `/signup`.
2. **Understand the shape**: read [docs/architecture.md](docs/architecture.md). It covers the request flow, the two account types, permissions and the frontend data flow.
3. **Learn the rules**: read [CONTRIBUTING.md](CONTRIBUTING.md) for conventions, naming, commit format and the PR checklist.
4. **Trace one feature**: follow **Locations** from `start/routes.ts` (search `admin.locations`) through its controllers, service, repository and `inertia/pages/admin/locations/`. It is the smallest complete CRUD feature.
5. **Build something**: use [docs/adding-a-feature.md](docs/adding-a-feature.md) as a checklist for your first change, and check it against [docs/security.md](docs/security.md). 
6. **Plugins**: optional storefront features staff install from **Plugins** — see [docs/creating-a-plugin.md](docs/creating-a-plugin.md).
7. **Themes**: uploadable Edge storefront themes (library, editor, live publish) — see [docs/creating-a-theme.md](docs/creating-a-theme.md).

## Contributors

<a href="https://github.com/getakinai/storefront/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=getakinai/storefront" />
</a>

## Technology

### Backend

| Area             | Technology                                                                       |
| ---------------- | -------------------------------------------------------------------------------- |
| Runtime          | Node.js 26.12.1+, TypeScript                                                     |
| Framework        | [AdonisJS 7](https://docs.adonisjs.com)                                          |
| Database         | PostgreSQL 18 via [Lucid ORM](https://lucid.adonisjs.com) (`pg` driver)          |
| Validation       | [VineJS](https://vinejs.dev)                                                     |
| Authentication   | `@adonisjs/auth` session guards: `web` for staff Users, `customer` for Customers |
| Authorization    | `@adonisjs/bouncer` with database-backed roles and permissions                   |
| Security         | `@adonisjs/shield` (CSRF, CSP), `@adonisjs/cors`, `@adonisjs/session`            |
| Maintenance mode | `@foadonis/maintenance`                                                          |

The backend uses a layered pattern: **Validator → Controller → Service → Repository**, with transformers in `app/transformers/` shaping every JSON response. Controllers are single-action classes with a `handle()` method.

### Frontend

| Area          | Technology                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------------- |
| UI            | React 19 + TypeScript, rendered through [Inertia.js](https://inertiajs.com)                    |
| Data fetching | [TanStack Query](https://tanstack.com/query) with the `http()` helper in `inertia/lib/http.ts` |
| Schemas       | [Zod](https://zod.dev)                                                                         |
| Styling       | Tailwind CSS 4, Inter font, `lucide-react` icons                                               |
| Rich text     | Slate                                                                                          |
| Toasts        | Sonner                                                                                         |
| Bundler       | Vite 8 (`@adonisjs/vite`) with HMR                                                             |

Inertia pages only receive route ids; records are always fetched from JSON endpoints with TanStack Query.

### Tooling

- **Package manager:** Yarn 4 (`yarn.lock`, vendored in `.yarn/releases/`)
- **Tests:** [Japa](https://japa.dev) (unit and functional suites)
- **Lint and format:** ESLint (`@adonisjs/eslint-config`) and Prettier
- **Local services:** Docker Compose (PostgreSQL, a separate test PostgreSQL, Mailpit)

## Project structure

```
app/
  abilities/      Bouncer abilities and the permission catalog
  controllers/    Single-action controllers (admin/, customers/, storefront/)
  middleware/     HTTP middleware (auth, guest, permissions, UUID params, ...)
  models/         Lucid models (extend BaseAppModel, UUID v7 ids)
  plugins/        Plugin loader and registry (#plugin_host)
  themes/         Theme package validation, renderer, storage (#theme_host)
  policies/       Record-level authorization rules
  repositories/   Database queries and transactions
  services/       Business logic (ThemeService, PluginService, …)
  transformers/   Response shaping
  validators/     VineJS validators
commands/         Custom ace commands (create:admin-user)
config/           AdonisJS configuration
docs/             Architecture and how-to guides
database/
  migrations/     Schema migrations
  seeders/        Roles, default location, option definitions, dev admin user
inertia/
  components/     Shared React components (form/, data_table/, page shell, admin nav)
  islands/        React widgets Edge themes mount (cart, plugin slots, app blocks)
  layouts/        Admin and storefront layouts
  lib/            http(), form helpers, styles
  pages/          admin/ (including themes/, plugins/), customers/, storefront/
  plugins/        PluginSlot and client registry (import.meta.glob on plugins/*/client)
plugins/          Bundled plugins (hero_slideshow/, …); one folder per plugin, discovered at boot
themes/           Bundled Edge theme packages (dawn_lite/, …); Edge + JSON, not Inertia pages
scripts/          setup.sh (used by yarn setup)
start/            Routes, kernel (middleware), env validation
tests/            unit/ and functional/ Japa suites
```

### Plugins and themes (where code lives)

Plugins and themes are **not** both under `inertia/`. They solve different jobs:

| | **Plugins** | **Themes** |
| --- | --- | --- |
| Storefront output | React (Inertia or islands) | [Edge.js](https://edgejs.dev) templates + JSON settings |
| Bundled package | [`plugins/<key>/`](plugins/) | [`themes/<key>/`](themes/) |
| Server runtime | [`app/plugins/`](app/plugins/) + [`app/services/plugin_service.ts`](app/services/plugin_service.ts) | [`app/themes/`](app/themes/) + [`app/services/theme_service.ts`](app/services/theme_service.ts) |
| Shared frontend glue | [`inertia/plugins/`](inertia/plugins/) (registry → `plugins/*/client/index.tsx`) | [`inertia/islands/`](inertia/islands/) + [`inertia/islands.tsx`](inertia/islands.tsx) entry |
| Admin UI | [`inertia/pages/admin/plugins/`](inertia/pages/admin/plugins/) and plugin `client/pages/admin/` | [`inertia/pages/admin/themes/`](inertia/pages/admin/themes/) |
| Guides | [docs/creating-a-plugin.md](docs/creating-a-plugin.md) | [docs/creating-a-theme.md](docs/creating-a-theme.md) |

**Plugins** colocate server code, migrations, tests and a `client/` React entry in one repo folder because the storefront piece is a React component registered by slot.

**Themes** stay at the repo root like Shopify theme folders: `.edge` sections, `templates/*.json`, assets and config. Staff can also upload theme zips; the app stores them in Drive and renders them with `ThemeRenderer`. Only the **editor and library** are Inertia pages under `inertia/pages/admin/themes/`.

The built-in React storefront (when no uploaded theme is live) still uses **Built-in theme** settings under `/admin/storefront/theme` — separate from uploaded themes in `/admin/themes`.

## Running locally

`yarn setup` runs steps 1 to 4 below for you (including generating `SETUP_TOKEN`) and is safe to re-run. At the seed step it asks whether you want a clean store (`yarn db:seed`) or one with demo products (`yarn db:seed:demo`); without an interactive terminal it seeds a clean store. The manual steps are here for when you need to run one on its own.

### Prerequisites

- Node.js 26.12.1 or newer (`.nvmrc` pins the version used in CI; enable it with `nvm use` or match that release locally)
- Yarn 4 via Corepack (`corepack enable` — the project vendors Yarn in `.yarn/releases/`)
- Docker (for PostgreSQL and Mailpit)

The Docker Compose file for the local development services lives in [`.infra/`](.infra/README.md).

### 1. Install dependencies

```bash
yarn install
```

### 2. Configure the environment

```bash
cp .env.example .env
node ace generate:key
```

`generate:key` writes `APP_KEY` into `.env`. The default database credentials in `.env.example` match the Docker containers. Set `APP_NAME` if you want a different store name.

**Encrypted secrets (optional).** The app ships with `@foadonis/crypt`. To store secrets as `encrypted:…` in `.env` instead of plaintext, run `node ace crypt:init`, keep `.env.keys` local (it is gitignored), then `yarn env:encrypt-all` or `node ace env:encrypt` / `node ace env:decrypt`. See [docs/crypt.md](docs/crypt.md).

Set `SETUP_TOKEN` to 32 or more random characters so you can create the first admin later (`yarn setup` does this for you):

```bash
openssl rand -hex 32
```

### 3. Start the Docker services

```bash
yarn docker:up
```

This starts five containers from `.infra/docker-compose.yml`, using values from `.env`:

| Service                    | Address               |
| -------------------------- | --------------------- |
| PostgreSQL (app)           | `127.0.0.1:5432`      |
| PostgreSQL (tests)         | `127.0.0.1:5433`      |
| Mailpit SMTP               | `127.0.0.1:2525`      |
| Mailpit inbox UI           | http://localhost:8025 |
| Typesense (product search) | http://localhost:8108 |
| Redis (rate limiter)       | `127.0.0.1:6379`      |

Use `yarn docker:ps`, `yarn docker:logs` and `yarn docker:down` to manage them.

### 4. Migrate and seed the database

```bash
yarn db:migrate
yarn db:seed
```

`yarn db:seed` is the minimal setup. It creates the store configuration only:

- Store settings, storefront theme and a starter menu
- The built-in roles (`admin`, `manager`, `staff`)
- A default stock location
- The help center starter guides

Markets, tax rates and shipping zones come from the country you pick when you create the first admin (step 6). Until then the storefront redirects to `/admin/setup`.

In development only, it also adds a starter catalog (10 products in 5 collections, priced in NZD and AUD). It doesn't create any staff Users; you create the first admin yourself in step 6.

For a fuller store to click around in, run `yarn db:seed:demo` after `yarn db:seed`. It adds about 100 demo products in 8 collections, sample product types, vendors and Size/Color options, and draft example collections. Both seeds are safe to re-run; existing records are skipped.

Create the product search collection in Typesense, then index the catalog (run the reindex again any time the index drifts; product changes in the back office are indexed automatically):

```bash
yarn search:sync
```

This creates the Typesense collection when it is missing, then indexes every product. After changing the collection fields in `config/magnify.ts`, run `yarn search:sync:fresh` to drop and recreate it (Typesense cannot change an existing collection's settings).

### 5. Start the dev server

```bash
yarn dev
```

The app runs at http://localhost:3333 with hot reload.

- Back office: http://localhost:3333/admin/login
- Storefront: http://localhost:3333 (customers register at `/signup`)

### 6. Create the first admin

While there are no staff Users, http://localhost:3333/admin/login redirects to `/admin/setup`. Enter the `SETUP_TOKEN` from `.env`, the country your store delivers to (it picks the starting markets and shipping zones), and your name, email and password. This creates your account with the `admin` role and signs you in. The page closes for good once any staff User exists.

Add more staff later at **Team & Permissions** in the back office, or from the command line (staff have no public signup):

```bash
node ace create:admin-user
```

### Bot protection (reCAPTCHA v3 and rate limits)

Admin login, customer login, signup and checkout are protected by Google reCAPTCHA v3, and logins and checkout are rate limited (Redis-backed, `start/limiter.ts`). reCAPTCHA is off locally by default. To turn it on, create v3 keys at https://www.google.com/recaptcha/admin (add `localhost` as a domain) and set in `.env`:

```bash
RECAPTCHA_ENABLED=true
RECAPTCHA_SECRET_KEY=your-secret-key
VITE_RECAPTCHA_SITE_KEY=your-site-key
RECAPTCHA_MIN_SCORE=0.5
```

Restart `yarn dev` after changing `VITE_*` values. Tests use `RECAPTCHA_ENABLED=false` and the in-memory limiter store.

## Tests

Locally, tests use the Docker test database on port 5433 (see `.env.test` and `yarn docker:up`). CI installs PostgreSQL with apt on the runner instead of pulling a Postgres Docker image (avoids registry rate limits). Migrations run automatically before the suite. The rate limiter and search engine use in-memory stores in tests, so Redis and Typesense are not required.

```bash
yarn test                          # all suites
node ace test unit                 # unit tests only
node ace test functional           # functional tests only
```

## Other scripts

| Command                         | Description                                     |
| ------------------------------- | ----------------------------------------------- |
| `yarn typecheck`                | Type-check the backend and the Inertia frontend |
| `yarn lint` / `yarn lint:check` | Run ESLint with or without auto-fix             |
| `yarn format`                   | Format with Prettier                            |
| `yarn build`                    | Build the production bundle into `build/`       |
| `yarn start`                    | Run the built server (`node bin/server.js`)     |

## Day-to-day commands

| Task                                                                                               | Command                                                                  |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Create a migration                                                                                 | `node ace make:migration create_suppliers_table`                         |
| Run pending migrations                                                                             | `yarn db:migrate`                                                        |
| Roll back the last batch                                                                           | `node ace migration:rollback`                                            |
| Rebuild the database from scratch                                                                  | `node ace migration:fresh --seed`                                        |
| Fill the storefront with demo products, collections, options and menu links (after `yarn db:seed`) | `yarn db:seed:demo`                                                      |
| Create a staff User                                                                                | `node ace create:admin-user`                                             |
| Rebuild the product search index                                                                   | `yarn search:sync` (`yarn search:sync:fresh` to recreate the collection) |
| Open a REPL with the app loaded                                                                    | `node ace repl`                                                          |
| List every route and its name                                                                      | `node ace list:routes`                                                   |
| Run a single test file                                                                             | `node ace test --files=tests/functional/admin/admin_locations.spec.ts`   |
| Initialize Crypt keypair                                                                           | `node ace crypt:init`                                                    |
| Encrypt secret values in `.env` (ports and compose keys stay plain)                                | `yarn env:encrypt-all`                                                 |
| Decrypt every `encrypted:` value back to plaintext in `.env`                                       | `yarn env:decrypt-all`                                                 |
| Encrypt / decrypt an env value                                                                     | `node ace env:encrypt KEY VALUE` / `node ace env:decrypt KEY`          |

## Troubleshooting

**`E_MISSING_ENV_VALUE` or `Missing environment variable "APP_KEY"`.** Run `node ace generate:key`. If `.env` doesn't exist, copy it from `.env.example` first.

**Docker / Podman errors like `invalid port number` parsing `encrypted:…`.** Compose reads `.env` without Crypt. Run `yarn env:decrypt-all` to restore plaintext, then `yarn env:encrypt-all` (it only encrypts secret keys, not ports or compose variables).

**`ECONNREFUSED 127.0.0.1:5432` when starting the app or migrating.** PostgreSQL isn't running. Start Docker Desktop, then `yarn docker:up`, and check with `yarn docker:ps`.

**`port is already allocated` when starting Docker.** Another service is using the port, often a locally installed PostgreSQL on 5432. Stop it, or change `DB_PORT` (and `TEST_DB_PORT` / `MAILPIT_*_PORT` if needed) in `.env` and re-run `yarn docker:up`. Ports 1025 and 1026 are often taken by macOS, which is why Mailpit SMTP defaults to 2525.

**Tests fail to connect to the database.** Locally, tests use the separate `databaseTest` container on port 5433. Make sure `yarn docker:up` started it. CI uses apt PostgreSQL on port 5432 instead of Docker.

**TypeScript says `controllers.admin.SomethingNew` doesn't exist.** The controller barrel in `.adonisjs/` is generated by the dev server. Keep `yarn dev` running when you add controllers.

**`403` on every admin page for a new staff User.** New Users get the `staff` role, which has few permissions. Grant more at `/admin/roles` while signed in as an admin, or create the User with `node ace create:admin-user --role=admin`.

**Mutations fail with `403 Invalid or expired CSRF token` (`E_BAD_CSRF_TOKEN`).** Use the `http()` helper from `inertia/lib/http.ts`. It sends the `X-XSRF-TOKEN` header that Shield requires. Plain `fetch` calls don't.

**Want a clean slate.** `yarn docker:down`, then `docker volume rm akinai_postgres_volume akinai_postgres_volume_test`, then `yarn setup`.

## Deployment

This repository does not ship deployment tooling; host it however suits you (a container platform, a VM, a PaaS). Build with `yarn build` and run `node bin/server.js` from `build/` after `yarn install --production`. Run `node ace migration:run --force` on each release.

Run the process as a non-root user. Keep the root filesystem read-only except for directories the app writes (`tmp/`, logs, and local uploads), and restrict outbound network access to the services it uses. Theme templates run in the server process; those limits keep a template bug from becoming root in the container.

In production (`NODE_ENV=production`) the app refuses to boot unless:

- `SESSION_DRIVER=database`
- `LIMITER_STORE=redis`, with `REDIS_HOST` / `REDIS_PASSWORD` pointing at a Redis server
- S3 storage is configured (see [File uploads](#file-uploads))

Optional settings:

- **HTTPS in Node:** set `TLS_CERT_PATH` and `TLS_KEY_PATH` to serve HTTPS directly. `HEALTH_PORT` adds a plain-HTTP `/health` listener on `127.0.0.1` for health checks. Without them the app serves plain HTTP, for use behind a reverse proxy.
- **Managed Postgres over TLS:** `DB_SSL=true`, `DB_SSL_REJECT_UNAUTHORIZED=true` and `DB_SSL_CA_PATH`.
- **Search:** `SEARCH_ENGINE=typesense`, `TYPESENSE_NODE_URL` and `TYPESENSE_API_KEY`, then `node ace search:reindex-products` after the first deploy.
- **Trusted proxies:** `config/app.ts` trusts `X-Forwarded-For` only from loopback and [Cloudflare's IP ranges](https://www.cloudflare.com/ips/). Change that list if you run behind a different proxy.

### Creating the first admin

This works the same as [locally](#6-create-the-first-admin), with a fresh token:

1. Run `node ace db:seed` first so the `admin` role exists.
2. Generate a token with `openssl rand -hex 32` (it must be at least 32 characters), set `SETUP_TOKEN=<token>` in the environment and restart the app.
3. Open `https://<domain>/admin/setup` and fill in the form.
4. Remove `SETUP_TOKEN` and restart again. The page closes once any staff User exists, but the token shouldn't stay around.

Wrong tokens are logged as `setup_failed` security events and the form is rate-limited.

### Seeding in production

`db:seed` and `seed:demo-store` ask for confirmation when `NODE_ENV=production` (the default answer is no), so run them in an interactive terminal. Without a TTY they refuse to run. For a deliberate non-interactive run, pass the command name for that one run only, and never keep it in the environment:

```bash
CONFIRM_PRODUCTION_COMMAND=db:seed node ace db:seed
```

### File uploads

Product photos are stored with [AdonisJS Drive](https://docs.adonisjs.com/guides/digging-deeper/drive). Locally and in tests, `DRIVE_DISK=fs` writes files to `storage/` (git-ignored) and serves them at `/uploads`. Production (`NODE_ENV=production`) always uses S3, whatever `DRIVE_DISK` says, because app instances are usually replaced on every deploy and don't share a filesystem. It refuses to boot unless `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` and `S3_BUCKET` are set (plus `S3_ENDPOINT` for S3-compatible services). Payment proofs go to `S3_PRIVATE_BUCKET` when it is set; otherwise they share `S3_BUCKET` under `private/`, so block `/private/*` in CloudFront. Set `CDN_URL` to serve images from a CDN such as CloudFront. The database stores Drive keys, not URLs, so changing disks or CDNs does not need a migration.

### Scheduled jobs

Run these once a day with cron (or your host's scheduler) from the app directory:

```bash
# Delete used or expired sign-up and password reset codes
0 3 * * * node ace customers:prune-verification-codes

# Delete email monitor logs older than 90 days (they hold customer names and addresses)
15 3 * * * node ace emails:prune
```

### Email

Every email the store sends is logged at **Settings → Emails** (`/admin/emails`), with its recipients, content and delivery status. Emails with one-time codes are logged without their content. Before going live, set up SPF, DKIM and DMARC for the sending domain through your SMTP provider, and set `MAIL_FROM_ADDRESS` to an address on that domain.

## License

Akinai is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 2 of the License, or (at your option) any later version. See [LICENSE](LICENSE) for the full text.

To report a security issue, see [SECURITY.md](SECURITY.md).
