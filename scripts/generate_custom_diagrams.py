# -*- coding: utf-8 -*-
"""Generate custom publication-grade SVG->PNG diagrams matching user reference styles."""
from __future__ import annotations

import html
import sys
from pathlib import Path

sys.path.insert(0, r"C:\Users\Huy\.gemini\config\skills\srs-unihome-10m\scripts")
from uml_svg_kit import svg_to_png_edge

OUT_DIR = Path(r"d:\SPG\docs\assets\diagrams")
OUT_DIR.mkdir(parents=True, exist_ok=True)


def esc(text: str) -> str:
    return html.escape(text, quote=True)


def save_svg_png(name: str, svg: str) -> None:
    svg_path = OUT_DIR / f"{name}.svg"
    png_path = OUT_DIR / f"{name}.png"
    svg_path.write_text(svg, encoding="utf-8")
    svg_to_png_edge(svg, png_path)
    print(f"[OK] Generated {png_path.name}")


# ==============================================================================
# 1. PRODUCT OVERVIEW DIAGRAM (Matching VinFlat Figure 2 style)
# ==============================================================================
def build_product_overview_svg() -> str:
    w, h = 1120, 740
    cx, cy, r = 560, 370, 125

    def box(x: int, y: int, bw: int, bh: int, title: str, sub: str) -> str:
        return f"""
        <rect x="{x}" y="{y}" width="{bw}" height="{bh}" rx="6" fill="#FFFFFF" stroke="#111827" stroke-width="2"/>
        <text x="{x + bw/2}" y="{y + bh/2 - 6}" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="bold" fill="#111827">{esc(title)}</text>
        <text x="{x + bw/2}" y="{y + bh/2 + 16}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" fill="#475569">{esc(sub)}</text>
        """

    def labeled_arrow(x1: float, y1: float, x2: float, y2: float, label: str, lx: float, ly: float) -> str:
        return f"""
        <line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#1F2937" stroke-width="1.5" marker-end="url(#arr)"/>
        <rect x="{lx - len(label)*3.4 - 6}" y="{ly - 10}" width="{len(label)*6.8 + 12}" height="18" rx="3" fill="#FFFFFF" opacity="0.92"/>
        <text x="{lx}" y="{ly + 3}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#111827">{esc(label)}</text>
        """

    arrows = [
        # Gateway Admin (Top-Left: 40..250, 45..135) -> Circle
        labeled_arrow(250, 85, 452, 290, "Khởi tạo Cửa hàng & Ví tổng", 335, 165),
        labeled_arrow(215, 135, 438, 325, "Giám sát Ví Gas & Tác vụ nền", 300, 225),
        labeled_arrow(155, 135, 434, 355, "Tra cứu Audit Trail toàn cổng", 265, 275),
        # Shop Owner (Top-Right: 860..1080, 45..135) -> Circle
        labeled_arrow(860, 80, 665, 290, "Xem 7 KPI Doanh thu & Hoàn tiền", 785, 160),
        labeled_arrow(880, 135, 680, 322, "Đối soát & Gia hạn +15p", 805, 215),
        labeled_arrow(935, 135, 685, 352, "Cấu hình Ngưỡng gom & Gom quỹ", 840, 255),
        labeled_arrow(995, 135, 682, 382, "Duyệt hoàn tiền & Quản lý Nhân viên", 870, 300),
        # Customer (Bottom-Left: 40..250, 595..685) -> Circle
        labeled_arrow(155, 595, 436, 392, "Đặt hàng & Tạo hóa đơn ví riêng", 260, 470),
        labeled_arrow(215, 595, 444, 422, "Thanh toán Stablecoin (Web3 / QR)", 310, 520),
        labeled_arrow(250, 625, 460, 448, "Theo dõi x/40 xác nhận & Hủy đơn", 355, 565),
        labeled_arrow(250, 665, 485, 472, "Cung cấp Ví nhận hoàn tiền", 390, 610),
        # Shop Staff (Bottom-Right: 860..1080, 595..685) -> Circle
        labeled_arrow(965, 595, 680, 405, "Tra cứu Hóa đơn & Đơn hàng", 850, 480),
        labeled_arrow(905, 595, 665, 438, "Cập nhật Chuẩn bị / Đã giao", 805, 535),
        labeled_arrow(860, 640, 635, 468, "Lập đề nghị hoàn tiền", 760, 585),
    ]

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">
    <defs>
      <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#1F2937"/>
      </marker>
    </defs>
    <rect width="100%" height="100%" fill="#FFFFFF"/>
    <text x="{w/2}" y="26" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#0F172A">Sơ đồ Tổng quan Hệ thống Cổng Thanh toán Stablecoin (SPG Product Overview)</text>
    {''.join(arrows)}
    <circle cx="{cx}" cy="{cy}" r="{r}" fill="#F8FAFC" stroke="#0F766E" stroke-width="3"/>
    <text x="{cx}" y="{cy - 8}" text-anchor="middle" font-family="Arial, sans-serif" font-size="34" font-weight="bold" fill="#0F766E">SPG</text>
    <text x="{cx}" y="{cy + 20}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#334155">Stablecoin Payment Gateway</text>
    <text x="{cx}" y="{cy + 38}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#64748B">(Ethereum Sepolia • tUSDP)</text>
    {box(40, 45, 220, 90, "Gateway Admin", "(Quản trị viên Cổng)")}
    {box(860, 45, 220, 90, "Shop Owner", "(Chủ cửa hàng)")}
    {box(40, 595, 220, 90, "Customer", "(Khách hàng)")}
    {box(860, 595, 220, 90, "Shop Staff", "(Nhân viên cửa hàng)")}
    </svg>"""


# ==============================================================================
# 2. BPMN 2.0 HORIZONTAL 4-LANE DIAGRAMS (Matching VeriChain Image 1 style)
# ==============================================================================
def bpmn_shell(title: str, lanes: list[tuple[str, int]], w: int, h: int, body: str) -> str:
    pool_x, pool_y = 16, 16
    pool_w, pool_h = w - 32, h - 32
    header_w = 42
    lane_label_w = 96

    cur_y = pool_y
    lane_svg = []
    for idx, (lname, lh) in enumerate(lanes):
        if idx > 0:
            lane_svg.append(f'<line x1="{pool_x + header_w}" y1="{cur_y}" x2="{pool_x + pool_w}" y2="{cur_y}" stroke="#111827" stroke-width="1.5"/>')
        lines = lname.split("\n")
        ty = cur_y + lh / 2 - (len(lines) - 1) * 7
        t_els = "".join(
            f'<tspan x="{pool_x + header_w + lane_label_w / 2}" dy="{0 if i == 0 else 15}">{esc(ln)}</tspan>'
            for i, ln in enumerate(lines)
        )
        lane_svg.append(
            f'<text x="{pool_x + header_w + lane_label_w / 2}" y="{ty}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#111827">{t_els}</text>'
        )
        cur_y += lh

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">
    <defs>
      <marker id="b_arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#111827"/>
      </marker>
    </defs>
    <rect width="100%" height="100%" fill="#FFFFFF"/>
    <rect x="{pool_x}" y="{pool_y}" width="{pool_w}" height="{pool_h}" fill="#FFFFFF" stroke="#111827" stroke-width="2"/>
    <line x1="{pool_x + header_w}" y1="{pool_y}" x2="{pool_x + header_w}" y2="{pool_y + pool_h}" stroke="#111827" stroke-width="1.5"/>
    <line x1="{pool_x + header_w + lane_label_w}" y1="{pool_y}" x2="{pool_x + header_w + lane_label_w}" y2="{pool_y + pool_h}" stroke="#111827" stroke-width="1.5"/>
    <text transform="translate({pool_x + 26}, {pool_y + pool_h / 2}) rotate(-90)" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#111827">{esc(title)}</text>
    {''.join(lane_svg)}
    {body}
    </svg>"""


