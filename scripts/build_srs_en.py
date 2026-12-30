# -*- coding: utf-8 -*-
"""Build FULL 70+ Page 10-Section English SRS (Markdown + Word DOCX with Landscape FDD & ERD)."""
from __future__ import annotations

from pathlib import Path
import sys
from docx import Document
from docx.enum.section import WD_ORIENT, WD_SECTION
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor

sys.path.insert(0, r"C:\Users\Huy\.gemini\config\skills\srs-unihome-10m\scripts")
from docx_srs_kit import (
    BORDER_HEX,
    DARK_TEXT,
    SUBHDR_HEX,
    TEAL_HEX,
    TEAL_TEXT,
    ZEBRA_HEX,
    add_image_with_caption,
    add_toc_page,
    set_cell_bg,
    set_cell_margins,
    set_table_borders,
)
from srs_en_data import (
    AC_FULL_EN,
    ALGORITHMS_EN,
    ARCH_LAYERS_EN,
    BR_FULL_EN,
    CLASS_SPECS_EN,
    DATA_DICT_EN,
    DESIGN_TOKENS_EN,
    ERROR_CODES_EN,
    FR_FULL_EN,
    NFR_FULL_EN,
    OQS_FULL_EN,
    PKG_MAP_EN,
    RISKS_EN,
    RTM_FULL_EN,
    UNIFIED_UCS_EN,
)

ROOT = Path(r"d:\SPG")
DIAG_EN = ROOT / "docs" / "assets" / "diagrams_en"
DIAG_COMMON = ROOT / "docs" / "assets" / "diagrams"
SHOT_DIR = ROOT / "docs" / "assets" / "screenshots"
MD_OUT = ROOT / "SRS_Stablecoin_Payment_Gateway_EN_v1.5.md"
DOCX_OUT = ROOT / "SRS_Stablecoin_Payment_Gateway_EN_Full_v1.4.docx"

REVISION_HISTORY_EN = [
    ["1.0", "26/11/2026", "SPG Architecture & BA Team", "Initial 10-section SRS baseline (Sections 0–9) from the business & architecture proposal."],
    ["1.1", "03/12/2026", "SPG Engineering & UI/UX Team", "Added Threshold Sweep, Gas Alert & RBF (+20% after 180s), On-Chain/CSV Ledger Reconciliation, Secret Rotation, Webhook Sandbox, Idempotency-Key, Audit Trail, and Fintech UI."],
    ["1.2", "03/12/2026", "SPG Blockchain Team", "Deployed tUSDP (6 decimals) on Ethereum Sepolia (0x36236d0Fd0466386BfeCD7E6093aed16985F9c4f), dynamic estimateGas (+25%), BullMQ 180s lock, EIP-2255 wallet switching, and live E2E verification."],
    ["1.3", "04/12/2026", "SPG Engineering & Ops Team", "Embedded Checkout inline on Shop A/B, unified HD BIP44 derivation (0 / 10-11 / 100+), Watcher 2.5s (10-block) + SSE 2s, security hardening (scrypt, rawBody HMAC, tenant Idempotency-Key, advisory locks), 18/18 tests, and 1-click scripts."],
    ["1.4", "05/12/2026", "SPG Engineering & UI/UX Team", "Removed duplicate /checkout/[invoiceCode] on gateway-web; removed Testnet notice & internal UI/SRS labels; localized 100% UI to English; added sticky Left Sidebar & 10 products/shop; upgraded Fintech backgrounds & 5-decimal ETH gas display; added API-21..23 & orthogonal English diagrams (Landscape FDD & ERD)."],
]

GLOSSARY_EN = [
    ["Software Requirements Specification", "SRS", "Comprehensive 10-section specification covering business, functional, UI/UX, architecture, and verification requirements."],
    ["Functional Requirement", "FR", "System behavior, processing logic, and responses triggered by user or external actions."],
    ["Non-Functional Requirement", "NFR", "Quality attributes including performance, security, concurrency, availability, and observability."],
    ["Business Rule", "BR", "Mandatory business policy or invariant enforced across all layers."],
    ["Use Case", "UC", "Structured actor-system interaction specification with physical triggers, normal flow, and exceptions."],
    ["User Story", "US", "Goal-oriented requirement statement formatted as: As a <Role>, I want <Goal>, so that <Business Value>."],
    ["Acceptance Criteria", "AC", "Testable Given–When–Then conditions mapped 1-to-1 from User Stories."],
    ["Hierarchical Deterministic Wallet (BIP44)", "HD BIP44", "Deterministic wallet tree deriving index 0 (Gas Station), 10/11 (Shop A/B Refund), and 100+ (Per-invoice Deposit)."],
    ["Replace-By-Fee", "RBF", "Replacing a stuck pending transaction (>180s) using the same nonce with a +20% priority fee bump."],
    ["Server-Sent Events", "SSE", "Unidirectional HTTP event stream pushing real-time confirmation progress (x/40) to Embedded Checkout."],
]

BUSINESS_PROBLEMS_EN = [
    ["BP-01", "Order-to-Transfer Attribution", "Sharing a single wallet address across orders prevents reliable attribution when customers send multiple partial or concurrent transfers."],
    ["BP-02", "Underpaid, Overpaid & Late Transfers", "On-chain transfers cannot be reversed by the gateway; expired underpayments, overpayments, and late transfers require deterministic state rules."],
    ["BP-03", "Gas Cost on Small Invoices", "Sweeping every small invoice immediately burns excessive ETH gas; merchants need configurable sweep thresholds."],
    ["BP-04", "Multi-Tenant Isolation & Custody Safety", "Multiple independent shops share the gateway infrastructure while keeping treasuries locked, refund payouts owner-approved, and mnemonics isolated."],
]

OBJECTIVES_EN = [
    ["BG-01", "100% Per-Invoice Address Isolation", "Derive a dedicated HD BIP44 deposit address (index 100+) per invoice with a 15-minute block-timestamp window."],
    ["BG-02", "Deterministic 40-Confirmation Settlement", "Require 40 sequential confirmations on Ethereum Sepolia with deep-reorg rollback protection before marking orders PAID."],
    ["BG-03", "Dual-Source Immutable Refund Control", "Support refunds from the Invoice Wallet (cancel/late-reject) or Shop Refund Wallet (overpaid/after-sweep) with owner approval locking."],
    ["BG-04", "Automated Gas, Sweep & Self-Healing", "Automate ETH gas top-up from Gas Station (index 0), threshold sweeping, 60s retries, and RBF (+20% after 180s)."],
]

