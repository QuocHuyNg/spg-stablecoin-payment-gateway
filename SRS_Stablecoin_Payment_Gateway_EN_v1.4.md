# SOFTWARE REQUIREMENTS SPECIFICATION (SRS) — STABLECOIN PAYMENT GATEWAY (SPG)

- **Document ID:** `SRS-SPG-2026-EN-V1.5`
- **Version:** `1.5 (Complete English Edition — Watcher Fast-Forward & Unified Swiss Fintech UI)`
- **Release Date:** `31/12/2026`
- **Network & Token:** `Ethereum Sepolia • ERC-20 tUSDP (6 decimals)`

## 0. Document Control
### 0.1. Revision History
| Version | Date | Author | Change Summary |
| --- | --- | --- | --- |
| 1.0 | 26/11/2026 | SPG Architecture & BA Team | Initial 10-section SRS baseline (Sections 0–9) from the business & architecture proposal. |
| 1.1 | 03/12/2026 | SPG Engineering & UI/UX Team | Added Threshold Sweep, Gas Alert & RBF (+20% after 180s), On-Chain/CSV Ledger Reconciliation, Secret Rotation, Webhook Sandbox, Idempotency-Key, Audit Trail, and Fintech UI. |
| 1.2 | 03/12/2026 | SPG Blockchain Team | Deployed tUSDP (6 decimals) on Ethereum Sepolia (0x36236d0Fd0466386BfeCD7E6093aed16985F9c4f), dynamic estimateGas (+25%), BullMQ 180s lock, EIP-2255 wallet switching, and live E2E verification. |
| 1.3 | 04/12/2026 | SPG Engineering & Ops Team | Embedded Checkout inline on Shop A/B, unified HD BIP44 derivation (0 / 10-11 / 100+), Watcher 2.5s (10-block) + SSE 2s, security hardening (scrypt, rawBody HMAC, tenant Idempotency-Key, advisory locks), 18/18 tests, and 1-click scripts. |
| 1.4 | 05/12/2026 | SPG Engineering & UI/UX Team | Removed duplicate /checkout/[invoiceCode] on gateway-web; removed Testnet notice & internal UI/SRS labels; localized 100% UI to English; added sticky Left Sidebar & 10 products/shop; upgraded Fintech backgrounds & 5-decimal ETH gas display; added API-21..23 & orthogonal English diagrams (Landscape FDD & ERD). |
| 1.5 | 31/12/2026 | SPG Engineering & UI/UX Team | Added Watcher Smart Checkpoint Fast-Forward (`lag > 500 blocks`) & catch-up-gated expiry; added `API-24` (`POST /api/v1/admin/watcher/resync`) with Admin Fast-Sync button; fixed concurrent post-PAID overpayment refund coverage; added `pendingTxHash` anti-double-pay guard, `Remaining to Send`, and context-aware cancellation on Embedded Checkout; unified Portal, Merchant (4+3 balanced KPIs), and Admin Console under a Swiss Fintech design system (`IBM Plex Sans`, `#0B1120` + `#0F766E`). |

### 0.2. Glossary & Abbreviations
| Full Term | Code | Definition |
| --- | --- | --- |
| Software Requirements Specification | SRS | Comprehensive 10-section specification covering business, functional, UI/UX, architecture, and verification requirements. |
| Functional Requirement | FR | System behavior, processing logic, and responses triggered by user or external actions. |
| Non-Functional Requirement | NFR | Quality attributes including performance, security, concurrency, availability, and observability. |
| Business Rule | BR | Mandatory business policy or invariant enforced across all layers. |
| Use Case | UC | Structured actor-system interaction specification with physical triggers, normal flow, and exceptions. |
| User Story | US | Goal-oriented requirement statement formatted as: As a <Role>, I want <Goal>, so that <Business Value>. |
| Acceptance Criteria | AC | Testable Given–When–Then conditions mapped 1-to-1 from User Stories. |
| Hierarchical Deterministic Wallet (BIP44) | HD BIP44 | Deterministic wallet tree deriving index 0 (Gas Station), 10/11 (Shop A/B Refund), and 100+ (Per-invoice Deposit). |
| Replace-By-Fee | RBF | Replacing a stuck pending transaction (>180s) using the same nonce with a +20% priority fee bump. |
| Server-Sent Events | SSE | Unidirectional HTTP event stream pushing real-time confirmation progress (x/40) to Embedded Checkout. |

## 1. Business Overview
### 1.1. Business Problems
| ID | Problem | Description |
| --- | --- | --- |
| BP-01 | Order-to-Transfer Attribution | Sharing a single wallet address across orders prevents reliable attribution when customers send multiple partial or concurrent transfers. |
| BP-02 | Underpaid, Overpaid & Late Transfers | On-chain transfers cannot be reversed by the gateway; expired underpayments, overpayments, and late transfers require deterministic state rules. |
| BP-03 | Gas Cost on Small Invoices | Sweeping every small invoice immediately burns excessive ETH gas; merchants need configurable sweep thresholds. |
| BP-04 | Multi-Tenant Isolation & Custody Safety | Multiple independent shops share the gateway infrastructure while keeping treasuries locked, refund payouts owner-approved, and mnemonics isolated. |

### 1.2. Project Objectives
| ID | Business Goal | Value Delivered |
| --- | --- | --- |
| BG-01 | 100% Per-Invoice Address Isolation | Derive a dedicated HD BIP44 deposit address (index 100+) per invoice with a 15-minute block-timestamp window. |
| BG-02 | Deterministic 40-Confirmation Settlement | Require 40 sequential confirmations on Ethereum Sepolia with deep-reorg rollback protection before marking orders PAID. |
| BG-03 | Dual-Source Immutable Refund Control | Support refunds from the Invoice Wallet (cancel/late-reject) or Shop Refund Wallet (overpaid/after-sweep) with owner approval locking. |
| BG-04 | Automated Gas, Sweep & Self-Healing | Automate ETH gas top-up from Gas Station (index 0), threshold sweeping, 60s retries, and RBF (+20% after 180s). |

### 1.3. Scope
| Scope | Item | Details |
| --- | --- | --- |
| In Scope | Two Independent Storefronts | SHOP-A (TechGear Global, :3001) and SHOP-B (StyleHub Atelier, :3002) with independent order numbering and 10 products each. |
| In Scope | ERC-20 tUSDP on Sepolia | 6-decimal test stablecoin (0x36236d0Fd0466386BfeCD7E6093aed16985F9c4f) with 40-block finality and EIP-681 QR + MetaMask. |
| In Scope | Merchant & Admin Portals | Gateway Portal (:3000) with Merchant Dashboard (/merchant) and Gateway Admin Console (/admin). |
| Out of Scope | Fiat On/Off-Ramp & Multi-Chain | Fiat bank settlement, DEX swaps, and non-EVM chains are excluded from this release. |

### 1.4. Product Overview Diagram
![Product Overview](docs/assets/diagrams_en/overview_01_product_en.png)

## 2. Stakeholders & Business Access
### 2.1. Stakeholder Profiles
| ID | Role | Position | Responsibilities |
| --- | --- | --- | --- |
| SH-01 | Customer | Authenticated shop buyer | Places orders, pays tUSDP via MetaMask or QR, tracks x/40 confirmations, cancels orders, and submits refund recipient addresses. |
| SH-02 | Shop Staff | Store fulfillment operator | Looks up shop orders/invoices, updates order status (Preparing / Delivered), and proposes refunds for Owner approval. |
| SH-03 | Shop Owner | Merchant principal | Views 7 KPIs, reconciles underpaid/late invoices (+15m/Accept/Reject), sets sweep thresholds, approves/rejects refunds, manages staff, rotates secrets. |
| SH-04 | Gateway Admin | Platform operator | Onboards merchants, locks fixed treasury wallets, suspends/activates shops, monitors ETH Gas Station & Watcher lag, retries stuck background tasks. |
| SH-05 | Automated Workers | Watcher, TxWorker, WebhookWorker | Polls Sepolia every 2.5s, manages gas top-up/sweeps/refunds, executes RBF, and delivers HMAC webhooks with 5-step backoff. |