def task_box(x: int, y: int, w: int, h: int, lines: list[str]) -> str:
    cy = y + h / 2 - (len(lines) - 1) * 7.5 + 4
    tspans = "".join(
        f'<tspan x="{x + w/2}" dy="{0 if i == 0 else 15}">{esc(ln)}</tspan>'
        for i, ln in enumerate(lines)
    )
    return f"""
    <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="#FFFFFF" stroke="#111827" stroke-width="1.6"/>
    <text x="{x + w/2}" y="{cy}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="600" fill="#111827">{tspans}</text>
    """


def gateway(cx: int, cy: int, sym: str = "X") -> str:
    s = 20
    return f"""
    <polygon points="{cx},{cy - s} {cx + s},{cy} {cx},{cy + s} {cx - s},{cy}" fill="#FFFFFF" stroke="#111827" stroke-width="1.8"/>
    <text x="{cx}" y="{cy + 5}" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#111827">{esc(sym)}</text>
    """


def start_ev(cx: int, cy: int) -> str:
    return f'<circle cx="{cx}" cy="{cy}" r="14" fill="#FFFFFF" stroke="#111827" stroke-width="1.8"/>'


def end_ev(cx: int, cy: int) -> str:
    return f'<circle cx="{cx}" cy="{cy}" r="14" fill="#FFFFFF" stroke="#111827" stroke-width="3.8"/>'