SCOPE_EN = [
    ["In Scope", "Two Independent Storefronts", "SHOP-A (TechGear Global, :3001) and SHOP-B (StyleHub Atelier, :3002) with independent order numbering and 10 products each."],
    ["In Scope", "ERC-20 tUSDP on Sepolia", "6-decimal test stablecoin (0x36236d0Fd0466386BfeCD7E6093aed16985F9c4f) with 40-block finality and EIP-681 QR + MetaMask."],
    ["In Scope", "Merchant & Admin Portals", "Gateway Portal (:3000) with Merchant Dashboard (/merchant) and Gateway Admin Console (/admin)."],
    ["Out of Scope", "Fiat On/Off-Ramp & Multi-Chain", "Fiat bank settlement, DEX swaps, and non-EVM chains are excluded from this release."],
]

STAKEHOLDERS_EN = [
    ["SH-01", "Customer", "Authenticated shop buyer", "Places orders, pays tUSDP via MetaMask or QR, tracks x/40 confirmations, cancels orders, and submits refund recipient addresses."],
    ["SH-02", "Shop Staff", "Store fulfillment operator", "Looks up shop orders/invoices, updates order status (Preparing / Delivered), and proposes refunds for Owner approval."],
    ["SH-03", "Shop Owner", "Merchant principal", "Views 7 KPIs, reconciles underpaid/late invoices (+15m/Accept/Reject), sets sweep thresholds, approves/rejects refunds, manages staff, rotates secrets."],
    ["SH-04", "Gateway Admin", "Platform operator", "Onboards merchants, locks fixed treasury wallets, suspends/activates shops, monitors ETH Gas Station & Watcher lag, retries stuck background tasks."],
    ["SH-05", "Automated Workers", "Watcher, TxWorker, WebhookWorker", "Polls Sepolia every 2.5s, manages gas top-up/sweeps/refunds, executes RBF, and delivers HMAC webhooks with 5-step backoff."],
]

ACCESS_MATRIX_EN = [
    ["Place Order & Pay Invoice", "No", "No", "No", "Yes (Own Shop)", "No"],
    ["Cancel Order & Submit Refund Wallet", "No", "No", "No", "Yes (Own Order)", "No"],
    ["Lookup Orders & Update Fulfillment", "No", "Yes (Own Shop)", "Yes (Own Shop)", "No", "No"],
    ["Reconcile Late/Underpaid & Approve Refunds", "No", "Yes (Own Shop)", "No", "No", "No"],
    ["Configure Threshold Sweep & Rotate Secrets", "No", "Yes (Own Shop)", "No", "No", "No"],
    ["Onboard Merchants, Gas & Task Retry", "Yes", "No", "No", "No", "No"],
]

USER_STORIES_EN = [
    ["US-01", "Customer", "place an order and receive a dedicated HD invoice address with a 15-minute timer", "my payment is unambiguously matched to my order"],
    ["US-02", "Customer", "pay via MetaMask or EIP-681 QR and watch live x/40 confirmations", "I know immediately when my payment is confirmed"],
    ["US-03", "Customer", "cancel an unfulfilled order and provide a refund wallet", "my funds are protected and returned safely"],
    ["US-04", "Customer", "retry payment on an expired unpaid invoice", "I can complete my purchase without rebuilding my cart"],
    ["US-05", "Shop Staff", "look up orders and update Preparing / Delivered status", "fulfillment proceeds smoothly once payment settles"],
    ["US-06", "Shop Staff", "propose a refund request for an order", "the Shop Owner can review and approve payouts safely"],
    ["US-07", "Shop Owner", "view 7 KPIs separating sales revenue from refund liabilities", "accounting stays accurate and transparent"],
    ["US-08", "Shop Owner", "extend (+15m once), accept, or reject underpaid/late invoices", "edge-case transfers are resolved fairly"],
    ["US-09", "Shop Owner", "approve or reject refund requests with immutable wallet locking", "payouts are sent once to the verified address"],
    ["US-10", "Shop Owner", "configure sweep thresholds and force-sweep pending tasks", "ETH gas costs are optimized for small orders"],
    ["US-11", "Shop Owner", "reconcile on-chain balances vs PostgreSQL and export CSV", "on-chain holdings match off-chain books"],
    ["US-12", "Shop Owner", "update webhook URLs, test HMAC webhooks, and rotate secrets", "integration stays secure and observable"],
    ["US-13", "Gateway Admin", "onboard merchants, lock treasuries, and suspend/activate shops", "multi-tenant operations remain isolated and governed"],
    ["US-14", "Gateway Admin", "monitor Gas Station (<0.05 ETH alert), Watcher lag, and retry tasks", "the gateway maintains high uptime and self-healing"],
]

UC_LIST_EN = [
    ["UC-01", "Place Order & Create HD Invoice", "Customer", "SPG API, Signer", "Critical", "Create or reuse an active 15m invoice with a unique BIP44 address."],
    ["UC-02", "Pay Stablecoin & Track 40 Confirmations", "Customer", "MetaMask, Watcher", "Critical", "Broadcast ERC-20 tUSDP transfer and stream x/40 progress via SSE."],
    ["UC-03", "Cancel Order & Submit Refund Wallet", "Customer", "Shop Auth, Owner", "High", "Hold sweep if funded and collect customer refund recipient address."],
    ["UC-04", "Order Fulfillment & Refund Proposal", "Shop Staff", "Shop Owner", "High", "Advance Preparing/Delivered states or propose a refund request."],
    ["UC-05", "Reconcile Underpaid / Late Invoice", "Shop Owner", "Customer, TxWorker", "High", "Extend +15m (max 1x), Accept late payment, or Reject to refund."],
    ["UC-06", "Approve / Reject Refund Request", "Shop Owner", "TxWorker, Signer", "Critical", "Lock recipient wallet and execute single dual-source refund on-chain."],
    ["UC-07", "Manage Staff, Ledger, Threshold & Webhooks", "Shop Owner", "Sepolia RPC", "High", "Manage staff, set sweep threshold, export CSV, test/replay webhooks."],
    ["UC-08", "Gateway Admin Onboarding & Monitoring", "Gateway Admin", "Watcher, TxWorker", "High", "Create/suspend merchants, monitor Gas Station & lag, retry tasks."],
    ["UC-09", "Ingest Transfer Events & Confirm 40 Blocks", "Watcher", "Sepolia RPC", "Critical", "Poll 10-block chunks every 2.5s, handle reorgs, finalize PAID."],
    ["UC-10", "Dynamic Gas Top-Up & Automated Sweep", "TxWorker", "Isolated Signer", "Critical", "Top up ETH from index 0, sweep tUSDP to treasury, RBF after 180s."],
    ["UC-11", "Execute Dual-Source Refund On-Chain", "TxWorker", "Isolated Signer", "Critical", "Send refund from Invoice Wallet or Shop Refund Wallet (index 10/11)."],
    ["UC-12", "Deliver HMAC Webhooks with 5-Step Retry", "WebhookWorker", "Shop Backend", "High", "Sign rawBody with HMAC-SHA256 and retry 10s..15m up to 5 attempts."],
]