### 2.2. Business Access Matrix
| Capability | Admin | Owner | Staff | Customer | Workers |
| --- | --- | --- | --- | --- | --- |
| Place Order & Pay Invoice | No | No | No | Yes (Own Shop) | No |
| Cancel Order & Submit Refund Wallet | No | No | No | Yes (Own Order) | No |
| Lookup Orders & Update Fulfillment | No | Yes (Own Shop) | Yes (Own Shop) | No | No |
| Reconcile Late/Underpaid & Approve Refunds | No | Yes (Own Shop) | No | No | No |
| Configure Threshold Sweep & Rotate Secrets | No | Yes (Own Shop) | No | No | No |
| Onboard Merchants, Gas & Task Retry | Yes | No | No | No | No |

## 3. Business Processes & User Stories
### 3.1. BPMN 2.0 (Pure Business, 0/90/180 Orthogonal)
![BPMN Main](docs/assets/diagrams_en/bpmn_01_main_payment_en.png)
![BPMN Refund](docs/assets/diagrams_en/bpmn_02_cancel_refund_en.png)

### 3.2. User Stories
| ID | Role | User Story |
| --- | --- | --- |
| US-01 | Customer | As a Customer, I want to place an order and receive a dedicated HD invoice address with a 15-minute timer, so that my payment is unambiguously matched to my order. |
| US-02 | Customer | As a Customer, I want to pay via MetaMask or EIP-681 QR and watch live x/40 confirmations, so that I know immediately when my payment is confirmed. |
| US-03 | Customer | As a Customer, I want to cancel an unfulfilled order and provide a refund wallet, so that my funds are protected and returned safely. |
| US-04 | Customer | As a Customer, I want to retry payment on an expired unpaid invoice, so that I can complete my purchase without rebuilding my cart. |
| US-05 | Shop Staff | As a Shop Staff, I want to look up orders and update Preparing / Delivered status, so that fulfillment proceeds smoothly once payment settles. |
| US-06 | Shop Staff | As a Shop Staff, I want to propose a refund request for an order, so that the Shop Owner can review and approve payouts safely. |
| US-07 | Shop Owner | As a Shop Owner, I want to view 7 KPIs separating sales revenue from refund liabilities, so that accounting stays accurate and transparent. |
| US-08 | Shop Owner | As a Shop Owner, I want to extend (+15m once), accept, or reject underpaid/late invoices, so that edge-case transfers are resolved fairly. |
| US-09 | Shop Owner | As a Shop Owner, I want to approve or reject refund requests with immutable wallet locking, so that payouts are sent once to the verified address. |
| US-10 | Shop Owner | As a Shop Owner, I want to configure sweep thresholds and force-sweep pending tasks, so that ETH gas costs are optimized for small orders. |
| US-11 | Shop Owner | As a Shop Owner, I want to reconcile on-chain balances vs PostgreSQL and export CSV, so that on-chain holdings match off-chain books. |
| US-12 | Shop Owner | As a Shop Owner, I want to update webhook URLs, test HMAC webhooks, and rotate secrets, so that integration stays secure and observable. |
| US-13 | Gateway Admin | As a Gateway Admin, I want to onboard merchants, lock treasuries, and suspend/activate shops, so that multi-tenant operations remain isolated and governed. |
| US-14 | Gateway Admin | As a Gateway Admin, I want to monitor Gas Station (<0.05 ETH alert), Watcher lag, and retry tasks, so that the gateway maintains high uptime and self-healing. |

## 4. Functional Requirements & Use Cases
### 4.0. Functional Decomposition Diagram
![FDD](docs/assets/diagrams_en/fdd_system_decomposition_en.png)

### 4.1. Master UML Use Case Diagram
![Use Case](docs/assets/diagrams_en/uc_01_master_usecase_en.png)

### 4.2. Use Case Catalog
| ID | Name | Primary | Secondary | Priority | Goal |
| --- | --- | --- | --- | --- | --- |
| UC-01 | Place Order & Create HD Invoice | Customer | SPG API, Signer | Critical | Create or reuse an active 15m invoice with a unique BIP44 address. |
| UC-02 | Pay Stablecoin & Track 40 Confirmations | Customer | MetaMask, Watcher | Critical | Broadcast ERC-20 tUSDP transfer and stream x/40 progress via SSE. |
| UC-03 | Cancel Order & Submit Refund Wallet | Customer | Shop Auth, Owner | High | Hold sweep if funded and collect customer refund recipient address. |
| UC-04 | Order Fulfillment & Refund Proposal | Shop Staff | Shop Owner | High | Advance Preparing/Delivered states or propose a refund request. |
| UC-05 | Reconcile Underpaid / Late Invoice | Shop Owner | Customer, TxWorker | High | Extend +15m (max 1x), Accept late payment, or Reject to refund. |
| UC-06 | Approve / Reject Refund Request | Shop Owner | TxWorker, Signer | Critical | Lock recipient wallet and execute single dual-source refund on-chain. |
| UC-07 | Manage Staff, Ledger, Threshold & Webhooks | Shop Owner | Sepolia RPC | High | Manage staff, set sweep threshold, export CSV, test/replay webhooks. |
| UC-08 | Gateway Admin Onboarding & Monitoring | Gateway Admin | Watcher, TxWorker | High | Create/suspend merchants, monitor Gas Station & lag, retry tasks. |
| UC-09 | Ingest Transfer Events & Confirm 40 Blocks | Watcher | Sepolia RPC | Critical | Poll 10-block chunks every 2.5s, handle reorgs, finalize PAID. |
| UC-10 | Dynamic Gas Top-Up & Automated Sweep | TxWorker | Isolated Signer | Critical | Top up ETH from index 0, sweep tUSDP to treasury, RBF after 180s. |
| UC-11 | Execute Dual-Source Refund On-Chain | TxWorker | Isolated Signer | Critical | Send refund from Invoice Wallet or Shop Refund Wallet (index 10/11). |
| UC-12 | Deliver HMAC Webhooks with 5-Step Retry | WebhookWorker | Shop Backend | High | Sign rawBody with HMAC-SHA256 and retry 10s..15m up to 5 attempts. |

### 4.3. Detailed Use Case Specifications (UC-01 .. UC-12)

#### UC-01: Place Order & Initialize Stablecoin Invoice
- **Trigger:** Customer clicks 'Place Order & Open Checkout' in the Cart Drawer (UI-00).
- **Business Rules:** BR-01, BR-02, BR-03
- **Description:** Shop creates an order and requests an HMAC-signed invoice from SPG API; SPG returns an active 15m invoice with a dedicated BIP44 address.

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Customer fills shipping info and clicks 'Place Order & Open Checkout'. | Shop backend validates session and signs HMAC POST /api/v1/invoices. |
| 2 | System checks for an existing open invoice on the order. | If an open invoice exists, reuse it idempotently; else derive next BIP44 address (100+). |
| 3 | System persists Invoice (15m expiry) and renders UI-01. | Embedded Checkout displays amount, QR EIP-681, address, and 15m countdown. |

| Ex # | Cause | System Response |
| --- | --- | --- |
| 1 | Invalid HMAC signature or suspended merchant. | Return 401/403 and display checkout initialization error. |