def poly_arrow(pts: list[tuple[int, int]], label: str = "", lx: int = 0, ly: int = 0) -> str:
    p_str = " ".join(f"{x},{y}" for x, y in pts)
    lbl = ""
    if label:
        w = len(label) * 6.2 + 8
        lbl = f"""
        <rect x="{lx - w/2}" y="{ly - 9}" width="{w}" height="16" fill="#FFFFFF"/>
        <text x="{lx}" y="{ly + 3}" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="#111827">{esc(label)}</text>
        """
    return f'<polyline points="{p_str}" fill="none" stroke="#111827" stroke-width="1.4" marker-end="url(#b_arr)"/>{lbl}'


def build_bpmn_main_svg() -> str:
    # Pure Business BPMN 2.0 (4 horizontal lanes)
    w, h = 1520, 680
    lanes = [
        ("Khách hàng\n(Người mua)", 170),
        ("Hệ thống\nSPG", 210),
        ("Mạng Blockchain\n& Ví tiền số", 130),
        ("Chủ shop &\nNhân viên", 138),
    ]
    # Lane Y centers:
    # L1: 16..186 (cy=101)
    # L2: 186..396 (cy=291)
    # L3: 396..526 (cy=461)
    # L4: 526..664 (cy=595)
    body = "".join([
        # Start in L1
        start_ev(190, 95),
        poly_arrow([(204, 95), (235, 95)]),
        task_box(235, 67, 150, 56, ["Đặt đơn hàng & chọn", "thanh toán Stablecoin"]),
        # -> L2 create invoice
        poly_arrow([(310, 123), (310, 232)]),
        task_box(235, 232, 155, 58, ["Cấp hóa đơn ví riêng", "(hạn thanh toán 15p)"]),
        # -> L1 pay
        poly_arrow([(390, 261), (430, 261), (430, 95), (455, 95)]),
        task_box(455, 67, 150, 56, ["Mở thanh toán & chuyển", "Stablecoin (Web3 / QR)"]),
        # -> L3 blockchain
        poly_arrow([(530, 123), (530, 428)]),
        task_box(455, 428, 165, 58, ["Ghi nhận giao dịch vào", "khối & tăng xác nhận"]),
        # -> L2 verify
        poly_arrow([(620, 457), (660, 457), (660, 320)]),
        task_box(585, 232, 165, 58, ["Đối chiếu hợp đồng,", "thời hạn & số thực nhận"]),
        # -> Gateway X
        poly_arrow([(750, 261), (785, 261)]),
        gateway(805, 261, "X"),

        # Branch A: On-time & Exact (top-right of L2)
        poly_arrow([(805, 241), (805, 215), (885, 215)], "Đúng hạn & đủ tiền", 845, 203),
        task_box(885, 190, 155, 50, ["Công nhận Đã thanh toán", "& báo kết quả cho Shop"]),
        poly_arrow([(1040, 215), (1080, 215)]),
        gateway(1100, 215, "+"),
        # Parallel 1: Shop fulfills in L4
        poly_arrow([(1100, 235), (1100, 595), (1165, 595)]),
        task_box(1165, 567, 155, 54, ["Tiếp nhận, đóng gói", "& giao hàng cho khách"]),
        poly_arrow([(1320, 594), (1395, 594), (1395, 235)]),
        # Parallel 2: SPG sweeps in L2
        poly_arrow([(1120, 215), (1165, 215)]),
        task_box(1165, 190, 165, 50, ["Cấp phí mạng (nếu cần)", "& gom quỹ về Ví tổng"]),
        poly_arrow([(1330, 215), (1375, 215)]),
        gateway(1395, 215, "+"),
        poly_arrow([(1415, 215), (1448, 215)]),
        end_ev(1462, 215),

        # Branch B: Overpaid (middle of L2)
        poly_arrow([(825, 261), (885, 285)], "Trả thừa", 855, 286),
        task_box(885, 260, 160, 50, ["Gom quỹ & tạo Yêu cầu", "hoàn trả phần dư"]),
        poly_arrow([(965, 260), (965, 123)]),
        task_box(885, 67, 160, 56, ["Xác minh chủ đơn &", "cung cấp ví nhận hoàn"]),
        poly_arrow([(1045, 95), (1065, 95), (1065, 545), (965, 545), (965, 567)]),
        task_box(885, 567, 160, 54, ["Chủ shop duyệt hoàn", "tiền phần dư"]),
        poly_arrow([(1045, 594), (1080, 594), (1080, 325), (1165, 325)]),
        task_box(1165, 298, 175, 52, ["Chi hoàn phần dư từ", "Ví hoàn riêng của Shop"]),
        poly_arrow([(1340, 324), (1448, 324)]),
        end_ev(1462, 324),

        # Branch C: Underpaid/Late -> Needs Reconciliation (down to L4)
        poly_arrow([(805, 281), (805, 340)], "Thiếu / Muộn", 760, 320),
        task_box(720, 340, 170, 48, ["Giữ tiền tại Ví hóa đơn", "(Cần đối soát)"]),
        poly_arrow([(805, 388), (805, 574)]),
        gateway(805, 594, "X"),
        # C1: Extend +15m -> back to customer
        poly_arrow([(785, 594), (660, 594)], "Gia hạn +15p", 725, 582),
        task_box(500, 568, 160, 52, ["Duyệt gia hạn 15 phút", "(tối đa 1 lần)"]),
        poly_arrow([(580, 568), (580, 540), (410, 540), (410, 95), (455, 95)]),
        # C2: Accept or Reject
        poly_arrow([(805, 614), (805, 646), (1165, 646), (1165, 621)], "Chấp nhận / Từ chối hoàn", 985, 636),
    ])
    return bpmn_shell("Quy trình Nghiệp vụ Thanh toán & Gom quỹ (SPG)", lanes, w, h, body)


