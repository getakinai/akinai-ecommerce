# Encrypted environment variables (Crypt)

Akinai uses [@foadonis/crypt](https://friendsofadonis.com/docs/crypt) so you can store secrets in `.env` as `encrypted:…` values. The **public** key lives in `.env` (safe to share); the **private** key lives in `.env.keys` (never commit it). At boot, `start/env.ts` registers Crypt with `@adonisjs/env`, so encrypted values are decrypted automatically before validation runs.

Crypt is **optional**. Local setup with `yarn setup` still works with a plain `.env` copied from `.env.example`. Use Crypt when you want asymmetric encryption: teammates can add or rotate secrets without being able to read existing ones, and you can keep one private key in your host or secrets manager instead of many plaintext env files.

## Files

| File | Committed? | Contents |
| --- | --- | --- |
| `.env` | No (gitignored) | App config. May include `CRYPT_PUBLIC_KEY` and `encrypted:…` values |
| `.env.keys` | No (gitignored via `.env.*`) | `CRYPT_PRIVATE_KEY` for the current `NODE_ENV` |
| `.env.example` | Yes | Template with plaintext placeholders for onboarding and CI |

For non-development environments, Crypt uses `.env.<name>` (for example `.env.production`) and key names `CRYPT_PUBLIC_KEY_PRODUCTION` / `CRYPT_PRIVATE_KEY_PRODUCTION`. Development uses `.env` and `CRYPT_PUBLIC_KEY` / `CRYPT_PRIVATE_KEY`.

## First-time setup

From the project root, after `yarn install`:

```bash
node ace crypt:init
```

This writes:

- `CRYPT_PUBLIC_KEY` at the top of `.env`
- `CRYPT_PRIVATE_KEY` in `.env.keys`

If `crypt:init` warns that a private key already exists, do not run it again unless you intend to rotate keys (see below).

Populate the rest of `.env` from `.env.example` (or re-run `yarn setup` on a missing file). Generate `APP_KEY` with `node ace generate:key` if it is empty.

## Encrypt a secret

Replace a plaintext value with an encrypted one (Crypt runs `crypt:init` automatically if the public key is missing):

```bash
node ace env:encrypt DB_PASSWORD app
node ace env:encrypt RECAPTCHA_SECRET_KEY your-secret-key
```

Interactive mode (prompts for key and value; defaults the value from the current process environment if set):

```bash
node ace env:encrypt
```

The command updates `.env` in place, for example:

```env
DB_PASSWORD="encrypted:BLkwNagdhoSpSAyRR1og..."
```

Only values with the `encrypted:` prefix are decrypted at runtime.

### Encrypt secrets in `.env`

After you have a plain `.env` (for example copied from `.env.example`), encrypt **secret** keys in one step (`app/constants/env_crypt.ts`). It skips ports, hostnames, and anything Docker Compose reads from `.env` (`DB_PASSWORD`, `TYPESENSE_API_KEY`, and similar stay plaintext so `yarn docker:up` keeps working):

```bash
yarn env:encrypt-all
```

Staging or production file (`.env.staging`, keys `CRYPT_*_STAGING`, and so on):

```bash
yarn env:encrypt-all -e staging
```

To encrypt compose-only keys for an env file that never goes to Docker, use `node ace env:encrypt KEY VALUE` per key.

### Restore plaintext in `.env`

If encrypted values broke a tool that reads `.env` without Crypt (for example compose treating `DB_PORT` as ciphertext), put plaintext back:

```bash
yarn env:decrypt-all
```

Requires `.env.keys`. Then run `yarn env:encrypt-all` again (the updated command only encrypts the secret allowlist).

## Decrypt (inspect only)

Requires `.env.keys` on disk **or** `CRYPT_PRIVATE_KEY` set in the environment (typical in production):

```bash
node ace env:decrypt DB_PASSWORD
node ace env:decrypt
```

The second form prints all keys in `.env` with decrypted values. Use this locally to verify encryption; do not log or paste decrypted output in tickets or chat.

## Production and CI

- **Local / dev:** keep `.env.keys` next to `.env`. Back it up securely; without it, encrypted values cannot be decrypted.
- **Production:** inject the matching private key as `CRYPT_PRIVATE_KEY` (or mount `.env.keys` outside git). Set plaintext vars that are not encrypted the same way you would without Crypt.
- **CI:** `.github/actions/setup-app` copies `.env.example` to `.env` with plaintext test values. CI does not use Crypt unless you add `.env.keys` or `CRYPT_PRIVATE_KEY` to the workflow (usually unnecessary).

`APP_KEY` is separate from Crypt. It still powers Adonis encryption (sessions, payment gateway secrets in the database, MFA, and so on). Generate it with `node ace generate:key`.

## Multi-environment example

Encrypt a secret for staging:

```bash
node ace env:encrypt -e staging API_TOKEN staging-token-value
```

Uses `.env.staging` and keys `CRYPT_PUBLIC_KEY_STAGING` / `CRYPT_PRIVATE_KEY_STAGING` in `.env.keys`.

## Troubleshooting

| Symptom | What to do |
| --- | --- |
| `Missing environment variable CRYPT_PRIVATE_KEY` on boot | Add `.env.keys` from a secure backup, or set `CRYPT_PRIVATE_KEY` for this environment |
| `crypt:init` says a private key already exists | You already have a keypair; use `env:encrypt` / `env:decrypt` instead of re-init |
| Encrypted value fails to decrypt | Private key does not match the public key in `.env`, or the value was copied incorrectly |
| `.env` only contains `CRYPT_PUBLIC_KEY` | Copy settings from `.env.example`, run `node ace generate:key`, then `env:encrypt` for secrets |

## Further reading

- [Friends of Adonis — Crypt](https://friendsofadonis.com/docs/crypt)
- [docs/security.md](security.md) — how the app uses `APP_KEY` and encryption at rest elsewhere