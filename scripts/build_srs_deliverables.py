# -*- coding: utf-8 -*-
"""Master SRS Builder for Stablecoin Payment Gateway (SPG) following srs-unihome-10m (UniHome 2022 & VeriChain v2.7 Standard).
Generates:
1. d:\SPG\SRS_Stablecoin_Payment_Gateway_v1.0.md
2. d:\SPG\SRS_Stablecoin_Payment_Gateway_v1.0.docx (with Word TOC field, Teal tables, 4-col UniHome UCs, embedded diagrams & real UI screenshots)
3. Updates Word TOC page numbers and exports d:\SPG\SRS_Stablecoin_Payment_Gateway_v1.0.pdf via Microsoft Word COM
"""
from __future__ import annotations

from pathlib import Path
import sys
from docx import Document
from docx.enum.section import WD_ORIENT, WD_SECTION
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls
from docx.shared import Inches, Pt, RGBColor

sys.path.insert(0, r"C:\Users\Huy\.gemini\config\skills\srs-unihome-10m\scripts")
from docx_srs_kit import (
    BORDER_HEX,
    DARK_TEXT,
    MUTED_TEXT,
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

from srs_content_part1 import (
    BUSINESS_ACCESS_MATRIX,
    BUSINESS_PROBLEMS,
    DOC_META,
    GLOSSARY_TERMS,
    PROJECT_OBJECTIVES,
    REVISION_HISTORY,
    SCOPE_IN_OUT,
    STAKEHOLDER_PROFILES,
    USER_STORIES,
)
from srs_content_part2 import (
    ACCEPTANCE_CRITERIA,
    BUSINESS_RULES,
    FUNCTIONAL_REQUIREMENTS,
    UNIFIED_USE_CASES,
    USE_CASE_LIST,
)
from srs_content_part3 import (
    API_CATALOG,
    ARCHITECTURE_LAYERS,
    CHANGE_REQUESTS,
    CLASS_SPECIFICATIONS,
    DATA_DICTIONARY,
    DESIGN_TOKENS,
    ERROR_CODES,
    NON_FUNCTIONAL_REQUIREMENTS,
    OPEN_QUESTIONS,
    PACKAGE_MAPPING,
    RISK_REGISTER,
    RTM_MATRIX,
    UI_SPECIFICATIONS,
)

ROOT_DIR = Path(r"d:\SPG")
DIAG_DIR = ROOT_DIR / "docs" / "assets" / "diagrams"
SHOT_DIR = ROOT_DIR / "docs" / "assets" / "screenshots"
MD_OUT = ROOT_DIR / "SRS_Stablecoin_Payment_Gateway_v1.0.md"
DOCX_OUT = ROOT_DIR / "SRS_Stablecoin_Payment_Gateway_v1.0.docx"
PDF_OUT = ROOT_DIR / "SRS_Stablecoin_Payment_Gateway_v1.0.pdf"

WHITE_TEXT = RGBColor(0xFF, 0xFF, 0xFF)


def format_run(run, size_pt: float = 10.5, bold: bool = False, italic: bool = False, color: RGBColor = DARK_TEXT) -> None:
    run.font.name = "Calibri"
    run.font.size = Pt(size_pt)
    run.bold = bold
    run.italic = italic
    run.font.color.rgb = color


def add_p(doc: Document, text: str, bold: bool = False, italic: bool = False, size_pt: float = 10.5, space_after: float = 5) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.15
    r = p.add_run(text)
    format_run(r, size_pt=size_pt, bold=bold, italic=italic)


def add_bullet(doc: Document, lead_bold: str, rest_text: str) -> None:
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_before = Pt(1)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = 1.15
    if lead_bold:
        r1 = p.add_run(lead_bold)
        format_run(r1, size_pt=10.5, bold=True)
    if rest_text:
        r2 = p.add_run(rest_text)
        format_run(r2, size_pt=10.5, bold=False)


def add_h(doc: Document, level: int, text: str, page_break_before: bool = False) -> None:
    if page_break_before:
        doc.add_page_break()
    p = doc.add_heading(level=level)
    p.paragraph_format.space_before = Pt(12 if level == 1 else 8)
    p.paragraph_format.space_after = Pt(5)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(text)
    sizes = {1: 15.5, 2: 13.0, 3: 11.5}
    format_run(r, size_pt=sizes.get(level, 11.0), bold=True, color=TEAL_TEXT if level <= 2 else DARK_TEXT)


def add_styled_table(
    doc: Document,
    headers: list[str],
    rows: list[list[str]],
    col_widths_in: list[float] | None = None,
    bold_first_col: bool = True,
) -> None:
    tbl = doc.add_table(rows=1 + len(rows), cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl)

    # Header row
    hdr_cells = tbl.rows[0].cells
    tbl.rows[0]._tr.get_or_add_trPr().append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))
    for idx, h_text in enumerate(headers):
        c = hdr_cells[idx]
        set_cell_bg(c, TEAL_HEX)
        set_cell_margins(c, top=75, bottom=75, left=95, right=95)
        c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = c.paragraphs[0]
        p.paragraph_format.space_before = Pt(1)
        p.paragraph_format.space_after = Pt(1)
        r = p.add_run(h_text)
        format_run(r, size_pt=9.5, bold=True, color=WHITE_TEXT)

    # Data rows
    for r_idx, row_data in enumerate(rows):
        row_cells = tbl.rows[r_idx + 1].cells
        bg = ZEBRA_HEX if r_idx % 2 == 1 else "FFFFFF"
        for c_idx, val in enumerate(row_data):
            c = row_cells[c_idx]
            if bg != "FFFFFF":
                set_cell_bg(c, bg)
            set_cell_margins(c, top=65, bottom=65, left=90, right=90)
            c.vertical_alignment = WD_ALIGN_VERTICAL.TOP
            p = c.paragraphs[0]
            p.paragraph_format.space_before = Pt(1)
            p.paragraph_format.space_after = Pt(1)
            p.paragraph_format.line_spacing = 1.12
            r = p.add_run(str(val))
            format_run(r, size_pt=9.2, bold=(bold_first_col and c_idx == 0))

    if col_widths_in:
        for row in tbl.rows:
            for idx, w in enumerate(col_widths_in):
                row.cells[idx].width = Inches(w)

    p_sp = doc.add_paragraph()
    p_sp.paragraph_format.space_after = Pt(4)