UI_SPECS_EN = [
    ["UI-00", "Storefront, Sticky Left Sidebar & Cart", "Customer", "English storefront with sticky Left Sidebar (Navigation, Category counts, Quick Filters, Wallet summary), 10 detailed products/shop, Empty State Reset Filters, Customer Login, MetaMask preview pill, and Slide-over Cart.", "US-01"],
    ["UI-01", "Embedded Checkout", "Customer", "Inline on Shop origin (:3001/:3002), shows Expected/Remaining/Detected/Confirmed, EIP-681 QR, Copy Exact Amount, I've Paid Check Now, MetaMask sign/switch network, live SSE x/40 progress, and Back to My Orders.", "US-02"],
    ["UI-02", "Embedded Cancel & Refund Wallet", "Customer", "Session-verified cancellation request, 5-step refund tracker, read-only source wallet indicator, editable recipient address until Owner approval.", "US-03"],
    ["UI-03", "My Orders", "Customer", "Order search & status filter, Copy Order ID, Resume Checkout, Retry Payment (expired), View Invoice / TxHash for all orders, Cancel / Refund Wallet.", "US-03, US-04"],
    ["UI-04", "Merchant Overview", "Shop Owner", "Fintech background, 240px sidebar, 7 clickable KPIs (ETH gas fees rounded to 5 decimals with exact tooltip), invoice search & filter, DetailDrawer with Go to Reconciliation / Force Sweep Now.", "US-07"],
    ["UI-05", "Reconcile, Sweep & Webhook", "Owner / Staff", "Reconciliation actions (+15m/Accept/Reject), Sweep threshold & Force Sweep All Pending, Webhook URL update, Sandbox Tester, Payload JSON drawer, Staff Order Fulfillment tab with search/filter/Details.", "US-05, US-08, US-10, US-12"],
    ["UI-06", "Refunds, Staff & Ledger Reports", "Shop Owner", "Refund status filters, Refund TxHash links, Staff account lock/unlock, On-chain vs Off-chain reconciliation refresh + CSV, Secret Rotation (shown once), Audit Trail CSV export.", "US-09, US-11, US-12"],
    ["UI-07", "Gateway Admin Console", "Gateway Admin", "Fintech background, ETH Gas Station gauge (<0.05 ETH alert), Watcher lag, Webhook reliability, Merchant cards with Suspend/Activate & Webhook edit, Task filter & Retry All, Global Audit CSV.", "US-13, US-14"],
]

API_CATALOG_EN = [
    ["API-01", "POST /api/v1/admin/merchants", "GATEWAY_ADMIN (JWT)", "Onboard new merchant, lock fixed Treasury Wallet, issue API/Webhook secrets.", "201 | 400, 403, 409"],
    ["API-02", "POST /api/v1/merchant/staff", "MERCHANT_OWNER (JWT)", "Create or lock/unlock Shop Staff account within owner's merchant.", "201 / 200 | 403, 409"],
    ["API-03", "POST /api/v1/invoices", "Shop Backend (HMAC)", "Create or idempotently reuse active 15m invoice with HD BIP44 address.", "200 / 201 | 401, 409"],
    ["API-04", "POST /api/v1/orders/{orderId}/retry-invoice", "CUSTOMER (ReturnToken)", "Create new invoice & HD address for an expired unpaid order.", "201 | 403, 409, 422"],
    ["API-05", "GET /api/v1/checkout/invoices/{invoiceCode}", "Public / Checkout", "Fetch invoice details, amounts, deadline, transfers (x/40), and refunds.", "200 | 404"],
    ["API-06", "GET /api/v1/checkout/invoices/{invoiceCode}/stream", "Public / SSE", "Live Server-Sent Events stream pushing block confirmations and status updates.", "200 text/event-stream"],
    ["API-07", "POST /api/v1/orders/{orderId}/cancel", "CUSTOMER (ReturnToken)", "Cancel unpaid order immediately or hold sweep and open refund request.", "200 | 403, 409"],
    ["API-08", "PUT /api/v1/refunds/{refundCode}/recipient-address", "CUSTOMER (ReturnToken)", "Set or update refund recipient wallet prior to Owner approval.", "200 | 400, 423"],
    ["API-09", "POST /api/v1/merchant/invoices/{invoiceId}/extend", "MERCHANT_OWNER (JWT)", "Extend underpaid reconciliation invoice by +15m (max 1 time).", "200 | 403, 422"],
    ["API-10", "POST /api/v1/merchant/invoices/{invoiceId}/reconcile-late", "MERCHANT_OWNER (JWT)", "ACCEPT late transfer or REJECT to open an Invoice-Wallet refund.", "200 | 403, 409"],
    ["API-11", "POST /api/v1/merchant/refunds/{refundId}/approve", "MERCHANT_OWNER (JWT)", "Idempotently approve refund, lock recipient wallet, enqueue payout.", "200 | 403, 422"],
    ["API-12", "POST /api/v1/merchant/refunds/{refundId}/reject", "MERCHANT_OWNER (JWT)", "Reject refund request and release sweep hold flag if applicable.", "200 | 403, 409"],
    ["API-13", "GET /api/v1/merchant/dashboard/summary", "OWNER / STAFF (JWT)", "Return 7 KPIs, invoices, sweeps, refunds (with refundTxHash), and webhooks.", "200 | 403"],
    ["API-14", "PATCH /api/v1/merchant/config/sweep-threshold", "MERCHANT_OWNER (JWT)", "Update minimum sweepThreshold (0 = immediate sweep).", "200 | 400, 403"],
    ["API-15", "POST /api/v1/merchant/sweeps/{sweepTaskId}/force", "MERCHANT_OWNER (JWT)", "Force immediate sweep of a pending task below threshold.", "200 | 403, 404"],
    ["API-16", "GET /api/v1/merchant/reports/reconciliation", "MERCHANT_OWNER (JWT)", "Compare live Sepolia balances vs PostgreSQL ledger (?format=csv supported).", "200 | 403"],
    ["API-17", "POST /api/v1/merchant/config/rotate-secrets", "MERCHANT_OWNER (JWT)", "Rotate API Secret or Webhook Secret (shown once) + Audit Log.", "200 | 400, 403"],
    ["API-18", "POST /api/v1/merchant/webhooks/test", "MERCHANT_OWNER (JWT)", "Send signed HMAC webhook.test ping and return HTTP status & latency.", "200 | 403, 404"],
    ["API-19", "GET /api/v1/merchant/audit-logs & /admin/audit-logs", "OWNER / ADMIN (JWT)", "Query Audit Trail filtered by actionCode or merchant.", "200 | 403"],
    ["API-20", "GET /api/v1/admin/operations", "GATEWAY_ADMIN (JWT)", "Return Gas Station balance/alert, Watcher block lag, webhook rate & tasks.", "200 | 403"],
    ["API-21", "PATCH /api/v1/merchant/config/webhook-url", "MERCHANT_OWNER (JWT)", "Update Shop Webhook URL and record Audit Log.", "200 | 400, 403"],
    ["API-22", "PATCH /api/v1/admin/merchants/{merchantId}/status", "GATEWAY_ADMIN (JWT)", "Toggle merchant status between ACTIVE and SUSPENDED + Audit Log.", "200 | 400, 403, 404"],
    ["API-23", "PATCH /api/v1/admin/merchants/{merchantId}/webhook-url", "GATEWAY_ADMIN (JWT)", "Update merchant Webhook URL from Admin Console + Audit Log.", "200 | 400, 403, 404"],
]


