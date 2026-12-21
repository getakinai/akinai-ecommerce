---
name: quikly-security
description: Node.js secure-coding and OWASP Top 10:2025 security guidance for BookQuikly. Use whenever writing, modifying, or reviewing this AdonisJS, Lucid, Vine, Inertia, or React app, including HTTP requests, user input, staff/admin/partner/customer authentication, sessions, CSRF, authorization, Postgres records, files, SMTP Twilio Stripe or other provider requests, cryptography, secrets, configuration, Yarn dependencies, CI, logging, error handling, rich-text HTML, clinic HIPC data, and multi-tenant partner scope, even if the user does not mention security, OWASP, or vulnerabilities. Also use when asked to audit, threat-model, harden, or review this repository.
---

# BookQuikly Security

Follow these rules whenever you generate, change, or review code in this repository. When reviewing, report findings by severity (Critical / High / Medium / Low) with location, OWASP category, risk, one-sentence exploit scenario, and a minimal concrete fix that matches existing patterns.

This app is a multi-tenant booking and clinic platform: AdonisJS 7, Lucid, Postgres, Redis sessions and rate limits, Vine validators, session auth for `staff`, `partner`, `customer`, and `web` (admin) guards, Shield CSRF, Inertia + React, S3/CloudFront files, and integrations including Stripe, Twilio, SMTP/Postmark, Dropbox, Xero, ACC, and calendar OAuth. Deploy is Docker behind nginx/Cloudflare. Partners are hard tenants.

## Ground rules

- Treat all external data as untrusted: request body, query, params, headers, cookies, uploads, webhook payloads, provider responses, environment-provided paths, custom domains, and database content written by users, including customer notes, staff bios, service descriptions, form answers, and website builder HTML.
- Validate on input, encode on output, deny by default, fail closed, and use least privilege.
- Never invent security APIs, package names, config flags, or permission names. If unsure something exists, say so and ask the user to verify.
- Never weaken, remove, or bypass existing security controls or tests to make code work. That includes Shield CSRF, staff/admin/customer auth middleware, `checkPermission`, Vine validators, `staffResourceOwnership`, and partner scoping.
- Never put real-looking secrets, tokens, hostnames, or customer data in code or examples. Use clear placeholders.
- Do not claim code is secure. State what was checked and what was not.
- Follow Validator, Controller, Service, Repository. Controllers validate and call services. Repositories own Lucid queries. Controllers must not query models or import repositories.
- Prefer `/staff/` routes. Do not add new `/partner/` or `/partners/` product routes.

## A01: Broken Access Control