#### UC-02: Pay via Web3 Wallet or QR & Track 40 Confirmations
- **Trigger:** Customer clicks 'Sign & Pay' or scans the EIP-681 QR code on UI-01.
- **Business Rules:** BR-04, BR-05, BR-06
- **Description:** Customer transfers ERC-20 tUSDP on Ethereum Sepolia and watches real-time x/40 block confirmations via SSE.

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Customer signs ERC-20 transfer(depositAddress, amount) in MetaMask. | Tx is broadcast to Sepolia; UI subscribes to SSE /stream. |
| 2 | Blockchain Watcher polls Sepolia every 2.5s (10-block chunks). | Watcher ingests Transfer event and tracks confirmations 1/40 .. 40/40. |
| 3 | Confirmations reach 40/40 within 15m block timestamp. | System marks Invoice PAID, queues SweepTask and HMAC Webhook. |

| Ex # | Cause | System Response |
| --- | --- | --- |
| 1 | Customer cancels MetaMask prompt (code 4001). | Invoice remains open; customer may retry or use QR. |

#### UC-03: Cancel Order & Submit Verified Refund Wallet
- **Trigger:** Customer clicks 'Request Order Cancellation' on UI-02 / UI-03.
- **Business Rules:** BR-08, BR-10, BR-13
- **Description:** Unpaid orders cancel immediately; funded orders set sweep_hold_flag=true and open a RefundRequest for Owner approval.

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Customer clicks 'Request Order Cancellation' and confirms. | Shop issues signed returnToken and calls POST /orders/:id/cancel. |
| 2 | System checks amountReceivedTotal. | If 0 -> CANCELLED immediately. If > 0 -> sweep_hold_flag=true + RefundRequest. |
| 3 | Customer enters refund wallet address and clicks 'Save Refund Wallet'. | Address is saved in PENDING_APPROVAL until Owner approves. |

| Ex # | Cause | System Response |
| --- | --- | --- |
| 1 | Customer tries to edit address after approval. | API returns 423 Locked (BR-10). |

#### UC-04: Order Lookup, Fulfillment & Refund Proposal
- **Trigger:** Staff clicks 'Start Preparing', 'Mark Delivered', or 'Propose Refund' in Order Fulfillment.
- **Business Rules:** BR-01, BR-09
- **Description:** Shop Staff advances order fulfillment states or submits a refund proposal for Owner review.

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Staff searches/filters orders in Order Fulfillment tab. | System returns shop-scoped orders and payment statuses. |
| 2 | Staff clicks 'Start Preparing' or 'Mark Delivered'. | PATCH /merchant/orders/:id/fulfillment updates order status. |
| 3 | Staff clicks 'Propose Refund' if needed. | System creates RefundRequest for Shop Owner approval (BR-09). |

| Ex # | Cause | System Response |
| --- | --- | --- |
| 1 | Staff calls Owner-only approve endpoint. | Guard blocks with 403 Forbidden. |

#### UC-05: Reconcile Underpaid or Late Invoice
- **Trigger:** Shop Owner clicks 'Extend +15m', 'Accept', or 'Reject & Refund' in UI-05.
- **Business Rules:** BR-07, BR-09, BR-13
- **Description:** Resolves invoices in NEEDS_RECONCILIATION due to expired underpayment or late on-chain transfers.

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Owner reviews underpaid/late invoice in Reconciliation tab. | System displays received vs expected amount and extensionCount. |
| 2 | Owner chooses Extend +15m (if underpaid & count=0), Accept, or Reject. | System shows ConfirmDialog and invokes reconcile endpoint with Idempotency-Key. |
| 3 | System updates Invoice, writes AuditLog, and triggers Sweep or Refund. | UI refreshes and reflects final state. |

| Ex # | Cause | System Response |
| --- | --- | --- |
| 1 | Extension requested when extensionCount >= 1. | Return 422 Unprocessable Entity. |

#### UC-06: Approve or Reject Refund Request
- **Trigger:** Shop Owner clicks 'Approve' or 'Reject' in Refunds tab (UI-06).
- **Business Rules:** BR-09, BR-10, BR-13
- **Description:** Owner approves a verified refund (locking recipient wallet forever and enqueuing single payout) or rejects it.

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Owner inspects refund reason, source wallet, and recipient address. | System displays full details in ConfirmDialog. |
| 2 | Owner confirms Approval. | System sets address_locked=true inside DB lock and enqueues TxWorker. |
| 3 | TxWorker executes single payout from Invoice Wallet or Shop Refund Wallet. | UI displays Refund TxHash link on Sepolia Etherscan. |

| Ex # | Cause | System Response |
| --- | --- | --- |
| 1 | Shop Refund Wallet lacks tUSDP. | Task stays AWAITING_FUNDS and auto-retries every 60s. |

#### UC-07: Manage Staff, Threshold Sweep, Ledger & Webhooks
- **Trigger:** Owner interacts with Staff, Sweep Threshold, Webhook Sandbox, or Ledger CSV controls.
- **Business Rules:** BR-01, BR-09
- **Description:** Full merchant self-service for staff RBAC, gas optimization, on-chain vs PostgreSQL reconciliation, secret rotation, and webhook debugging.

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Owner updates sweepThreshold or clicks Force Sweep All Pending. | System persists threshold and queues pending sweeps immediately. |
| 2 | Owner updates Webhook URL, runs Sandbox Test, or inspects Payload JSON. | System updates config and delivers signed test ping. |
| 3 | Owner runs On-Chain Check, downloads CSV, or rotates API/Webhook Secret. | System queries Sepolia balanceOf and returns CSV / one-time secret. |

| Ex # | Cause | System Response |
| --- | --- | --- |
| 1 | Staff attempts any Owner-only config route. | Return 403 Forbidden. |

#### UC-08: Gateway Admin Onboarding, Status & Infrastructure Ops
- **Trigger:** Admin clicks 'Add Merchant', 'Suspend/Activate', 'Save Webhook', or 'Retry All' on UI-07.
- **Business Rules:** BR-02, BR-14
- **Description:** Admin onboards shops with fixed treasuries, manages shop status, monitors Gas Station (<0.05 ETH alert), Watcher lag, and retries failed tasks.

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Admin opens Add Merchant Drawer and submits fixed Treasury address. | System creates Merchant, locks Treasury (BR-02), and returns secrets once. |
| 2 | Admin monitors ETH Gas Station gauge and Watcher block lag. | Red alert appears if Gas Station < 0.05 ETH. |
| 3 | Admin filters Needs Attention tasks and clicks Retry All. | BullMQ jobs are re-enqueued immediately. |

| Ex # | Cause | System Response |
| --- | --- | --- |
| 1 | Admin tries to approve merchant refunds. | Not permitted; business approvals belong solely to Shop Owner. |

#### UC-09: Blockchain Watcher Event Ingestion & 40-Confirmation Engine
- **Trigger:** 2.5-second polling interval tick.
- **Business Rules:** BR-04, BR-05, BR-06
- **Description:** Scans 10-block chunks from checkpoint, detects reorgs (10-block rollback), evaluates 15m deadline by block_timestamp, and finalizes PAID at 40 blocks.

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Watcher fetches latest block and compares parent hash for reorgs. | On reorg, rolls back 10 blocks and recomputes invoice totals. |
| 2 | Watcher queries ERC-20 Transfer logs matching active deposit addresses. | Inserts unique (chain_id, tx_hash, log_index) rows. |
| 3 | At 40 confirmations, evaluates total on-time amount vs expected. | Marks PAID, creates Outbox Webhook & SweepTask atomically. |

| Ex # | Cause | System Response |
| --- | --- | --- |
| 1 | Block range ahead of RPC head. | Skips cycle and retries next 2.5s. |

