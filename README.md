# YZAGO Lending

Single-owner, Android-first, offline-first lending records PWA.

## Architecture
- Static HTML/CSS/JavaScript hosted on GitHub Pages.
- IndexedDB for customer, PAUTANG, PALISTA, payment, settings, reminder and audit records.
- Service Worker for app-shell caching and offline use after the first successful load.
- No backend API, D1, cloud database, customer login, or multi-tenant SaaS.
- Currency is stored as integer centavos.

## Implemented
- Large-text mobile-first dashboard with PAUTANG, PALISTA, customer counts, expected-today and overdue summaries.
- One customer master record can have many PAUTANG loans and PALISTA goods/cash entries.
- Customer ledger and consolidated SMS reminder with Copy and Open SMS actions. SMS is never sent silently.
- Owner PIN gate with hashed PIN verifier, manual lock button, and five-minute inactivity lock.
- Encrypted backup export using PBKDF2-SHA-256 key derivation and AES-256-GCM authenticated encryption.
- Encrypted backup restore validates the encrypted envelope and record structure, then merges records in one IndexedDB read/write transaction.
- Payment recording validates the current balance and writes the payment, account completion state, and audit entry in one IndexedDB transaction.
- Payment history is visible in the customer ledger. Full payment reversals require a reason and owner confirmation, restore the outstanding balance, and create an audit entry.
- Completed and archived records can be archived or restored without deleting their financial history.
- PAUTANG loans support 7, 15, 30, 60, or 90-day terms with daily, weekly, biweekly, monthly, or one-time repayment schedules.
- Installment amounts are calculated from the agreed total in integer centavos; the final installment absorbs rounding differences.
- Dashboard due-today and overdue PAUTANG figures are based on unpaid scheduled installments. Recorded payments are applied to the oldest installments first.
- Completed loan and PALISTA records retain completion timestamps for the existing completed-record view.
- Installable PWA manifest with YZAGO icon and versioned offline app-shell cache.

- PAUTANG includes a live written-term disclosure showing cash released, agreed simple interest and basis, dates, charges, total repayment, and each scheduled installment.
- Saving a new PAUTANG requires the owner to confirm that the borrower received and signed a written copy of those exact terms. The confirmation timestamp and disclosure snapshot are retained in the loan record and audit log.
- The app does not capture the borrower's actual signature. Keep the separately signed paper or signed electronic agreement and provide the borrower a copy.
- PAUTANG interest is calculated as simple prorated interest; the app does not compound unpaid interest or add unagreed late fees.

## Security limitations — read before using real records
- The owner PIN is an app-level access barrier only. It does not encrypt IndexedDB records at rest and is not a substitute for Android device security.
- A technically capable person with access to the device/browser developer tools may bypass the UI gate or inspect local browser storage.
- Encrypted backup files are protected by a separate password. Use at least 10 characters, store the password separately, and do not lose it; it cannot be recovered.
- Keep Android screen lock enabled. Never use a shared or publicly accessible device.
- Local browser storage may be erased by clearing site data, uninstalling, device reset, or device loss. Keep encrypted backups in a separate safe location.

## Still to complete and verify before production financial use
1. Partial payment corrections and protected permanent deletion for erroneous/duplicate records.
3. PALISTA customer-level settlement policy (oldest-first or owner-selected entry) and clear handling of multiple expected payment dates.
4. PAUTANG schedule preview/detail view and owner-facing edit/cancel workflow for incorrect schedules.
5. Philippine legal and regulatory review of lending terms, disclosures, privacy handling, and record retention.
6. Automated tests for money arithmetic, dates, payment allocation, backup integrity, and data migration.
7. Real Android testing: offline cold start, app update/cache refresh, storage persistence, SMS compatibility, font scaling, and restore on a replacement device.
8. Recovery procedure for forgotten PIN. A forgotten PIN must not silently erase records.

**Do not enter real borrower data until the remaining work and device-level security review are complete.** This deployment is currently a preview for usability testing.

## Install / test
Open the GitHub Pages URL over HTTPS in Android Chrome and choose Install app / Add to Home screen. For local testing, serve the repository over localhost; service workers require HTTPS or localhost.