- Enforce authorization on the server, on every request, for every object. Never trust a client-supplied role, user id, staff id, `partnerId`, `businessId`, or flag such as `isAdmin`. Shared Inertia props may include role data for display only.
- Prevent IDOR/BOLA: scope reads, updates, and deletes by the session partner, not only by object id. Staff tenant is `partner_id`. Lookups follow partner-scoped repository methods (`*ForPartner`, `findPartner*ByIdOrFail`).
- Take staff `partnerId` from `resolveStaffPartnerId(ctx)` or `getStaff(ctx).partnerId` after `staffContext`. Never take `partner_id` (or similar tenant-switch fields) from the request body or query. Customer portal uses the customer's partner association. Public booking resolves the partner from the branch/business slug, then scopes every later query to that partner.
- Validate referenced staff, customer, service, branch, product, appointment, template, and terminal ids against the same partner before writing. Reuse `PartnerCalendarAppointmentScopeService.validateAppointmentMutationFks`, `AppointmentCalendarCheckoutService.assertCheckoutResources`, and `assertCustomerRecordBelongsToPartner`.
- Unknown or other-partner ids return 404 or 403. Prefer denying access over returning another partner's record. Never `Model.find(id)` / `findOrFail(id)` alone on tenant tables.
- Intentional cross-tenant exceptions live only in `#constants/partner_tenant_scope`: `admin`, `system_stripe` (`SYSTEM_STRIPE_PARTNER_ID` / `isSystemStripePartnerId`), and `public_booking_slug`. Do not add a per-route bypass map.
- New staff routes go inside the authenticated `/staff` group: `middleware.auth({ guards: ['staff'] })`, `guardian({ guard: 'staff' })`, `staffContext()`, `checkPermission()`, plus `staffResourceOwnership()` on that group. Login, OTP, and PIN stay on the documented public staff auth routes. Do not re-check login after `staffContext`.
- `checkPermission` enforces role permissions, inactive staff, and that `role.partnerId` matches `staff.partnerId`. A staff member must not raise their own role through the staff payload.
- Admin routes use `middleware.admin()` (`web` guard, active `User`) plus `adminAuditLog`. Cross-tenant customer APIs and clinic impersonation use time-boxed break-glass (`adminBreakGlass`, `staffImpersonationBreakGlass`). Do not skip those grants.
- Customer dashboard routes use `auth({ guards: ['customer'] })`, `guardian({ guard: 'customer' })`, and `customerContext()`. Scope customer files and records by both `partnerId` and the signed-in customer.
- Keep HTTP methods explicit. `allowMethodSpoofing` stays false.
- CORS uses an explicit origin allowlist in `config/cors.ts` (`bookquikly.com` hosts in production; localhost and ngrok hosts in development). Do not reflect `Origin` blindly, and do not combine wildcard origins with credentials.
- Keep Shield CSRF enabled for cookie-authenticated `POST`, `PUT`, `PATCH`, and `DELETE`. Frontend mutations send `X-CSRF-TOKEN` from the `csrf-token` meta tag, as `inertia/api/req/index.ts` does. CSRF is off only when `NODE_ENV === 'test'`. Do not add routes to `exceptRoutes` without a documented reason. Current exceptions are provider webhooks, selected login/OTP posts, CSP reports, public form autosave/submit/verify.
- Resolve user-supplied paths with `path.resolve` against a fixed base directory and verify the result stays inside it. Never join raw user input into file paths. Do not serve `.env`, `storage/clinic`, session stores, or `APP_KEY` material as static files. Clinic local files use encrypted tokens and `assertSafeScanPath`-style root checks.
- Server-side fetch of a stored or user-influenced URL must not become an open proxy. Customer file downloads call `ClinicFileStorageService.isTrustedCustomerFileDownloadUrl`, use `redirect: 'error'`, and set a timeout. Allowlist hosts and schemes, prefer TLS, and block private, loopback, and link-local ranges when the destination is not meant to be local: `127.0.0.0/8`, `10/8`, `172.16/12`, `192.168/16`, `169.254.169.254`, `::1`. Resolve DNS and re-check the final IP when the URL is not from a trusted store.
- Invalidate sessions on logout (`GET /logout`). End staff sessions when the partner is inactive, the staff session is revoked, or idle timeout from partner settings expires. Admin idle uses `ADMIN_SESSION_DURATION`.
- Public embed is limited to booking/consultation paths via `embedCsp` / `applyPublicEmbedFramePolicy`. Staff inline PDFs may use same-origin framing. Everything else keeps `X-Frame-Options: DENY` and CSP `frame-ancestors 'none'`.
- Custom partner website domains go through `websiteDomain` / `websiteCustomDomain` middleware. Do not trust `Host` to switch tenants without that resolution.

## A02: Security Misconfiguration

- Keep debug detail out of client responses. `HttpExceptionHandler` may show debug pages only outside production. Use `StandardErrorResponse` for JSON APIs. Clients may receive 4xx only with user-friendly preset copy (or Vine / intentional 422 field messages). Never return stack traces, SQL, or raw 5xx exception text.
- Do not add default accounts, sample passwords, directory listing, or unused debug routes.
- Keep Shield protections that are on: CSRF, `X-Frame-Options: DENY`, `X-Content-Type-Options`, and HSTS outside development. Shield CSP is off; enforcing CSP is set in `security_middleware.ts`. Do not disable the protections that are on. Do not send `Content-Security-Policy-Report-Only` alongside the enforcing CSP.
- Keep `security_middleware` headers: HSTS in non-development, `nosniff`, frame deny (except documented embed/PDF paths), Referrer-Policy, COOP, Permissions-Policy, and `no-store` on sensitive paths (except SSE `/staff/notifications/stream` and staff inline PDFs).
- `trustProxy` trusts loopback, RFC1918, and Cloudflare ranges only. Do not widen that list without a known proxy change.
- Keep `allowMethodSpoofing` false.
- Keep development defaults out of production behavior. Production and staging force Redis sessions when `SESSION_DRIVER` is `cookie`. Session cookie is `httpOnly`, `sameSite: 'lax'`, and `secure` in production.
- If XML parsing is added, disable external entities and DTDs.
- Keep security-relevant config in reviewed files: `config/shield.ts`, `config/session.ts`, `config/cors.ts`, `config/auth.ts`, `config/app.ts`, `config/hash.ts`, `config/encryption.ts`, `config/bodyparser.ts`, `config/limiter.ts`, `config/static.ts`, `start/kernel.ts`, `start/limiter.ts`, and `app/middleware/security_middleware.ts`.
- Static serving keeps `dotFiles: 'ignore'`. Local clinic objects stay under `storage/clinic` and are gitignored.
- Validate required env vars in `start/env.ts` and fail fast. Add new required variables to that schema.
- Keep `.env` and `certs/*` ignored. Example env files use placeholders only.
- Use different secrets per environment. Encryption config uses `config/encryption.ts` and `APP_KEY`. Do not construct encryption ad hoc in application config.
- Canonical host redirects (`www` to apex) run in production only.