def build_bpmn_refund_svg() -> str:
    w, h = 1380, 580
    lanes = [
        ("Khách hàng\n(Người mua)", 140),
        ("Hệ thống\nSPG", 160),
        ("Chủ shop &\nNhân viên", 140),
        ("Mạng Blockchain\n& Ví tiền số", 108),
    ]
    body = "".join([
        start_ev(185, 85),
        poly_arrow([(199, 85), (235, 85)]),
        task_box(235, 58, 155, 54, ["Gửi yêu cầu hủy đơn", "(khi chưa giao hàng)"]),
        poly_arrow([(312, 112), (312, 232)]),
        gateway(312, 252, "X"),

        # No funds yet -> immediate cancel
        poly_arrow([(312, 232), (312, 195), (410, 195)], "Chưa nhận tiền", 362, 183),
        task_box(410, 170, 150, 50, ["Hủy đơn ngay lập tức", "& đóng hóa đơn"]),
        poly_arrow([(560, 195), (605, 195)]),
        end_ev(619, 195),

        # Has funds -> Hold sweep & create refund
        poly_arrow([(332, 252), (410, 275)], "Đã có tiền", 372, 276),
        task_box(410, 252, 175, 54, ["Tạm giữ gom quỹ & lập", "Yêu cầu hoàn tiền"]),
        poly_arrow([(497, 252), (497, 112)]),
        task_box(410, 58, 175, 54, ["Xác minh chủ đơn &", "nhập ví nhận hoàn"]),
        poly_arrow([(585, 85), (675, 85), (675, 368)]),
        task_box(600, 368, 160, 54, ["Chủ shop xem xét", "hồ sơ hoàn tiền"]),
        poly_arrow([(760, 395), (795, 395)]),
        gateway(815, 395, "X"),

        # Reject
        poly_arrow([(815, 375), (815, 285), (885, 285)], "Từ chối", 850, 273),
        task_box(885, 260, 175, 50, ["Từ chối hoàn & mở lại", "luồng gom quỹ về Shop"]),
        poly_arrow([(1060, 285), (1110, 285)]),
        end_ev(1124, 285),

        # Approve
        poly_arrow([(835, 395), (885, 395)], "Phê duyệt", 860, 383),
        task_box(885, 368, 185, 54, ["Khóa cứng ví nhận &", "chọn Ví hóa đơn/Ví hoàn"]),
        poly_arrow([(977, 422), (977, 466)]),
        task_box(885, 466, 185, 52, ["Thực thi giao dịch hoàn", "1 lần trên chuỗi khối"]),
        poly_arrow([(1070, 492), (1145, 492), (1145, 232)]),
        task_box(1070, 178, 155, 54, ["Cập nhật Đã hoàn tiền", "& thông báo Khách/Shop"]),
        poly_arrow([(1225, 205), (1275, 205)]),
        end_ev(1289, 205),
    ])
    return bpmn_shell("Quy trình Nghiệp vụ Hủy đơn hàng & Hoàn tiền Hai nguồn", lanes, w, h, body)