#### UC-10: Dynamic ETH Gas Top-Up & Automated Sweep
- **Trigger:** SweepTask queued in BullMQ or 60s recovery sweep.
- **Business Rules:** BR-08, BR-11, BR-12
- **Description:** Tops up ETH from Gas Station (index 0) if needed, sweeps tUSDP from Invoice Wallet to fixed Treasury, and applies RBF (+20% after 180s).

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | TxWorker checks sweep_hold_flag and sweepThreshold. | Holds if flagged or below threshold (unless forceSweep). |
| 2 | TxWorker estimates gas (+25%) and tops up ETH from index 0 if needed. | Gas cost is accounted per Shop. |
| 3 | Isolated Signer signs ERC-20 transfer to Treasury; TxWorker broadcasts. | Waits for 2 confirmations (status=1) and marks COMPLETED. |

| Ex # | Cause | System Response |
| --- | --- | --- |
| 1 | Gas Station ETH insufficient. | Marks AWAITING_GAS and retries every 60s. |

#### UC-11: Execute Dual-Source Refund On-Chain
- **Trigger:** Owner approves RefundRequest (UC-06).
- **Business Rules:** BR-10, BR-11, BR-12
- **Description:** Sends exact refund amount from Invoice Wallet (index 100+) or Shop Refund Wallet (index 10/11) to locked recipient address.

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | TxWorker checks source wallet tUSDP & ETH balance. | Tops up ETH from Gas Station if source is Invoice Wallet. |
| 2 | Isolated Signer signs transfer(recipientAddress, amountRefund). | TxWorker persists signed tx & nonce, then broadcasts. |
| 3 | Tx confirms 2 blocks with status=1. | RefundRequest marked COMPLETED with refundTxHash. |

| Ex # | Cause | System Response |
| --- | --- | --- |
| 1 | Shop Refund Wallet lacks tUSDP. | Retries every 60s until topped up. |

#### UC-12: HMAC Webhook Delivery & 5-Step Exponential Retry
- **Trigger:** Transactional Outbox writes WEBHOOK_DELIVERIES row.
- **Business Rules:** BR-01
- **Description:** Signs raw JSON payload with HMAC-SHA256 and delivers to Shop webhookUrl with 5-step retry (10s, 30s, 1m, 5m, 15m).

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | WebhookWorker reads delivery payload and signs X-SPG-Signature. | Sends HTTP POST with rawBody HMAC-SHA256. |
| 2 | Shop verifies signature using rawBody and updates order status. | Returns HTTP 200 OK. |
| 3 | Worker marks delivery SUCCEEDED. | Timestamp recorded. |

| Ex # | Cause | System Response |
| --- | --- | --- |
| 1 | All 5 attempts fail. | Marks EXHAUSTED; Owner/Admin may click Replay. |

### 4.4. Functional Requirements (FR-01 .. FR-24)
| ID | Requirement | Specification | UC | Priority |
| --- | --- | --- | --- | --- |
| FR-01 | Multi-Tenant Merchant Onboarding | Create merchants with immutable Treasury Wallet and unique API/Webhook credentials. | UC-08 | High |
| FR-02 | Merchant Status & Webhook Config | Allow Admin to suspend/activate merchants and update Webhook URLs. | UC-08 | Medium |
| FR-03 | Shop Staff RBAC | Allow Shop Owners to create, lock, and unlock staff accounts within their shop. | UC-07 | Medium |
| FR-04 | Idempotent Invoice Creation | Reuse active invoice on repeated clicks; derive BIP44 index 100+ on new creation. | UC-01 | Critical |
| FR-05 | Retry Expired Unpaid Invoice | Generate a fresh invoice and deposit address when an unpaid invoice expires. | UC-01 | High |
| FR-06 | Live SSE Confirmation Stream | Push transfer status and x/40 confirmation counts every 2s over SSE. | UC-02 | Critical |
| FR-07 | 2.5s Blockchain Polling & Reorg | Scan Sepolia logs in 10-block batches every 2.5s with 10-block reorg rollback. | UC-09 | Critical |
| FR-08 | 40-Block Finality & Block Timestamp | Evaluate 15-minute deadline strictly by block_timestamp and require 40 confirmations. | UC-09 | Critical |
| FR-09 | Underpaid / Overpaid / Late Routing | Route expired underpaid or late transfers to NEEDS_RECONCILIATION; auto-refund excess. | UC-05 | High |
| FR-10 | Single +15m Extension | Permit at most 1 deadline extension (+15m) per underpaid reconciliation invoice. | UC-05 | High |
| FR-11 | Accept / Reject Late Payment | Accept late funds into PAID+Sweep or reject into an Invoice-Wallet refund. | UC-05 | High |
| FR-12 | Order Cancel & Sweep Hold Flag | Cancel unpaid orders immediately; set sweep_hold_flag on funded cancellations. | UC-03 | Critical |
| FR-13 | Verified Refund Address Locking | Verify customer via Shop session returnToken; lock recipient address upon Owner approval. | UC-03, UC-06 | Critical |
| FR-14 | Dual-Source Refund Execution | Pay refunds from Invoice Wallet (unswept) or Shop Refund Wallet (post-sweep/overpaid). | UC-06, UC-11 | Critical |
| FR-15 | Automated Gas Top-Up & Sweep | Estimate gas (+25%), top up ETH from index 0, and sweep tUSDP to fixed Treasury. | UC-10 | Critical |
| FR-16 | Threshold Sweep & Force Sweep | Hold sweeps below configured sweepThreshold unless force-triggered by Owner. | UC-07, UC-10 | Medium |
| FR-17 | RBF Speed-Up & 60s Retry | Replace stuck transactions >180s with same nonce and +20% priority fee. | UC-10, UC-11 | High |
| FR-18 | HMAC Webhook & 5-Step Retry | Deliver signed webhooks with 10s, 30s, 1m, 5m, 15m backoff and manual replay. | UC-12 | High |
| FR-19 | 7 KPIs & On-Chain CSV Report | Separate sales revenue from refund liabilities; compare Sepolia balances vs PostgreSQL. | UC-07 | High |
| FR-20 | Secret Rotation & Audit Trail | Rotate API/Webhook secrets (shown once) and log all critical actions to AUDIT_LOGS. | UC-07, UC-08 | High |
| FR-21 | Webhook Sandbox Tester | Send live signed HMAC test pings and inspect HTTP status, latency, and response body. | UC-07 | Medium |
| FR-22 | Idempotency-Key Enforcement | Cache mutating financial API responses for 24h scoped by tenant and Idempotency-Key. | UC-01..UC-06 | High |
| FR-23 | Pre-Signed Tx & Sequential Nonce | Persist signed_raw_tx and increment last_reserved_nonce under PostgreSQL lock. | UC-10, UC-11 | Critical |
| FR-24 | Gateway Observability Dashboard | Monitor Gas Station balance (<0.05 ETH alert), Watcher lag, webhook rate, and task queues. | UC-08 | High |