def add_p(doc: Document, text: str, bold: bool = False, size_pt: float = 10.5, space_after: float = 5) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.15
    r = p.add_run(text)
    r.font.name = "Calibri"
    r.font.size = Pt(size_pt)
    r.bold = bold
    r.font.color.rgb = DARK_TEXT


def add_bullet(doc: Document, lead: str, body: str) -> None:
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_after = Pt(4)
    r1 = p.add_run(lead)
    r1.bold = True
    r1.font.name = "Calibri"
    r1.font.size = Pt(10.0)
    r2 = p.add_run(body)
    r2.font.name = "Calibri"
    r2.font.size = Pt(10.0)


def add_h(doc: Document, level: int, text: str, page_break: bool = False) -> None:
    if page_break:
        doc.add_page_break()
    h = doc.add_heading(text, level=level)
    h.paragraph_format.space_before = Pt(12 if level == 1 else 8)
    h.paragraph_format.space_after = Pt(4)
    for r in h.runs:
        r.font.name = "Calibri"
        r.font.color.rgb = TEAL_TEXT if level <= 2 else DARK_TEXT


def add_table(doc: Document, headers: list[str], rows: list[list[str]], widths: list[float]) -> None:
    tbl = doc.add_table(rows=1 + len(rows), cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl, BORDER_HEX)
    for c_idx, h_text in enumerate(headers):
        cell = tbl.rows[0].cells[c_idx]
        cell.width = Inches(widths[c_idx])
        set_cell_bg(cell, TEAL_HEX)
        set_cell_margins(cell, 80, 100, 80, 100)
        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(h_text)
        r.bold = True
        r.font.name = "Calibri"
        r.font.size = Pt(9.5)
        r.font.color.rgb = RGBColor(255, 255, 255)
    for r_idx, row in enumerate(rows):
        bg = ZEBRA_HEX if r_idx % 2 == 1 else "FFFFFF"
        for c_idx, val in enumerate(row):
            cell = tbl.rows[r_idx + 1].cells[c_idx]
            cell.width = Inches(widths[c_idx])
            set_cell_bg(cell, bg)
            set_cell_margins(cell, 70, 95, 70, 95)
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            r = p.add_run(str(val))
            r.font.name = "Calibri"
            r.font.size = Pt(9.2)
            r.font.color.rgb = DARK_TEXT
    doc.add_paragraph().paragraph_format.space_after = Pt(4)


def add_uc_4col(doc: Document, uc: dict) -> None:
    add_h(doc, 3, uc["id_name"])
    meta_rows = [
        ("ID and Name", uc["id_name"], "Date Created", uc["date_created"]),
        ("Created By", uc["created_by"], "Priority / Frequency", f"{uc['priority']} / {uc['frequency']}"),
        ("Primary Actor", uc["primary_actor"], "Secondary Actor", uc["secondary_actor"]),
        ("Trigger (Physical)", uc["trigger"], "Business Rules", uc["business_rules"]),
        ("Description", uc["description"], "Assumptions", uc["assumptions"]),
        ("Preconditions", "\n".join(uc["preconditions"]), "Post-conditions", "Success:\n" + "\n".join(uc["post_success"]) + "\nFailed:\n" + "\n".join(uc["post_failed"])),
        ("Alternative Flows", "\n".join(uc["alternative_flows"]), "Other Information", uc["other_info"]),
    ]
    tbl = doc.add_table(rows=len(meta_rows), cols=4)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl, BORDER_HEX)
    widths = [1.25, 2.1, 1.25, 2.1]
    for r_idx, (k1, v1, k2, v2) in enumerate(meta_rows):
        for c_idx, val in enumerate([k1, v1, k2, v2]):
            cell = tbl.rows[r_idx].cells[c_idx]
            cell.width = Inches(widths[c_idx])
            cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP
            is_hdr = r_idx == 0 and c_idx in (0, 1)
            set_cell_bg(cell, TEAL_HEX if is_hdr else (SUBHDR_HEX if c_idx in (0, 2) else "FFFFFF"))
            set_cell_margins(cell, 65, 85, 65, 85)
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            r = p.add_run(str(val))
            r.font.name = "Calibri"
            r.font.size = Pt(9.0)
            r.bold = c_idx in (0, 2) or is_hdr
            r.font.color.rgb = RGBColor(255, 255, 255) if is_hdr else DARK_TEXT
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    add_table(doc, ["Step", "Actor Action", "System Response"], uc["normal_flow"], [0.55, 2.75, 3.4])
    add_table(doc, ["Ex #", "Cause", "System Response"], uc["exceptions"], [0.55, 2.75, 3.4])


