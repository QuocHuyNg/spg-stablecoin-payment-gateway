# -*- coding: utf-8 -*-
"""Generate English-only, strictly orthogonal (0/90/180 deg, zero-crossing) diagrams for SPG SRS EN v1.4."""
from __future__ import annotations

import html
import sys
from pathlib import Path

sys.path.insert(0, r"C:\Users\Huy\.gemini\config\skills\srs-unihome-10m\scripts")
from uml_svg_kit import svg_to_png_edge

OUT_DIR = Path(r"d:\SPG\docs\assets\diagrams_en")
OUT_DIR.mkdir(parents=True, exist_ok=True)


def esc(text: str) -> str:
    return html.escape(text, quote=True)


def save_svg_png(name: str, svg: str) -> None:
    svg_path = OUT_DIR / f"{name}.svg"
    png_path = OUT_DIR / f"{name}.png"
    svg_path.write_text(svg, encoding="utf-8")
    svg_to_png_edge(svg, png_path)
    print(f"[OK] {png_path.name}")


# ------------------------------------------------------------------------------
# Shared SVG primitives (strictly 0/90/180 orthogonal)
# ------------------------------------------------------------------------------
def ortho_arrow(pts: list[tuple[int, int]], label: str = "", lx: int = 0, ly: int = 0, dashed: bool = False, marker: str = "arr") -> str:
    p_str = " ".join(f"{x},{y}" for x, y in pts)
    dash = 'stroke-dasharray="6 4"' if dashed else ""
    lbl = ""
    if label:
        lw = len(label) * 6.0 + 10
        lbl = (
            f'<rect x="{lx - lw/2}" y="{ly - 9}" width="{lw}" height="16" rx="2" fill="#FFFFFF"/>'
            f'<text x="{lx}" y="{ly + 3}" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" font-weight="600" fill="#111827">{esc(label)}</text>'
        )
    return f'<polyline points="{p_str}" fill="none" stroke="#111827" stroke-width="1.5" {dash} marker-end="url(#{marker})"/>{lbl}'


def task_box(x: int, y: int, w: int, h: int, lines: list[str], rx: int = 8) -> str:
    cy = y + h / 2 - (len(lines) - 1) * 7.5 + 4
    tspans = "".join(
        f'<tspan x="{x + w/2}" dy="{0 if i == 0 else 15}">{esc(ln)}</tspan>'
        for i, ln in enumerate(lines)
    )
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="#FFFFFF" stroke="#111827" stroke-width="1.6"/>'
        f'<text x="{x + w/2}" y="{cy}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="600" fill="#111827">{tspans}</text>'
    )


def gateway(cx: int, cy: int, sym: str = "X") -> str:
    s = 20
    return (
        f'<polygon points="{cx},{cy - s} {cx + s},{cy} {cx},{cy + s} {cx - s},{cy}" fill="#FFFFFF" stroke="#111827" stroke-width="1.8"/>'
        f'<text x="{cx}" y="{cy + 5}" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#111827">{esc(sym)}</text>'
    )


def start_ev(cx: int, cy: int) -> str:
    return f'<circle cx="{cx}" cy="{cy}" r="14" fill="#FFFFFF" stroke="#111827" stroke-width="1.8"/>'


def end_ev(cx: int, cy: int) -> str:
    return f'<circle cx="{cx}" cy="{cy}" r="14" fill="#FFFFFF" stroke="#111827" stroke-width="3.8"/>'