### 4.5. Business Rules (BR-01 .. BR-28)
| ID | Rule | Enforcement |
| --- | --- | --- |
| BR-01 | Tenant Data Isolation | Every merchant query and mutation must be strictly scoped by merchant_id. |
| BR-02 | Immutable Treasury Wallet | treasury_wallet_address is locked upon merchant creation and cannot be changed. |
| BR-03 | Single Active Invoice per Order | An order can have at most one open invoice at any time (idempotent reuse). |
| BR-04 | Block-Timestamp Expiry | On-time vs late evaluation uses the on-chain block_timestamp against invoice.expires_at. |
| BR-05 | 40-Confirmation Finality | Only transfers with >= 40 confirmations count toward amount_confirmed_ontime. |
| BR-06 | Unique Transfer Ingestion | (chain_id, tx_hash, log_index) is globally unique to prevent double counting. |
| BR-07 | One-Time Extension Limit | extension_count is capped at 1 (+15 minutes) and only when received < expected. |
| BR-08 | Sweep Hold on Cancel | sweep_hold_flag=true blocks TxWorker from sweeping funds while cancellation is pending. |
| BR-09 | Owner-Only Financial Approvals | Shop Staff can propose refunds and update fulfillment, but only Shop Owner can approve payouts. |
| BR-10 | Immutable Refund Recipient | Once a RefundRequest is approved, address_locked=true forbids any further address edits. |
| BR-11 | Mnemonic Isolation | MASTER_MNEMONIC exists exclusively inside the isolated signer service (:4100). |
| BR-12 | Sequential Nonce & Pre-Signed Persistence | Nonces are reserved per signing address in PostgreSQL and raw signed tx is persisted before broadcast. |
| BR-13 | Idempotency-Key Enforcement | Mutating financial endpoints cache responses for 24h scoped by tenant and Idempotency-Key. |
| BR-14 | Gas Station Low Alert | Admin Console raises a critical alert when Gas Station balance drops below 0.05 ETH. |
| BR-15 | Sales vs Refund Liability Separation | Overpaid amounts (S - E) are excluded from salesRevenue and booked as refundLiability. |
| BR-16 | Customer Ownership Verification | Customer cancellation and refund wallet edits require a Shop-issued signed returnToken. |
| BR-17 | Fulfillment Cancellation Cutoff | Customers cannot self-cancel once order reaches PREPARING or DELIVERED. |
| BR-18 | One-Time Secret Visibility | API Secret and Webhook Secret are returned in plaintext only at creation or rotation. |
| BR-19 | Threshold Sweep Non-Blocking | Holding a sweep below sweepThreshold never blocks order fulfillment. |
| BR-20 | RBF Nonce Preservation | RBF replacements must reuse the exact original nonce with +20% priority fee. |
| BR-21 | Dynamic Gas Safety Margin | Gas estimation adds +25% buffer above eth_estimateGas with a 1.5 gwei minimum floor. |
| BR-22 | Transfer Accumulation | Multiple partial on-time transfers to the same invoice address accumulate toward amountExpected. |
| BR-23 | Reorg Recomputation | On block hash mismatch, Watcher rolls back 10 blocks and recomputes invoice totals. |
| BR-24 | Dual-Source Refund Selection | Unswept invoice funds refund from INVOICE_WALLET; swept/overpaid funds refund from SHOP_REFUND_WALLET. |
| BR-25 | Single Payout Guarantee | An approved RefundRequest can produce at most one confirmed on-chain payout transaction. |
| BR-26 | Webhook RawBody HMAC Verification | HMAC-SHA256 signatures are computed over exact raw HTTP request bytes. |
| BR-27 | 5-Step Webhook Backoff | Failed webhook deliveries retry at 10s, 30s, 1m, 5m, and 15m before EXHAUSTED. |
| BR-28 | Per-Shop Gas Accounting | Every gas top-up and sweep/refund ETH fee is attributed to its owning merchant_id. |

### 4.6. Acceptance Criteria (AC-US-01 .. AC-US-14)
| ID | US | Given | When | Then |
| --- | --- | --- | --- | --- |
| AC-US-01 | US-01 | Customer is logged into Shop A | Clicks Place Order | System creates 15m invoice with unique BIP44 index 100+ address |
| AC-US-02 | US-02 | Customer sends exact tUSDP | 40 blocks elapse on Sepolia | Invoice becomes PAID, Order moves to Awaiting Fulfillment |
| AC-US-03 | US-03 | Order is Awaiting Fulfillment | Customer requests cancellation | sweep_hold_flag=true and RefundRequest opens in AWAITING_ADDRESS |
| AC-US-04 | US-04 | Invoice is EXPIRED with 0 received | Customer clicks Retry Payment | New invoice & HD address generated; old invoice stays EXPIRED |
| AC-US-05 | US-05 | Order is Awaiting Fulfillment | Staff clicks Start Preparing / Delivered | Order status advances and customer self-cancel is locked |
| AC-US-06 | US-06 | Order has received funds | Staff clicks Propose Refund | RefundRequest is created for Shop Owner approval |
| AC-US-07 | US-07 | Shop has paid & overpaid invoices | Owner opens Dashboard Overview | 7 KPIs display exact salesRevenue separated from refundLiability |
| AC-US-08 | US-08 | Invoice is NEEDS_RECONCILIATION | Owner clicks Extend +15m once | extension_count=1 and deadline shifts +15m; 2nd click returns 422 |
| AC-US-09 | US-09 | Refund is PENDING_APPROVAL | Owner clicks Approve | address_locked=true and TxWorker sends exactly 1 refund tx |
| AC-US-10 | US-10 | sweepThreshold = 50 and invoice = 10 | Payment confirms | Sweep stays PENDING until Force Sweep is clicked |
| AC-US-11 | US-11 | Owner opens Reports tab | Clicks Export CSV | Downloads CSV comparing PostgreSQL ledger against Sepolia balanceOf |
| AC-US-12 | US-12 | Owner updates Webhook URL / Rotates secret | Clicks Save / Rotate | Config updates, new secret shown once, AuditLog recorded |
| AC-US-13 | US-13 | Admin is on UI-07 | Creates or Suspends a merchant | Treasury locked on create; status toggles ACTIVE/SUSPENDED |
| AC-US-14 | US-14 | Gas Station < 0.05 ETH or task failed | Admin views UI-07 | Red alert displays and Retry All re-queues stuck tasks |

## 5. UI/UX & Screen Flow
### 5.1. Screen Flow Diagram
![Screen Flow](docs/assets/diagrams_en/ui_00_screen_flow_en.png)

### 5.2. Design Tokens
| Group | Variable | Value | Usage |
| --- | --- | --- | --- |
| Color — Primary Brand Teal | --spg-color-primary | #0F766E (RGB: 15, 118, 110) | Primary action buttons (Pay, Approve Refund, Extend), table headers, and active sidebar items. |
| Color — Dark Header Slate | --spg-color-header | #0F172A (RGB: 15, 23, 42) | Top navigation bar and sidebar background across Storefront, Merchant, and Admin portals. |
| Color — Success Confirmed | --spg-color-success | #15803D / Bg #DCFCE7 | PAID status, 40/40 confirmations, Sweep COMPLETED, and Webhook SUCCEEDED. |
| Color — Warning / Confirming | --spg-color-warning | #B45309 / Bg #FEF3C7 | Confirming (x/40), UNDERPAID, NEEDS_RECONCILIATION, AWAITING_GAS, and AWAITING_FUNDS. |
| Color — Danger / Rejected | --spg-color-danger | #B91C1C / Bg #FEE2E2 | EXPIRED, CANCELLED, REJECTED, EXHAUSTED (5/5), and Suspend/Lock actions. |
| Typography — UI Sans-Serif | --spg-font-sans | Inter / Segoe UI / Calibri, 13–18px | High-contrast body and heading typography for financial dashboards. |
| Typography — Blockchain Mono | --spg-font-mono | Consolas / JetBrains Mono, 12.5px | 42-char Ethereum addresses, 66-char TxHashes, block numbers, BIP44 paths, and invoice codes. |
| Layout — Desktop Viewport | --spg-viewport | 1440x900px (12-col Grid) | No horizontal scrolling; responsive sticky left sidebar on Storefront and 240px sidebar on Merchant/Admin. |