def md_tbl(headers: list[str], rows: list[list[str]]) -> str:
    out = ["| " + " | ".join(headers) + " |", "| " + " | ".join(["---"] * len(headers)) + " |"]
    for r in rows:
        out.append("| " + " | ".join(str(c).replace("\n", "<br>") for c in r) + " |")
    return "\n".join(out) + "\n"


def build_english_srs() -> None:
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Inches(8.5)
    sec.page_height = Inches(11.0)
    sec.left_margin = Inches(0.85)
    sec.right_margin = Inches(0.85)
    sec.top_margin = Inches(0.8)
    sec.bottom_margin = Inches(0.8)

    # Cover Page
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(90)
    r = p.add_run("SOFTWARE REQUIREMENTS SPECIFICATION (SRS)")
    r.bold = True
    r.font.size = Pt(22)
    r.font.color.rgb = TEAL_TEXT

    p2 = doc.add_paragraph()
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p2.paragraph_format.space_after = Pt(16)
    r2 = p2.add_run("Stablecoin Payment Gateway & Automated Fund Sweeping (SPG)")
    r2.bold = True
    r2.font.size = Pt(16)
    r2.font.color.rgb = DARK_TEXT

    add_table(
        doc,
        ["Document Attribute", "Value"],
        [
            ["Document ID", "SRS-SPG-2026-EN-V1.4"],
            ["Version", "1.4 (Complete English Edition — 10-Section Specification)"],
            ["Release Date", "05/12/2026"],
            ["Network & Token", "Ethereum Sepolia • ERC-20 tUSDP (6 decimals)"],
            ["Standard", "UniHome 2022 & VeriChain SRS v2.7 (10-Section Specification)"],
        ],
        [2.2, 4.5],
    )
    add_toc_page(doc)

    # Section 0
    add_h(doc, 1, "0. Document Control", page_break=True)
    add_h(doc, 2, "0.1. Revision History")
    add_table(doc, ["Version", "Date", "Author", "Change Summary"], REVISION_HISTORY_EN, [0.7, 1.0, 1.8, 3.2])
    add_h(doc, 2, "0.2. Glossary & Abbreviations")
    add_table(doc, ["Full Term", "Code", "Definition"], GLOSSARY_EN, [2.2, 0.9, 3.6])

    # Section 1
    add_h(doc, 1, "1. Business Overview (Business-Only)", page_break=True)
    add_h(doc, 2, "1.1. Business Problems")
    add_table(doc, ["ID", "Problem", "Description"], BUSINESS_PROBLEMS_EN, [0.7, 2.0, 4.0])
    add_h(doc, 2, "1.2. Project Objectives")
    add_table(doc, ["ID", "Business Goal", "Value Delivered"], OBJECTIVES_EN, [0.7, 2.0, 4.0])
    add_h(doc, 2, "1.3. Scope (In Scope vs Out of Scope)")
    add_table(doc, ["Scope", "Item", "Details"], SCOPE_EN, [1.1, 1.9, 3.7])
    add_h(doc, 2, "1.4. Product Overview Diagram")
    add_image_with_caption(doc, DIAG_EN / "overview_01_product_en.png", "Figure 1.4 — SPG Product Overview Diagram", width_in=6.5)

    # Section 2
    add_h(doc, 1, "2. Stakeholders & Business Access", page_break=True)
    add_h(doc, 2, "2.1. Stakeholder Profiles")
    add_table(doc, ["ID", "Role", "Position", "Responsibilities"], STAKEHOLDERS_EN, [0.7, 1.4, 1.4, 3.2])
    add_h(doc, 2, "2.2. Business Access Matrix")
    add_table(doc, ["Capability", "Admin", "Owner", "Staff", "Customer", "Workers"], ACCESS_MATRIX_EN, [2.2, 0.85, 0.95, 0.95, 0.95, 0.8])

    # Section 3
    add_h(doc, 1, "3. Business Processes & User Stories", page_break=True)
    add_h(doc, 2, "3.1. Business Process Model and Notation (BPMN 2.0 — Pure Business)")
    add_p(doc, "All BPMN diagrams below are modeled strictly with business roles using orthogonal 0° / 90° / 180° routing with zero crossing lines:")
    add_image_with_caption(doc, DIAG_EN / "bpmn_01_main_payment_en.png", "Figure 3.1a — BPMN 2.0: Payment, Reconciliation & Treasury Sweep", width_in=6.6)
    add_image_with_caption(doc, DIAG_EN / "bpmn_02_cancel_refund_en.png", "Figure 3.1b — BPMN 2.0: Order Cancellation & Dual-Source Refund", width_in=6.6)
    add_h(doc, 2, "3.2. User Stories (US-01 .. US-14)")
    us_rows = [[c, r, f"As a {r}, I want to {g}, so that {v}."] for c, r, g, v in USER_STORIES_EN]
    add_table(doc, ["ID", "Role", "User Story Statement"], us_rows, [0.7, 1.3, 4.7])

    # Section 4 — FDD in LANDSCAPE
    land_sec = doc.add_section(WD_SECTION.NEW_PAGE)
    land_sec.orientation = WD_ORIENT.LANDSCAPE
    land_sec.page_width = Inches(11.0)
    land_sec.page_height = Inches(8.5)
    land_sec.left_margin = Inches(0.6)
    land_sec.right_margin = Inches(0.6)
    land_sec.top_margin = Inches(0.6)
    land_sec.bottom_margin = Inches(0.6)

    add_h(doc, 1, "4. Functional Requirements & Use Cases")
    add_h(doc, 2, "4.0. Functional Decomposition Diagram (FDD — Landscape)")
    add_image_with_caption(doc, DIAG_EN / "fdd_system_decomposition_en.png", "Figure 4.0 — SPG Functional Decomposition Diagram (Landscape View)", width_in=9.6)

    port_sec = doc.add_section(WD_SECTION.NEW_PAGE)
    port_sec.orientation = WD_ORIENT.PORTRAIT
    port_sec.page_width = Inches(8.5)
    port_sec.page_height = Inches(11.0)
    port_sec.left_margin = Inches(0.85)
    port_sec.right_margin = Inches(0.85)
    port_sec.top_margin = Inches(0.8)
    port_sec.bottom_margin = Inches(0.8)

    add_h(doc, 2, "4.1. Master UML Use Case Diagram")
    add_image_with_caption(doc, DIAG_EN / "uc_01_master_usecase_en.png", "Figure 4.1 — Master UML Use Case Diagram", width_in=6.5)
    add_h(doc, 2, "4.2. Use Case Catalog (UC-01 .. UC-12)")
    add_table(doc, ["ID", "Use Case Name", "Primary Actor", "Secondary Actor", "Priority", "Goal Summary"], UC_LIST_EN, [0.65, 1.5, 1.0, 1.1, 0.7, 1.75])
    add_h(doc, 2, "4.3. Detailed Use Case Specifications (UC-01 .. UC-12 — UniHome 2022 Format)")
    for uc in UNIFIED_UCS_EN:
        add_uc_4col(doc, uc)
    add_h(doc, 2, "4.4. Functional Requirements (FR-01 .. FR-24)")
    add_table(doc, ["ID", "Requirement", "Specification", "UC", "Priority"], FR_FULL_EN, [0.65, 1.4, 3.25, 0.7, 0.7])
    add_h(doc, 2, "4.5. Business Rules (BR-01 .. BR-28)")
    add_table(doc, ["ID", "Rule Name", "Mandatory Enforcement"], BR_FULL_EN, [0.7, 1.8, 4.2])
    add_h(doc, 2, "4.6. Acceptance Criteria (AC-US-01 .. AC-US-14)")
    add_table(doc, ["ID", "US", "Given", "When", "Then"], AC_FULL_EN, [0.75, 0.6, 1.6, 1.6, 2.15])

    # Section 5
    add_h(doc, 1, "5. UI/UX & Screen Flow", page_break=True)
    add_h(doc, 2, "5.1. Screen Flow Diagram")
    add_image_with_caption(doc, DIAG_EN / "ui_00_screen_flow_en.png", "Figure 5.1 — SPG Screen Flow Diagram (UI-00 to UI-07)", width_in=6.5)
    add_h(doc, 2, "5.2. Design Tokens & UI Standards")
    add_table(doc, ["Token Group", "CSS Variable", "Standard Value", "Application"], DESIGN_TOKENS_EN, [1.4, 1.35, 1.45, 2.5])
    add_h(doc, 2, "5.3. UI Screen Specifications (UI-00 .. UI-07)")
    add_table(doc, ["UI ID", "Screen Name", "Role", "Key Components & Interactions", "Trace"], UI_SPECS_EN, [0.65, 1.4, 0.9, 3.0, 0.75])
    add_h(doc, 2, "5.4. Captured UI Screenshots")
    add_image_with_caption(doc, SHOT_DIR / "ui_01_storefront_orders.png", "Figure 5.4a — Storefront Catalog & My Orders (UI-00 & UI-03)", width_in=6.4)
    add_image_with_caption(doc, SHOT_DIR / "ui_02_gateway_checkout.png", "Figure 5.4b — Embedded Checkout & Refund Wallet (UI-01 & UI-02)", width_in=6.4)
    add_image_with_caption(doc, SHOT_DIR / "ui_03_merchant_dashboard.png", "Figure 5.4c — Merchant Operations Dashboard (UI-04, UI-05, UI-06)", width_in=6.4)
    add_image_with_caption(doc, SHOT_DIR / "ui_04_admin_operations.png", "Figure 5.4d — Gateway Admin Console (UI-07)", width_in=6.4)

    # Section 6 — ERD in LANDSCAPE
    land_erd = doc.add_section(WD_SECTION.NEW_PAGE)
    land_erd.orientation = WD_ORIENT.LANDSCAPE
    land_erd.page_width = Inches(11.0)
    land_erd.page_height = Inches(8.5)
    land_erd.left_margin = Inches(0.6)
    land_erd.right_margin = Inches(0.6)
    land_erd.top_margin = Inches(0.6)
    land_erd.bottom_margin = Inches(0.6)

    add_h(doc, 1, "6. System Architecture & Detailed Design")
    add_h(doc, 2, "6.1. Entity Relationship Diagram (ERD — Landscape)")
    add_image_with_caption(doc, DIAG_EN / "erd_01_database_schema_en.png", "Figure 6.1 — SPG Physical Entity Relationship Diagram (PostgreSQL 16)", width_in=9.6)

    port2 = doc.add_section(WD_SECTION.NEW_PAGE)
    port2.orientation = WD_ORIENT.PORTRAIT
    port2.page_width = Inches(8.5)
    port2.page_height = Inches(11.0)
    port2.left_margin = Inches(0.85)
    port2.right_margin = Inches(0.85)
    port2.top_margin = Inches(0.8)
    port2.bottom_margin = Inches(0.8)

    add_h(doc, 2, "6.2. Overall Architecture, Component & Package Mapping")
    add_image_with_caption(doc, DIAG_EN / "arch_02_overall_architecture_en.png", "Figure 6.2a — Overall Architecture Design (Solid Request / Dashed Return)", width_in=6.5)
    add_image_with_caption(doc, DIAG_COMMON / "arch_01_component_package.png", "Figure 6.2b — System Component & Background Worker Architecture", width_in=6.4)
    add_table(doc, ["Layer", "Technology", "Core Responsibilities", "Recovery / Failover"], ARCH_LAYERS_EN, [1.4, 1.4, 2.0, 1.9])
    add_table(doc, ["Package Path", "Module Name", "Responsibilities"], PKG_MAP_EN, [2.1, 1.4, 3.2])

    add_h(doc, 2, "6.3. Activity Diagrams (Orthogonal 0°/90°/180°, Zero Crossing)")
    add_image_with_caption(doc, DIAG_EN / "ad_01_checkout_payment_en.png", "Figure 6.3a — AD-01: Checkout, 40-Confirmation Tracking & Webhook", width_in=6.5)
    add_image_with_caption(doc, DIAG_EN / "ad_02_reconciliation_en.png", "Figure 6.3b — AD-02: Exception Invoice Reconciliation", width_in=6.5)
    add_image_with_caption(doc, DIAG_EN / "ad_03_refund_process_en.png", "Figure 6.3c — AD-03: Dual-Source Refund Execution", width_in=6.5)
    add_image_with_caption(doc, DIAG_EN / "ad_04_gas_and_sweep_en.png", "Figure 6.3d — AD-04: Dynamic Gas Top-Up & Automated Sweep", width_in=6.5)

    add_h(doc, 2, "6.4. Domain Service Class Diagram & Specifications")
    add_image_with_caption(doc, DIAG_COMMON / "cls_01_domain_class.png", "Figure 6.4 — Domain Class Diagram of Core SPG Services", width_in=6.4)
    add_table(doc, ["Class", "Dependencies", "Key Methods", "Invariants"], CLASS_SPECS_EN, [1.4, 1.3, 1.9, 2.1])

    add_h(doc, 2, "6.5. Sequence & State Machine Diagrams")
    add_image_with_caption(doc, DIAG_COMMON / "seq_01_normal_payment_sweep.png", "Figure 6.5a — Sequence SEQ-01: Normal Payment, 40 Confirmations, Webhook & Sweep", width_in=6.4)
    add_image_with_caption(doc, DIAG_COMMON / "seq_02_reconciliation_refund.png", "Figure 6.5b — Sequence SEQ-02: Reconciliation (+15m) & Dual-Source Refund", width_in=6.4)
    add_image_with_caption(doc, DIAG_COMMON / "stm_01_business_states.png", "Figure 6.5c — State Machine: Invoice, Sweep & Refund Lifecycles", width_in=6.4)

    add_h(doc, 2, "6.6. Core Algorithm Flowchart & Specifications")
    add_image_with_caption(doc, DIAG_COMMON / "flw_01_payment_decision_algo.png", "Figure 6.6 — Core Transfer Decision Flowchart (15m Block Window & 40 Confirmations)", width_in=6.3)
    for lead, body in ALGORITHMS_EN:
        add_bullet(doc, lead, body)

    add_h(doc, 2, "6.7. Physical Database Data Dictionary")
    add_table(doc, ["Table", "Columns & Keys", "Purpose"], DATA_DICT_EN, [1.5, 3.2, 2.0])

    add_h(doc, 2, "6.8. Internal API Catalog (API-01 .. API-23) & Error Codes")
    add_table(doc, ["ID", "Endpoint", "Auth / Role", "Description", "Status"], API_CATALOG_EN, [0.65, 1.9, 1.15, 2.15, 0.85])
    add_table(doc, ["Error Code", "HTTP Status", "Trigger Condition", "Handling"], ERROR_CODES_EN, [1.1, 1.2, 2.2, 2.2])

    # Section 7, 8, 9
    add_h(doc, 1, "7. Non-Functional Requirements (NFR-01 .. NFR-12)", page_break=True)
    add_table(doc, ["ID", "Category", "Target Requirement", "Verification"], NFR_FULL_EN, [0.65, 1.45, 2.8, 1.8])

    add_h(doc, 1, "8. Requirements Traceability Matrix (RTM-01 .. RTM-14)", page_break=True)
    add_table(doc, ["RTM ID", "AC ID", "US ID", "FR & BR", "DB Entities & APIs", "Test Verification"], RTM_FULL_EN, [0.65, 0.75, 0.65, 1.0, 1.6, 2.05])

    add_h(doc, 1, "9. Risks, Open Questions & Change Requests", page_break=True)
    add_h(doc, 2, "9.1. Risk Register")
    add_table(doc, ["ID", "Risk", "Severity", "Mitigation"], RISKS_EN, [0.7, 2.0, 0.8, 3.2])
    add_h(doc, 2, "9.2. Open Questions Resolution (OQ-01 .. OQ-11)")
    add_table(doc, ["ID", "Topic", "Resolution"], OQS_FULL_EN, [0.7, 2.0, 4.0])
    add_h(doc, 2, "9.3. Change Requests (CR-01 .. CR-11)")
    add_table(
        doc,
        ["CR ID", "Title", "Summary", "Status"],
        [
            ["CR-01..09", "Core Gateway, Threshold Sweep, RBF, On-Chain CSV & Sepolia tUSDP", "Implemented full HD wallet gateway, 40-block finality, RBF +20% / 180s, and Sepolia tUSDP deployment.", "Deployed"],
            ["CR-10", "Embedded Checkout, HD BIP44 Sync, 2.5s Watcher & P0–P2 Hardening", "Moved checkout inline to shop-web, unified BIP44 indices (0 / 10-11 / 100+), 2.5s Watcher + 2s SSE.", "Deployed (v1.3)"],
            ["CR-11", "Full English UI/UX, Sticky Sidebar, 10 Products/Shop & API-21..23", "Removed duplicate /checkout/[invoiceCode] & Testnet banner, 100% English UI, 5-decimal ETH gas, new ops buttons.", "Deployed (v1.4)"],
        ],
        [0.85, 1.85, 3.0, 1.0],
    )

    doc.save(str(DOCX_OUT))
    print(f"[OK] Saved {DOCX_OUT}")

    md = [
        "# SOFTWARE REQUIREMENTS SPECIFICATION (SRS) — STABLECOIN PAYMENT GATEWAY (SPG)\n",
        "- **Document ID:** `SRS-SPG-2026-EN-V1.4`",
        "- **Version:** `1.4 (Complete English Edition)`",
        "- **Release Date:** `05/12/2026`",
        "- **Network & Token:** `Ethereum Sepolia • ERC-20 tUSDP (6 decimals)`\n",
        "## 0. Document Control",
        "### 0.1. Revision History\n" + md_tbl(["Version", "Date", "Author", "Change Summary"], REVISION_HISTORY_EN),
        "### 0.2. Glossary & Abbreviations\n" + md_tbl(["Full Term", "Code", "Definition"], GLOSSARY_EN),
        "## 1. Business Overview",
        "### 1.1. Business Problems\n" + md_tbl(["ID", "Problem", "Description"], BUSINESS_PROBLEMS_EN),
        "### 1.2. Project Objectives\n" + md_tbl(["ID", "Business Goal", "Value Delivered"], OBJECTIVES_EN),
        "### 1.3. Scope\n" + md_tbl(["Scope", "Item", "Details"], SCOPE_EN),
        "### 1.4. Product Overview Diagram\n![Product Overview](docs/assets/diagrams_en/overview_01_product_en.png)\n",
        "## 2. Stakeholders & Business Access",
        "### 2.1. Stakeholder Profiles\n" + md_tbl(["ID", "Role", "Position", "Responsibilities"], STAKEHOLDERS_EN),
        "### 2.2. Business Access Matrix\n" + md_tbl(["Capability", "Admin", "Owner", "Staff", "Customer", "Workers"], ACCESS_MATRIX_EN),
        "## 3. Business Processes & User Stories",
        "### 3.1. BPMN 2.0 (Pure Business, 0/90/180 Orthogonal)\n![BPMN Main](docs/assets/diagrams_en/bpmn_01_main_payment_en.png)\n![BPMN Refund](docs/assets/diagrams_en/bpmn_02_cancel_refund_en.png)\n",
        "### 3.2. User Stories\n" + md_tbl(["ID", "Role", "User Story"], [[c, r, f"As a {r}, I want to {g}, so that {v}."] for c, r, g, v in USER_STORIES_EN]),
        "## 4. Functional Requirements & Use Cases",
        "### 4.0. Functional Decomposition Diagram\n![FDD](docs/assets/diagrams_en/fdd_system_decomposition_en.png)\n",
        "### 4.1. Master UML Use Case Diagram\n![Use Case](docs/assets/diagrams_en/uc_01_master_usecase_en.png)\n",
        "### 4.2. Use Case Catalog\n" + md_tbl(["ID", "Name", "Primary", "Secondary", "Priority", "Goal"], UC_LIST_EN),
        "### 4.3. Detailed Use Case Specifications (UC-01 .. UC-12)\n",
    ]
    for uc in UNIFIED_UCS_EN:
        md.append(f"#### {uc['id_name']}\n- **Trigger:** {uc['trigger']}\n- **Business Rules:** {uc['business_rules']}\n- **Description:** {uc['description']}\n")
        md.append(md_tbl(["Step", "Actor Action", "System Response"], uc["normal_flow"]))
        md.append(md_tbl(["Ex #", "Cause", "System Response"], uc["exceptions"]))
    md.extend([
        "### 4.4. Functional Requirements (FR-01 .. FR-24)\n" + md_tbl(["ID", "Requirement", "Specification", "UC", "Priority"], FR_FULL_EN),
        "### 4.5. Business Rules (BR-01 .. BR-28)\n" + md_tbl(["ID", "Rule", "Enforcement"], BR_FULL_EN),
        "### 4.6. Acceptance Criteria (AC-US-01 .. AC-US-14)\n" + md_tbl(["ID", "US", "Given", "When", "Then"], AC_FULL_EN),
        "## 5. UI/UX & Screen Flow",
        "### 5.1. Screen Flow Diagram\n![Screen Flow](docs/assets/diagrams_en/ui_00_screen_flow_en.png)\n",
        "### 5.2. Design Tokens\n" + md_tbl(["Group", "Variable", "Value", "Usage"], DESIGN_TOKENS_EN),
        "### 5.3. Screen Specifications\n" + md_tbl(["UI ID", "Screen Name", "Role", "Details", "Trace"], UI_SPECS_EN),
        "## 6. System Architecture & Detailed Design",
        "### 6.1. Entity Relationship Diagram\n![ERD](docs/assets/diagrams_en/erd_01_database_schema_en.png)\n",
        "### 6.2. Overall Architecture Design\n![Architecture](docs/assets/diagrams_en/arch_02_overall_architecture_en.png)\n" + md_tbl(["Layer", "Tech", "Responsibilities", "Failover"], ARCH_LAYERS_EN) + md_tbl(["Package", "Module", "Responsibilities"], PKG_MAP_EN),
        "### 6.3. Activity Diagrams\n![AD-01](docs/assets/diagrams_en/ad_01_checkout_payment_en.png)\n![AD-02](docs/assets/diagrams_en/ad_02_reconciliation_en.png)\n![AD-03](docs/assets/diagrams_en/ad_03_refund_process_en.png)\n![AD-04](docs/assets/diagrams_en/ad_04_gas_and_sweep_en.png)\n",
        "### 6.4. Domain Service Classes\n" + md_tbl(["Class", "Dependencies", "Methods", "Invariants"], CLASS_SPECS_EN),
        "### 6.7. Physical Database Data Dictionary\n" + md_tbl(["Table", "Columns & Keys", "Purpose"], DATA_DICT_EN),
        "### 6.8. Internal API Catalog & Error Codes\n" + md_tbl(["ID", "Endpoint", "Auth", "Description", "Status"], API_CATALOG_EN) + md_tbl(["Code", "HTTP", "Trigger", "Handling"], ERROR_CODES_EN),
        "## 7. Non-Functional Requirements\n" + md_tbl(["ID", "Category", "Target", "Verification"], NFR_FULL_EN),
        "## 8. Requirements Traceability Matrix\n" + md_tbl(["RTM", "AC", "US", "FR & BR", "Entities", "Verification"], RTM_FULL_EN),
        "## 9. Risks, Open Questions & Change Requests\n" + md_tbl(["ID", "Risk", "Severity", "Mitigation"], RISKS_EN) + md_tbl(["ID", "Topic", "Resolution"], OQS_FULL_EN),
    ])
    MD_OUT.write_text("\n".join(md), encoding="utf-8")
    print(f"[OK] Saved {MD_OUT}")


if __name__ == "__main__":
    build_english_srs()
