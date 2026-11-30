# YZAGO Lending

Single-owner, Android-first, offline-first lending records PWA.

## Architecture
- Static HTML/CSS/JavaScript.
- IndexedDB for all customer, PAUTANG, PALISTA, and payment records.
- Service Worker for offline application shell.
- No backend API, no D1, no cloud database, and no multi-tenant SaaS.
- Currency stored as integer centavos.

## Current foundation
- Large-text mobile-first dashboard with PAUTANG, PALISTA, customer counts, expected-today and overdue summaries.
- One customer master record can have many PAUTANG loans and PALISTA goods/cash entries.
- Per-entry payment recording and running outstanding balance.
- Customer ledger and consolidated SMS reminder with Copy and Open SMS actions.
- Export/restore JSON backup.
- Installable PWA shell and offline caching.

## Install / test
Serve through HTTPS or localhost. For local testing: `python -m http.server 8080`. Open `http://localhost:8080`. Deploy static files to an HTTPS host for Android Chrome installation, then choose Install app / Add to Home screen.

## Important: not production-ready yet
Do not enter real financial records until these remaining safeguards are implemented and tested:
1. Owner PIN/password gate, secure session lock and protection against unauthorized device access.
2. Encrypted backups and tested restore workflow. Current JSON export is plaintext and contains personal/financial data.
3. Atomic payment allocation, correction/reversal workflow, immutable audit and full archive/restore.
4. PALISTA settlement allocation policy (oldest-first or owner-selected entry) and expected-date behavior when many entries belong to one running customer balance.
5. PAUTANG installment schedule, daily due breakdown, charges/interest disclosure fields and Philippine regulatory review.
6. Date handling and money-calculation tests; backup integrity checks.
7. Android device testing: offline cold-start, storage eviction, SMS intent compatibility, font scaling and data recovery.

## Operational limitations
- SMS composer is opened for the owner to review and send. The app does not silently send SMS.
- No reliable background notification scheduler is included. Due/overdue accounts are calculated when the app is opened.
- Data is local to the Android browser/app storage. Clearing browser data, uninstalling, device reset or device loss can erase it. Back up to a separate safe location regularly.
- PWA static hosting is needed for installation/update, but the app does not need internet for day-to-day record entry after first load.