def add_unified_uc_spec(doc: Document, uc: dict) -> None:
    """Render an authentic UniHome 2022 4-column unified Use Case specification table."""
    nf_rows = uc["normal_flow"]
    ex_rows = uc["exceptions"]
    total_rows = 13 + len(nf_rows) + len(ex_rows)

    tbl = doc.add_table(rows=total_rows, cols=4)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl)
    col_widths = [Inches(1.45), Inches(1.85), Inches(1.45), Inches(1.95)]

    def style_cell(cell, text: str, bg: str | None = None, bold: bool = False, color: RGBColor = DARK_TEXT, size: float = 9.2):
        if bg:
            set_cell_bg(cell, bg)
        set_cell_margins(cell, top=60, bottom=60, left=85, right=85)
        cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP
        p = cell.paragraphs[0]
        p.paragraph_format.space_before = Pt(1)
        p.paragraph_format.space_after = Pt(1)
        p.paragraph_format.line_spacing = 1.12
        r = p.add_run(text)
        format_run(r, size_pt=size, bold=bold, color=color)

    r_ptr = 0

    # Row 0: ID and Name (Teal header)
    c0 = tbl.cell(r_ptr, 0)
    c1 = tbl.cell(r_ptr, 1).merge(tbl.cell(r_ptr, 3))
    style_cell(c0, "ID and Name", bg=TEAL_HEX, bold=True, color=WHITE_TEXT, size=9.5)
    style_cell(c1, uc["id_name"], bg=TEAL_HEX, bold=True, color=WHITE_TEXT, size=9.5)
    r_ptr += 1

    # Row 1: Created By | Date Created
    style_cell(tbl.cell(r_ptr, 0), "Created By:", bg=SUBHDR_HEX, bold=True)
    style_cell(tbl.cell(r_ptr, 1), uc["created_by"])
    style_cell(tbl.cell(r_ptr, 2), "Date Created:", bg=SUBHDR_HEX, bold=True)
    style_cell(tbl.cell(r_ptr, 3), uc["date_created"])
    r_ptr += 1

    # Row 2: Primary Actor | Secondary Actor
    style_cell(tbl.cell(r_ptr, 0), "Primary Actor:", bg=SUBHDR_HEX, bold=True)
    style_cell(tbl.cell(r_ptr, 1), uc["primary_actor"], bold=True)
    style_cell(tbl.cell(r_ptr, 2), "Secondary Actor:", bg=SUBHDR_HEX, bold=True)
    style_cell(tbl.cell(r_ptr, 3), uc["secondary_actor"])
    r_ptr += 1

    # Row 3: Trigger (Physical UI/System trigger)
    style_cell(tbl.cell(r_ptr, 0), "Trigger:", bg=SUBHDR_HEX, bold=True)
    c_trig = tbl.cell(r_ptr, 1).merge(tbl.cell(r_ptr, 3))
    style_cell(c_trig, uc["trigger"], bold=True)
    r_ptr += 1

    # Row 4: Description
    style_cell(tbl.cell(r_ptr, 0), "Description:", bg=SUBHDR_HEX, bold=True)
    c_desc = tbl.cell(r_ptr, 1).merge(tbl.cell(r_ptr, 3))
    style_cell(c_desc, uc["description"])
    r_ptr += 1

    # Row 5: Preconditions
    style_cell(tbl.cell(r_ptr, 0), "Preconditions:", bg=SUBHDR_HEX, bold=True)
    c_pre = tbl.cell(r_ptr, 1).merge(tbl.cell(r_ptr, 3))
    style_cell(c_pre, "\n".join(uc["preconditions"]))
    r_ptr += 1

    # Row 6: Post-conditions (Success / Failed)
    style_cell(tbl.cell(r_ptr, 0), "Post-conditions:", bg=SUBHDR_HEX, bold=True)
    c_post = tbl.cell(r_ptr, 1).merge(tbl.cell(r_ptr, 3))
    post_txt = "Success:\n" + "\n".join(f"  {x}" for x in uc["post_success"]) + "\nFailed:\n" + "\n".join(f"  {x}" for x in uc["post_failed"])
    style_cell(c_post, post_txt)
    r_ptr += 1

    # Normal Flow block (Column 0 vertically merged across header + all steps)
    nf_start = r_ptr
    nf_end = r_ptr + len(nf_rows)
    style_cell(tbl.cell(nf_start, 0), "Normal Flow:", bg=SUBHDR_HEX, bold=True)
    style_cell(tbl.cell(nf_start, 1), "Step", bg=SUBHDR_HEX, bold=True)
    style_cell(tbl.cell(nf_start, 2), "Actor Action", bg=SUBHDR_HEX, bold=True)
    style_cell(tbl.cell(nf_start, 3), "System Response", bg=SUBHDR_HEX, bold=True)
    r_ptr += 1

    for step_no, actor_act, sys_resp in nf_rows:
        style_cell(tbl.cell(r_ptr, 1), step_no, bold=True)
        style_cell(tbl.cell(r_ptr, 2), actor_act)
        style_cell(tbl.cell(r_ptr, 3), sys_resp)
        r_ptr += 1
    tbl.cell(nf_start, 0).merge(tbl.cell(nf_end, 0))

    # Row: Alternative Flows
    style_cell(tbl.cell(r_ptr, 0), "Alternative Flows:", bg=SUBHDR_HEX, bold=True)
    c_alt = tbl.cell(r_ptr, 1).merge(tbl.cell(r_ptr, 3))
    style_cell(c_alt, "\n".join(uc["alternative_flows"]))
    r_ptr += 1

    # Exceptions block (Column 0 vertically merged across header + all exceptions)
    ex_start = r_ptr
    ex_end = r_ptr + len(ex_rows)
    style_cell(tbl.cell(ex_start, 0), "Exceptions:", bg=SUBHDR_HEX, bold=True)
    style_cell(tbl.cell(ex_start, 1), "No", bg=SUBHDR_HEX, bold=True)
    style_cell(tbl.cell(ex_start, 2), "Cause", bg=SUBHDR_HEX, bold=True)
    style_cell(tbl.cell(ex_start, 3), "System Response", bg=SUBHDR_HEX, bold=True)
    r_ptr += 1

    for ex_no, cause, sys_resp in ex_rows:
        style_cell(tbl.cell(r_ptr, 1), ex_no, bold=True)
        style_cell(tbl.cell(r_ptr, 2), cause)
        style_cell(tbl.cell(r_ptr, 3), sys_resp)
        r_ptr += 1
    tbl.cell(ex_start, 0).merge(tbl.cell(ex_end, 0))

    # Row: Priority | Frequency of Use
    style_cell(tbl.cell(r_ptr, 0), "Priority:", bg=SUBHDR_HEX, bold=True)
    style_cell(tbl.cell(r_ptr, 1), uc["priority"], bold=True)
    style_cell(tbl.cell(r_ptr, 2), "Frequency of Use:", bg=SUBHDR_HEX, bold=True)
    style_cell(tbl.cell(r_ptr, 3), uc["frequency"])
    r_ptr += 1

    # Row: Business Rule | Other Information
    style_cell(tbl.cell(r_ptr, 0), "Business Rule:", bg=SUBHDR_HEX, bold=True)
    style_cell(tbl.cell(r_ptr, 1), uc["business_rules"], bold=True)
    style_cell(tbl.cell(r_ptr, 2), "Other Information:", bg=SUBHDR_HEX, bold=True)
    style_cell(tbl.cell(r_ptr, 3), uc["other_info"])
    r_ptr += 1

    # Row: Assumptions
    style_cell(tbl.cell(r_ptr, 0), "Assumptions:", bg=SUBHDR_HEX, bold=True)
    c_ass = tbl.cell(r_ptr, 1).merge(tbl.cell(r_ptr, 3))
    style_cell(c_ass, uc["assumptions"])

    for row in tbl.rows:
        for idx, w in enumerate(col_widths):
            row.cells[idx].width = w

    p_sp = doc.add_paragraph()
    p_sp.paragraph_format.space_after = Pt(6)


def add_cover_page(doc: Document) -> None:
    p_top = doc.add_paragraph()
    p_top.paragraph_format.space_before = Pt(36)
    p_top.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_std = p_top.add_run("TÀI LIỆU ĐẶC TẢ YÊU CẦU PHẦN MỀM\n(SOFTWARE REQUIREMENTS SPECIFICATION — SRS)")
    format_run(r_std, size_pt=14, bold=True, color=TEAL_TEXT)

    p_title = doc.add_paragraph()
    p_title.paragraph_format.space_before = Pt(24)
    p_title.paragraph_format.space_after = Pt(16)
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_title = p_title.add_run(DOC_META["project_name"])
    format_run(r_title, size_pt=21, bold=True, color=DARK_TEXT)

    p_sub = doc.add_paragraph()
    p_sub.paragraph_format.space_after = Pt(32)
    p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_sub = p_sub.add_run(DOC_META["scope_summary"])
    format_run(r_sub, size_pt=11, italic=True, color=MUTED_TEXT)

    meta_rows = [
        ["Tên dự án (Project Name)", "Cổng thanh toán thương mại điện tử chấp nhận Stablecoin và tự động gom quỹ (SPG)"],
        ["Mã tài liệu (Document ID)", DOC_META["doc_code"]],
        ["Phiên bản (Version)", DOC_META["version"]],
        ["Ngày ban hành (Release Date)", DOC_META["date"]],
        ["Trạng thái (Status)", DOC_META["status"]],
        ["Chuẩn áp dụng (Applied Standard)", DOC_META["standard"]],
        ["Phạm vi cửa hàng mẫu (Multi-Tenant Demo)", "Shop A (TechGear VN) & Shop B (FashionHub Global) — Ethereum Sepolia Testnet (ERC-20)"],
    ]
    add_styled_table(doc, ["Thông tin kiểm soát (Control Attribute)", "Giá trị chi tiết (Specification Value)"], meta_rows, [2.3, 4.4])
    doc.add_page_break()