## A03: Software Supply Chain Failures

- Before adding a dependency: verify the exact name, maintenance status, downloads, license, and whether Node built-ins or existing libraries already cover the need (`@vinejs/vine`, Lucid, Shield, `sanitize-html`, `isomorphic-dompurify`, client-side `zod`).
- Use Yarn. Commit `yarn.lock`. Install in CI with `yarn install --immutable`. Pin versions of critical dependencies. `package.json` `resolutions` / `overrides` exist for known vulnerable transitives; do not drop them casually.
- Run `yarn audit:check` in CI (`.github/workflows/main.yml` and `uat.yml`) and in the pre-commit hook. Fix High and Critical production findings. Keep lint, typecheck, format, and tests in those gates.
- Be cautious of install-time scripts and unpinned `latest` tags. Consider ignoring scripts for untrusted installs.
- Pin GitHub Actions by version, as the workflows do with `actions/checkout@v7`, `actions/setup-node@v7`, and `actions/cache@v6`. Keep workflow permissions at `contents: read` unless a job needs more (the image build job uses `id-token: write`).
- Do not commit secrets in build logs. Do not commit `.yarn/*` files unless `package.json` changed.
- Keep Node at `>=26.15.1`, matching `package.json` engines and `.nvmrc`.
- Production image builds emit SBOM and provenance (`sbom: true`, `provenance: mode=max`). Deploy pins an immutable image tag, not a shared `:latest` pointer from the registry.
- Do not run package publish commands, global installs, or `curl | sh` unless asked.

## A04: Cryptographic Failures

- Production traffic is HTTPS. Outbound provider calls use TLS. Never disable certificate validation outside local debugging, and never set `rejectUnauthorized: false` or `NODE_TLS_REJECT_UNAUTHORIZED=0` outside that case. ACC API client keeps `rejectUnauthorized: true`. Production DB SSL uses `DB_SSL` / `DB_SSL_REJECT_UNAUTHORIZED`; do not turn verification off in production without a documented CA path.
- Encrypt sensitive stored settings at rest with the Adonis `encryption` service (`APP_KEY`). Payment gateway configs use `encryptConfigValues` / `decryptConfigValues`. Never write custom crypto. Avoid MD5, SHA-1, DES, RC4, and ECB. Never use hard-coded IVs.
- Hash passwords with the configured `scrypt` hasher through `hash.use('scrypt')` and `withAuthFinder`. Never store plaintext, reversible, or fast-hashed passwords. Staff `password`, `otp`, and `screenLockPin` stay `serializeAs: null`.
- Use `crypto.randomBytes` or UUID helpers for tokens, ids, nonces, and keys. New opaque ids use `uuidv7()` on `BaseAppModel`. Never use `Math.random()` for security.
- `APP_KEY` comes from the environment. Encrypt env secrets with `encryptEnvSecret` / `node ace encrypt:secret`. Support rotation only with a migration path for values encrypted by `APP_KEY`.
- Compare secrets and MACs in constant time with `crypto.timingSafeEqual` when comparing raw secrets. Password checks go through `hash.verify`. Stripe webhooks use `stripe.webhooks.constructEvent`. Twilio webhooks use `twilio.validateRequest` in production.
- Do not put passwords, OTPs, tokens, payment secrets, or provider credentials in URLs, logs, caches, or client-side storage. OTP mail uses `TrackedMailService` with `metadataOnly: true`.
- UI list endpoints return masked gateway secrets via `maskSensitiveConfigValues`. Empty or masked submitted secrets keep the stored value (`mergeConfigPreservingSecrets`, `looksLikeMaskedSecret`). Stripe publishable keys may show; secret keys must not.
- Keep password hashes hidden with `serializeAs: null`. Never return password hashes, OTPs, or screen-lock PINs from list or detail APIs.
- No secrets, tokens, keys, or connection strings in source, tests, examples, logs, or client bundles.
- Frontend code in `inertia/` must not import runtime modules from `app/` or read server secrets.
- Minimize customer PII collected and returned. Clinic object storage uses S3 SSE / optional KMS (`AWS_CLINIC_KMS_KEY_ID`) and short-lived signed URLs (`CLINIC_FILE_URL_TTL_SECONDS`). Application-level encryption of NHI and clinical JSON is tracked in `docs/hipc-encrypt-at-rest-todo.md`; do not invent a second crypto stack when implementing it.
- Clinic file-out (PDF, Dropbox, download of a generated clinical document) is a HIPC disclosure: confirm with `ClinicExportDisclosureDialog` (or the shared copy in `inertia/constants/clinic_export_disclosure.ts`), then log `exported` with `metadata.disclosure: true` from the service.