### 5.3. Screen Specifications
| UI ID | Screen Name | Role | Details | Trace |
| --- | --- | --- | --- | --- |
| UI-00 | Storefront, Sticky Left Sidebar & Cart | Customer | English storefront with sticky Left Sidebar (Navigation, Category counts, Quick Filters, Wallet summary), 10 detailed products/shop, Empty State Reset Filters, Customer Login, MetaMask preview pill, and Slide-over Cart. | US-01 |
| UI-01 | Embedded Checkout | Customer | Inline on Shop origin (:3001/:3002), shows Expected/Remaining/Detected/Confirmed, EIP-681 QR, Copy Exact Amount, I've Paid Check Now, MetaMask sign/switch network, live SSE x/40 progress, and Back to My Orders. | US-02 |
| UI-02 | Embedded Cancel & Refund Wallet | Customer | Session-verified cancellation request, 5-step refund tracker, read-only source wallet indicator, editable recipient address until Owner approval. | US-03 |
| UI-03 | My Orders | Customer | Order search & status filter, Copy Order ID, Resume Checkout, Retry Payment (expired), View Invoice / TxHash for all orders, Cancel / Refund Wallet. | US-03, US-04 |
| UI-04 | Merchant Overview | Shop Owner | Fintech background, 240px sidebar, 7 clickable KPIs (ETH gas fees rounded to 5 decimals with exact tooltip), invoice search & filter, DetailDrawer with Go to Reconciliation / Force Sweep Now. | US-07 |
| UI-05 | Reconcile, Sweep & Webhook | Owner / Staff | Reconciliation actions (+15m/Accept/Reject), Sweep threshold & Force Sweep All Pending, Webhook URL update, Sandbox Tester, Payload JSON drawer, Staff Order Fulfillment tab with search/filter/Details. | US-05, US-08, US-10, US-12 |
| UI-06 | Refunds, Staff & Ledger Reports | Shop Owner | Refund status filters, Refund TxHash links, Staff account lock/unlock, On-chain vs Off-chain reconciliation refresh + CSV, Secret Rotation (shown once), Audit Trail CSV export. | US-09, US-11, US-12 |
| UI-07 | Gateway Admin Console | Gateway Admin | Fintech background, ETH Gas Station gauge (<0.05 ETH alert), Watcher lag, Webhook reliability, Merchant cards with Suspend/Activate & Webhook edit, Task filter & Retry All, Global Audit CSV. | US-13, US-14 |

## 6. System Architecture & Detailed Design
### 6.1. Entity Relationship Diagram
![ERD](docs/assets/diagrams_en/erd_01_database_schema_en.png)

### 6.2. Overall Architecture Design
![Architecture](docs/assets/diagrams_en/arch_02_overall_architecture_en.png)
| Layer | Tech | Responsibilities | Failover |
| --- | --- | --- | --- |
| 1. Presentation & Web3 Client | Next.js 15 (App Router), TypeScript, Tailwind CSS, viem | Serves Shop A/B (:3001/:3002) with Embedded Checkout and Gateway Portal (:3000) for Merchant & Admin. | On reload/reconnect, fetches latest invoice snapshot and re-establishes SSE stream. |
| 2. Application API Layer | NestJS (TypeScript), JWT/RBAC Guards, IdempotencyInterceptor | Enforces tenant isolation, HMAC invoice verification, public HD derivation, reconciliation, and Transactional Outbox. | All state transitions + Outbox rows run inside PostgreSQL ACID transactions with advisory locks. |
| 3. Blockchain Watcher | Node.js Worker, ethers.js, Block Checkpoint Engine | Polls Sepolia every 2.5s (10-block batches), enforces unique (chain_id, tx_hash, log_index), tracks 40 confirmations. | Detects block reorgs (10-block rollback) and resumes seamlessly from last_scanned_block. |
| 4. TxWorker & Isolated Signer | BullMQ Worker, Isolated Signer (:4100), ethers.js | Estimates gas (+25%), tops up ETH from index 0, sweeps tUSDP, executes dual-source refunds. | Persists sequential nonce & signed_raw_tx pre-broadcast; 60s retries & RBF (+20% after 180s). |
| 5. Webhook Worker | BullMQ Delayed Jobs, HMAC-SHA256 | Delivers signed webhook events to Shop A/B endpoints. | 5-step exponential backoff (10s..15m); manual replay from Dashboard after EXHAUSTED. |
| 6. Data & Queue Infrastructure | PostgreSQL 16 (Persistent Volume), Redis 7, Docker Compose | Stores relational ledgers, wallet indices, checkpoints, audit logs, and BullMQ queues. | Periodic PostgreSQL-to-Redis sync recovers any outbox jobs missed during restarts. |
| Package | Module | Responsibilities |
| --- | --- | --- |
| apps/backend/src/modules/merchant-access.controller.ts | Merchant & Access | Merchant onboarding, status toggle, admin observability, staff RBAC. |
| apps/backend/src/modules/payment-invoice.*  | Payment & Invoice | Invoice creation/reuse, retry expired, SSE stream, Watcher ingestion & 40-block finality. |
| apps/backend/src/modules/reconciliation-refund.* | Reconcile & Refund | Order cancel, returnToken verification, +15m extend, late accept/reject, dual-source refund approvals. |
| apps/backend/src/modules/operations-enhancements.controller.ts | Ops Enhancements | Threshold Sweep config, Force Sweep, On-chain CSV report, Secret Rotation, Webhook URL & Sandbox. |
| apps/backend/src/modules/reporting-audit.controller.ts | Reporting & Audit | 7 KPIs dashboard summary (separating revenue from refund liability) and webhook replay. |
| apps/backend/src/watcher.main.ts | Blockchain Watcher | 2.5s Sepolia polling loop, reorg rollback, and confirmation progression. |
| apps/backend/src/tx-worker.main.ts | Transaction Worker | Gas top-up, sweep execution, refund execution, 60s retry, and RBF speed-up. |
| apps/signer/src/main.ts | Isolated HD Signer | Sole holder of MASTER_MNEMONIC; BIP44 derivation and raw transaction signing (:4100). |

### 6.3. Activity Diagrams
![AD-01](docs/assets/diagrams_en/ad_01_checkout_payment_en.png)
![AD-02](docs/assets/diagrams_en/ad_02_reconciliation_en.png)
![AD-03](docs/assets/diagrams_en/ad_03_refund_process_en.png)
![AD-04](docs/assets/diagrams_en/ad_04_gas_and_sweep_en.png)

### 6.4. Domain Service Classes
| Class | Dependencies | Methods | Invariants |
| --- | --- | --- | --- |
| PaymentInvoiceService | prisma, queueService, hdWallet | createOrReuseInvoice(), retryExpired(), ingestAndEvaluateTransfer() | Enforces single active invoice per order (BR-03) and 40-block finality (BR-05). |
| ReconciliationRefundService | prisma, queueService | cancelOrder(), extendInvoiceDeadline(), resolveReconciliation(), approveRefund(), rejectRefund() | Enforces 1x extension cap (BR-07), sweep_hold_flag (BR-08), and address_locked (BR-10). |
| HdWalletService | signerClient, prisma | deriveAddress(), signTransaction() | Public derivation + HTTP calls to isolated signer (:4100); never touches mnemonic. |
| QueueService | bullmq, prisma | enqueueSweep(), enqueueRefund(), enqueueWebhook() | Transactional Outbox recovery and deterministic jobId deduplication. |