def build_docx() -> None:
    print("[DOCX] Building Word SRS document...")
    doc = Document()
    for sec in doc.sections:
        sec.top_margin = Inches(0.75)
        sec.bottom_margin = Inches(0.75)
        sec.left_margin = Inches(0.8)
        sec.right_margin = Inches(0.8)

    add_cover_page(doc)
    add_toc_page(doc, "MỤC LỤC TỰ ĐỘNG (TABLE OF CONTENTS)")

    # ==================== SECTION 0 ====================
    add_h(doc, 1, "0. Thông tin tài liệu (Document Control)")
    add_h(doc, 2, "0.1. Lịch sử thay đổi tài liệu (Revision History)")
    add_styled_table(
        doc,
        ["Phiên bản (Version)", "Ngày (Date)", "Tác giả / Nhóm phụ trách (Author)", "Mô tả thay đổi (Change Description)"],
        REVISION_HISTORY,
        [0.9, 1.1, 1.9, 2.8],
    )

    add_h(doc, 2, "0.2. Danh mục Thuật ngữ & Từ viết tắt đầy đủ (Glossary & Abbreviations)")
    add_p(doc, "Bảng dưới đây quy định đầy đủ tên thuật ngữ tiếng Anh, tiếng Việt và mã viết tắt sử dụng thống nhất trong toàn bộ tài liệu SRS:")
    add_styled_table(
        doc,
        ["Thuật ngữ đầy đủ (Full Term - English & Vietnamese)", "Viết tắt (Code)", "Định nghĩa & Ngữ cảnh áp dụng trong dự án SPG"],
        GLOSSARY_TERMS,
        [2.3, 0.85, 3.55],
    )

    # ==================== SECTION 1 (PURE BUSINESS) ====================
    add_h(doc, 1, "1. Tổng quan dự án (Business Overview)", page_break_before=True)
    add_p(doc, "Lưu ý quy chuẩn: Mục 1, 2 và 3 trình bày thuần túy góc nhìn nghiệp vụ thương mại điện tử và quản lý dòng tiền của doanh nghiệp, hoàn toàn độc lập với chi tiết hạ tầng kỹ thuật.")
    add_h(doc, 2, "1.1. Bối cảnh & Vấn đề nghiệp vụ (Business Problems)")
    add_p(doc, "Các doanh nghiệp thương mại điện tử khi muốn chấp nhận thanh toán bằng đồng tiền số ổn định (Stablecoin) thường gặp phải 4 rào cản nghiệp vụ cốt lõi về định danh khoản thu, xử lý các tình huống chuyển tiền thiếu/thừa/muộn, gom tiền lẻ và phân quyền đa cửa hàng:")
    add_styled_table(
        doc,
        ["Mã vấn đề", "Tên vấn đề nghiệp vụ (Business Problem)", "Mô tả thực trạng & Hệ quả đối với doanh nghiệp"],
        BUSINESS_PROBLEMS,
        [0.85, 2.15, 3.7],
    )

    add_h(doc, 2, "1.2. Mục tiêu dự án (Project Objectives)")
    add_p(doc, "Dự án hướng tới các mục tiêu nghiệp vụ cốt lõi (BG-01 đến BG-04) nhằm vận hành trọn vẹn luồng từ lúc khách đặt hàng, thanh toán, xác nhận, cập nhật đơn, gom tiền đến đối soát và hoàn tiền:")
    add_styled_table(
        doc,
        ["Mã mục tiêu", "Mục tiêu nghiệp vụ cốt lõi (Business Goal)", "Giá trị nghiệp vụ mang lại cho Cửa hàng và Khách hàng"],
        PROJECT_OBJECTIVES,
        [0.85, 2.15, 3.7],
    )

    add_h(doc, 2, "1.3. Phạm vi nghiệp vụ & Lộ trình phân kỳ (In Scope vs Out of Scope)")
    add_p(doc, "Trong phạm vi đã thống nhất, cổng thanh toán phục vụ hai cửa hàng mẫu độc lập (Shop A và Shop B). Mỗi giao dịch mua hàng chỉ thuộc một shop; mỗi shop có mã riêng và tự đặt số thứ tự đơn hàng (ví dụ SHOP-A-001 và SHOP-B-001), trong khi cổng cấp định danh hóa đơn duy nhất và địa chỉ nhận riêng cho mỗi lượt thanh toán.")
    add_styled_table(
        doc,
        ["Phân loại phạm vi", "Hạng mục nghiệp vụ", "Chi tiết phạm vi đã thống nhất"],
        SCOPE_IN_OUT,
        [1.35, 2.05, 3.3],
    )

    add_h(doc, 2, "1.4. Sơ đồ Tổng quan Hệ thống (Product Overview Diagram)")
    add_p(doc, "Sơ đồ dưới đây khái quát mối quan hệ nghiệp vụ giữa 4 nhóm tác nhân chính (Gateway Admin, Shop Owner, Shop Staff, Customer) với hệ thống trung tâm SPG:")
    add_image_with_caption(
        doc,
        DIAG_DIR / "overview_01_product.png",
        "Hình 1.4 — Sơ đồ Tổng quan Hệ thống Cổng Thanh toán Stablecoin (SPG Product Overview Diagram)",
        width_in=6.4,
    )

    # ==================== SECTION 2 (PURE BUSINESS) ====================
    add_h(doc, 1, "2. Các bên liên quan & Phân quyền nghiệp vụ (Stakeholders & Business Access)", page_break_before=True)
    add_h(doc, 2, "2.1. Hồ sơ các bên tham gia (Stakeholder Profiles)")
    add_styled_table(
        doc,
        ["Mã vai trò", "Vai trò nghiệp vụ (Stakeholder Role)", "Mô tả vị trí", "Quyền hạn và Trách nhiệm nghiệp vụ đã chốt"],
        STAKEHOLDER_PROFILES,
        [0.75, 1.65, 1.45, 2.85],
    )

    add_h(doc, 2, "2.2. Ma trận phân quyền nghiệp vụ (Business Access Matrix)")
    add_p(doc, "Ví tổng của mỗi cửa hàng được chốt lúc thêm cửa hàng và giữ cố định trong bản demo. Khách hàng dùng tài khoản mua hàng tại shop để xác minh quyền gửi yêu cầu hoàn tiền. Ma trận phân quyền giữa 5 vai trò như sau:")
    add_styled_table(
        doc,
        ["Nghiệp vụ / Hoạt động", "Quản trị viên cổng", "Chủ shop", "Nhân viên shop", "Khách hàng", "Tự động hóa (Watcher/Worker)"],
        BUSINESS_ACCESS_MATRIX,
        [1.8, 0.95, 1.0, 1.0, 0.95, 1.0],
    )

    # ==================== SECTION 3 (PURE BUSINESS BPMN & USER STORIES) ====================
    add_h(doc, 1, "3. Quy trình nghiệp vụ & Câu chuyện người dùng (Business Processes & User Stories)", page_break_before=True)
    add_h(doc, 2, "3.1. Mô hình Quy trình nghiệp vụ chuẩn BPMN 2.0 (Business Process Model and Notation)")
    add_p(doc, "Quy trình nghiệp vụ được mô hình hóa theo 4 làn bơi (Swimlane) thuần vai trò nghiệp vụ gồm: (1) Khách hàng (Người mua), (2) Hệ thống Cổng thanh toán Stablecoin, (3) Mạng chuỗi khối & Ví tiền số (Đối tác ngoài), và (4) Chủ shop & Nhân viên cửa hàng.")
    add_image_with_caption(
        doc,
        DIAG_DIR / "bpmn_01_main_payment.png",
        "Hình 3.1a — Sơ đồ BPMN 2.0: Quy trình nghiệp vụ Đặt hàng, Thanh toán Stablecoin, Đối soát thiếu/thừa/muộn và Tự động gom quỹ (4 làn nghiệp vụ)",
        width_in=6.4,
    )
    add_image_with_caption(
        doc,
        DIAG_DIR / "bpmn_02_cancel_refund.png",
        "Hình 3.1b — Sơ đồ BPMN 2.0: Quy trình nghiệp vụ Hủy đơn hàng, Xác minh chủ đơn, Khóa địa chỉ và Hoàn tiền hai nguồn",
        width_in=6.4,
    )

    add_h(doc, 2, "3.2. Danh sách Câu chuyện người dùng (User Stories — US-01..US-14)")
    add_p(doc, "Toàn bộ yêu cầu của 5 nhóm tác nhân được chuẩn hóa thành 14 User Stories (US-01 đến US-14) theo cấu trúc chuẩn: As a <Role>, I want <Goal>, so that <Business Value>:")
    us_table_rows = [
        [code, role, f"As a {role}, I want to {goal}, so that {val}.", prio]
        for code, role, goal, val, prio in USER_STORIES
    ]
    add_styled_table(
        doc,
        ["Mã US", "Vai trò (Role)", "Nội dung Câu chuyện người dùng (As a <Role>, I want <Goal>, so that <Business Value>)", "Độ ưu tiên"],
        us_table_rows,
        [0.75, 1.35, 3.8, 0.8],
    )

    # ==================== SECTION 4 (FDD IN LANDSCAPE, THEN USE CASES, FR, BR, AC IN PORTRAIT) ====================
    land_sec = doc.add_section(WD_SECTION.NEW_PAGE)
    land_sec.orientation = WD_ORIENT.LANDSCAPE
    land_sec.page_width = Inches(11.0)
    land_sec.page_height = Inches(8.5)
    land_sec.left_margin = Inches(0.6)
    land_sec.right_margin = Inches(0.6)
    land_sec.top_margin = Inches(0.6)
    land_sec.bottom_margin = Inches(0.6)

    add_h(doc, 1, "4. Yêu cầu chức năng & Đặc tả Ca sử dụng (Functional Requirements & Use Cases)")
    add_h(doc, 2, "4.0. Sơ đồ Phân rã Chức năng Hệ thống (Functional Decomposition Diagram — FDD)")
    add_p(doc, "Hệ thống Cổng thanh toán Stablecoin và Tự động gom quỹ (SPG) được phân rã thành 6 phân hệ chức năng với 24 nhóm chức năng chi tiết (trình bày trên khổ giấy ngang để hiển thị trọn vẹn):")
    add_image_with_caption(
        doc,
        DIAG_DIR / "fdd_system_decomposition.png",
        "Hình 4.0 — Sơ đồ Phân rã Chức năng (Functional Decomposition Diagram — FDD) toàn hệ thống SPG",
        width_in=9.6,
    )

    port_sec = doc.add_section(WD_SECTION.NEW_PAGE)
    port_sec.orientation = WD_ORIENT.PORTRAIT
    port_sec.page_width = Inches(8.5)
    port_sec.page_height = Inches(11.0)
    port_sec.left_margin = Inches(0.9)
    port_sec.right_margin = Inches(0.9)
    port_sec.top_margin = Inches(0.85)
    port_sec.bottom_margin = Inches(0.85)

    add_h(doc, 2, "4.1. Sơ đồ Ca sử dụng Tổng thể (UML Use Case Diagram)")
    add_p(doc, "Sơ đồ Use Case tổng thể biểu diễn 4 tác nhân người dùng và các ca sử dụng cốt lõi (UC-01 đến UC-13) với quan hệ <<include>> / <<extend>> theo chuẩn UML:")
    add_image_with_caption(
        doc,
        DIAG_DIR / "uc_01_master_usecase.png",
        "Hình 4.1 — Sơ đồ Ca sử dụng Tổng thể (Master UML Use Case Diagram)",
        width_in=6.4,
    )

    add_h(doc, 2, "4.2. Danh mục Ca sử dụng (Use Case List)")
    add_styled_table(
        doc,
        ["Mã UC", "Tên Ca sử dụng (Use Case Name)", "Tác nhân chính", "Tác nhân phụ / Hệ thống phối hợp", "Ưu tiên", "Tóm tắt mục tiêu"],
        USE_CASE_LIST,
        [0.65, 1.55, 0.95, 1.15, 0.65, 1.75],
    )

    add_h(doc, 2, "4.3. Đặc tả chi tiết Ca sử dụng chuẩn UniHome 2022 (UC-01 đến UC-12)")
    add_p(doc, "Tất cả 12 Ca sử dụng (UC-01 đến UC-12) được đặc tả thống nhất theo bảng 1 khối 4 cột chuẩn UniHome 2022, trong đó trường Trigger luôn là hành động chạm/nhấn vật lý cụ thể trên giao diện hoặc kích hoạt định kỳ của tiến trình:")
    for uc in UNIFIED_USE_CASES:
        add_h(doc, 3, uc["id_name"])
        add_unified_uc_spec(doc, uc)

    add_h(doc, 2, "4.4. Danh mục Yêu cầu Chức năng (Functional Requirements — FR-01..FR-24)")
    add_styled_table(
        doc,
        ["Mã FR", "Tên Yêu cầu chức năng", "Đặc tả chi tiết hành vi hệ thống", "Ánh xạ UC", "Ưu tiên"],
        FUNCTIONAL_REQUIREMENTS,
        [0.65, 1.55, 3.25, 0.75, 0.5],
    )

    add_h(doc, 2, "4.5. Danh mục Quy tắc Nghiệp vụ (Business Rules — BR-01..BR-28)")
    add_p(doc, "Bảng quy tắc nghiệp vụ được đánh số liên tục từ BR-01 đến BR-28, bao phủ đầy đủ mọi tình huống thanh toán, gom quỹ, đối soát, hoàn tiền, hủy đơn và xử lý gián đoạn:")
    add_styled_table(
        doc,
        ["Mã BR", "Tên Quy tắc nghiệp vụ (Business Rule Title)", "Nội dung quy định bắt buộc (Rule Specification)"],
        BUSINESS_RULES,
        [0.7, 2.0, 4.0],
    )

    add_h(doc, 2, "4.6. Tiêu chí Nghiệm thu theo User Story (Acceptance Criteria — AC-US-01..AC-US-14)")
    add_p(doc, "Bảng dưới đây ánh xạ trực tiếp 1-1 từng Tiêu chí nghiệm thu (AC-US-01 đến AC-US-14) với 14 Câu chuyện người dùng (US-01 đến US-14) ở Mục 3.2 theo cấu trúc Given — When — Then:")
    add_styled_table(
        doc,
        ["Mã AC", "Mã US", "Tiền điều kiện (Given)", "Hành động kích hoạt (When)", "Kết quả nghiệm thu mong đợi (Then)"],
        ACCEPTANCE_CRITERIA,
        [0.75, 0.6, 1.65, 1.7, 2.0],
    )

    # ==================== SECTION 5 (UI/UX, SCREEN FLOW & REAL SCREENSHOTS) ====================
    add_h(doc, 1, "5. Giao diện & Trải nghiệm người dùng (UI/UX & Screen Flow)", page_break_before=True)
    add_h(doc, 2, "5.1. Sơ đồ Luồng màn hình (Screen Flow Diagram)")
    add_p(doc, "Sơ đồ luồng màn hình thể hiện sự chuyển tiếp giữa 4 phân hệ giao diện: Website Cửa hàng (Shop A / Shop B), Cổng Checkout & Hoàn tiền, Dashboard Chủ shop/Nhân viên và Bảng điều khiển Quản trị viên cổng:")
    add_image_with_caption(
        doc,
        DIAG_DIR / "ui_00_screen_flow.png",
        "Hình 5.1 — Sơ đồ Luồng điều hướng màn hình (Screen Flow Diagram: UI-00 đến UI-07)",
        width_in=6.4,
    )

    add_h(doc, 2, "5.2. Hệ thống Design Tokens & Quy chuẩn Giao diện")
    add_styled_table(
        doc,
        ["Nhóm Token", "Tên biến CSS", "Giá trị chuẩn", "Quy chuẩn áp dụng trên giao diện"],
        DESIGN_TOKENS,
        [1.4, 1.35, 1.45, 2.5],
    )

    add_h(doc, 2, "5.3. Bảng đặc tả chi tiết các màn hình (UI-00 đến UI-07)")
    add_styled_table(
        doc,
        ["Mã UI", "Tên màn hình", "Vai trò sử dụng", "Thành phần hiển thị & Hành vi tương tác chính", "Truy vết UC/FR/BR"],
        UI_SPECIFICATIONS,
        [0.65, 1.45, 0.95, 2.75, 0.9],
    )

    add_h(doc, 2, "5.4. Ảnh chụp màn hình giao diện thực tế (Captured UI Prototypes)")
    add_p(doc, "Các ảnh chụp màn hình dưới đây được kết xuất trực tiếp ở độ phân giải 1440x900 (2x Retina) từ bộ giao diện Prototype chuẩn hóa của hệ thống SPG:")
    add_image_with_caption(
        doc,
        SHOT_DIR / "ui_01_storefront_orders.png",
        "Hình 5.4a — Màn hình Website Cửa hàng (UI-00: Đặt đơn hàng Stablecoin & UI-03: Đơn hàng của tôi, Yêu cầu hủy và Cập nhật ví nhận hoàn)",
        width_in=6.4,
    )
    add_image_with_caption(
        doc,
        SHOT_DIR / "ui_02_gateway_checkout.png",
        "Hình 5.4b — Màn hình Cổng Checkout & Hoàn tiền (UI-01: Kết nối Ví Web3, Mã QR, Cộng dồn 2 lần chuyển 12+8 USDT, Tiến độ x/40 xác nhận & UI-02: Nhập ví hoàn)",
        width_in=6.4,
    )
    add_image_with_caption(
        doc,
        SHOT_DIR / "ui_03_merchant_dashboard.png",
        "Hình 5.4c — Màn hình Merchant Dashboard của Chủ Shop A (UI-04: Tách biệt Doanh thu bán hàng với Nghĩa vụ phải hoàn, UI-05: Đối soát gia hạn/tiền muộn & UI-06: Duyệt hoàn 2 nguồn, Quản lý nhân viên)",
        width_in=6.4,
    )
    add_image_with_caption(
        doc,
        SHOT_DIR / "ui_04_admin_operations.png",
        "Hình 5.4d — Màn hình Quản trị Cổng (UI-07: Quản lý Shop A & Shop B, Chốt Ví tổng cố định, Giám sát Ví cấp phí ETH chung, Đọc bù Watcher & Phục hồi Worker/Webhook)",
        width_in=6.4,
    )

    # ==================== SECTION 6 (SYSTEM ARCHITECTURE & DETAILED DESIGN) ====================
    add_h(doc, 1, "6. Kiến trúc & Thiết kế hệ thống chi tiết (System Architecture & Detailed Design)", page_break_before=True)
    add_h(doc, 2, "6.1. Sơ đồ Thực thể Liên kết (Entity Relationship Diagram — ERD)")
    add_p(doc, "Cơ sở dữ liệu nghiệp vụ trên PostgreSQL được tổ chức thành 4 cụm thực thể chính: (1) Cụm Cửa hàng, Cấu hình tích hợp & Người dùng (MERCHANTS, MERCHANT_CONFIGS, USERS), (2) Cụm Đơn hàng, Hóa đơn & Ví HD BIP44 (ORDERS, INVOICES, HD_WALLET_ADDRESSES), (3) Cụm Giao dịch chuỗi khối, Gom quỹ & Hoàn tiền (ONCHAIN_TRANSFERS, SWEEP_TASKS, REFUND_REQUESTS), và (4) Cụm Vận hành Webhook, Checkpoint & Kiểm toán (WEBHOOK_DELIVERIES, BLOCKCHAIN_CHECKPOINTS, AUDIT_LOGS).")
    add_image_with_caption(
        doc,
        DIAG_DIR / "erd_01_database_schema.png",
        "Hình 6.1 — Sơ đồ Thực thể Liên kết (Mermaid ERD) của hệ thống Cổng thanh toán Stablecoin SPG",
        width_in=6.4,
    )

    add_h(doc, 2, "6.2. Kiến trúc Hệ thống, Component & Package")
    add_p(doc, "Sơ đồ kiến trúc tổng thể (Overall Architecture Design) dưới đây thể hiện rõ luồng giao tiếp giữa Front-end (Shop Web & Gateway Portal), Back-end (API Layer, Business Logic Layer, Data & Queue Layer) cùng các dịch vụ ngoài (Sepolia RPC, Isolated Signer, Webhook Targets, PostgreSQL/Redis) kèm chú thích nét liền (Request/Call) và nét đứt (Return/Callback):")
    add_image_with_caption(
        doc,
        DIAG_DIR / "arch_02_overall_architecture.png",
        "Hình 6.2a — Sơ đồ Kiến trúc Tổng thể Hệ thống (Overall Architecture Design — Nét liền Request / Nét đứt Return)",
        width_in=6.5,
    )
    add_image_with_caption(
        doc,
        DIAG_DIR / "arch_01_component_package.png",
        "Hình 6.2b — Sơ đồ Kiến trúc Component, Tiến trình nền và Luồng tích hợp chuỗi khối",
        width_in=6.4,
    )
    add_h(doc, 3, "6.2.1. Bảng đặc tả các tầng kiến trúc & Cơ chế xử lý sự cố (Failover)")
    add_styled_table(
        doc,
        ["Tầng kiến trúc (Layer)", "Công nghệ đề xuất", "Trách nhiệm cốt lõi", "Cơ chế xử lý gián đoạn & Phục hồi (Failover/Recovery)"],
        ARCHITECTURE_LAYERS,
        [1.4, 1.35, 2.0, 1.95],
    )
    add_h(doc, 3, "6.2.2. Bảng ánh xạ Package mã nguồn (Source Package Mapping)")
    add_styled_table(
        doc,
        ["Đường dẫn Package", "Tên Module kiến trúc", "Trách nhiệm và Thành phần bên trong"],
        PACKAGE_MAPPING,
        [1.65, 1.45, 3.6],
    )

    add_h(doc, 2, "6.3. Sơ đồ Hoạt động theo từng chức năng chính (UniHome 2022 Activity Diagrams)")
    add_p(doc, "Các sơ đồ Activity Diagram dưới đây được thiết kế theo đúng chuẩn UniHome 2022 (làn bơi dọc viền đen, nút hành động góc vuông, hình thoi điều kiện rỗng và luồng mũi tên vuông góc đánh số thứ tự rõ ràng):")
    add_image_with_caption(
        doc,
        DIAG_DIR / "ad_01_checkout_payment.png",
        "Hình 6.3a — Activity Diagram AD-01: Luồng Đặt hàng, Tạo hóa đơn Ví HD chống bấm lặp, Theo dõi 40 xác nhận và Gửi Webhook",
        width_in=6.3,
    )
    add_image_with_caption(
        doc,
        DIAG_DIR / "ad_02_reconciliation.png",
        "Hình 6.3b — Activity Diagram AD-02: Luồng Đối soát hóa đơn bất thường (Gia hạn tối đa 1 lần +15p, Chấp nhận tiền muộn hoặc Từ chối hoàn)",
        width_in=6.3,
    )
    add_image_with_caption(
        doc,
        DIAG_DIR / "ad_03_refund_process.png",
        "Hình 6.3c — Activity Diagram AD-03: Luồng Xác minh chủ đơn, Khóa địa chỉ ví nhận và Thực thi Hoàn tiền hai nguồn (Ví hóa đơn vs Ví hoàn riêng)",
        width_in=6.3,
    )
    add_image_with_caption(
        doc,
        DIAG_DIR / "ad_04_gas_and_sweep.png",
        "Hình 6.3d — Activity Diagram AD-04: Luồng Tự động Ước tính phí, Cấp ETH từ Ví cấp phí chung (thử lại 60s) và Gom Token về Ví tổng",
        width_in=6.3,
    )

    add_h(doc, 2, "6.4. Sơ đồ Lớp miền nghiệp vụ (Domain Class Diagram)")
    add_image_with_caption(
        doc,
        DIAG_DIR / "cls_01_domain_class.png",
        "Hình 6.4 — Sơ đồ Lớp miền nghiệp vụ (Domain Class Diagram) của các dịch vụ cốt lõi",
        width_in=6.4,
    )
    add_styled_table(
        doc,
        ["Tên Lớp (Class Name)", "Thuộc tính / Phụ thuộc chính", "Phương thức chính (Methods)", "Bất biến lớp & Ràng buộc toàn vẹn (Class Invariants)"],
        CLASS_SPECIFICATIONS,
        [1.35, 1.35, 1.75, 2.25],
    )

    add_h(doc, 2, "6.5. Sơ đồ Tuần tự & Sơ đồ Trạng thái Nghiệp vụ (Sequence & State Machine Diagrams)")
    add_image_with_caption(
        doc,
        DIAG_DIR / "seq_01_normal_payment_sweep.png",
        "Hình 6.5a — Sequence Diagram SEQ-01: Luồng Thanh toán chuẩn, Đếm 40 xác nhận, Phát Webhook và Cấp phí Gas gom quỹ về Ví tổng",
        width_in=6.4,
    )
    add_image_with_caption(
        doc,
        DIAG_DIR / "seq_02_reconciliation_refund.png",
        "Hình 6.5b — Sequence Diagram SEQ-02: Luồng Đối soát gia hạn 1 lần (+15 phút), Duyệt hoàn bất biến và Hoàn tiền từ Ví hóa đơn / Ví hoàn riêng",
        width_in=6.4,
    )
    add_p(doc, "Theo yêu cầu thiết kế đầy đủ sơ đồ trạng thái (State Machine Diagram) bám sát Mục 10 của tài liệu gốc, sơ đồ dưới đây mô tả chi tiết vòng đời trạng thái độc lập của Lượt thanh toán (Invoice), Tác vụ Gom quỹ (Sweep Task) và Yêu cầu Hoàn tiền (Refund Request):")
    add_image_with_caption(
        doc,
        DIAG_DIR / "stm_01_business_states.png",
        "Hình 6.5c — State Machine Diagram: Vòng đời trạng thái Lượt thanh toán, Gom tiền và Hoàn tiền",
        width_in=6.4,
    )

    add_h(doc, 2, "6.6. Thiết kế Thuật toán & Lưu đồ Xử lý Nghiệp vụ Cốt lõi (Core Algorithm Flowchart)")
    add_p(doc, "Lưu đồ thuật toán (Flowchart) dưới đây đặc tả chính xác logic của Watcher và Payment Service khi xử lý từng sự kiện ERC-20 Transfer: kiểm tra chống trùng (chain_id, tx_hash, log_index), kiểm tra đơn hàng đã thanh toán ở lượt khác chưa, đối chiếu block_timestamp với thời hạn 15 phút, đếm đủ 40 xác nhận, cộng dồn nhiều lần chuyển và phân nhánh Đúng số tiền / Trả thiếu / Trả thừa:")
    add_image_with_caption(
        doc,
        DIAG_DIR / "flw_01_payment_decision_algo.png",
        "Hình 6.6 — Lưu đồ Thuật toán (Flowchart): Xét hạn 15 phút theo Block Timestamp, Cộng dồn 40 xác nhận, Tách nghĩa vụ hoàn trả thừa và Đối soát",
        width_in=6.3,
    )
    add_bullet(doc, "1. Thuật toán Dẫn xuất Ví HD BIP44 tách biệt khóa: ", "API Server chỉ giữ khóa công khai mở rộng (xpub) để dẫn xuất địa chỉ nhận `m/44'/60'/merchant_idx'/0/attempt_idx` cho từng lượt hóa đơn. Chỉ khi phát sinh tác vụ gom quỹ hoặc hoàn tiền từ Ví hóa đơn, Isolated Signing Service mới dẫn xuất khóa bí mật tương ứng để ký giao dịch.")
    add_bullet(doc, "2. Thuật toán Quản lý Nonce & Phục hồi Worker: ", "Trước khi ký bất kỳ giao dịch cấp phí ETH, gom quỹ hay hoàn tiền nào, Worker khóa dòng ví nguồn trong bảng `HD_WALLET_ADDRESSES` (`SELECT last_reserved_nonce FOR UPDATE`), tăng Nonce lên 1, đặt cờ dành riêng số tiền (`reserved_flag = true`) và lưu chuỗi giao dịch đã ký (`signed_raw_tx`) vào PostgreSQL trước khi phát lên RPC. Khi Worker khởi động lại, hệ thống quét các bản ghi `TX_SENT` để đối chiếu trên chuỗi khối trước khi gửi lại hoặc thay thế.")
    add_bullet(doc, "3. Thuật toán Tách Doanh thu bán hàng và Nghĩa vụ phải hoàn: ", "Khi tổng tiền đúng hạn đã đủ 40 xác nhận `S` lớn hơn giá trị hóa đơn `E` (`S > E`), hệ thống ghi nhận doanh thu bán hàng đúng bằng `E`, ghi nhận nghĩa vụ phải hoàn `L = S - E`, gom toàn bộ `S` về Ví tổng của shop và tự động khởi tạo bản ghi `REFUND_REQUESTS` trị giá `L` với nguồn trích hoàn là `SHOP_REFUND_WALLET`.")

    add_h(doc, 2, "6.7. Thiết kế Cơ sở dữ liệu Vật lý & Từ điển Dữ liệu (Physical Database & Data Dictionary)")
    add_p(doc, "Từ điển dữ liệu chi tiết cho toàn bộ 11 bảng vật lý trong PostgreSQL (bao gồm khóa chính PK, khóa ngoại FK, khóa duy nhất UK, kiểu dữ liệu DECIMAL/NUMERIC(36,18) và các ràng buộc CheckConstraint):")
    add_styled_table(
        doc,
        ["Tên Bảng (Table Name)", "Khóa chính (PK)", "Các cột dữ liệu, Khóa ngoại (FK/UK) & Ràng buộc (CheckConstraint)", "Mô tả mục đích lưu trữ"],
        DATA_DICTIONARY,
        [1.3, 0.9, 2.9, 1.6],
    )

    add_h(doc, 2, "6.8. Danh mục API nội bộ & Bảng Mã lỗi chuẩn (Internal APIs & Error Catalog)")
    add_h(doc, 3, "6.8.1. Danh mục API nội bộ & Tích hợp")
    add_styled_table(
        doc,
        ["Mã API", "Method & Endpoint", "Cơ chế Xác thực / Quyền", "Mô tả chức năng xử lý", "HTTP Status trả về"],
        API_CATALOG,
        [0.65, 1.65, 1.2, 2.25, 0.95],
    )
    add_h(doc, 3, "6.8.2. Bảng danh mục Mã lỗi chuẩn")
    add_styled_table(
        doc,
        ["Mã lỗi nội bộ", "HTTP Status", "Điều kiện kích hoạt lỗi", "Hành vi xử lý của hệ thống & Phản hồi"],
        ERROR_CODES,
        [1.0, 1.15, 2.15, 2.4],
    )

    # ==================== SECTION 7 (NFR) ====================
    add_h(doc, 1, "7. Yêu cầu phi chức năng (Non-Functional Requirements — NFR)", page_break_before=True)
    add_p(doc, "Các yêu cầu phi chức năng (NFR-01 đến NFR-12) được thiết lập với chỉ tiêu định lượng cụ thể bám sát các thông số đã chốt (40 xác nhận, hạn 15 phút, chu kỳ thử lại 60 giây, lịch thử lại Webhook 5 bậc 10s-30s-1p-5p-15p):")
    add_styled_table(
        doc,
        ["Mã NFR", "Nhóm chỉ tiêu chất lượng", "Đặc tả chỉ tiêu định lượng bắt buộc", "Phương pháp kiểm chứng & Nghiệm thu"],
        NON_FUNCTIONAL_REQUIREMENTS,
        [0.7, 1.5, 2.65, 1.85],
    )

    # ==================== SECTION 8 (RTM) ====================
    add_h(doc, 1, "8. Ma trận Truy vết Yêu cầu (Requirements Traceability Matrix — RTM)", page_break_before=True)
    add_p(doc, "Ma trận truy vết (RTM-01 đến RTM-14) ánh xạ xuyên suốt từ từng User Story và Acceptance Criteria tới Use Case, Functional Requirement, Business Rule, Bảng cơ sở dữ liệu / API và đủ 12 Kịch bản nghiệm thu đã chốt ở Mục 15 tài liệu gốc:")
    add_styled_table(
        doc,
        ["Mã RTM", "US / AC", "Use Case", "FR & Business Rules", "Thực thể DB & API liên quan", "Kịch bản kiểm thử nghiệm thu (Test Case)"],
        RTM_MATRIX,
        [0.65, 0.85, 0.7, 1.1, 1.45, 1.95],
    )

    # ==================== SECTION 9 (RISKS, OQ, CR) ====================
    add_h(doc, 1, "9. Nhật ký Rủi ro, Câu hỏi mở & Yêu cầu thay đổi (Risks, Open Questions & Change Requests)", page_break_before=True)
    add_h(doc, 2, "9.1. Nhật ký Quản trị Rủi ro (Risk Register)")
    add_styled_table(
        doc,
        ["Mã RR", "Mô tả rủi ro kỹ thuật / nghiệp vụ", "Mức độ", "Tác động nếu xảy ra", "Giải pháp kiểm soát & Giảm thiểu trong thiết kế"],
        RISK_REGISTER,
        [0.65, 1.55, 0.65, 1.75, 2.1],
    )

    add_h(doc, 2, "9.2. Danh sách Câu hỏi mở & Chi tiết cần xác định khi triển khai (Open Questions — OQ-01..OQ-11)")
    add_p(doc, "Toàn bộ 11 điểm chi tiết cần xác định khi thiết kế triển khai (từ Mục 17 của tài liệu gốc) được lập danh mục theo dõi kèm phương án cấu hình khuyến nghị:")
    add_styled_table(
        doc,
        ["Mã OQ", "Hạng mục cần chốt", "Mô tả chi tiết câu hỏi mở", "Phương án thiết kế / Cấu hình đề xuất áp dụng", "Tham chiếu gốc"],
        OPEN_QUESTIONS,
        [0.65, 1.35, 1.85, 2.0, 0.85],
    )

    add_h(doc, 2, "9.3. Danh mục Đề xuất & Yêu cầu Thay đổi Kiến trúc (Change Requests — CR-01..CR-03)")
    add_styled_table(
        doc,
        ["Mã CR", "Tên Đề xuất / Yêu cầu bổ sung", "Nguồn phát sinh", "Nội dung thiết kế chi tiết", "Trạng thái"],
        CHANGE_REQUESTS,
        [0.65, 1.45, 1.25, 2.45, 0.9],
    )

    doc.save(str(DOCX_OUT))
    print(f"  -> Saved Word SRS: {DOCX_OUT}")