## A05: Injection

- Use Lucid query builder methods or bound parameters only. `whereRaw` and similar calls use `?` placeholders, as `LOWER(name) = ?` and `LOWER(email) = ?` do. Never concatenate or interpolate user input into queries. Avoid `Database.rawQuery` with interpolated input.
- Treat search terms, sort keys, and date filters as data. Allowlist column names and sort directions before they reach a query.
- Request handlers do not spawn processes. Avoid `child_process.exec` and shell strings. Scripts may use `execFileSync` or `spawnSync` only with fixed commands and argument arrays, and never with request or user input.
- Never use `eval`, `new Function`, `vm` with untrusted input, dynamic `require(userInput)`, or unsafe deserialization. Parse stored JSON with `JSON.parse` inside `try`/`catch`, then normalize the result.
- Avoid user-controlled regex and catastrophic backtracking. Keep validator patterns fixed. Path identifiers use `SecurityValidator.isValidUUID`, `isSafePublicPathIdentifier`, and `looksLikeAttackInput`.
- React escapes text by default. Avoid `innerHTML` and `dangerouslySetInnerHTML` unless the markup is sanitized. Server HTML uses `SecurityValidator.sanitizeHtml` / `sanitizeString` / `sanitizeStaffBioHtml`. Form display HTML uses `sanitizeDisplayHtml` (DOMPurify) and must keep `rel="noopener noreferrer"` on `target="_blank"`. Rich-text links go through `sanitizeRichTextHref` or `sanitizeWebsitePublicHref`, which allow relative app paths, fragments, and `http`, `https`, or `mailto`. Help HTML uses `sanitizeHelpHtml`. Never build HTML with string concatenation of user data.
- Do not render user input as an Edge or other server-side template. Inertia pages receive resource ids, query flags, or an empty object, not records.
- Strip CR/LF from user input placed in headers, log lines, email subjects, recipients, or SMS fields. Message sending must not allow header injection.
- Validate every mutation and query with a Vine validator in `app/validators/`. Controllers use `request.validateUsing(...)` or validator `.validate(...)` for body and query. UUID `:id` params are validated by global `UuidRouteParamMiddleware`; use `params.id`. Other param shapes (`:slug`, `:appointmentId`, etc.) still need a Vine validator. Do not use raw `request.input()`, `request.only()`, or `request.all()` without a validator.
- Validate type, length, format, and range. Client Zod schemas in `_types.ts` do not replace server validation.
- Keep JSON and form body parsing limited. Multipart currently allows `20mb`. Do not raise that without a reason.

## A06: Insecure Design

