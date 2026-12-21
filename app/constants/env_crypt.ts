/**
 * Keys encrypted by `yarn env:encrypt-all`. Matches `Env.schema.secret` in
 * `start/env.ts`, except variables Docker Compose reads from `.env` verbatim
 * (see `.infra/docker-compose.yml`).
 */
export const ENV_CRYPT_ENCRYPT_KEYS = new Set<string>([
  'APP_KEY',
  'GOOGLE_AUTOCOMPLETE_ADDRESS_API_KEY',
  'GOOGLE_CLIENT_SECRET',
  'MICROSOFT_CLIENT_SECRET',
  'AWS_SECRET_ACCESS_KEY',
  'REDIS_PASSWORD',
  'RECAPTCHA_SECRET_KEY',
  'SMTP_PASSWORD',
  'SETUP_TOKEN',
])

/**
 * Stay plaintext in `.env` so podman/docker compose and similar tools work.
 * You can still encrypt these with `node ace env:encrypt KEY` for deploy-only
 * env files that are not passed to compose.
 */
export const ENV_CRYPT_COMPOSE_PLAINTEXT_KEYS = new Set<string>([
  'DB_DATABASE',
  'DB_HOST',
  'DB_PASSWORD',
  'DB_PORT',
  'DB_USER',
  'MAILPIT_SMTP_PORT',
  'MAILPIT_UI_PORT',
  'REDIS_PORT',
  'TEST_DB_DATABASE',
  'TEST_DB_PASSWORD',
  'TEST_DB_PORT',
  'TEST_DB_USER',
  'TYPESENSE_API_KEY',
  'TYPESENSE_PORT',
])