def md_table(headers: list[str], rows: list[list[str]]) -> str:
    lines = ["| " + " | ".join(headers) + " |", "| " + " | ".join("---" for _ in headers) + " |"]
    for r in rows:
        cleaned = [str(c).replace("\n", "<br>") for c in r]
        lines.append("| " + " | ".join(cleaned) + " |")
    return "\n".join(lines) + "\n"


def build_markdown() -> None:
    print("[MD] Building Markdown SRS document...")
    out: list[str] = []
    out.append(f"# {DOC_META['project_name']}\n")
    out.append(f"- **Mã tài liệu (`Document ID`):** `{DOC_META['doc_code']}`")
    out.append(f"- **Phiên bản (`Version`):** `{DOC_META['version']}`")
    out.append(f"- **Ngày ban hành (`Release Date`):** `{DOC_META['date']}`")
    out.append(f"- **Trạng thái (`Status`):** {DOC_META['status']}")
    out.append(f"- **Chuẩn áp dụng (`Standard`):** {DOC_META['standard']}\n")
    out.append("---\n")

    # Section 0
    out.append("## 0. Thông tin tài liệu (`Document Control`)\n")
    out.append("### 0.1. Lịch sử thay đổi tài liệu (`Revision History`)\n")
    out.append(md_table(["Phiên bản", "Ngày", "Tác giả", "Mô tả thay đổi"], REVISION_HISTORY))
    out.append("\n### 0.2. Danh mục Thuật ngữ & Từ viết tắt đầy đủ (`Glossary & Abbreviations`)\n")
    out.append(md_table(["Thuật ngữ đầy đủ (Full Term)", "Viết tắt", "Định nghĩa & Ngữ cảnh áp dụng"], GLOSSARY_TERMS))

    # Section 1
    out.append("\n---\n## 1. Tổng quan dự án (`Business Overview` — Thuần nghiệp vụ)\n")
    out.append("### 1.1. Bối cảnh & Vấn đề nghiệp vụ (`Business Problems`)\n")
    out.append(md_table(["Mã vấn đề", "Tên vấn đề nghiệp vụ", "Mô tả thực trạng & Hệ quả"], BUSINESS_PROBLEMS))
    out.append("\n### 1.2. Mục tiêu dự án (`Project Objectives`)\n")
    out.append(md_table(["Mã mục tiêu", "Mục tiêu nghiệp vụ cốt lõi", "Giá trị nghiệp vụ mang lại"], PROJECT_OBJECTIVES))
    out.append("\n### 1.3. Phạm vi nghiệp vụ & Lộ trình phân kỳ (`In Scope` vs `Out of Scope`)\n")
    out.append(md_table(["Phân loại", "Hạng mục nghiệp vụ", "Chi tiết phạm vi đã thống nhất"], SCOPE_IN_OUT))
    out.append("\n### 1.4. Sơ đồ Tổng quan Hệ thống (`Product Overview Diagram`)\n")
    out.append("![Hình 1.4 — Sơ đồ Tổng quan Hệ thống SPG](docs/assets/diagrams/overview_01_product.png)\n")

    # Section 2
    out.append("\n---\n## 2. Các bên liên quan & Phân quyền nghiệp vụ (`Stakeholders & Business Access`)\n")
    out.append("### 2.1. Hồ sơ các bên tham gia (`Stakeholder Profiles`)\n")
    out.append(md_table(["Mã vai trò", "Vai trò nghiệp vụ", "Mô tả vị trí", "Quyền hạn và Trách nhiệm đã chốt"], STAKEHOLDER_PROFILES))
    out.append("\n### 2.2. Ma trận phân quyền nghiệp vụ (`Business Access Matrix`)\n")
    out.append(md_table(["Nghiệp vụ / Hoạt động", "Quản trị viên cổng", "Chủ shop", "Nhân viên shop", "Khách hàng", "Watcher & Worker"], BUSINESS_ACCESS_MATRIX))

    # Section 3
    out.append("\n---\n## 3. Quy trình nghiệp vụ & Câu chuyện người dùng (`Business Processes & User Stories`)\n")
    out.append("### 3.1. Mô hình Quy trình nghiệp vụ chuẩn BPMN 2.0 (4 làn thuần nghiệp vụ)\n")
    out.append("![Hình 3.1a — BPMN Luồng Thanh toán chính, Đối soát và Gom quỹ](docs/assets/diagrams/bpmn_01_main_payment.png)\n")
    out.append("![Hình 3.1b — BPMN Luồng Hủy đơn hàng và Hoàn tiền hai nguồn](docs/assets/diagrams/bpmn_02_cancel_refund.png)\n")
    out.append("\n### 3.2. Danh sách Câu chuyện người dùng (`User Stories — US-01..US-14`)\n")
    us_rows = [[c, r, f"As a **{r}**, I want to **{g}**, so that **{v}**.", p] for c, r, g, v, p in USER_STORIES]
    out.append(md_table(["Mã US", "Vai trò", "Câu chuyện người dùng (As a... I want... so that...)", "Ưu tiên"], us_rows))

    # Section 4
    out.append("\n---\n## 4. Yêu cầu chức năng & Đặc tả Ca sử dụng (`Functional Requirements & Use Cases`)\n")
    out.append("### 4.0. Sơ đồ Phân rã Chức năng Hệ thống (`Functional Decomposition Diagram — FDD`)\n")
    out.append("![Hình 4.0 — Sơ đồ Phân rã Chức năng FDD](docs/assets/diagrams/fdd_system_decomposition.png)\n")
    out.append("\n### 4.1. Sơ đồ Ca sử dụng Tổng thể (`PlantUML Use Case Diagram`)\n")
    out.append("![Hình 4.1 — Sơ đồ Ca sử dụng Tổng thể](docs/assets/diagrams/uc_01_master_usecase.png)\n")
    out.append("\n### 4.2. Danh mục Ca sử dụng (`Use Case List`)\n")
    out.append(md_table(["Mã UC", "Tên Ca sử dụng", "Tác nhân chính", "Tác nhân phụ", "Ưu tiên", "Tóm tắt mục tiêu"], USE_CASE_LIST))
    out.append("\n### 4.3. Đặc tả chi tiết Ca sử dụng chuẩn UniHome 2022 (`UC-01` đến `UC-12`)\n")
    for uc in UNIFIED_USE_CASES:
        out.append(f"\n#### {uc['id_name']}\n")
        uc_meta_rows = [
            ["**ID and Name**", uc["id_name"], "**Date Created**", uc["date_created"]],
            ["**Created By**", uc["created_by"], "**Priority / Frequency**", f"{uc['priority']} / {uc['frequency']}"],
            ["**Primary Actor**", uc["primary_actor"], "**Secondary Actor**", uc["secondary_actor"]],
            ["**Trigger (Vật lý)**", uc["trigger"], "**Business Rules**", uc["business_rules"]],
            ["**Description**", uc["description"], "**Assumptions**", uc["assumptions"]],
            ["**Preconditions**", "<br>".join(uc["preconditions"]), "**Post-conditions**", "**Success:**<br>" + "<br>".join(uc["post_success"]) + "<br>**Failed:**<br>" + "<br>".join(uc["post_failed"])],
            ["**Alternative Flows**", "<br>".join(uc["alternative_flows"]), "**Other Information**", uc["other_info"]],
        ]
        out.append(md_table(["Thuộc tính", "Giá trị", "Thuộc tính", "Giá trị"], uc_meta_rows))
        out.append("\n**Normal Flow:**\n")
        out.append(md_table(["Step", "Actor Action", "System Response"], uc["normal_flow"]))
        out.append("\n**Exceptions:**\n")
        out.append(md_table(["No", "Cause", "System Response"], uc["exceptions"]))

    out.append("\n### 4.4. Danh mục Yêu cầu Chức năng (`Functional Requirements — FR-01..FR-24`)\n")
    out.append(md_table(["Mã FR", "Tên Yêu cầu chức năng", "Đặc tả chi tiết", "Ánh xạ UC", "Ưu tiên"], FUNCTIONAL_REQUIREMENTS))
    out.append("\n### 4.5. Danh mục Quy tắc Nghiệp vụ (`Business Rules — BR-01..BR-28`)\n")
    out.append(md_table(["Mã BR", "Tên Quy tắc nghiệp vụ", "Nội dung quy định bắt buộc"], BUSINESS_RULES))
    out.append("\n### 4.6. Tiêu chí Nghiệm thu theo User Story (`Acceptance Criteria — AC-US-01..AC-US-14`)\n")
    out.append(md_table(["Mã AC", "Mã US", "Given (Tiền điều kiện)", "When (Hành động)", "Then (Kết quả nghiệm thu)"], ACCEPTANCE_CRITERIA))

    # Section 5
    out.append("\n---\n## 5. Giao diện & Trải nghiệm người dùng (`UI/UX & Screen Flow`)\n")
    out.append("### 5.1. Sơ đồ Luồng màn hình (`Screen Flow Diagram`)\n")
    out.append("![Hình 5.1 — Sơ đồ Luồng màn hình](docs/assets/diagrams/ui_00_screen_flow.png)\n")
    out.append("\n### 5.2. Hệ thống Design Tokens & Quy chuẩn Giao diện\n")
    out.append(md_table(["Nhóm Token", "Biến CSS", "Giá trị", "Quy chuẩn áp dụng"], DESIGN_TOKENS))
    out.append("\n### 5.3. Bảng đặc tả chi tiết các màn hình (`UI-00` đến `UI-07`)\n")
    out.append(md_table(["Mã UI", "Tên màn hình", "Vai trò", "Thành phần hiển thị & Hành vi tương tác", "Truy vết"], UI_SPECIFICATIONS))
    out.append("\n### 5.4. Ảnh chụp màn hình giao diện thực tế (`Captured UI Screenshots`)\n")
    out.append("![Hình 5.4a — Giao diện Website Cửa hàng UI-00 & UI-03](docs/assets/screenshots/ui_01_storefront_orders.png)\n")
    out.append("![Hình 5.4b — Giao diện Cổng Checkout & Hoàn tiền UI-01 & UI-02](docs/assets/screenshots/ui_02_gateway_checkout.png)\n")
    out.append("![Hình 5.4c — Giao diện Merchant Dashboard Chủ Shop UI-04, UI-05, UI-06](docs/assets/screenshots/ui_03_merchant_dashboard.png)\n")
    out.append("![Hình 5.4d — Giao diện Quản trị Cổng UI-07](docs/assets/screenshots/ui_04_admin_operations.png)\n")

    # Section 6
    out.append("\n---\n## 6. Kiến trúc & Thiết kế hệ thống chi tiết (`System Architecture & Detailed Design`)\n")
    out.append("### 6.1. Sơ đồ Thực thể Liên kết (`Mermaid ERD`)\n")
    out.append("![Hình 6.1 — Sơ đồ ERD](docs/assets/diagrams/erd_01_database_schema.png)\n")
    out.append("\n### 6.2. Kiến trúc Hệ thống, Component & Package\n")
    out.append("![Hình 6.2a — Sơ đồ Kiến trúc Tổng thể (Overall Architecture Design)](docs/assets/diagrams/arch_02_overall_architecture.png)\n")
    out.append("![Hình 6.2b — Sơ đồ Kiến trúc Component & Tiến trình nền](docs/assets/diagrams/arch_01_component_package.png)\n")
    out.append(md_table(["Tầng kiến trúc", "Công nghệ đề xuất", "Trách nhiệm cốt lõi", "Xử lý sự cố & Phục hồi"], ARCHITECTURE_LAYERS))
    out.append("\n")
    out.append(md_table(["Đường dẫn Package", "Tên Module", "Trách nhiệm chi tiết"], PACKAGE_MAPPING))
    out.append("\n### 6.3. Sơ đồ Hoạt động chuẩn UniHome 2022 (`Activity Diagrams`)\n")
    out.append("![Hình 6.3a — AD-01: Đặt hàng, Tạo hóa đơn Ví HD & Thanh toán 40 xác nhận](docs/assets/diagrams/ad_01_checkout_payment.png)\n")
    out.append("![Hình 6.3b — AD-02: Đối soát hóa đơn (Gia hạn 1 lần / Chấp nhận / Từ chối)](docs/assets/diagrams/ad_02_reconciliation.png)\n")
    out.append("![Hình 6.3c — AD-03: Quy trình Hoàn tiền hai nguồn](docs/assets/diagrams/ad_03_refund_process.png)\n")
    out.append("![Hình 6.3d — AD-04: Cấp phí Gas ETH & Tự động gom quỹ về Ví tổng](docs/assets/diagrams/ad_04_gas_and_sweep.png)\n")
    out.append("\n### 6.4. Sơ đồ Lớp miền nghiệp vụ (`Domain Class Diagram`)\n")
    out.append("![Hình 6.4 — Sơ đồ Lớp miền nghiệp vụ](docs/assets/diagrams/cls_01_domain_class.png)\n")
    out.append(md_table(["Tên Lớp", "Thuộc tính / Phụ thuộc", "Phương thức chính", "Bất biến lớp (Invariants)"], CLASS_SPECIFICATIONS))
    out.append("\n### 6.5. Sơ đồ Tuần tự & Sơ đồ Trạng thái Nghiệp vụ (`Sequence & State Machine Diagrams`)\n")
    out.append("![Hình 6.5a — SEQ-01: Thanh toán, 40 xác nhận, Webhook & Gom quỹ](docs/assets/diagrams/seq_01_normal_payment_sweep.png)\n")
    out.append("![Hình 6.5b — SEQ-02: Đối soát, Gia hạn & Hoàn tiền hai nguồn](docs/assets/diagrams/seq_02_reconciliation_refund.png)\n")
    out.append("![Hình 6.5c — State Machine Diagram: Vòng đời Hóa đơn, Gom tiền & Hoàn tiền](docs/assets/diagrams/stm_01_business_states.png)\n")
    out.append("\n### 6.6. Thiết kế Thuật toán & Lưu đồ Xử lý Nghiệp vụ Cốt lõi (`Flowchart`)\n")
    out.append("![Hình 6.6 — Lưu đồ Thuật toán Xét hạn 15p, Cộng dồn 40 xác nhận & Phân nhánh Đối soát](docs/assets/diagrams/flw_01_payment_decision_algo.png)\n")
    out.append("\n### 6.7. Từ điển Dữ liệu Vật lý (`Physical Database Data Dictionary`)\n")
    out.append(md_table(["Tên Bảng", "Khóa chính (PK)", "Cột dữ liệu, FK/UK & Ràng buộc CheckConstraint", "Mục đích lưu trữ"], DATA_DICTIONARY))
    out.append("\n### 6.8. Danh mục API nội bộ & Bảng Mã lỗi chuẩn\n")
    out.append(md_table(["Mã API", "Method & Endpoint", "Xác thực / Quyền", "Mô tả chức năng", "HTTP Status"], API_CATALOG))
    out.append("\n")
    out.append(md_table(["Mã lỗi", "HTTP Status", "Điều kiện kích hoạt", "Hành vi xử lý"], ERROR_CODES))

    # Section 7, 8, 9
    out.append("\n---\n## 7. Yêu cầu phi chức năng (`Non-Functional Requirements — NFR`)\n")
    out.append(md_table(["Mã NFR", "Nhóm chỉ tiêu", "Đặc tả định lượng", "Phương pháp kiểm chứng"], NON_FUNCTIONAL_REQUIREMENTS))
    out.append("\n---\n## 8. Ma trận Truy vết Yêu cầu (`Requirements Traceability Matrix — RTM`)\n")
    out.append(md_table(["Mã RTM", "US / AC", "Use Case", "FR & BR", "Thực thể DB & API", "Kịch bản kiểm thử nghiệm thu"], RTM_MATRIX))
    out.append("\n---\n## 9. Nhật ký Rủi ro, Câu hỏi mở & Yêu cầu thay đổi (`Risks, Open Questions & Change Requests`)\n")
    out.append("### 9.1. Nhật ký Quản trị Rủi ro (`Risk Register`)\n")
    out.append(md_table(["Mã RR", "Mô tả rủi ro", "Mức độ", "Tác động", "Giải pháp giảm thiểu"], RISK_REGISTER))
    out.append("\n### 9.2. Danh sách Câu hỏi mở (`Open Questions — OQ-01..OQ-11`)\n")
    out.append(md_table(["Mã OQ", "Hạng mục", "Chi tiết câu hỏi mở", "Phương án đề xuất", "Tham chiếu"], OPEN_QUESTIONS))
    out.append("\n### 9.3. Yêu cầu Thay đổi & Đề xuất Kiến trúc (`Change Requests — CR-01..CR-03`)\n")
    out.append(md_table(["Mã CR", "Tên đề xuất", "Nguồn phát sinh", "Nội dung thiết kế", "Trạng thái"], CHANGE_REQUESTS))

    MD_OUT.write_text("\n".join(out), encoding="utf-8")
    print(f"  -> Saved Markdown SRS: {MD_OUT}")


if __name__ == "__main__":
    build_markdown()
    build_docx()