- Threat-model features that touch auth, payments, customer PII, clinic records, file handling, messaging, custom domains, or partner scope before writing code. Ask what an attacker, a signed-in staff member with a limited role, or a customer of another partner could abuse.
- Use the named limiters in `start/limiter.ts`: `authThrottle`, `uploadThrottle`, `bookingThrottle`, `consultationThrottle`, `contactThrottle`, `oauthSsoThrottle`, `pinVerifyThrottle`, public form/help/feedback/invoice throttles, and `placesThrottle`. Add rate limits and bounds on expensive operations such as appointment lists, search terms, date ranges, CSV exports, and SMS sends.
- Enforce appointment kind, status, and time ordering in services. Validate price, duration, tax, and quantity on the server. Guard booking overlaps. Do not trust client prices for Stripe, Windcave, POLi, EFTPOS, vouchers, memberships, or booking fees.
- Use transactions when a write spans multiple records and a partial failure would leave inconsistent state.
- Card payments stay behind saved partner credentials and enabled payment-method settings. Platform Stripe credentials use `isSystemStripePartnerId`. SMS credit purchases must use platform Stripe (`getSystemStripe` / `SYSTEM_STRIPE_PARTNER_ID`), never partner Payment & Billing keys. Verify webhook signatures and bind events to the owning partner.
- Keep auth middleware, CSRF, validation, permission checks, and partner-scoped queries together.
- Public registration, contact, and consultation posts use reCAPTCHA v3 where the flow already does, plus `emailAbuseOrigin` on mail-bombing surfaces.
- Add functional tests for abuse cases and negative paths, including guest access, wrong passwords, inactive staff, invalid ids, and cross-partner ids. Ask before creating tests when the feature is still being debugged.
- Limit body size, and avoid sync filesystem or crypto work in request handlers.
- Schedulers, queue workers, and reminder jobs stay partner-scoped, catch job failures, and avoid unbounded sends. Outbound product email goes through `TrackedMailService`, not raw `mail.send` / `mail.sendLater`.
- Set timeouts on outbound SMTP, Twilio, Stripe, S3, ACC, and other HTTP calls.
- Uploads: enforce size limits (`#constants/upload_limits`), allowlist MIME types and extensions (`app/utils/uploader.ts` and clinic upload paths), generate server-side filenames, store on S3 or `storage/clinic`, scan with `FileMalwareScanService` when ClamAV is enabled, and never execute uploaded content. Use `uploadThrottle` on upload routes.
- Avoid `fs` calls with user-controlled paths in `readFile`, `createReadStream`, `sendFile`, and response downloads.
- Clinic mutations and single-record clinic views write `staff_action_logs` from the service via `recordStaffAction` / `recordStaffActionIfPresent`. Do not log clinical JSON, NHI, signatures, or file URLs.

## A07: Authentication Failures

- Use AdonisJS session auth with the `staff`, `partner`, `customer`, and `web` guards. Do not hand-roll authentication or add a parallel login path.
- Staff and admin login use OTP after the password step (`/staff/otp`, `/admin/verify-otp`). Customer login uses OTP. Registration uses email OTP. Keep those verifies on `authThrottle`. Screen-lock PIN verify uses `pinVerifyThrottle` keyed by staff id.
- Passwords require at least 8 characters where validators already enforce `minLength(8)`. Prefer length over complexity rules, allow password managers, and do not ship default credentials.
- Rate-limit login, OTP, and registration. Keep uniform failure messages for unknown email, inactive account, and wrong password.
- Inactive staff must not use the app. `checkPermission` rejects inactive accounts. Inactive partners log staff out in `staffContext`.
- Keep `adonis-session` `httpOnly` and `sameSite: 'lax'`, scoped to `path: '/'`. `secure` is on in production. Do not weaken `httpOnly` or SameSite. Remember-me tokens are enabled on all four guards; do not add a longer-lived parallel cookie.
- Sign in through the guard's `login(...)`, which regenerates the session. Keep configured session age and partner idle timeouts. Invalidate the session on logout. Oversized session cookies are cleared by `security_middleware`.
- This app does not use JWTs for staff sessions. Encrypted opaque tokens (`encryption.encrypt`) are used for checkout redirects, form verification cookies, OAuth `state`, and clinic local file URLs. Keep those payloads bound to the expected ids, short-lived where a TTL exists, and fail closed on decrypt errors. If JWTs are added later, pin accepted algorithms, reject `none`, validate `iss`, `aud`, and `exp`, keep lifetimes short, and rotate or revoke refresh tokens. Never put secrets in token payloads.
- Password reset or account recovery must use single-use, short-lived, unguessable tokens and the same response whether or not the account exists.
- Guest middleware keeps a signed-in user off login pages. OAuth SSO and integration OAuth callbacks stay behind `oauthSsoSecurity` / `integrationOauthSecurity` rate limits. Validate OAuth `state` after decrypt.
- Ally/Google/Microsoft/Facebook login must bind the resulting account to the intended partner or staff record. Do not fall back to a global email match that moves a customer between partners.