# ==============================================================================
# 3. UML USE CASE DIAGRAM (Matching VeriChain Image 2 style)
# ==============================================================================
def actor_svg(cx: int, cy: int, label: str) -> str:
    return f"""
    <circle cx="{cx}" cy="{cy}" r="14" fill="#FFFFFF" stroke="#1F2937" stroke-width="1.8"/>
    <line x1="{cx}" y1="{cy + 14}" x2="{cx}" y2="{cy + 48}" stroke="#1F2937" stroke-width="1.8"/>
    <line x1="{cx - 18}" y1="{cy + 26}" x2="{cx + 18}" y2="{cy + 26}" stroke="#1F2937" stroke-width="1.8"/>
    <line x1="{cx}" y1="{cy + 48}" x2="{cx - 14}" y2="{cy + 72}" stroke="#1F2937" stroke-width="1.8"/>
    <line x1="{cx}" y1="{cy + 48}" x2="{cx + 14}" y2="{cy + 72}" stroke="#1F2937" stroke-width="1.8"/>
    <text x="{cx}" y="{cy + 90}" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="600" fill="#111827">{esc(label)}</text>
    """


def uc_oval(cx: int, cy: int, rx: int, ry: int, lines: list[str]) -> str:
    ty = cy - (len(lines) - 1) * 7.5 + 4
    tspans = "".join(
        f'<tspan x="{cx}" dy="{0 if i == 0 else 15}">{esc(ln)}</tspan>'
        for i, ln in enumerate(lines)
    )
    return f"""
    <ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#FFFFFF" stroke="#1F2937" stroke-width="1.6"/>
    <text x="{cx}" y="{ty}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#111827">{tspans}</text>
    """