### 6.7. Physical Database Data Dictionary
| Table | Columns & Keys | Purpose |
| --- | --- | --- |
| merchants | id (PK), merchant_code (UK), name, status (ACTIVE|SUSPENDED) | Tenant root table isolating all shops. |
| merchant_configs | id (PK), merchant_id (FK 1:1), treasury_wallet_address (LOCKED), refund_wallet_address, sweep_threshold, api_key_id, webhook_url | Immutable treasury & per-shop operational settings. |
| users | id (PK), merchant_id (FK?), email (UK), password_hash (scrypt), role, status | Admin, Shop Owner, Shop Staff, and Customer accounts. |
| orders | id (PK), merchant_id (FK), merchant_order_code (UK), customer_email, amount_expected, status | Storefront order lifecycle state. |
| invoices | id (PK), order_id (FK), invoice_code (UK), deposit_address, derivation_index, amount_received_total, amount_confirmed_ontime, sweep_hold_flag, extension_count, expires_at, status | Dedicated per-attempt payment invoice (index 100+). |
| hd_wallet_addresses | id (PK), merchant_id (FK?), address (UK), derivation_path, wallet_role, last_reserved_nonce | Tracks Gas Station (0), Refund Wallets (10/11), and Invoices (100+). |
| onchain_transfers | id (PK), invoice_id (FK), (chain_id, tx_hash, log_index) UK, block_number, block_timestamp, amount, confirmations_count, is_late_transfer, status | Deduplicated Sepolia ERC-20 transfer ledger. |
| sweep_tasks | id (PK), invoice_id (FK 1:1), source_address, destination_address, amount_to_sweep, gas_topup_eth, sweep_tx_hash, nonce, sent_at, status | Automated gas top-up and treasury sweep state. |
| refund_requests | id (PK), invoice_id (FK), refund_code (UK), reason_type, source_wallet_type, recipient_address, address_locked, amount_refund, refund_tx_hash, status | Dual-source refund workflow and immutable lock. |
| webhook_deliveries | id (PK), merchant_id (FK), event_id (UK), event_type, payload_json, attempt_count, next_retry_at, status | Outbox webhook delivery & 5-step retry log. |
| blockchain_checkpoints | id (PK), chain_id, last_scanned_block, last_block_hash | Watcher cursor and reorg detection checkpoint. |
| audit_logs & idempotency_records | action_code, entity_type, entity_id, metadata_json | (scope, key) UK, response_json, expires_at | Compliance audit trail and 24h idempotency cache. |

### 6.8. Internal API Catalog & Error Codes
| ID | Endpoint | Auth | Description | Status |
| --- | --- | --- | --- | --- |
| API-01 | POST /api/v1/admin/merchants | GATEWAY_ADMIN (JWT) | Onboard new merchant, lock fixed Treasury Wallet, issue API/Webhook secrets. | 201 | 400, 403, 409 |
| API-02 | POST /api/v1/merchant/staff | MERCHANT_OWNER (JWT) | Create or lock/unlock Shop Staff account within owner's merchant. | 201 / 200 | 403, 409 |
| API-03 | POST /api/v1/invoices | Shop Backend (HMAC) | Create or idempotently reuse active 15m invoice with HD BIP44 address. | 200 / 201 | 401, 409 |
| API-04 | POST /api/v1/orders/{orderId}/retry-invoice | CUSTOMER (ReturnToken) | Create new invoice & HD address for an expired unpaid order. | 201 | 403, 409, 422 |
| API-05 | GET /api/v1/checkout/invoices/{invoiceCode} | Public / Checkout | Fetch invoice details, amounts, deadline, transfers (x/40), and refunds. | 200 | 404 |
| API-06 | GET /api/v1/checkout/invoices/{invoiceCode}/stream | Public / SSE | Live Server-Sent Events stream pushing block confirmations and status updates. | 200 text/event-stream |
| API-07 | POST /api/v1/orders/{orderId}/cancel | CUSTOMER (ReturnToken) | Cancel unpaid order immediately or hold sweep and open refund request. | 200 | 403, 409 |
| API-08 | PUT /api/v1/refunds/{refundCode}/recipient-address | CUSTOMER (ReturnToken) | Set or update refund recipient wallet prior to Owner approval. | 200 | 400, 423 |
| API-09 | POST /api/v1/merchant/invoices/{invoiceId}/extend | MERCHANT_OWNER (JWT) | Extend underpaid reconciliation invoice by +15m (max 1 time). | 200 | 403, 422 |
| API-10 | POST /api/v1/merchant/invoices/{invoiceId}/reconcile-late | MERCHANT_OWNER (JWT) | ACCEPT late transfer or REJECT to open an Invoice-Wallet refund. | 200 | 403, 409 |
| API-11 | POST /api/v1/merchant/refunds/{refundId}/approve | MERCHANT_OWNER (JWT) | Idempotently approve refund, lock recipient wallet, enqueue payout. | 200 | 403, 422 |
| API-12 | POST /api/v1/merchant/refunds/{refundId}/reject | MERCHANT_OWNER (JWT) | Reject refund request and release sweep hold flag if applicable. | 200 | 403, 409 |
| API-13 | GET /api/v1/merchant/dashboard/summary | OWNER / STAFF (JWT) | Return 7 KPIs, invoices, sweeps, refunds (with refundTxHash), and webhooks. | 200 | 403 |
| API-14 | PATCH /api/v1/merchant/config/sweep-threshold | MERCHANT_OWNER (JWT) | Update minimum sweepThreshold (0 = immediate sweep). | 200 | 400, 403 |
| API-15 | POST /api/v1/merchant/sweeps/{sweepTaskId}/force | MERCHANT_OWNER (JWT) | Force immediate sweep of a pending task below threshold. | 200 | 403, 404 |
| API-16 | GET /api/v1/merchant/reports/reconciliation | MERCHANT_OWNER (JWT) | Compare live Sepolia balances vs PostgreSQL ledger (?format=csv supported). | 200 | 403 |
| API-17 | POST /api/v1/merchant/config/rotate-secrets | MERCHANT_OWNER (JWT) | Rotate API Secret or Webhook Secret (shown once) + Audit Log. | 200 | 400, 403 |
| API-18 | POST /api/v1/merchant/webhooks/test | MERCHANT_OWNER (JWT) | Send signed HMAC webhook.test ping and return HTTP status & latency. | 200 | 403, 404 |
| API-19 | GET /api/v1/merchant/audit-logs & /admin/audit-logs | OWNER / ADMIN (JWT) | Query Audit Trail filtered by actionCode or merchant. | 200 | 403 |
| API-20 | GET /api/v1/admin/operations | GATEWAY_ADMIN (JWT) | Return Gas Station balance/alert, Watcher block lag, webhook rate & tasks. | 200 | 403 |
| API-21 | PATCH /api/v1/merchant/config/webhook-url | MERCHANT_OWNER (JWT) | Update Shop Webhook URL and record Audit Log. | 200 | 400, 403 |
| API-22 | PATCH /api/v1/admin/merchants/{merchantId}/status | GATEWAY_ADMIN (JWT) | Toggle merchant status between ACTIVE and SUSPENDED + Audit Log. | 200 | 400, 403, 404 |
| API-23 | PATCH /api/v1/admin/merchants/{merchantId}/webhook-url | GATEWAY_ADMIN (JWT) | Update merchant Webhook URL from Admin Console + Audit Log. | 200 | 400, 403, 404 |
| API-24 | POST /api/v1/admin/watcher/resync | GATEWAY_ADMIN (JWT) | Fast-sync `blockchain_checkpoints` to `head - 120` blocks on large lag + `ADMIN_WATCHER_RESYNCED` Audit Log. | 201 | 400, 403 |
| Code | HTTP | Trigger | Handling |
| --- | --- | --- | --- |
| SPG-AUTH-401 | 401 Unauthorized | Invalid HMAC signature or expired JWT token. | Reject request and require re-authentication. |
| SPG-RBAC-403 | 403 Forbidden | Cross-tenant access or Staff calling Owner-only route. | Block at JwtRolesGuard and log security event. |
| SPG-EXT-422 | 422 Unprocessable Entity | Extension attempted when extensionCount >= 1. | Reject extension; advise Accept or Reject. |
| SPG-REF-423 | 423 Locked | Customer edits refund address after Owner approval. | Reject mutation; address_locked=true is immutable. |