## A08: Software or Data Integrity Failures

- Accept JSON, validate it with Vine, and treat stored JSON as data that still needs shape checks. Do not deserialize untrusted data with unsafe native deserializers.
- Verify Stripe webhook signatures with the endpoint secret (per-partner webhook secret for partner flows). Verify Twilio signatures in production. Do not process unsigned webhooks.
- Verify integrity of downloaded artifacts and any CDN scripts with signatures, checksums, or Subresource Integrity before trusting them.
- Keep CI on pushes and pull requests to `main` and `uat`. Do not bypass pre-commit lint, typecheck, format, build, or audit checks.
- Do not let clients control trusted data such as `partnerId`, roles used for authorization, prices used for payment, or encrypted setting contents without verification.
- Bind only an explicit allowlist of fields to models. Do not pass raw request bodies into Lucid `create`, `merge`, `fill`, `Object.assign`, or spreads onto models.
- Never accept `partnerId`, `id`, password hashes, OTPs, or PINs from the client for authorization.
- Reject `__proto__`, `constructor`, and `prototype` keys. Do not deep-merge untrusted objects. Consider `Object.create(null)` for lookup maps.
- Staff pages fetch records through JSON view/list routes and TanStack Query. Do not pass records, serialized models, or lists into `inertia.render()`.
- Fetch JSON through `req` in `inertia/api/req/index.ts` (or existing page hooks), with same-origin credentials and the CSRF header. Use relative URLs.
- JSON APIs return `{ data, meta?, error? }` on success. Use DTOs, not raw ORM entities.

## A09: Security Logging and Alerting Failures

- Record login success and failure, access-control denials, staff activation and role changes, integration credential updates, payment failures, and clinic view/export events through `staff_action_logs` / admin audit logs where those resources already exist. Include timestamp, actor, action, and outcome. `staffAuditLog` and `adminAuditLog` cover request-level staff/admin activity.
- Never log secrets, passwords, OTPs, PINs, tokens, `APP_KEY`, SMTP/Twilio/Stripe credentials, full request bodies, or unnecessary customer PII. `config/logger.ts` currently has no redaction list, so do not log those fields. Clinic audit summaries may include ids, customer display name, template/file name, destination, claim number, and status. Allowed note text is plain appointment booking notes and stripped staff/customer notes only.
- Encode or strip newlines and control characters from user-controlled values before they enter a log line.
- Correspondence records store send status and a failure message. Keep those messages free of credentials and provider secrets. Sentry reports exceptions with request URL, method, and IP; do not attach secrets or clinical bodies. `shouldSkipSentryErrorReport` already drops benign probes.
- Permission denials currently `console.warn` with staff name, role, and id. Do not add secrets or clinical content to those lines.
- Keep security tests as the regression record for auth and access failures. Do not remove them to silence a failure.
- Log internal error details server-side only (`StandardErrorResponse` logs every caught error).

## A10: Mishandling of Exceptional Conditions

- On error, deny access and leave partial state unchanged. Do not default to allow in a `catch` block. Auth, guardian, and permission middleware reject unauthenticated or unauthorized requests.
- Handle missing records, invalid UUIDs (422 from `UuidRouteParamMiddleware`), decrypt failures, malformed JSON, provider failures, and ownership conflicts. `decryptConfigValues` returns an empty string when decrypt fails. Do not turn those fallbacks into a grant of access.
- Return generic errors to clients. API 5xx returns `Something went wrong on our end. Please try again later.` Validation failures return `Please check your input and try again.` Never expose stack traces, SQL errors, internal paths, or versions.
- Use transactions and atomic writes when an operation updates several rows, such as checkout, merge, or multi-record clinic writes.
- Jobs and webhooks catch failures at the boundary. Request handlers still surface validation and authorization failures. Record a failed correspondence instead of crashing the request.
- Check results of security-critical calls: hash verification, auth checks, partner-scoped lookups, webhook signatures, and decrypt results. A missing record is a denial.
- ClamAV fail-open on scanner downtime is existing behavior; infected files still return 422 `E_MALWARE_DETECTED`. Do not widen fail-open to skip MIME, size, or path checks.
- Handle process-level failures by logging so the container process manager can restart cleanly.

