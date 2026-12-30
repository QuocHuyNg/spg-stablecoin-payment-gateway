# AGENTS.md — SPG (Stablecoin Payment Gateway)

This file provides repository-specific guidance for AI coding agents working in `d:\SPG`.

## 1. Architecture & Services

SPG is a multi-tenant ERC-20 (`tUSDP`, 6 decimals, Sepolia `0x36236d0Fd0466386BfeCD7E6093aed16985F9c4f`) payment gateway monorepo orchestrated via `docker-compose.yml`:

| Service / App | Path | Port | Role |
| --- | --- | --- | --- |
| `api` | `apps/backend` | `4000` | NestJS REST + SSE API (`src/main.ts`) |
| `watcher` | `apps/backend` | — | Sepolia ERC-20 transfer polling (`2.5s` cycle, `10-block` batches), Smart Checkpoint Fast-Forward (`lag > 500 blocks`), safe catch-up expiry & 40-confirmation tracking (`src/watcher.main.ts`) |
| `tx-worker` | `apps/backend` | — | BullMQ worker for ETH gas top-up, sweeping (`SweepTask`), refunds (`RefundRequest`), and RBF speed-up (`src/tx-worker.main.ts`) |
| `webhook-worker` | `apps/backend` | — | BullMQ worker for HMAC-signed merchant webhooks (`5-step` retry) |
| `signer` | `apps/signer` | `4100` (internal) | Isolated HD wallet signer (`MASTER_MNEMONIC` must stay isolated here only) |
| `gateway-web` | `apps/gateway-web` | `3000` | Gateway Portal (`/`), Merchant Dashboard (`/merchant`), Admin Console (`/admin`) |
| `shop-a` / `shop-b` | `apps/shop-web` | `3001` / `3002` | Multi-storefront (`SHOP-A` TechGear Global, `SHOP-B` StyleHub Atelier) with Embedded Checkout (`src/components/embedded-checkout.tsx`) |
| `postgres` / `redis` | — | `5432` / `6379` | PostgreSQL 16 + Redis 7 persistence |

### HD BIP44 Wallet Derivation
- Index `0`: Gas Station (`0x31aC242192F2fA8223c0Be893fD839Dc0c4EBd98`)
- Index `10`: Shop A Refund Wallet (`0xeBAd455C3624C31A3120A81B04a9C787E085F611`)
- Index `11`: Shop B Refund Wallet (`0x9a0274Ef9E4253e1278C452522E1e23914465975`)
- Index `100+`: Dedicated per-invoice deposit wallets

## 2. Build & Verification Commands (Windows)

PowerShell ExecutionPolicy blocks `npm.ps1` on this machine. **Always use `npm.cmd`** and PowerShell `;` chaining:

```powershell
npm.cmd --prefix "d:\SPG\apps\backend" run build
npm.cmd --prefix "d:\SPG\apps\gateway-web" run build
npm.cmd --prefix "d:\SPG\apps\shop-web" run build
```

## 3. Docker & Local Runtime Rules

- Docker containers run **baked production builds** (source directories are not bind-mounted). Code edits on Windows will **not** take effect inside running containers until rebuilt:
  - Daily start/stop: `START_SPG.bat` / `STOP_SPG.bat`
  - Rebuild after code edits: `REBUILD_SPG.bat`
- **Windows ↔ WSL2 port-forwarding:** If `localhost:3000`/`3001`/`3002` hang (`000`) after repeated in-place container recreates while containers are `Up`, run `STOP_SPG.bat`, restart Docker Desktop (or run `wsl --shutdown` in a clean PowerShell prompt and reopen Docker Desktop), then run `START_SPG.bat`.

## 4. UI/UX & Seeded Data Conventions

- **Language & Cleanliness:** Keep all customer/merchant/admin UI text in **English**. Do **not** re-add the top `TestnetNotice` warning banner or internal spec annotations (`UI-00..07`, `SRS`, `Idea *`, `API-*`, `UC-*`, `BR-*`) to visible UI labels.
- **Unified Fintech Visual System (`gateway-web`):** Maintain the unified Minimalism & Swiss Fintech design system across `/`, `/merchant`, and `/admin` (`IBM Plex Sans` + `JetBrains Mono`, Obsidian Slate `#0B1120`, Deep Teal `#0F766E`, clean `#F8FAFC` canvas, balanced 4+3 Merchant KPI rows without rainbow top borders).
- **Checkout Architecture:** All customer payment and refund wallet flows live in `apps/shop-web/src/components/embedded-checkout.tsx` on the Shop origin (`:3001`, `:3002`), including `pendingTxHash` double-pay protection, `Remaining to Send`, and context-aware cancellation buttons. Do not recreate a duplicate `/checkout/[invoiceCode]` route on `gateway-web`.
- **Seeded Demo Accounts (`prisma/seed.mjs`):** Keep `defaultCustomer` in `apps/shop-web/src/lib/store-catalog.ts` aligned with `prisma/seed.mjs`:
  - Shop A Customer: `khachhang.a@techgear.vn` / `Customer@123`
  - Shop B Customer: `khachhang.b@fashionhub.vn` / `Customer@123`
  - Shop A Owner / Staff: `owner@shop-a.vn` (`Owner@123`) / `staff@shop-a.vn` (`Staff@123`)
  - Gateway Admin: `admin@spg-gateway.io` / `Admin@123`

## 5. Security & Documentation Integrity

- **Never** read or print secrets from `.env` (`MASTER_MNEMONIC`, `JWT_SECRET`, `SIGNER_INTERNAL_TOKEN`, `RETURN_TOKEN_SECRET`) in responses or logs.
- Keep `SRS_Stablecoin_Payment_Gateway_v1.0.md` and the Python SRS generator scripts (`scripts/srs_content_part1.py`, `part2.py`, `part3.py`) synchronized when adding features or API endpoints.

