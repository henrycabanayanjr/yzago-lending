# TALAAN Licensing API

Dedicated licensing service for the TALAAN offline-first sari-sari store PWA.

## Data boundary
This D1 database stores voucher hashes, activation/license records, owner/store registration details, and device assignment only. It must never store customer, PAUTANG, PALISTA, payment, or collection records.

## Deploy
1. Create a dedicated Cloudflare D1 database named `talaan-db`.
2. Replace the placeholder database ID in `wrangler.toml`.
3. Apply migrations: `npx wrangler d1 migrations apply talaan-db --remote`.
4. Configure Worker secrets:
   - `TALAAN_SUPER_ADMIN_KEY`: same random secret as the central `api.yzago.com` Worker secret `TALAAN_SUPER_ADMIN_KEY`.
   - `LICENSE_SIGNING_PRIVATE_JWK`: private P-256 JWK used to sign permanent offline license payloads. Keep private; never expose it to the PWA or commit it.
5. Deploy: `npx wrangler deploy`.
6. Add `talaan-api.yzago.com` custom domain in Cloudflare if Wrangler does not create it automatically.

Generate a P-256 signing key pair in a secure local environment with Web Crypto. Store only the private JWK as the Worker secret. Embed only the public JWK in the PWA when implementing offline signature verification.

## Routes
- `GET /api/health`
- `POST /api/v1/license/activate`
- `POST /api/v1/license/check`
- `GET /api/v1/central-admin/vouchers` (central gateway only)
- `POST /api/v1/central-admin/vouchers` (central gateway only)
- `POST /api/v1/central-admin/vouchers/:id/cancel` (central gateway only)
- `POST /api/v1/central-admin/licenses/:id/transfer` (central gateway only)

A PWA device identifier is browser-generated, not a hardware identifier. Device transfer/revocation can only be enforced on a device after it reconnects. The local customer ledger remains in IndexedDB and is never sent to this API.