## Review workflow

When asked to review or audit code:

1. Map the attack surface: `start/routes.ts` and route files under `start/routes/`, staff/admin/customer/partner login and OTP, authenticated `/staff` pages and JSON routes, public booking and forms, website custom domains, `/admin`, customer dashboard, Stripe/Twilio webhooks, file uploads, clinic local files, scheduler/queue workers, and OAuth callbacks.
2. Trace untrusted data from each entry point to sinks: Lucid queries, filesystem paths, S3 keys, SMTP/Twilio/Stripe/ACC calls, rich-text HTML, JSON parsing, redirects, outbound `fetch`, process execution, and logs.
3. Check controls in order: access control and partner scope, session/OTP/CSRF/permissions, input handling and output encoding, crypto and secrets, Shield and security headers, Yarn dependencies and CI, logging and clinic audit, and error handling.
4. Report findings by severity with category, location, risk, one-sentence exploit scenario, and a minimal fix. Group duplicates. Note positive controls briefly, such as partner-scoped repositories, hidden passwords, masked payment secrets, and signed webhooks.
5. State limits: what you could not verify, including runtime config, production headers behind Cloudflare/nginx, S3 bucket policies, and dependency versions you could not inspect.

## Secure-by-default checklist for new code

- [ ] All inputs validated with Vine, including non-`:id` route params. UUID `:id` left to `UuidRouteParamMiddleware`
- [ ] Authorization checked per request and per object, scoped to session `partnerId` (or slug-resolved partner on public booking)
- [ ] New staff routes sit on the authenticated staff group with permission and ownership middleware
- [ ] Queries parameterized, no shell or eval with user data, output encoded or sanitized
- [ ] Secrets come from env, `APP_KEY`, or encrypted config, and none appear in code, logs, or masked-secret round trips
- [ ] Passwords hashed with scrypt. Tokens and ids from a CSPRNG / `uuidv7`
- [ ] TLS on outbound provider calls, certificate validation on
- [ ] Rate limits applied for login, OTP, uploads, public booking, contact, forms, and PIN verify
- [ ] Errors handled, fail closed, no sensitive detail leaked to clients
- [ ] Security and clinic events logged without sensitive data
- [ ] Dependencies vetted, pinned, and scanned with `yarn audit:check`. `yarn.lock` committed
- [ ] Cookie-authenticated mutations send `X-CSRF-TOKEN` and stay behind the matching auth group
- [ ] Cross-partner mutation tests planned: partner A cannot read or mutate partner B ids

## Quick patterns

```ts
const payload = await request.validateUsing(customerValidator)
const partnerId = resolveStaffPartnerId(ctx)
const customer = await CustomerRepository.findForPartnerOrFail(params.id, partnerId)

query.whereRaw('LOWER(email) = ?', [normalizedEmail])

const full = path.resolve(BASE_DIR, userPath)
if (!full.startsWith(BASE_DIR + path.sep)) {
  throw new Error('Invalid path')
}

const safeHtml = SecurityValidator.sanitizeHtml(input)
const href = sanitizeRichTextHref(url)

return maskSensitiveConfigValues(decryptConfigValues(config))
```

## Related OWASP resources

- OWASP ASVS: detailed verification requirements for deeper audits and compliance mapping.
- OWASP API Security Top 10: for staff/customer/admin JSON routes, including BOLA, broken function-level auth, and unrestricted resource consumption.
- OWASP Top 10 for LLM Applications: if AI features are added. Treat model output as untrusted input, and limit tool permissions.
- OWASP Cheat Sheet Series: per-topic implementation guidance for authentication, session management, SSRF prevention, and deserialization.
- HIPC / Privacy Act: clinic views, exports, and audit metadata in `.cursor/rules/clinic-audit-log.mdc` and `.cursor/rules/clinic-export-disclosure.mdc`.
- Partner tenant scope: `.cursor/rules/cross-tenant-partner-scope.mdc` and `docs/cross-tenant-sast-disposition.md`.