def build_usecase_svg() -> str:
    w, h = 1180, 920
    # Boundary box: x=220..940, y=30..890
    lines = []

    def assoc(x1: int, y1: int, x2: int, y2: int) -> None:
        lines.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#1F2937" stroke-width="1.4"/>')

    def dep(x1: int, y1: int, x2: int, y2: int, stereo: str) -> None:
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        lines.append(
            f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#1F2937" stroke-width="1.4" stroke-dasharray="6 4" marker-end="url(#uc_arr)"/>'
        )
        lines.append(
            f'<rect x="{mx - 36}" y="{my - 10}" width="72" height="16" fill="#FFFFFF"/>'
            f'<text x="{mx}" y="{my + 2}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#1F2937">{esc(stereo)}</text>'
        )

    # Customer (90, 160) -> UC-01, UC-02, UC-03
    assoc(112, 185, 290, 105)
    assoc(112, 195, 290, 200)
    assoc(112, 205, 290, 295)
    # Include / Extend on right column
    dep(530, 105, 670, 105, "<<include>>")   # UC-01 -> UC-09 (Monitor x/40)
    dep(670, 200, 530, 200, "<<extend>>")    # UC-10 (Retry expired) -> UC-02

    # Shop Staff (90, 420) -> UC-04
    assoc(112, 445, 290, 410)

    # Shop Owner (90, 620) -> UC-04, UC-05, UC-06, UC-07
    assoc(112, 625, 290, 425)
    assoc(112, 640, 290, 520)
    assoc(112, 650, 290, 625)
    assoc(112, 665, 290, 730)

    # Owner include/extend to right column
    dep(530, 520, 670, 520, "<<extend>>")    # UC-05 -> UC-11 (Extend +15m / Late)
    dep(530, 625, 670, 625, "<<include>>")   # UC-06 -> UC-12 (Dual-source Payout)
    dep(530, 730, 670, 730, "<<include>>")   # UC-07 -> UC-13 (Webhook / Threshold)

    # Gateway Admin (1070, 760) -> UC-08
    assoc(1045, 790, 895, 835)
    assoc(1045, 775, 905, 730)

    ovals = [
        uc_oval(410, 105, 120, 32, ["UC-01: Đặt hàng &", "Khởi tạo Hóa đơn"]),
        uc_oval(410, 200, 120, 32, ["UC-02: Thanh toán", "(Web3 / QR EIP-681)"]),
        uc_oval(410, 295, 120, 32, ["UC-03: Hủy đơn &", "Nhập Ví nhận hoàn"]),
        uc_oval(410, 410, 120, 32, ["UC-04: Tra cứu, Chuẩn bị", "& Đề nghị hoàn tiền"]),
        uc_oval(410, 520, 120, 32, ["UC-05: Đối soát hóa đơn", "(Thiếu / Muộn)"]),
        uc_oval(410, 625, 120, 32, ["UC-06: Phê duyệt", "Hủy đơn & Hoàn tiền"]),
        uc_oval(410, 730, 120, 32, ["UC-07: Nhân viên, Sổ cái,", "Secret & Webhook"]),
        uc_oval(785, 835, 120, 32, ["UC-08: Quản trị Cổng,", "Onboard & Gas Station"]),
        # Right column sub-use-cases
        uc_oval(785, 105, 115, 30, ["UC-09: Đếm 40 xác nhận", "& Chống Reorg (SSE)"]),
        uc_oval(785, 200, 115, 30, ["UC-10: Tạo lượt thanh", "toán mới khi hết hạn"]),
        uc_oval(785, 520, 115, 30, ["UC-11: Gia hạn +15p (1x)", "hoặc Từ chối hoàn"]),
        uc_oval(785, 625, 115, 30, ["UC-12: Thực thi hoàn tiền", "2 nguồn & Cấp Gas"]),
        uc_oval(785, 730, 115, 30, ["UC-13: Gom quỹ theo", "ngưỡng & Webhook Retry"]),
    ]

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">
    <defs>
      <marker id="uc_arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
        <path d="M 1 1.5 L 9 5 L 1 8.5" fill="none" stroke="#1F2937" stroke-width="1.5"/>
      </marker>
    </defs>
    <rect width="100%" height="100%" fill="#FFFFFF"/>
    <rect x="220" y="30" width="720" height="860" fill="#FFFFFF" stroke="#1F2937" stroke-width="2"/>
    <text x="580" y="56" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#111827">SPG Payment Gateway System</text>
    {''.join(lines)}
    {''.join(ovals)}
    {actor_svg(90, 155, "Customer (Khách hàng)")}
    {actor_svg(90, 410, "Shop Staff (Nhân viên)")}
    {actor_svg(90, 615, "Shop Owner (Chủ shop)")}
    {actor_svg(1070, 745, "Gateway Admin")}
    </svg>"""


# ==============================================================================
# 4. OVERALL ARCHITECTURE DESIGN (Matching Image 4 with Solid/Dashed + Legend)
# ==============================================================================
def build_overall_architecture_svg() -> str:
    w, h = 1280, 680

    def box(x: int, y: int, bw: int, bh: int, title: str, sub: str = "", bold: bool = True) -> str:
        ty = y + bh / 2 - (8 if sub else -4)
        sub_el = (
            f'<text x="{x + bw/2}" y="{y + bh/2 + 13}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#475569">{esc(sub)}</text>'
            if sub
            else ""
        )
        return f"""
        <rect x="{x}" y="{y}" width="{bw}" height="{bh}" rx="4" fill="#FFFFFF" stroke="#1F2937" stroke-width="1.6"/>
        <text x="{x + bw/2}" y="{ty}" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="{'bold' if bold else '600'}" fill="#111827">{esc(title)}</text>
        {sub_el}
        """

    def conn(pts: list[tuple[int, int]], label: str, lx: int, ly: int, dashed: bool = False) -> str:
        p_str = " ".join(f"{x},{y}" for x, y in pts)
        dash = 'stroke-dasharray="6 4"' if dashed else ""
        lw = len(label) * 6.2 + 10
        return f"""
        <polyline points="{p_str}" fill="none" stroke="#1F2937" stroke-width="1.5" {dash} marker-end="url(#ar_arr)"/>
        <rect x="{lx - lw/2}" y="{ly - 9}" width="{lw}" height="16" fill="#FFFFFF"/>
        <text x="{lx}" y="{ly + 3}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" fill="#111827">{esc(label)}</text>
        """

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">
    <defs>
      <marker id="ar_arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#1F2937"/>
      </marker>
    </defs>
    <rect width="100%" height="100%" fill="#FFFFFF"/>

    <!-- Top External Service: Blockchain / Sepolia RPC -->
    {box(565, 30, 240, 74, "Ethereum Sepolia RPC", "(ERC-20 tUSDP & On-chain Events)")}

    <!-- Left: Front-end Container -->
    <rect x="35" y="195" width="240" height="190" fill="#FFFFFF" stroke="#1F2937" stroke-width="1.8"/>
    <text x="155" y="218" text-anchor="middle" font-family="Arial, sans-serif" font-size="13.5" font-weight="bold" fill="#111827">Front-end (Next.js 15)</text>
    {box(55, 236, 200, 58, "Shop Web (SHOP-A / B)", ":3001 / :3002 • Embedded Checkout", False)}
    {box(55, 308, 200, 58, "Gateway Portal", ":3000 • Merchant & Admin", False)}

    <!-- Center: Back-end Container -->
    <rect x="440" y="160" width="790" height="250" fill="#FFFFFF" stroke="#1F2937" stroke-width="1.8"/>
    <text x="835" y="185" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#111827">Back-end (NestJS API + BullMQ Workers)</text>
    {box(470, 238, 195, 78, "API Layer", "(NestJS Controllers & SSE)")}
    {box(735, 238, 205, 78, "Business Logic Layer", "(Invoice, Refund & Sweep Services)")}
    {box(1010, 238, 195, 78, "Data & Queue Layer", "(Prisma ORM & BullMQ)")}

    <!-- Bottom External Services -->
    {box(435, 515, 205, 74, "Isolated HD Signer", "(:4100 • MASTER_MNEMONIC)")}
    {box(685, 515, 205, 74, "Webhook Targets", "(Shop A / Shop B HMAC)")}
    {box(995, 510, 220, 82, "Database & Queue", "(PostgreSQL 16 + Redis 7)")}

    <!-- Connections: Solid = Request/Call/Query, Dashed = Return/Response -->
    {conn([(275, 260), (470, 260)], "1. Send HTTPS request", 372, 248, False)}
    {conn([(470, 294), (275, 294)], "8. Return HTTPS / SSE", 372, 310, True)}

    {conn([(665, 262), (735, 262)], "2. Call", 700, 248, False)}
    {conn([(735, 292), (665, 292)], "7. Return", 700, 308, True)}

    {conn([(940, 262), (1010, 262)], "3. Query", 975, 248, False)}
    {conn([(1010, 292), (940, 292)], "6. Return", 975, 308, True)}

    {conn([(1090, 316), (1090, 510)], "4. Persist / Enqueue", 1030, 445, False)}
    {conn([(1130, 510), (1130, 316)], "5. Return", 1168, 445, True)}

    <!-- Top RPC calls -->
    {conn([(660, 238), (660, 104)], "Poll / Broadcast Tx", 595, 132, False)}
    {conn([(715, 104), (715, 238)], "Transfer Events / Receipts", 790, 132, True)}

    <!-- Bottom Signer & Webhook calls -->
    {conn([(520, 316), (520, 515)], "Invoke Signer", 475, 445, False)}
    {conn([(560, 515), (560, 316)], "Signed Raw Tx", 605, 445, True)}

    {conn([(770, 316), (770, 515)], "Invoke Webhook", 720, 445, False)}
    {conn([(810, 515), (810, 316)], "HTTP 200 Ack", 855, 445, True)}

    <!-- Legend Box (Bottom-Left) -->
    <rect x="35" y="505" width="335" height="92" rx="6" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
    <text x="52" y="527" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#0F172A">Chú thích luồng kết nối (Legend):</text>
    <line x1="52" y1="548" x2="120" y2="548" stroke="#1F2937" stroke-width="1.8" marker-end="url(#ar_arr)"/>
    <text x="132" y="552" font-family="Arial, sans-serif" font-size="11.5" fill="#1F2937">Nét liền: Request / Call / Invoke / Query</text>
    <line x1="52" y1="576" x2="120" y2="576" stroke="#1F2937" stroke-width="1.8" stroke-dasharray="6 4" marker-end="url(#ar_arr)"/>
    <text x="132" y="580" font-family="Arial, sans-serif" font-size="11.5" fill="#1F2937">Nét đứt: Return / Response / Callback</text>
    </svg>"""