## 7. Non-Functional Requirements
| ID | Category | Target | Verification |
| --- | --- | --- | --- |
| NFR-01 | Watcher Latency | Blockchain Watcher polls Sepolia every 2.5s in 10-block batches. | Watcher logs & E2E timing |
| NFR-02 | SSE Real-Time Push | Checkout SSE stream pushes confirmation updates every 2s. | Browser EventSource test |
| NFR-03 | Finality Safety | 40 confirmations required before marking invoices PAID. | Watcher unit/regression tests |
| NFR-04 | Reorg Resilience | 10-block rollback & full invoice recomputation on block hash mismatch. | Reorg simulation test |
| NFR-05 | Concurrency Control | PostgreSQL pg_advisory_xact_lock + FOR UPDATE on invoice/nonce mutations. | Parallel approval tests |
| NFR-06 | Key Isolation | MASTER_MNEMONIC strictly isolated inside spg-signer (:4100). | Docker env audit |
| NFR-07 | Password Security | salted scrypt password hashing for all user accounts. | Auth unit tests |
| NFR-08 | Webhook Integrity | HMAC-SHA256 verification over rawBody bytes + 5-step retry. | Webhook signature tests |
| NFR-09 | Idempotency | 24h tenant-scoped Idempotency-Key caching on financial mutations. | Idempotency regression tests |
| NFR-10 | Self-Healing TxWorker | 60s automatic retry for AWAITING_GAS/AWAITING_FUNDS + RBF (+20% / 180s). | TxWorker logs |
| NFR-11 | Auditability | Immutable AUDIT_LOGS entries with CSV export for Merchant & Admin. | Audit Trail inspection |
| NFR-12 | Multi-Tenant Isolation | Strict merchant_id scoping on all Merchant/Customer endpoints. | RBAC cross-tenant tests |

## 8. Requirements Traceability Matrix
| RTM | AC | US | FR & BR | Entities | Verification |
| --- | --- | --- | --- | --- | --- |
| RTM-01 | AC-US-01 | US-01 | FR-01, BR-01 | orders, invoices, sweep_tasks, refund_requests | TC-01 Passed (18/18 Vitest + Live Sepolia E2E) |
| RTM-02 | AC-US-02 | US-02 | FR-02, BR-01 | orders, invoices, sweep_tasks, refund_requests | TC-02 Passed (18/18 Vitest + Live Sepolia E2E) |
| RTM-03 | AC-US-03 | US-03 | FR-03, BR-01 | orders, invoices, sweep_tasks, refund_requests | TC-03 Passed (18/18 Vitest + Live Sepolia E2E) |
| RTM-04 | AC-US-04 | US-04 | FR-04, BR-01 | orders, invoices, sweep_tasks, refund_requests | TC-04 Passed (18/18 Vitest + Live Sepolia E2E) |
| RTM-05 | AC-US-05 | US-05 | FR-05, BR-01 | orders, invoices, sweep_tasks, refund_requests | TC-05 Passed (18/18 Vitest + Live Sepolia E2E) |
| RTM-06 | AC-US-06 | US-06 | FR-06, BR-01 | orders, invoices, sweep_tasks, refund_requests | TC-06 Passed (18/18 Vitest + Live Sepolia E2E) |
| RTM-07 | AC-US-07 | US-07 | FR-07, BR-01 | orders, invoices, sweep_tasks, refund_requests | TC-07 Passed (18/18 Vitest + Live Sepolia E2E) |
| RTM-08 | AC-US-08 | US-08 | FR-08, BR-01 | orders, invoices, sweep_tasks, refund_requests | TC-08 Passed (18/18 Vitest + Live Sepolia E2E) |
| RTM-09 | AC-US-09 | US-09 | FR-09, BR-01 | orders, invoices, sweep_tasks, refund_requests | TC-09 Passed (18/18 Vitest + Live Sepolia E2E) |
| RTM-10 | AC-US-10 | US-10 | FR-10, BR-01 | orders, invoices, sweep_tasks, refund_requests | TC-10 Passed (18/18 Vitest + Live Sepolia E2E) |
| RTM-11 | AC-US-11 | US-11 | FR-11, BR-01 | orders, invoices, sweep_tasks, refund_requests | TC-11 Passed (18/18 Vitest + Live Sepolia E2E) |
| RTM-12 | AC-US-12 | US-12 | FR-12, BR-01 | orders, invoices, sweep_tasks, refund_requests | TC-12 Passed (18/18 Vitest + Live Sepolia E2E) |
| RTM-13 | AC-US-13 | US-13 | FR-13, BR-01 | orders, invoices, sweep_tasks, refund_requests | TC-13 Passed (18/18 Vitest + Live Sepolia E2E) |
| RTM-14 | AC-US-14 | US-14 | FR-14, BR-01 | orders, invoices, sweep_tasks, refund_requests | TC-14 Passed (18/18 Vitest + Live Sepolia E2E) |

## 9. Risks, Open Questions & Change Requests
| ID | Risk | Severity | Mitigation |
| --- | --- | --- | --- |
| RSK-01 | Sepolia RPC Rate Limit / Downtime | Medium | Use 10-block batching, 2.5s polling with re-entrancy guard, and checkpoint resumption. |
| RSK-02 | Blockchain Reorg After Confirmation | Low | 40-block finality + 10-block rollback recomputation in Watcher. |
| RSK-03 | Stuck Pending Sweep/Refund Tx | Medium | Automatic RBF Speed-Up (+20% fee) with same nonce after 180s. |
| RSK-04 | Gas Station ETH Exhaustion | Medium | Admin Fuel Gauge red alert < 0.05 ETH + 60s automatic task retries. |
| ID | Topic | Resolution |
| --- | --- | --- |
| OQ-01 | Token Decimals | Resolved: ERC-20 tUSDP uses 6 decimals (`10^6` base units). |
| OQ-02 | Confirmation Formula | Resolved: `confirmations = latestBlock - txBlock + 1`, target `40` blocks. |
| OQ-03 | Customer Verification for Refunds | Resolved: Signed Shop session `returnToken` (cannot be spoofed by MetaMask alone). |
| OQ-04 | RBF Speed-Up Threshold | Resolved: Replace stuck tx after `180s` with `+20%` priority fee. |
| OQ-05 | Extension Limit | Resolved: Max 1 extension (+15m) only for underpaid expired reconciliation invoices. |
| OQ-06 | Overpayment Accounting | Resolved: Excluded from salesRevenue; swept to Treasury and refunded via Shop Refund Wallet. |
| OQ-07 | Cancel Cutoff | Resolved: Allowed up to AWAITING_FULFILLMENT; blocked at PREPARING/DELIVERED. |
| OQ-08 | HD BIP44 Allocation | Resolved: Index 0 Gas Station, 10/11 Shop A/B Refund, 100+ Invoice Deposit. |
| OQ-09 | Gas Estimation Buffer | Resolved: eth_estimateGas * 1.25 with 1.5 gwei minimum priority floor. |
| OQ-10 | Gas Station Alert Threshold | Resolved: Red alert in Admin Console when balance < 0.05 ETH. |
| OQ-11 | Old Invoice Monitoring | Resolved: Watcher continues monitoring all generated invoice addresses for late transfers. |