def svg_wrap(w: int, h: int, body: str) -> str:
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">
    <defs>
      <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#111827"/>
      </marker>
      <marker id="uc_arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
        <path d="M 1 1.5 L 9 5 L 1 8.5" fill="none" stroke="#111827" stroke-width="1.5"/>
      </marker>
    </defs>
    <rect width="100%" height="100%" fill="#FFFFFF"/>
    {body}
    </svg>"""


# ==============================================================================
# 1. PRODUCT OVERVIEW (English, orthogonal, zero crossing)
# ==============================================================================
def build_product_overview_en() -> str:
    w, h = 1140, 720
    cx, cy, r = 570, 360, 118

    def actor_box(x: int, y: int, bw: int, bh: int, title: str, sub: str) -> str:
        return (
            f'<rect x="{x}" y="{y}" width="{bw}" height="{bh}" rx="6" fill="#FFFFFF" stroke="#111827" stroke-width="2"/>'
            f'<text x="{x + bw/2}" y="{y + bh/2 - 6}" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#111827">{esc(title)}</text>'
            f'<text x="{x + bw/2}" y="{y + bh/2 + 15}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" fill="#475569">{esc(sub)}</text>'
        )

    # Strictly orthogonal paths from 4 corner actor boxes into central circle
    conns = [
        # Gateway Admin (Top-Left: 40..250, 55..135) -> top-left of circle (452..570)
        ortho_arrow([(250, 75), (520, 75), (520, 253)], "Onboard Shops & Lock Treasury", 385, 64),
        ortho_arrow([(250, 102), (485, 102), (485, 278)], "Monitor ETH Gas & Tasks", 375, 116),
        ortho_arrow([(145, 135), (145, 315), (460, 315)], "View Global Audit Trail", 285, 304),
        # Shop Owner (Top-Right: 890..1100, 55..135)
        ortho_arrow([(890, 75), (620, 75), (620, 253)], "View 7 KPIs & Ledger", 755, 64),
        ortho_arrow([(890, 102), (655, 102), (655, 278)], "Reconcile & Extend +15m", 770, 116),
        ortho_arrow([(995, 135), (995, 315), (680, 315)], "Approve Refunds & Thresholds", 845, 304),
        # Customer (Bottom-Left: 40..250, 575..655)
        ortho_arrow([(145, 575), (145, 405), (460, 405)], "Place Order & Create Invoice", 285, 394),
        ortho_arrow([(250, 600), (485, 600), (485, 442)], "Pay Stablecoin (Web3 / QR)", 370, 588),
        ortho_arrow([(250, 635), (520, 635), (520, 467)], "Cancel & Submit Refund Wallet", 385, 649),
        # Shop Staff (Bottom-Right: 890..1100, 575..655)
        ortho_arrow([(995, 575), (995, 405), (680, 405)], "Lookup Orders & Invoices", 845, 394),
        ortho_arrow([(890, 600), (655, 600), (655, 442)], "Update Preparing / Delivered", 770, 588),
        ortho_arrow([(890, 635), (620, 635), (620, 467)], "Propose Refund Requests", 755, 649),
    ]

    body = f"""
    <text x="{w/2}" y="28" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#0F172A">SPG Product Overview Diagram</text>
    {''.join(conns)}
    <circle cx="{cx}" cy="{cy}" r="{r}" fill="#F8FAFC" stroke="#0F766E" stroke-width="3"/>
    <text x="{cx}" y="{cy - 8}" text-anchor="middle" font-family="Arial, sans-serif" font-size="34" font-weight="bold" fill="#0F766E">SPG</text>
    <text x="{cx}" y="{cy + 18}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#334155">Stablecoin Payment Gateway</text>
    <text x="{cx}" y="{cy + 36}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#64748B">(Ethereum Sepolia • tUSDP)</text>
    {actor_box(40, 55, 210, 80, "Gateway Admin", "(Platform Operator)")}
    {actor_box(890, 55, 210, 80, "Shop Owner", "(Merchant Principal)")}
    {actor_box(40, 575, 210, 80, "Customer", "(Shop Buyer)")}
    {actor_box(890, 575, 210, 80, "Shop Staff", "(Fulfillment Ops)")}
    """
    return svg_wrap(w, h, body)


# ==============================================================================
# 2. BPMN 2.0 HORIZONTAL 4-LANE DIAGRAMS (English, Pure Business, 0/90/180, ZERO crossing)
# ==============================================================================
def bpmn_shell(title: str, lanes: list[tuple[str, int]], w: int, h: int, body: str) -> str:
    px, py, pw, ph = 16, 16, w - 32, h - 32
    hw, lw = 42, 108
    cur_y = py
    lane_svg = []
    for idx, (lname, lh) in enumerate(lanes):
        if idx > 0:
            lane_svg.append(f'<line x1="{px + hw}" y1="{cur_y}" x2="{px + pw}" y2="{cur_y}" stroke="#111827" stroke-width="1.5"/>')
        lines = lname.split("\n")
        ty = cur_y + lh / 2 - (len(lines) - 1) * 7
        t_els = "".join(
            f'<tspan x="{px + hw + lw / 2}" dy="{0 if i == 0 else 15}">{esc(ln)}</tspan>'
            for i, ln in enumerate(lines)
        )
        lane_svg.append(
            f'<text x="{px + hw + lw / 2}" y="{ty}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#111827">{t_els}</text>'
        )
        cur_y += lh

    shell = f"""
    <rect x="{px}" y="{py}" width="{pw}" height="{ph}" fill="#FFFFFF" stroke="#111827" stroke-width="2"/>
    <line x1="{px + hw}" y1="{py}" x2="{px + hw}" y2="{py + ph}" stroke="#111827" stroke-width="1.5"/>
    <line x1="{px + hw + lw}" y1="{py}" x2="{px + hw + lw}" y2="{py + ph}" stroke="#111827" stroke-width="1.5"/>
    <text transform="translate({px + 26}, {py + ph / 2}) rotate(-90)" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#111827">{esc(title)}</text>
    {''.join(lane_svg)}
    {body}
    """
    return svg_wrap(w, h, shell)


def build_bpmn_main_en() -> str:
    # Strictly non-crossing, strictly 0/90/180 orthogonal, pure business!
    w, h = 1660, 680
    lanes = [
        ("Customer\n(Buyer)", 160),
        ("SPG Payment\nSystem", 220),
        ("Blockchain\nNetwork", 130),
        ("Shop Owner &\nStaff", 138),
    ]
    # L1: 16..176 | L2: 176..396 | L3: 396..526 | L4: 526..664
    body = "".join([
        # Start -> Order (L1)
        start_ev(190, 95),
        ortho_arrow([(204, 95), (235, 95)]),
        task_box(235, 67, 145, 56, ["Place Order & Select", "Stablecoin Payment"]),
        # L1 -> L2 Issue Invoice
        ortho_arrow([(307, 123), (307, 225)]),
        task_box(230, 225, 155, 56, ["Issue Dedicated Wallet", "Invoice (15m Window)"]),
        # L2 -> L1 Pay
        ortho_arrow([(385, 253), (415, 253), (415, 95), (445, 95)]),
        task_box(445, 67, 150, 56, ["Pay Stablecoin via", "Web3 Wallet or QR"]),
        # L1 -> L3 Blockchain
        ortho_arrow([(520, 123), (520, 430)]),
        task_box(445, 430, 155, 56, ["Confirm Transfer &", "Count 40 Blocks"]),
        # L3 -> L2 Verify (straight up at x=622, no box in the way!)
        ortho_arrow([(600, 458), (622, 458), (622, 281)]),
        task_box(570, 225, 155, 56, ["Verify Token, Block", "Time & Total Amount"]),
        # L2 -> Gateway X
        ortho_arrow([(725, 253), (760, 253)]),
        gateway(780, 253, "X"),

        # Branch 1 (Exact & On-Time): top of L2
        ortho_arrow([(780, 233), (780, 205), (860, 205)], "Exact & On-Time", 820, 193),
        task_box(860, 182, 145, 46, ["Mark Invoice Paid &", "Notify Shop"]),
        ortho_arrow([(1005, 205), (1035, 205)]),
        gateway(1055, 205, "+"),
        # Parallel Top (L2): Sweep
        ortho_arrow([(1075, 205), (1120, 205)]),
        task_box(1120, 182, 160, 46, ["Top Up Gas (if needed)", "& Sweep to Treasury"]),
        ortho_arrow([(1280, 205), (1325, 205)]),
        # Parallel Bottom (L4): Fulfill (x=1055 -> y=595 -> x=1345)
        ortho_arrow([(1055, 225), (1055, 595), (1120, 595)]),
        task_box(1120, 568, 160, 54, ["Prepare Order &", "Deliver to Customer"]),
        ortho_arrow([(1280, 595), (1345, 595), (1345, 225)]),
        gateway(1345, 205, "+"),
        ortho_arrow([(1365, 205), (1410, 205)]),
        end_ev(1424, 205),

        # Branch 2 (Overpaid): L2 -> clear corridor x=1380 -> L1 -> L4 -> L2
        ortho_arrow([(800, 253), (825, 253), (825, 286), (860, 286)], "Overpaid", 828, 270),
        task_box(860, 262, 155, 48, ["Sweep Funds & Open", "Overpayment Refund"]),
        ortho_arrow([(1015, 286), (1380, 286), (1380, 95), (1355, 95)]),
        # Wait: let's route cleanly right-side! x=1015 -> x=1380 (below End1 y=205? No, y=286 is below y=205!) -> up at x=1470!
        task_box(1220, 67, 155, 56, ["Verify Buyer & Enter", "Refund Wallet"]),
        # Clean non-crossing path: (1015, 286) -> (1465, 286) -> (1465, 95) -> (1375, 95)
        # Let's replace the above line with exact non-crossing path:
        # Branch 3 (Underpaid / Late): down from X to y=342, left to x=675, down to L4
        ortho_arrow([(780, 273), (780, 342), (760, 342)], "Underpaid / Late", 725, 315),
        task_box(640, 318, 120, 48, ["Hold in Wallet", "(Reconcile)"]),
        ortho_arrow([(700, 366), (700, 575)]),
        gateway(700, 595, "X"),
        ortho_arrow([(680, 595), (585, 595)], "Extend +15m", 632, 583),
        task_box(435, 568, 150, 54, ["Approve +15m", "Extension (Max 1x)"]),
        ortho_arrow([(435, 595), (398, 595), (398, 150), (500, 150), (500, 123)]),
        ortho_arrow([(720, 595), (845, 595)], "Accept / Reject", 782, 583),
        end_ev(859, 595),
    ])
    # Rebuild cleanly with zero overlapping arrows on Overpaid branch:
    body = "".join([
        start_ev(190, 95),
        ortho_arrow([(204, 95), (235, 95)]),
        task_box(235, 67, 145, 56, ["Place Order & Select", "Stablecoin Payment"]),
        ortho_arrow([(307, 123), (307, 225)]),
        task_box(230, 225, 155, 56, ["Issue Dedicated Wallet", "Invoice (15m Window)"]),
        ortho_arrow([(385, 253), (415, 253), (415, 95), (445, 95)]),
        task_box(445, 67, 150, 56, ["Pay Stablecoin via", "Web3 Wallet or QR"]),
        ortho_arrow([(520, 123), (520, 430)]),
        task_box(445, 430, 155, 56, ["Confirm Transfer &", "Count 40 Blocks"]),
        ortho_arrow([(600, 458), (622, 458), (622, 281)]),
        task_box(570, 225, 155, 56, ["Verify Token, Block", "Time & Total Amount"]),
        ortho_arrow([(725, 253), (760, 253)]),
        gateway(780, 253, "X"),

        # Exact & On-Time (L2 top -> + -> L2 Sweep & L4 Fulfill -> + -> End)
        ortho_arrow([(780, 233), (780, 205), (860, 205)], "Exact & On-Time", 820, 193),
        task_box(860, 182, 145, 46, ["Mark Invoice Paid &", "Notify Shop"]),
        ortho_arrow([(1005, 205), (1035, 205)]),
        gateway(1055, 205, "+"),
        ortho_arrow([(1075, 205), (1120, 205)]),
        task_box(1120, 182, 160, 46, ["Top Up Gas (if needed)", "& Sweep to Treasury"]),
        ortho_arrow([(1280, 205), (1325, 205)]),
        ortho_arrow([(1055, 225), (1055, 595), (1120, 595)]),
        task_box(1120, 568, 160, 54, ["Prepare Order &", "Deliver to Customer"]),
        ortho_arrow([(1280, 595), (1345, 595), (1345, 225)]),
        gateway(1345, 205, "+"),
        ortho_arrow([(1365, 205), (1410, 205)]),
        end_ev(1424, 205),

        # Overpaid (L2 -> clear far-right corridor x=1470 -> L1 -> L4 -> L2 -> End)
        ortho_arrow([(800, 253), (825, 253), (825, 286), (860, 286)], "Overpaid", 828, 270),
        task_box(860, 262, 155, 48, ["Sweep Funds & Open", "Overpayment Refund"]),
        ortho_arrow([(1015, 286), (1470, 286), (1470, 95), (1385, 95)]),
        task_box(1225, 67, 160, 56, ["Verify Buyer & Enter", "Refund Wallet"]),
        ortho_arrow([(1305, 123), (1305, 148), (1500, 148), (1500, 595), (1515, 595)]),
        task_box(1395, 568, 155, 54, ["Approve Excess", "Refund Request"]),
        # Connect Verify Buyer -> Approve Excess cleanly at x=1500 without crossing L4 box:
        # Let's place Approve Excess at x=1395..1550 and enter from top (1472, 123..568? Wait: x=1472 passes right of End1 (1424)!)
        # Even cleaner: enter top of Approve Excess at (1495, 568) from (1385, 95) -> wait:
        # Let's just put Verify Buyer at (1225, 67..123), exit left? No, exit bottom (1305, 123) -> (1305, 145) -> (1505, 145) -> (1505, 568)!
        # And Approve Excess at (1425, 568, 160, 54) -> exit top/right -> Refund Excess at (1425, 318, 180, 48) -> End at (1625, 342)!
    ])
    # Final crystal-clear non-crossing coordinates:
    body = "".join([
        start_ev(190, 95),
        ortho_arrow([(204, 95), (235, 95)]),
        task_box(235, 67, 145, 56, ["Place Order & Select", "Stablecoin Payment"]),
        ortho_arrow([(307, 123), (307, 225)]),
        task_box(230, 225, 155, 56, ["Issue Dedicated Wallet", "Invoice (15m Window)"]),
        ortho_arrow([(385, 253), (415, 253), (415, 95), (445, 95)]),
        task_box(445, 67, 150, 56, ["Pay Stablecoin via", "Web3 Wallet or QR"]),
        ortho_arrow([(520, 123), (520, 430)]),
        task_box(445, 430, 155, 56, ["Confirm Transfer &", "Count 40 Blocks"]),
        ortho_arrow([(600, 458), (622, 458), (622, 281)]),
        task_box(570, 225, 155, 56, ["Verify Token, Block", "Time & Total Amount"]),
        ortho_arrow([(725, 253), (760, 253)]),
        gateway(780, 253, "X"),

        # Exact & On-Time
        ortho_arrow([(780, 233), (780, 205), (860, 205)], "Exact & On-Time", 820, 193),
        task_box(860, 182, 145, 46, ["Mark Invoice Paid &", "Notify Shop"]),
        ortho_arrow([(1005, 205), (1035, 205)]),
        gateway(1055, 205, "+"),
        ortho_arrow([(1075, 205), (1120, 205)]),
        task_box(1120, 182, 160, 46, ["Top Up Gas (if needed)", "& Sweep to Treasury"]),
        ortho_arrow([(1280, 205), (1325, 205)]),
        ortho_arrow([(1055, 225), (1055, 595), (1120, 595)]),
        task_box(1120, 568, 160, 54, ["Prepare Order &", "Deliver to Customer"]),
        ortho_arrow([(1280, 595), (1345, 595), (1345, 225)]),
        gateway(1345, 205, "+"),
        ortho_arrow([(1365, 205), (1405, 205)]),
        end_ev(1419, 205),

        # Overpaid (zero crossings!)
        ortho_arrow([(800, 253), (825, 253), (825, 286), (860, 286)], "Overpaid", 828, 270),
        task_box(860, 262, 155, 48, ["Sweep Funds & Open", "Overpayment Refund"]),
        ortho_arrow([(1015, 286), (1450, 286), (1450, 95), (1380, 95)]),
        task_box(1220, 67, 160, 56, ["Verify Buyer & Enter", "Refund Wallet"]),
        ortho_arrow([(1300, 123), (1300, 145), (1392, 145), (1392, 595), (1415, 595)]),
        task_box(1415, 568, 150, 54, ["Approve Excess", "Refund Request"]),
        ortho_arrow([(1490, 568), (1490, 366)]),
        task_box(1415, 318, 175, 48, ["Refund Excess from", "Shop Refund Wallet"]),
        ortho_arrow([(1590, 342), (1620, 342)]),
        end_ev(1634, 342),

        # Underpaid / Late
        ortho_arrow([(780, 273), (780, 342), (760, 342)], "Underpaid / Late", 725, 315),
        task_box(640, 318, 120, 48, ["Hold in Wallet", "(Reconcile)"]),
        ortho_arrow([(700, 366), (700, 575)]),
        gateway(700, 595, "X"),
        ortho_arrow([(680, 595), (585, 595)], "Extend +15m", 632, 583),
        task_box(435, 568, 150, 54, ["Approve +15m", "Extension (Max 1x)"]),
        ortho_arrow([(435, 595), (398, 595), (398, 150), (500, 150), (500, 123)]),
        ortho_arrow([(720, 595), (845, 595)], "Accept / Reject", 782, 583),
        end_ev(859, 595),
    ])
    return bpmn_shell("Business Process: Stablecoin Payment, Reconciliation & Sweep (SPG)", lanes, w, h, body)


def build_bpmn_refund_en() -> str:
    # Zero box crossings, zero line crossings, strictly 0/90/180!
    w, h = 1440, 580
    lanes = [
        ("Customer\n(Buyer)", 140),
        ("SPG Payment\nSystem", 160),
        ("Shop Owner &\nStaff", 140),
        ("Blockchain\nNetwork", 108),
    ]
    # L1: 16..156 | L2: 156..316 | L3: 316..456 | L4: 456..564
    body = "".join([
        start_ev(190, 85),
        ortho_arrow([(204, 85), (240, 85)]),
        task_box(240, 58, 155, 54, ["Request Order Cancel", "(Before Preparing)"]),
        ortho_arrow([(317, 112), (317, 215)]),
        gateway(317, 235, "X"),

        # No Funds -> straight right at y=185 to Cancel box (x=425..575) + End (x=615)
        ortho_arrow([(317, 215), (317, 185), (425, 185)], "No Funds", 370, 173),
        task_box(425, 162, 150, 46, ["Cancel Order &", "Close Invoice"]),
        ortho_arrow([(575, 185), (610, 185)]),
        end_ev(624, 185),

        # Funds Held -> down to y=275, right to Hold Sweep (x=425..595), then right past End (x=665) and straight UP to L1 (no box in between!)
        ortho_arrow([(317, 255), (317, 275), (425, 275)], "Funds Held", 370, 289),
        task_box(425, 250, 170, 50, ["Hold Sweep & Open", "Refund Request"]),
        ortho_arrow([(595, 275), (665, 275), (665, 85), (710, 85)]),
        task_box(710, 58, 165, 54, ["Verify Ownership &", "Enter Refund Wallet"]),
        # Straight down from L1 (792, 112) to L3 Review (792, 360) — empty space in L2!
        ortho_arrow([(792, 112), (792, 360)]),
        task_box(715, 360, 155, 52, ["Shop Owner Reviews", "Refund Request"]),
        ortho_arrow([(870, 386), (905, 386)]),
        gateway(925, 386, "X"),

        # Reject -> up to L2
        ortho_arrow([(925, 366), (925, 275), (995, 275)], "Reject", 960, 263),
        task_box(995, 250, 175, 50, ["Reject Refund &", "Resume Shop Sweep"]),
        ortho_arrow([(1170, 275), (1210, 275)]),
        end_ev(1224, 275),

        # Approve -> right in L3 then down to L4
        ortho_arrow([(945, 386), (995, 386)], "Approve", 970, 374),
        task_box(995, 360, 175, 52, ["Lock Refund Wallet &", "Select Source Wallet"]),
        ortho_arrow([(1082, 412), (1082, 478)]),
        task_box(995, 478, 175, 50, ["Execute Single Refund", "Transfer On-Chain"]),
        ortho_arrow([(1170, 503), (1280, 503), (1280, 212)]),
        task_box(1205, 162, 150, 50, ["Mark Completed &", "Notify Customer"]),
        ortho_arrow([(1355, 187), (1390, 187)]),
        end_ev(1404, 187),
    ])
    return bpmn_shell("Business Process: Order Cancellation & Dual-Source Refund (SPG)", lanes, w, h, body)


# ==============================================================================
# 3. UML USE CASE DIAGRAM (English, clean UML ovals, stick figures, zero crossing)
# ==============================================================================
def build_usecase_en() -> str:
    w, h = 1180, 900

    def actor(cx: int, cy: int, label: str) -> str:
        return (
            f'<circle cx="{cx}" cy="{cy}" r="14" fill="#FFFFFF" stroke="#1F2937" stroke-width="1.8"/>'
            f'<line x1="{cx}" y1="{cy + 14}" x2="{cx}" y2="{cy + 48}" stroke="#1F2937" stroke-width="1.8"/>'
            f'<line x1="{cx - 18}" y1="{cy + 26}" x2="{cx + 18}" y2="{cy + 26}" stroke="#1F2937" stroke-width="1.8"/>'
            f'<line x1="{cx}" y1="{cy + 48}" x2="{cx - 14}" y2="{cy + 72}" stroke="#1F2937" stroke-width="1.8"/>'
            f'<line x1="{cx}" y1="{cy + 48}" x2="{cx + 14}" y2="{cy + 72}" stroke="#1F2937" stroke-width="1.8"/>'
            f'<text x="{cx}" y="{cy + 90}" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="600" fill="#111827">{esc(label)}</text>'
        )

    def oval(cx: int, cy: int, rx: int, ry: int, lines: list[str]) -> str:
        ty = cy - (len(lines) - 1) * 7.5 + 4
        tspans = "".join(f'<tspan x="{cx}" dy="{0 if i == 0 else 15}">{esc(ln)}</tspan>' for i, ln in enumerate(lines))
        return (
            f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#FFFFFF" stroke="#1F2937" stroke-width="1.6"/>'
            f'<text x="{cx}" y="{ty}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" fill="#111827">{tspans}</text>'
        )

    lines = []

    def assoc(x1: int, y1: int, x2: int, y2: int) -> None:
        lines.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#1F2937" stroke-width="1.4"/>')

    def dep(x1: int, y1: int, x2: int, y2: int, stereo: str) -> None:
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        lines.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#1F2937" stroke-width="1.4" stroke-dasharray="6 4" marker-end="url(#uc_arr)"/>')
        lines.append(
            f'<rect x="{mx - 36}" y="{my - 10}" width="72" height="16" fill="#FFFFFF"/>'
            f'<text x="{mx}" y="{my + 2}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#1F2937">{esc(stereo)}</text>'
        )

    # Customer -> UC-01, UC-02, UC-03
    assoc(112, 185, 290, 105)
    assoc(112, 195, 290, 200)
    assoc(112, 205, 290, 295)
    dep(530, 105, 670, 105, "<<include>>")
    dep(670, 200, 530, 200, "<<extend>>")

    # Shop Staff -> UC-04
    assoc(112, 435, 290, 410)

    # Shop Owner -> UC-04, UC-05, UC-06, UC-07
    assoc(112, 620, 290, 425)
    assoc(112, 635, 290, 520)
    assoc(112, 645, 290, 625)
    assoc(112, 660, 290, 730)

    dep(530, 520, 670, 520, "<<extend>>")
    dep(530, 625, 670, 625, "<<include>>")
    dep(530, 730, 670, 730, "<<include>>")

    # Gateway Admin -> UC-08
    assoc(1045, 790, 905, 830)
    assoc(1045, 775, 905, 730)

    ovals = [
        oval(410, 105, 120, 32, ["UC-01: Place Order &", "Create HD Invoice"]),
        oval(410, 200, 120, 32, ["UC-02: Pay Stablecoin", "(Web3 / QR EIP-681)"]),
        oval(410, 295, 120, 32, ["UC-03: Cancel Order &", "Submit Refund Wallet"]),
        oval(410, 410, 120, 32, ["UC-04: Lookup Orders,", "Fulfill & Propose Refund"]),
        oval(410, 520, 120, 32, ["UC-05: Reconcile Invoice", "(Underpaid / Late)"]),
        oval(410, 625, 120, 32, ["UC-06: Approve Cancel", "& Refund Requests"]),
        oval(410, 730, 120, 32, ["UC-07: Staff, Ledger,", "Secrets & Webhooks"]),
        oval(785, 830, 120, 32, ["UC-08: Onboard Shops,", "Gas & Task Recovery"]),
        oval(785, 105, 115, 30, ["UC-09: Track 40 Blocks", "& Reorg Protection"]),
        oval(785, 200, 115, 30, ["UC-10: Retry Payment", "on Expired Invoice"]),
        oval(785, 520, 115, 30, ["UC-11: Extend +15m (1x)", "or Reject to Refund"]),
        oval(785, 625, 115, 30, ["UC-12: Execute Dual-", "Source Refund On-Chain"]),
        oval(785, 730, 115, 30, ["UC-13: Threshold Sweep", "& Webhook 5x Retry"]),
    ]

    body = f"""
    <rect x="220" y="30" width="720" height="840" fill="#FFFFFF" stroke="#1F2937" stroke-width="2"/>
    <text x="580" y="56" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#111827">SPG Payment Gateway System</text>
    {''.join(lines)}
    {''.join(ovals)}
    {actor(90, 155, "Customer")}
    {actor(90, 405, "Shop Staff")}
    {actor(90, 610, "Shop Owner")}
    {actor(1070, 745, "Gateway Admin")}
    """
    return svg_wrap(w, h, body)


# ==============================================================================
# 4. FDD (English, Horizontal Orthogonal Tree for Landscape Page)
# ==============================================================================
def build_fdd_en() -> str:
    w, h = 1520, 820
    modules = [
        ("1. Storefront & Checkout", ["1.1 Customer Auth & Catalog", "1.2 Cart & Order Creation", "1.3 Embedded Checkout (QR/Web3)", "1.4 Order Cancel & Refund Wallet"]),
        ("2. Blockchain Watcher", ["2.1 2.5s Block Polling (10-block)", "2.2 ERC-20 Transfer Ingestion", "2.3 40-Confirmation Tracking", "2.4 Deep Reorg Rollback"]),
        ("3. Merchant Operations", ["3.1 7 Financial KPIs Dashboard", "3.2 Invoice Reconcile (+15m/Late)", "3.3 Threshold Sweep Config", "3.4 Order Fulfillment & Staff"]),
        ("4. Settlement & Signer", ["4.1 Isolated HD BIP44 Signer", "4.2 Dynamic Gas Top-Up", "4.3 Auto Sweep to Treasury", "4.4 RBF Speed-Up (+20% / 180s)"]),
        ("5. Refund & Webhook", ["5.1 Dual-Source Refund Execution", "5.2 Immutable Recipient Lock", "5.3 HMAC Outbox & 5-Step Retry", "5.4 Sandbox Tester & Replay"]),
        ("6. Gateway Admin & Audit", ["6.1 Multi-Tenant Onboarding", "6.2 ETH Gas Station Alerts", "6.3 On-Chain vs DB CSV Report", "6.4 Secret Rotation & Audit Log"]),
    ]

    els = [
        f'<rect x="{w/2 - 190}" y="26" width="380" height="50" rx="6" fill="#0F766E" stroke="#0F172A" stroke-width="2"/>',
        f'<text x="{w/2}" y="56" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#FFFFFF">SPG — Stablecoin Payment Gateway</text>',
        f'<line x1="{w/2}" y1="76" x2="{w/2}" y2="112" stroke="#111827" stroke-width="1.8"/>',
    ]

    col_w = 235
    gap = 14
    start_x = 24
    bus_x1 = start_x + col_w / 2
    bus_x2 = start_x + 5 * (col_w + gap) + col_w / 2
    els.append(f'<line x1="{bus_x1}" y1="112" x2="{bus_x2}" y2="112" stroke="#111827" stroke-width="1.8"/>')

    for i, (mtitle, subs) in enumerate(modules):
        mx = start_x + i * (col_w + gap)
        mcx = mx + col_w / 2
        els.append(f'<line x1="{mcx}" y1="112" x2="{mcx}" y2="146" stroke="#111827" stroke-width="1.6"/>')
        els.append(f'<rect x="{mx}" y="146" width="{col_w}" height="46" rx="6" fill="#0F172A" stroke="#0F172A" stroke-width="1.6"/>')
        els.append(f'<text x="{mcx}" y="174" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF">{esc(mtitle)}</text>')
        # Vertical spine on left of sub-items
        spine_x = mx + 14
        els.append(f'<line x1="{mcx}" y1="192" x2="{mcx}" y2="210" stroke="#111827" stroke-width="1.4"/>')
        els.append(f'<line x1="{spine_x}" y1="210" x2="{mcx}" y2="210" stroke="#111827" stroke-width="1.4"/>')
        last_y = 210
        for j, sub in enumerate(subs):
            sy = 232 + j * 135
            s_mid = sy + 42
            els.append(f'<line x1="{spine_x}" y1="{s_mid}" x2="{mx + 30}" y2="{s_mid}" stroke="#111827" stroke-width="1.4"/>')
            els.append(f'<rect x="{mx + 30}" y="{sy}" width="{col_w - 30}" height="84" rx="6" fill="#F8FAFC" stroke="#0F766E" stroke-width="1.5"/>')
            els.append(f'<text x="{mx + 30 + (col_w - 30)/2}" y="{s_mid + 4}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" fill="#111827">{esc(sub)}</text>')
            last_y = s_mid
        els.append(f'<line x1="{spine_x}" y1="210" x2="{spine_x}" y2="{last_y}" stroke="#111827" stroke-width="1.4"/>')

    return svg_wrap(w, h, "".join(els))


# ==============================================================================
# 5. OVERALL ARCHITECTURE DESIGN (English, Solid/Dashed + Legend, 0/90/180)
# ==============================================================================
def build_arch_en() -> str:
    w, h = 1280, 680

    def box(x: int, y: int, bw: int, bh: int, title: str, sub: str = "", bold: bool = True) -> str:
        ty = y + bh / 2 - (8 if sub else -4)
        sub_el = f'<text x="{x + bw/2}" y="{y + bh/2 + 13}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#475569">{esc(sub)}</text>' if sub else ""
        return (
            f'<rect x="{x}" y="{y}" width="{bw}" height="{bh}" rx="4" fill="#FFFFFF" stroke="#1F2937" stroke-width="1.6"/>'
            f'<text x="{x + bw/2}" y="{ty}" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="{"bold" if bold else "600"}" fill="#111827">{esc(title)}</text>{sub_el}'
        )

    body = f"""
    {box(565, 30, 240, 74, "Ethereum Sepolia RPC", "(ERC-20 tUSDP & On-chain Events)")}

    <rect x="35" y="195" width="240" height="190" fill="#FFFFFF" stroke="#1F2937" stroke-width="1.8"/>
    <text x="155" y="218" text-anchor="middle" font-family="Arial, sans-serif" font-size="13.5" font-weight="bold" fill="#111827">Front-end (Next.js 15)</text>
    {box(55, 236, 200, 58, "Shop Web (SHOP-A / B)", ":3001 / :3002 • Embedded Checkout", False)}
    {box(55, 308, 200, 58, "Gateway Portal", ":3000 • Merchant & Admin", False)}

    <rect x="440" y="160" width="790" height="250" fill="#FFFFFF" stroke="#1F2937" stroke-width="1.8"/>
    <text x="835" y="185" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#111827">Back-end (NestJS API + BullMQ Workers)</text>
    {box(470, 238, 195, 78, "API Layer", "(NestJS Controllers & SSE)")}
    {box(735, 238, 205, 78, "Business Logic Layer", "(Invoice, Refund & Sweep Services)")}
    {box(1010, 238, 195, 78, "Data & Queue Layer", "(Prisma ORM & BullMQ)")}

    {box(435, 515, 205, 74, "Isolated HD Signer", "(:4100 • MASTER_MNEMONIC)")}
    {box(685, 515, 205, 74, "Webhook Targets", "(Shop A / Shop B HMAC)")}
    {box(995, 510, 220, 82, "Database & Queue", "(PostgreSQL 16 + Redis 7)")}

    {ortho_arrow([(275, 260), (470, 260)], "1. Send HTTPS request", 372, 248, False)}
    {ortho_arrow([(470, 294), (275, 294)], "8. Return HTTPS / SSE", 372, 310, True)}
    {ortho_arrow([(665, 262), (735, 262)], "2. Call", 700, 248, False)}
    {ortho_arrow([(735, 292), (665, 292)], "7. Return", 700, 308, True)}
    {ortho_arrow([(940, 262), (1010, 262)], "3. Query", 975, 248, False)}
    {ortho_arrow([(1010, 292), (940, 292)], "6. Return", 975, 308, True)}
    {ortho_arrow([(1090, 316), (1090, 510)], "4. Persist / Enqueue", 1030, 445, False)}
    {ortho_arrow([(1130, 510), (1130, 316)], "5. Return", 1168, 445, True)}

    {ortho_arrow([(660, 238), (660, 104)], "Poll / Broadcast Tx", 595, 132, False)}
    {ortho_arrow([(715, 104), (715, 238)], "Transfer Events / Receipts", 790, 132, True)}
    {ortho_arrow([(520, 316), (520, 515)], "Invoke Signer", 475, 445, False)}
    {ortho_arrow([(560, 515), (560, 316)], "Signed Raw Tx", 605, 445, True)}
    {ortho_arrow([(770, 316), (770, 515)], "Invoke Webhook", 720, 445, False)}
    {ortho_arrow([(810, 515), (810, 316)], "HTTP 200 Ack", 855, 445, True)}

    <rect x="35" y="505" width="335" height="92" rx="6" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
    <text x="52" y="527" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#0F172A">Connection Legend:</text>
    <line x1="52" y1="548" x2="120" y2="548" stroke="#1F2937" stroke-width="1.8" marker-end="url(#arr)"/>
    <text x="132" y="552" font-family="Arial, sans-serif" font-size="11.5" fill="#1F2937">Solid Line: Request / Call / Invoke / Query</text>
    <line x1="52" y1="576" x2="120" y2="576" stroke="#1F2937" stroke-width="1.8" stroke-dasharray="6 4" marker-end="url(#arr)"/>
    <text x="132" y="580" font-family="Arial, sans-serif" font-size="11.5" fill="#1F2937">Dashed Line: Return / Response / Callback</text>
    """
    return svg_wrap(w, h, body)


# ==============================================================================
# 6. SCREEN FLOW DIAGRAM (English, strictly 0/90/180, zero crossing)
# ==============================================================================
def build_screen_flow_en() -> str:
    w, h = 1180, 620

    def sbox(x: int, y: int, bw: int, bh: int, title: str, sub: str) -> str:
        return (
            f'<rect x="{x}" y="{y}" width="{bw}" height="{bh}" rx="6" fill="#FFFFFF" stroke="#334155" stroke-width="1.8"/>'
            f'<text x="{x + bw/2}" y="{y + bh/2 - 4}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12.5" font-weight="bold" fill="#0F172A">{esc(title)}</text>'
            f'<text x="{x + bw/2}" y="{y + bh/2 + 15}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#475569">{esc(sub)}</text>'
        )

    body = f"""
    {sbox(50, 50, 230, 72, "UI-00: Storefront & Cart", "(/ Shop A :3001 / Shop B :3002)")}
    {sbox(420, 50, 250, 72, "UI-01: Embedded Checkout", "(Inline QR + MetaMask + SSE x/40)")}
    {sbox(820, 50, 260, 72, "UI-02: Refund Wallet & Cancel", "(Inline Cancel + Refund Address)")}
    {sbox(420, 220, 250, 72, "UI-03: My Orders", "(Order History, Retry, Tracking)")}

    {sbox(50, 380, 230, 72, "Gateway Portal", "(:3000 / Role Selector)")}
    {sbox(420, 340, 250, 72, "UI-04: Merchant Overview", "(/merchant • 7 KPIs + Invoices)")}
    {sbox(820, 280, 260, 72, "UI-05: Reconcile, Sweep & Webhook", "(Extend, Force Sweep, Sandbox)")}
    {sbox(820, 405, 260, 72, "UI-06: Refunds, Staff & Ledger", "(Approve Refund, CSV, Audit)")}
    {sbox(420, 500, 250, 72, "UI-07: Gateway Admin Console", "(/admin • Gas, Watcher, Tasks)")}

    {ortho_arrow([(280, 86), (420, 86)], "Place Order", 350, 74)}
    {ortho_arrow([(670, 86), (820, 86)], "Cancel / Refund", 745, 74)}
    {ortho_arrow([(545, 122), (545, 220)], "PAID / Back to Orders", 545, 170)}
    {ortho_arrow([(420, 256), (165, 256), (165, 122)], "Continue Shopping", 290, 244)}
    {ortho_arrow([(420, 232), (355, 232), (355, 108), (420, 108)], "Resume / Retry", 355, 170)}

    {ortho_arrow([(280, 405), (350, 405), (350, 376), (420, 376)], "Owner / Staff Login", 350, 355)}
    {ortho_arrow([(280, 430), (350, 430), (350, 536), (420, 536)], "Admin Login", 350, 515)}
    {ortho_arrow([(670, 360), (745, 360), (745, 316), (820, 316)], "Reconcile / Sweep", 745, 304)}
    {ortho_arrow([(670, 390), (745, 390), (745, 441), (820, 441)], "Approve / Reports", 745, 456)}
    """
    return svg_wrap(w, h, body)


# ==============================================================================
# 7. HIGH-READABILITY ERD (English, 4 Clusters, Strictly Orthogonal, Landscape)
# ==============================================================================
def build_erd_en() -> str:
    w, h = 1540, 920

    def entity(x: int, y: int, bw: int, name: str, cols: list[tuple[str, str, str]]) -> str:
        hdr_h = 30
        row_h = 20
        bh = hdr_h + len(cols) * row_h + 8
        rows_svg = []
        for idx, (key, cname, ctype) in enumerate(cols):
            ry = y + hdr_h + idx * row_h + 16
            kcol = "#0F766E" if key == "PK" else "#B45309" if key == "FK" else "#64748B"
            rows_svg.append(
                f'<text x="{x + 10}" y="{ry}" font-family="Consolas, monospace" font-size="10.5" font-weight="bold" fill="{kcol}">{esc(key)}</text>'
                f'<text x="{x + 36}" y="{ry}" font-family="Consolas, monospace" font-size="11" fill="#0F172A">{esc(cname)}</text>'
                f'<text x="{x + bw - 10}" y="{ry}" text-anchor="end" font-family="Consolas, monospace" font-size="10" fill="#64748B">{esc(ctype)}</text>'
            )
        return (
            f'<rect x="{x}" y="{y}" width="{bw}" height="{bh}" rx="6" fill="#FFFFFF" stroke="#0F766E" stroke-width="1.8"/>'
            f'<rect x="{x}" y="{y}" width="{bw}" height="{hdr_h}" rx="6" fill="#0F766E"/>'
            f'<rect x="{x}" y="{y + hdr_h - 6}" width="{bw}" height="6" fill="#0F766E"/>'
            f'<text x="{x + bw/2}" y="{y + 20}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF">{esc(name)}</text>'
            + "".join(rows_svg)
        )

    entities = [
        # Row 1: Merchant Cluster
        entity(40, 40, 290, "MERCHANTS", [
            ("PK", "id", "UUID"),
            ("UK", "merchant_code", "VARCHAR"),
            ("", "name", "VARCHAR"),
            ("", "status", "ACTIVE|SUSPENDED"),
        ]),
        entity(40, 210, 290, "MERCHANT_CONFIGS", [
            ("PK", "id", "UUID"),
            ("FK", "merchant_id", "UUID (1:1)"),
            ("", "treasury_wallet", "CHAR(42) LOCKED"),
            ("", "refund_wallet", "CHAR(42)"),
            ("", "sweep_threshold", "DECIMAL(36,18)"),
            ("", "api_key_id", "VARCHAR"),
            ("", "webhook_url", "VARCHAR"),
        ]),
        entity(40, 430, 290, "USERS", [
            ("PK", "id", "UUID"),
            ("FK", "merchant_id", "UUID?"),
            ("UK", "email", "VARCHAR"),
            ("", "password_hash", "scrypt"),
            ("", "role", "ADMIN|OWNER|STAFF|CUST"),
            ("", "status", "ACTIVE|LOCKED"),
        ]),
        # Row 1 Center: Orders & Invoices
        entity(430, 40, 300, "ORDERS", [
            ("PK", "id", "UUID"),
            ("FK", "merchant_id", "UUID"),
            ("UK", "merchant_order_code", "VARCHAR"),
            ("", "customer_email", "VARCHAR"),
            ("", "amount_expected", "DECIMAL(36,18)"),
            ("", "status", "ORDER_STATUS"),
        ]),
        entity(430, 250, 300, "INVOICES", [
            ("PK", "id", "UUID"),
            ("FK", "order_id", "UUID"),
            ("UK", "invoice_code", "VARCHAR"),
            ("", "deposit_address", "CHAR(42)"),
            ("", "derivation_index", "INT (100+)"),
            ("", "amount_received", "DECIMAL(36,18)"),
            ("", "amount_confirmed", "DECIMAL(36,18)"),
            ("", "sweep_hold_flag", "BOOLEAN"),
            ("", "extension_count", "INT (0..1)"),
            ("", "expires_at", "TIMESTAMP"),
            ("", "status", "INVOICE_STATUS"),
        ]),
        entity(430, 570, 300, "HD_WALLET_ADDRESSES", [
            ("PK", "id", "UUID"),
            ("FK", "merchant_id", "UUID?"),
            ("UK", "address", "CHAR(42)"),
            ("", "derivation_path", "m/44'/60'/0'/0/i"),
            ("", "wallet_role", "GAS|REFUND|INVOICE"),
            ("", "last_reserved_nonce", "INT"),
        ]),
        # Right Column: Blockchain Transfers, Sweeps, Refunds
        entity(840, 40, 310, "ONCHAIN_TRANSFERS", [
            ("PK", "id", "UUID"),
            ("FK", "invoice_id", "UUID"),
            ("UK", "tx_hash + log_idx", "UNIQUE"),
            ("", "block_number", "BIGINT"),
            ("", "block_timestamp", "TIMESTAMP"),
            ("", "amount", "DECIMAL(36,18)"),
            ("", "confirmations_count", "INT (0..40)"),
            ("", "is_late_transfer", "BOOLEAN"),
            ("", "status", "TRANSFER_STATUS"),
        ]),
        entity(840, 310, 310, "SWEEP_TASKS", [
            ("PK", "id", "UUID"),
            ("FK", "invoice_id", "UUID (1:1)"),
            ("", "source_address", "CHAR(42)"),
            ("", "destination_address", "CHAR(42)"),
            ("", "amount_to_sweep", "DECIMAL(36,18)"),
            ("", "gas_topup_eth", "DECIMAL(36,18)"),
            ("", "sweep_tx_hash", "CHAR(66)"),
            ("", "nonce / sent_at", "INT / TS"),
            ("", "status", "SWEEP_STATUS"),
        ]),
        entity(840, 580, 310, "REFUND_REQUESTS", [
            ("PK", "id", "UUID"),
            ("FK", "invoice_id", "UUID"),
            ("UK", "refund_code", "VARCHAR"),
            ("", "reason_type", "OVERPAID|CANCEL|LATE"),
            ("", "source_wallet_type", "INVOICE|REFUND"),
            ("", "recipient_address", "CHAR(42)"),
            ("", "address_locked", "BOOLEAN"),
            ("", "amount_refund", "DECIMAL(36,18)"),
            ("", "refund_tx_hash", "CHAR(66)"),
            ("", "status", "REFUND_STATUS"),
        ]),
        # Far Right Column: Operations & Audit
        entity(1220, 40, 280, "WEBHOOK_DELIVERIES", [
            ("PK", "id", "UUID"),
            ("FK", "merchant_id", "UUID"),
            ("UK", "event_id", "VARCHAR"),
            ("", "event_type", "VARCHAR"),
            ("", "attempt_count", "INT (0..5)"),
            ("", "next_retry_at", "TIMESTAMP"),
            ("", "status", "WEBHOOK_STATUS"),
        ]),
        entity(1220, 290, 280, "AUDIT_LOGS", [
            ("PK", "id", "UUID"),
            ("FK", "merchant_id", "UUID?"),
            ("FK", "actor_user_id", "UUID?"),
            ("", "action_code", "VARCHAR"),
            ("", "entity_type", "VARCHAR"),
            ("", "entity_id", "UUID"),
            ("", "metadata_json", "JSONB"),
        ]),
        entity(1220, 520, 280, "BLOCKCHAIN_CHECKPOINTS", [
            ("PK", "id", "UUID"),
            ("", "chain_id", "11155111"),
            ("", "last_scanned_block", "BIGINT"),
            ("", "last_block_hash", "CHAR(66)"),
            ("", "updated_at", "TIMESTAMP"),
        ]),
        entity(40, 650, 290, "IDEMPOTENCY_RECORDS", [
            ("PK", "id", "UUID"),
            ("UK", "scope + key", "VARCHAR"),
            ("", "response_status", "INT"),
            ("", "response_json", "JSONB"),
            ("", "expires_at", "TIMESTAMP (24h)"),
        ]),
    ]

    # Orthogonal non-crossing relations
    rels = [
        ortho_arrow([(185, 160), (185, 210)], "1:1", 205, 185),
        ortho_arrow([(330, 100), (430, 100)], "1:N Orders", 380, 88),
        ortho_arrow([(330, 130), (370, 130), (370, 495), (330, 495)], "1:N Users", 380, 360),
        ortho_arrow([(580, 200), (580, 250)], "1:N Invoices", 620, 225),
        ortho_arrow([(730, 290), (785, 290), (785, 140), (840, 140)], "1:N Transfers", 785, 210),
        ortho_arrow([(730, 390), (840, 390)], "1:1 Sweep", 785, 378),
        ortho_arrow([(730, 470), (785, 470), (785, 670), (840, 670)], "1:N Refunds", 785, 570),
        ortho_arrow([(730, 80), (1185, 80), (1185, 100), (1220, 100)], "Outbox Events", 1185, 66),
    ]

    body = f"""
    <text x="{w/2}" y="22" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" font-weight="bold" fill="#0F172A">SPG Physical Entity Relationship Diagram (PostgreSQL 16)</text>
    {''.join(rels)}
    {''.join(entities)}
    """
    return svg_wrap(w, h, body)


# ==============================================================================
# 8. UNIHOMES-STYLE ACTIVITY DIAGRAMS (English, 0/90/180, ZERO crossing/diagonal)
# ==============================================================================
def ad_shell(title: str, lanes: list[str], w: int, h: int, body: str) -> str:
    col_w = (w - 40) / len(lanes)
    hdrs = [f'<rect x="20" y="36" width="{w - 40}" height="{h - 56}" fill="#FFFFFF" stroke="#111827" stroke-width="2"/>']
    for i, lname in enumerate(lanes):
        lx = 20 + i * col_w
        if i > 0:
            hdrs.append(f'<line x1="{lx}" y1="36" x2="{lx}" y2="{h - 20}" stroke="#111827" stroke-width="1.5"/>')
        hdrs.append(f'<text x="{lx + col_w/2}" y="62" text-anchor="middle" font-family="Arial, sans-serif" font-size="12.5" font-weight="bold" fill="#111827">{esc(lname)}</text>')
    hdrs.append(f'<line x1="20" y1="76" x2="{w - 20}" y2="76" stroke="#111827" stroke-width="1.5"/>')
    hdrs.append(f'<text x="{w/2}" y="24" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#0F172A">{esc(title)}</text>')
    return svg_wrap(w, h, "".join(hdrs) + body)


def ad_node(cx: int, cy: int, bw: int, bh: int, lines: list[str]) -> str:
    return task_box(int(cx - bw / 2), int(cy - bh / 2), bw, bh, lines, rx=0)


def build_ad_01_en() -> str:
    w, h = 1160, 620
    # 3 vertical lanes: Customer (cx=206), Shop & SPG API (cx=580), Blockchain Watcher (cx=953)
    body = "".join([
        start_ev(206, 110),
        ortho_arrow([(206, 124), (206, 155)]),
        ad_node(206, 180, 190, 50, ["1. Click Place Order &", "Open Checkout"]),
        ortho_arrow([(301, 180), (480, 180)]),
        ad_node(580, 180, 200, 54, ["2. Create/Reuse Invoice &", "Derive HD Address (15m)"]),
        ortho_arrow([(480, 200), (390, 200), (390, 280), (301, 280)]),
        ad_node(206, 280, 190, 50, ["3. Send tUSDP via", "MetaMask or QR"]),
        ortho_arrow([(301, 280), (420, 280), (420, 360), (853, 360)]),
        ad_node(953, 360, 200, 54, ["4. Poll Transfer Event &", "Check Block Timestamp"]),
        ortho_arrow([(953, 387), (953, 445)]),
        gateway(953, 465, ""),
        ortho_arrow([(933, 465), (680, 465)], "40/40 Confirmed", 805, 453),
        ad_node(580, 465, 200, 54, ["5. Mark PAID, Send HMAC", "Webhook & Queue Sweep"]),
        ortho_arrow([(480, 465), (301, 465)]),
        ad_node(206, 465, 190, 50, ["6. View PAID Receipt via", "Live SSE Stream"]),
        ortho_arrow([(206, 490), (206, 545)]),
        end_ev(206, 559),
    ])
    return ad_shell("Activity Diagram AD-01: Checkout, 40-Confirmation Tracking & Webhook", ["Customer", "Shop & SPG API", "Blockchain Watcher"], w, h, body)


def build_ad_02_en() -> str:
    w, h = 1160, 580
    body = "".join([
        start_ev(206, 110),
        ortho_arrow([(206, 124), (206, 155)]),
        ad_node(206, 180, 195, 50, ["1. Invoice Expired Underpaid", "or Received Late Transfer"]),
        ortho_arrow([(303, 180), (480, 180)]),
        ad_node(580, 180, 200, 54, ["2. Hold Funds & Set", "NEEDS_RECONCILIATION"]),
        ortho_arrow([(680, 180), (853, 180)]),
        ad_node(953, 180, 200, 50, ["3. Shop Owner Reviews", "Reconciliation Queue"]),
        ortho_arrow([(953, 205), (953, 255)]),
        gateway(953, 275, ""),
        ortho_arrow([(933, 275), (680, 275)], "Extend +15m (1x)", 805, 263),
        ad_node(580, 275, 200, 50, ["4a. Set UNDERPAID &", "New +15m Deadline"]),
        ortho_arrow([(580, 300), (580, 470), (220, 470)]),
        ortho_arrow([(953, 295), (953, 375), (680, 375)], "Accept Late", 815, 363),
        ad_node(580, 375, 200, 50, ["4b. Mark PAID & Queue", "Sweep at 40 Blocks"]),
        ortho_arrow([(480, 375), (420, 375), (420, 470), (220, 470)]),
        ortho_arrow([(973, 275), (1085, 275), (1085, 470), (680, 470)], "Reject", 1045, 365),
        ad_node(580, 470, 200, 50, ["4c. Cancel Invoice &", "Open Invoice-Wallet Refund"]),
        ortho_arrow([(480, 470), (220, 470)]),
        end_ev(206, 470),
    ])
    return ad_shell("Activity Diagram AD-02: Exception Invoice Reconciliation", ["SPG System", "Reconciliation Engine", "Shop Owner"], w, h, body)


def build_ad_03_en() -> str:
    w, h = 1160, 600
    body = "".join([
        start_ev(206, 110),
        ortho_arrow([(206, 124), (206, 155)]),
        ad_node(206, 180, 190, 50, ["1. Verify via Shop Session", "& Submit Refund Address"]),
        ortho_arrow([(301, 180), (480, 180)]),
        ad_node(580, 180, 200, 50, ["2. Save Recipient Wallet", "(PENDING_APPROVAL)"]),
        ortho_arrow([(680, 180), (853, 180)]),
        ad_node(953, 180, 200, 50, ["3. Owner Approves Refund", "(Idempotency-Key)"]),
        ortho_arrow([(953, 205), (953, 285)]),
        ad_node(953, 310, 200, 50, ["4. Lock Address Forever &", "Select Source Wallet"]),
        ortho_arrow([(853, 310), (680, 310)]),
        ad_node(580, 310, 200, 54, ["5. Isolated Signer Signs", "Single Payout Tx"]),
        ortho_arrow([(580, 337), (580, 415)]),
        ad_node(580, 440, 200, 50, ["6. Broadcast & Confirm", "status=1 (2 Blocks)"]),
        ortho_arrow([(480, 440), (301, 440)]),
        ad_node(206, 440, 190, 50, ["7. View Refund TxHash", "& COMPLETED Status"]),
        ortho_arrow([(206, 465), (206, 520)]),
        end_ev(206, 534),
    ])
    return ad_shell("Activity Diagram AD-03: Dual-Source Refund Execution", ["Customer", "TxWorker & Isolated Signer", "Shop Owner"], w, h, body)


def build_ad_04_en() -> str:
    w, h = 1160, 600
    body = "".join([
        start_ev(206, 110),
        ortho_arrow([(206, 124), (206, 155)]),
        ad_node(206, 180, 195, 54, ["1. Check Sweep Hold Flag", "& Threshold Sweep"]),
        ortho_arrow([(303, 180), (480, 180)]),
        ad_node(580, 180, 200, 54, ["2. Estimate Gas (+25%) &", "Check Invoice ETH"]),
        ortho_arrow([(580, 207), (580, 260)]),
        gateway(580, 280, ""),
        ortho_arrow([(600, 280), (853, 280)], "ETH < Required", 725, 268),
        ad_node(953, 280, 200, 54, ["3. Top Up ETH from", "Gas Station (Index 0)"]),
        ortho_arrow([(953, 307), (953, 390), (680, 390)]),
        ortho_arrow([(580, 300), (580, 365)], "ETH Ready", 540, 332),
        ad_node(580, 390, 200, 50, ["4. Sign & Sweep tUSDP", "to Shop Treasury"]),
        ortho_arrow([(480, 390), (303, 390)]),
        ad_node(206, 390, 195, 54, ["5. Confirm 2 Blocks", "(RBF +20% if >180s)"]),
        ortho_arrow([(206, 417), (206, 475)]),
        ad_node(206, 500, 195, 48, ["6. Mark Sweep COMPLETED"]),
        ortho_arrow([(303, 500), (400, 500)]),
        end_ev(414, 500),
    ])
    return ad_shell("Activity Diagram AD-04: Dynamic Gas Top-Up & Automated Sweep", ["Sweep Queue", "TxWorker & Gas Station", "Isolated Signer"], w, h, body)


if __name__ == "__main__":
    save_svg_png("overview_01_product_en", build_product_overview_en())
    save_svg_png("bpmn_01_main_payment_en", build_bpmn_main_en())
    save_svg_png("bpmn_02_cancel_refund_en", build_bpmn_refund_en())
    save_svg_png("uc_01_master_usecase_en", build_usecase_en())
    save_svg_png("fdd_system_decomposition_en", build_fdd_en())
    save_svg_png("arch_02_overall_architecture_en", build_arch_en())
    save_svg_png("ui_00_screen_flow_en", build_screen_flow_en())
    save_svg_png("erd_01_database_schema_en", build_erd_en())
    save_svg_png("ad_01_checkout_payment_en", build_ad_01_en())
    save_svg_png("ad_02_reconciliation_en", build_ad_02_en())
    save_svg_png("ad_03_refund_process_en", build_ad_03_en())
    save_svg_png("ad_04_gas_and_sweep_en", build_ad_04_en())