# ==============================================================================
# 5. SCREEN FLOW DIAGRAM (Matching Image 5 style)
# ==============================================================================
def build_screen_flow_svg() -> str:
    w, h = 1180, 620

    def sbox(x: int, y: int, bw: int, bh: int, title: str, sub: str) -> str:
        return f"""
        <rect x="{x}" y="{y}" width="{bw}" height="{bh}" rx="6" fill="#FFFFFF" stroke="#334155" stroke-width="1.8"/>
        <text x="{x + bw/2}" y="{y + bh/2 - 4}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12.5" font-weight="bold" fill="#0F172A">{esc(title)}</text>
        <text x="{x + bw/2}" y="{y + bh/2 + 15}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#475569">{esc(sub)}</text>
        """

    def sconn(pts: list[tuple[int, int]], label: str, lx: int, ly: int) -> str:
        p_str = " ".join(f"{x},{y}" for x, y in pts)
        lw = len(label) * 6.0 + 10
        return f"""
        <polyline points="{p_str}" fill="none" stroke="#334155" stroke-width="1.5" marker-end="url(#sf_arr)"/>
        <rect x="{lx - lw/2}" y="{ly - 9}" width="{lw}" height="16" fill="#FFFFFF"/>
        <text x="{lx}" y="{ly + 3}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="600" fill="#334155">{esc(label)}</text>
        """

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">
    <defs>
      <marker id="sf_arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#334155"/>
      </marker>
    </defs>
    <rect width="100%" height="100%" fill="#FFFFFF"/>

    <!-- Customer Flow (Top Row) -->
    {sbox(50, 50, 230, 72, "UI-00: Storefront & Cart", "(/ Shop A :3001 / Shop B :3002)")}
    {sbox(420, 50, 250, 72, "UI-01: Embedded Checkout", "(Inline QR + MetaMask + SSE x/40)")}
    {sbox(820, 50, 260, 72, "UI-02: Refund Wallet & Cancel", "(Inline Cancel + Refund Address)")}

    <!-- Customer Orders (Middle-Left) -->
    {sbox(420, 220, 250, 72, "UI-03: My Orders", "(Order History, Retry, Tracking)")}

    <!-- Gateway Portal & Merchant/Admin (Bottom Area) -->
    {sbox(50, 380, 230, 72, "Gateway Portal", "(:3000 / Role Selector)")}
    {sbox(420, 340, 250, 72, "UI-04: Merchant Overview", "(/merchant • 7 KPIs + Invoices)")}
    {sbox(820, 280, 260, 72, "UI-05: Reconcile, Sweep & Webhook", "(Extend, Force Sweep, Sandbox)")}
    {sbox(820, 405, 260, 72, "UI-06: Refunds, Staff & Ledger", "(Approve Refund, CSV, Audit)")}
    {sbox(420, 500, 250, 72, "UI-07: Gateway Admin Console", "(/admin • Gas, Watcher, Tasks)")}

    <!-- Flow Connections -->
    {sconn([(280, 86), (420, 86)], "Place Order", 350, 74)}
    {sconn([(670, 86), (820, 86)], "Cancel / Refund", 745, 74)}
    {sconn([(545, 122), (545, 220)], "PAID / Back to Orders", 545, 170)}
    {sconn([(420, 256), (165, 256), (165, 122)], "Continue Shopping", 290, 244)}
    {sconn([(420, 235), (360, 235), (360, 105), (420, 105)], "Resume / Retry", 355, 170)}

    {sconn([(280, 405), (350, 405), (350, 376), (420, 376)], "Owner / Staff Login", 350, 355)}
    {sconn([(280, 430), (350, 430), (350, 536), (420, 536)], "Admin Login", 350, 515)}
    {sconn([(670, 360), (745, 360), (745, 316), (820, 316)], "Reconcile / Sweep", 745, 304)}
    {sconn([(670, 390), (745, 390), (745, 441), (820, 441)], "Approve / Reports", 745, 456)}
    </svg>"""


if __name__ == "__main__":
    save_svg_png("overview_01_product", build_product_overview_svg())
    save_svg_png("bpmn_01_main_payment", build_bpmn_main_svg())
    save_svg_png("bpmn_02_cancel_refund", build_bpmn_refund_svg())
    save_svg_png("uc_01_master_usecase", build_usecase_svg())
    save_svg_png("arch_02_overall_architecture", build_overall_architecture_svg())
    save_svg_png("ui_00_screen_flow", build_screen_flow_svg())

