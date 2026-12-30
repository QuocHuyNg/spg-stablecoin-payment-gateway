# -*- coding: utf-8 -*-
"""Generate all UML/BPMN/FDD/Flowchart/ERD/State/Sequence/Activity diagrams for SPG SRS."""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, r"C:\Users\Huy\.gemini\config\skills\srs-unihome-10m\scripts")
from uml_svg_kit import ActivityBuilder, fetch_kroki_svg, svg_to_png_edge

OUT_DIR = Path(r"d:\SPG\docs\assets\diagrams")
OUT_DIR.mkdir(parents=True, exist_ok=True)


def render_kroki(name: str, diagram_type: str, code: str) -> None:
    svg_path = OUT_DIR / f"{name}.svg"
    png_path = OUT_DIR / f"{name}.png"
    if png_path.exists() and svg_path.exists():
        print(f"[Skip] {png_path.name} already exists.")
        return
    print(f"[Kroki] Rendering {name} ({diagram_type})...")
    svg_text = fetch_kroki_svg(diagram_type, code)
    svg_path.write_text(svg_text, encoding="utf-8")
    svg_to_png_edge(svg_text, png_path)
    print(f"  -> Saved {png_path.name}")


# 1. Section 3.1: BPMN 2.0 Business Process (4 pure business swimlanes, NO frontend/backend/worker/API terms)
BPMN_MAIN_PUML = r"""@startuml
skinparam handwritten false
skinparam monochrome false
skinparam shadowing false
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam swimlaneTitleFontSize 12
skinparam swimlaneTitleFontStyle bold
skinparam swimlaneBorderColor #0F766E
skinparam swimlaneBorderThickness 2
skinparam activity {
  BackgroundColor #F8FAFC
  BorderColor #0F766E
  FontColor #111827
  DiamondBackgroundColor #FEF3C7
  DiamondBorderColor #D97706
}

|Khách hàng (Người mua)|
start
:1. Đăng nhập cửa hàng & đặt đơn mua hàng\n(chọn thanh toán bằng Stablecoin);
:4. Mở trang thanh toán, kết nối ví cá nhân\nhoặc quét mã QR để chuyển Stablecoin;

|Mạng chuỗi khối & Ví tiền số (Đối tác ngoài)|
:5. Ghi nhận giao dịch chuyển Stablecoin vào khối\nvà tăng dần số lượng xác nhận liên tiếp;

|Hệ thống Cổng thanh toán Stablecoin|
:2. Xác thực cửa hàng, cấp hóa đơn kèm địa chỉ nhận riêng\nvà ấn định thời hạn thanh toán 15 phút;
:3. Hiển thị thông tin đơn hàng, địa chỉ nhận,\nsố tiền cần trả và bộ đếm thời gian;
:6. Đối chiếu giao dịch từ đúng hợp đồng Token,\nkiểm tra thời điểm vào khối và cộng dồn số thực nhận;

if (Kiểm tra trạng thái thanh toán & thời hạn?) then (Đúng hạn & Đủ 40 xác nhận & Đúng số tiền)
  :7a. Công nhận hóa đơn Đã thanh toán\nvà thông báo kết quả cho cửa hàng;
  |Chủ shop & Nhân viên cửa hàng|
  :8a. Tiếp nhận đơn Chờ chuẩn bị hàng,\nđóng gói và giao hàng cho khách;
  |Hệ thống Cổng thanh toán Stablecoin|
  :9a. Cấp phí mạng lưới (nếu thiếu) và tự động\ngom toàn bộ tiền về Ví tổng của cửa hàng;
  stop
elseif (Đúng hạn & Đủ 40 xác nhận & Trả thừa) then (Trả thừa)
  :7b. Công nhận Đã thanh toán, gom toàn bộ số thực nhận\nvà tự động tạo Yêu cầu hoàn tiền phần dư;
  |Khách hàng (Người mua)|
  :8b. Xác minh chủ đơn và cung cấp\nđịa chỉ ví nhận hoàn tiền;
  |Chủ shop & Nhân viên cửa hàng|
  :9b. Kiểm tra và phê duyệt yêu cầu hoàn tiền phần dư;
  |Hệ thống Cổng thanh toán Stablecoin|
  :10b. Trích tiền từ Ví hoàn tiền riêng của cửa hàng\nchuyển trả phần dư cho khách;
  stop
else (Trả thiếu hết hạn / Tiền đến muộn)
  :7c. Giữ nguyên tiền tại Ví hóa đơn và chuyển\ntrạng thái hóa đơn sang Cần đối soát;
  |Chủ shop & Nhân viên cửa hàng|
  if (Quyết định đối soát của Chủ shop?) then (Gia hạn thêm 15 phút [Tối đa 1 lần])
    :8c. Phê duyệt gia hạn thêm 15 phút cho hóa đơn;
    |Khách hàng (Người mua)|
    :9c. Chuyển bổ sung phần Stablecoin còn thiếu\nvào cùng địa chỉ hóa đơn trong hạn mới;
    |Hệ thống Cổng thanh toán Stablecoin|
    :10c. Cộng dồn đủ số tiền sau 40 xác nhận,\ncông nhận Đã thanh toán và gom về Ví tổng;
    stop
  elseif (Chấp nhận khoản tiền đến muộn) then (Chấp nhận)
    :8d. Phê duyệt chấp nhận khoản tiền muộn;
    |Hệ thống Cổng thanh toán Stablecoin|
    :9d. Chờ đủ 40 xác nhận, công nhận Đã thanh toán,\ncập nhật đơn hàng và đưa vào hàng đợi gom quỹ;
    stop
  else (Từ chối / Hoàn trả toàn bộ số đã nhận)
    :8e. Phê duyệt hoàn trả toàn bộ số tiền thực nhận;
    |Khách hàng (Người mua)|
    :9e. Cung cấp địa chỉ ví nhận hoàn tiền;
    |Hệ thống Cổng thanh toán Stablecoin|
    :10e. Hoàn trả trực tiếp từ Ví hóa đơn về ví khách\n(cấp phí mạng lưới nếu cần) và đóng lượt thanh toán;
    stop
  endif
endif
@enduml
"""

# 2. Section 3.1b: BPMN Cancel & Refund Business Process (4 pure business swimlanes)
BPMN_REFUND_PUML = r"""@startuml
skinparam handwritten false
skinparam shadowing false
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam swimlaneTitleFontSize 12
skinparam swimlaneTitleFontStyle bold
skinparam swimlaneBorderColor #0F766E
skinparam swimlaneBorderThickness 2
skinparam activity {
  BackgroundColor #F8FAFC
  BorderColor #0F766E
  FontColor #111827
  DiamondBackgroundColor #FEF3C7
  DiamondBorderColor #D97706
}

|Khách hàng (Người mua)|
start
:1. Gửi yêu cầu hủy đơn hàng hoặc mở yêu cầu\nhoàn tiền từ tài khoản mua hàng tại cửa hàng;

|Hệ thống Cổng thanh toán Stablecoin|
if (Kiểm tra trạng thái tiền trên hóa đơn?) then (Chưa phát sinh giao dịch chuyển tiền)
  :2a. Hủy đơn hàng ngay, đóng lượt thanh toán hiện tại\n(vẫn ngầm theo dõi địa chỉ phòng tiền đến muộn);
  stop
else (Đang xác nhận / Đã thanh toán / Trả thừa / Trả thiếu)
  :2b. Chuyển đơn sang Chờ hủy / Khởi tạo hồ sơ hoàn tiền\nvà tạm giữ tác vụ gom quỹ (nếu chưa gom);
endif

|Khách hàng (Người mua)|
:3. Xác minh quyền chủ đơn hàng và nhập/cập nhật\nđịa chỉ ví nhận hoàn tiền (khi đang Chờ duyệt);

|Chủ shop & Nhân viên cửa hàng|
:4. Nhân viên kiểm tra đối chiếu hóa đơn;\nChủ shop xem xét và ra quyết định phê duyệt;

if (Quyết định của Chủ shop?) then (Từ chối hoàn)
  |Hệ thống Cổng thanh toán Stablecoin|
  :5a. Cập nhật trạng thái Bị từ chối,\ngiải phóng khóa tạm giữ và thông báo lý do;
  stop
else (Phê duyệt hoàn tiền)
  |Hệ thống Cổng thanh toán Stablecoin|
  :5b. Cố định địa chỉ ví nhận hoàn và xác định nguồn tiền hoàn;
  if (Vị trí tiền hiện tại?) then (Tiền còn giữ tại Ví hóa đơn)
    :6a. Kiểm tra phí mạng lưới, cấp thêm phí nếu thiếu\nvà phát lệnh hoàn trực tiếp từ Ví hóa đơn;
  else (Tiền đã gom về Ví tổng cửa hàng)
    :6b. Kiểm tra số dư Ví hoàn tiền riêng của cửa hàng;
    while (Đủ số dư Token hoàn & Phí mạng lưới?) is (Thiếu số dư)
      :Chuyển trạng thái Chờ bổ sung tiền,\nđịnh kỳ kiểm tra lại mỗi 60 giây;
    endwhile (Đủ số dư)
    :6c. Phát lệnh chuyển trả Token từ Ví hoàn tiền riêng của cửa hàng;
  endif
endif

|Mạng chuỗi khối & Ví tiền số (Đối tác ngoài)|
:7. Xử lý giao dịch hoàn tiền trên chuỗi khối\nvà trả về mã giao dịch hoàn tất;

|Hệ thống Cổng thanh toán Stablecoin|
:8. Lưu mã giao dịch hoàn, cập nhật trạng thái Hoàn tất\n(và chuyển đơn hàng sang Đã hủy nếu là yêu cầu hủy);
stop
@enduml
"""

# 3. Section 4.0: FDD (Functional Decomposition Diagram)
FDD_MERMAID = r"""flowchart TD
    ROOT["HỆ THỐNG CỔNG THANH TOÁN STABLECOIN & TỰ ĐỘNG GOM QUỸ (SPG)"]
    
    M1["1. Phân hệ Cửa hàng Thương mại\n(Merchant Storefront)"]
    M2["2. Phân hệ Thanh toán & Ví HD\n(Checkout & HD Wallet)"]
    M3["3. Phân hệ Giám sát Blockchain\n(Watcher & Confirmation)"]
    M4["4. Phân hệ Đối soát & Hoàn tiền\n(Reconciliation & Refund)"]
    M5["5. Phân hệ Gom quỹ & Phí Gas\n(Sweep, Gas & Signing)"]
    M6["6. Phân hệ Quản trị & Báo cáo\n(Merchant/Admin Dashboard)"]

    ROOT --> M1
    ROOT --> M2
    ROOT --> M3
    ROOT --> M4
    ROOT --> M5
    ROOT --> M6

    M1 --> F11["1.1 Đăng nhập khách & Đặt đơn hàng"]
    M1 --> F12["1.2 Chọn thanh toán Stablecoin & Gọi cổng"]
    M1 --> F13["1.3 Quản lý Đơn hàng của tôi & Yêu cầu hủy"]
    M1 --> F14["1.4 Tiếp nhận Webhook & Chuyển trạng thái đơn"]

    M2 --> F21["2.1 Cấp hóa đơn chống trùng & Địa chỉ HD BIP44"]
    M2 --> F22["2.2 Kết nối ví Web3 (wagmi/viem) & Mã QR"]
    M2 --> F23["2.3 Luồng cập nhật tiến độ trực tiếp (SSE)"]
    M2 --> F24["2.4 Tạo lượt thanh toán mới khi hóa đơn cũ hết hạn"]

    M3 --> F31["3.1 Quét sự kiện ERC-20 Transfer & Đọc bù khối"]
    M3 --> F32["3.2 Kiểm tra hạn 15 phút theo Block Timestamp"]
    M3 --> F33["3.3 Cộng dồn nhiều khoản chuyển & Đếm x/40 xác nhận"]
    M3 --> F34["3.4 Phát hiện Reorg khối & Chống ghi trùng sự kiện"]

    M4 --> F41["4.1 Phân loại Trả thiếu, Trả thừa, Trả muộn"]
    M4 --> F42["4.2 Gia hạn hóa đơn (+15 phút, tối đa 1 lần)"]
    M4 --> F43["4.3 Duyệt chấp nhận hoặc từ chối khoản tiền muộn"]
    M4 --> F44["4.4 Xác minh chủ đơn, Khóa địa chỉ & Duyệt hoàn tiền"]

    M5 --> F51["5.1 Ước tính Gas & Cấp phí ETH từ Ví cấp phí chung"]
    M5 --> F52["5.2 Gom toàn bộ Token hợp lệ về Ví tổng Shop"]
    M5 --> F53["5.3 Hoàn tiền hai nguồn (Ví hóa đơn / Ví hoàn riêng)"]
    M5 --> F54["5.4 Quản lý Nonce, Ký tách biệt & Phục hồi Worker"]

    M6 --> F61["6.1 Quản trị đa cửa hàng (Shop A/B) & Cấp khóa tích hợp"]
    M6 --> F62["6.2 Quản lý tài khoản Nhân viên & Phân quyền RBAC"]
    M6 --> F63["6.3 Bảng điều khiển doanh thu, nghĩa vụ hoàn & phí ETH"]
    M6 --> F64["6.4 Giám sát Webhook (Retry 5 lần) & Tác vụ nền lỗi"]

    classDef root fill:#0F766E,stroke:#0F766E,color:#ffffff,font-weight:bold;
    classDef mod fill:#115E59,stroke:#0F766E,color:#ffffff,font-weight:bold;
    classDef leaf fill:#F8FAFC,stroke:#0F766E,color:#111827;
    class ROOT root;
    class M1,M2,M3,M4,M5,M6 mod;
    class F11,F12,F13,F14,F21,F22,F23,F24,F31,F32,F33,F34,F41,F42,F43,F44,F51,F52,F53,F54,F61,F62,F63,F64 leaf;
"""

# 4. Section 4.1: PlantUML Use Case Diagram (left to right, monochrome true, clean non-crossing lines)
UC_PUML = r"""@startuml
left to right direction
skinparam monochrome true
skinparam shadowing false
skinparam defaultFontName Arial
skinparam defaultFontSize 11
skinparam packageStyle rectangle
skinparam nodesep 22
skinparam ranksep 45

actor "Khách hàng\n(Customer)" as Cust
actor "Nhân viên Shop\n(Shop Staff)" as Staff
actor "Chủ Shop\n(Merchant Owner)" as Owner
actor "Quản trị viên Cổng\n(Gateway Admin)" as Admin
actor "Blockchain Watcher &\nTransaction Worker" as Worker

rectangle "Hệ thống Cổng thanh toán Stablecoin & Tự động Gom quỹ (SPG)" {
  package "1. Mua hàng & Thanh toán (Storefront & Checkout)" {
    usecase "UC-01: Đặt đơn hàng & Khởi tạo\nlượt thanh toán Stablecoin" as UC01
    usecase "UC-02: Thực hiện thanh toán qua\nVí Web3 hoặc Mã QR & Theo dõi tiến độ" as UC02
    usecase "UC-03: Yêu cầu hủy đơn hàng &\nCung cấp địa chỉ ví nhận hoàn" as UC03
    usecase "UC-13: Dẫn xuất địa chỉ Ví HD BIP44\n& Kiểm tra chống tạo trùng hóa đơn" as UC13
    usecase "UC-14: Xác minh quyền chủ đơn hàng\nqua phiên đăng nhập Cửa hàng" as UC14
  }

  package "2. Vận hành Cửa hàng, Đối soát & Hoàn tiền (Merchant Operations)" {
    usecase "UC-04: Tra cứu hóa đơn, Chuẩn bị hàng\n& Lập đề nghị hoàn tiền" as UC04
    usecase "UC-05: Đối soát hóa đơn bất thường\n(Gia hạn / Chấp nhận / Từ chối)" as UC05
    usecase "UC-06: Phê duyệt hủy đơn &\nPhê duyệt yêu cầu hoàn tiền" as UC06
    usecase "UC-07: Quản lý nhân viên, Xem báo cáo\ndoanh thu - nghĩa vụ hoàn & Gửi lại Webhook" as UC07
    usecase "UC-15: Khóa tạm giữ tác vụ gom quỹ\n& Định tuyến nguồn tiền hoàn" as UC15
  }

  package "3. Quản trị Cổng & Tự động hóa Chuỗi khối (Admin & Workers)" {
    usecase "UC-08: Khởi tạo Cửa hàng, Cấu hình Ví tổng\n& Giám sát Ví cấp phí / Tác vụ lỗi" as UC08
    usecase "UC-09: Giám sát sự kiện ERC-20 Transfer,\nCộng dồn & Công nhận đủ 40 xác nhận" as UC09
    usecase "UC-10: Cấp phí ETH (Gas Top-up) &\nTự động gom Token về Ví tổng" as UC10
    usecase "UC-11: Thực thi giao dịch Hoàn tiền\ntự động trên Chuỗi khối" as UC11
    usecase "UC-12: Phát thông báo Webhook kết quả\n& Tự động thử lại theo lịch biểu" as UC12
  }
}

Cust --> UC01
Cust --> UC02
Cust --> UC03

Staff --> UC04

Owner --> UC04
Owner --> UC05
Owner --> UC06
Owner --> UC07

Admin --> UC08

Worker --> UC09
Worker --> UC10
Worker --> UC11
Worker --> UC12

UC01 ..> UC13 : <<include>>
UC03 ..> UC14 : <<include>>
UC06 ..> UC15 : <<include>>
UC09 ..> UC12 : <<include>>
@enduml
"""

# 5. Section 5.1: Screen Flow Diagram
SCREEN_FLOW_MERMAID = r"""flowchart LR
    subgraph STORE["PHÂN HỆ WEBSITE CỬA HÀNG (SHOP A / SHOP B)"]
      UI00["UI-00: Đăng nhập &\nGiỏ hàng Cửa hàng"]
      UI03["UI-03: Đơn hàng của tôi\n(Theo dõi & Yêu cầu Hủy)"]
    end

    subgraph CHECKOUT["PHÂN HỆ CHECKOUT CỔNG THANH TOÁN"]
      UI01["UI-01: Trang Checkout Hóa đơn\n(Kết nối Ví / QR / x trên 40 Xác nhận)"]
      UI02["UI-02: Cổng Xác minh & Nhập\nĐịa chỉ Ví Nhận Hoàn Tiền"]
    end

    subgraph MERCHANT["PHÂN HỆ DASHBOARD CỬA HÀNG (CHỦ SHOP & NHÂN VIÊN)"]
      UI04["UI-04: Tổng quan Doanh thu,\nTiền gom, Phí ETH & Cảnh báo"]
      UI05["UI-05: Bàn làm việc Đối soát\n(Gia hạn / Chấp nhận / Từ chối)"]
      UI06["UI-06: Quản lý Duyệt Hoàn tiền,\nNhân viên & Gửi lại Webhook"]
    end

    subgraph ADMIN["PHÂN HỆ QUẢN TRỊ CỔNG (GATEWAY ADMIN)"]
      UI07["UI-07: Quản trị Cửa hàng, Ví tổng,\nVí cấp phí ETH & Tác vụ nền"]
    end

    UI00 -- "Nhấn 'Thanh toán Stablecoin'\n(Tạo/Mở lại hóa đơn)" --> UI01
    UI01 -- "Quay lại cửa hàng /\nThanh toán xong" --> UI03
    UI03 -- "Nhấn 'Mở lại Checkout'\n(Hóa đơn đang mở)" --> UI01
    UI03 -- "Nhấn 'Yêu cầu hủy / Cung cấp ví hoàn'" --> UI02
    UI01 -- "Phát sinh Trả thừa / Hoàn tiền\nNhấn 'Cung cấp địa chỉ hoàn'" --> UI02
    UI04 -- "Chọn mục 'Cần đối soát'" --> UI05
    UI04 -- "Chọn mục 'Chờ duyệt hoàn' /\n'Quản lý nhân viên'" --> UI06
    UI05 -- "Tạo yêu cầu hoàn từ\nHóa đơn trả thiếu/muộn" --> UI06
    UI07 -- "Cấp tài khoản Chủ shop &\nThông tin tích hợp API" --> UI04
"""

# 6. Section 6.1: Mermaid ERD
ERD_MERMAID = r"""erDiagram
    MERCHANTS ||--o{ USERS : "has_staff_and_owner"
    MERCHANTS ||--|| MERCHANT_CONFIGS : "configures"
    MERCHANTS ||--o{ ORDERS : "owns"
    MERCHANTS ||--o{ INVOICES : "issues"
    MERCHANTS ||--o{ SWEEP_TASKS : "sweeps_to_treasury"
    MERCHANTS ||--o{ REFUND_REQUESTS : "processes_refunds"
    MERCHANTS ||--o{ WEBHOOK_DELIVERIES : "receives_callbacks"
    MERCHANTS ||--o{ AUDIT_LOGS : "records_audit"

    ORDERS ||--o{ INVOICES : "has_payment_attempts"
    ORDERS ||--o{ REFUND_REQUESTS : "linked_refunds"

    INVOICES ||--|| HD_WALLET_ADDRESSES : "assigned_unique_address"
    INVOICES ||--o{ ONCHAIN_TRANSFERS : "accumulates_transfers"
    INVOICES ||--o{ SWEEP_TASKS : "triggers_sweep"
    INVOICES ||--o{ REFUND_REQUESTS : "originates_refund"
    INVOICES ||--o{ WEBHOOK_DELIVERIES : "emits_events"

    MERCHANTS {
        uuid id PK
        varchar merchant_code UK "SHOP-A, SHOP-B"
        varchar name
        varchar status "ACTIVE, SUSPENDED"
        timestamptz created_at
    }

    MERCHANT_CONFIGS {
        uuid id PK
        uuid merchant_id FK,UK
        varchar treasury_wallet_address "Fixed in demo"
        varchar refund_wallet_address
        integer refund_derivation_index
        varchar api_key_id UK
        varchar api_secret_hash
        varchar webhook_url
        varchar webhook_secret_hash
    }

    USERS {
        uuid id PK
        uuid merchant_id FK "Nullable for GATEWAY_ADMIN"
        varchar email UK
        varchar password_hash
        varchar role "GATEWAY_ADMIN, MERCHANT_OWNER, MERCHANT_STAFF, CUSTOMER"
        varchar status "ACTIVE, LOCKED"
        timestamptz created_at
    }

    ORDERS {
        uuid id PK
        uuid merchant_id FK
        uuid customer_user_id FK
        varchar merchant_order_code "UK with merchant_id"
        numeric amount_expected "DECIMAL(36,18)"
        varchar token_symbol "USDT_TEST"
        varchar status "PENDING_PAYMENT, AWAITING_FULFILLMENT, PREPARING, DELIVERED, CANCEL_REQUESTED, CANCELLED"
        uuid active_invoice_id FK
        timestamptz created_at
    }

    INVOICES {
        uuid id PK
        uuid merchant_id FK
        uuid order_id FK
        varchar invoice_code UK
        integer attempt_no
        varchar deposit_address UK
        integer derivation_index UK
        numeric amount_expected "DECIMAL(36,18)"
        numeric amount_received_total "DECIMAL(36,18)"
        numeric amount_confirmed_ontime "DECIMAL(36,18)"
        numeric amount_overpaid_liability "DECIMAL(36,18)"
        varchar status "PENDING_PAYMENT, UNDERPAID, CONFIRMING, PAID, EXPIRED, NEEDS_RECONCILIATION, CANCELLED"
        integer extension_count "0 or 1"
        boolean sweep_hold_flag
        timestamptz expires_at
        timestamptz extended_at
        timestamptz paid_at
    }

    HD_WALLET_ADDRESSES {
        uuid id PK
        uuid merchant_id FK
        varchar wallet_role "INVOICE, REFUND, GAS_STATION"
        varchar derivation_path UK "m/44'/60'/acct'/0/idx"
        integer derivation_index
        varchar address UK
        bigint last_reserved_nonce
    }

    ONCHAIN_TRANSFERS {
        uuid id PK
        uuid invoice_id FK
        varchar chain_id "sepolia-11155111"
        varchar token_contract
        varchar tx_hash
        integer log_index "UK(chain_id, tx_hash, log_index)"
        varchar from_address
        varchar to_address
        numeric amount "DECIMAL(36,18)"
        bigint block_number
        varchar block_hash
        timestamptz block_timestamp
        integer confirmations_count "0..40+"
        boolean is_late_transfer
        varchar status "DETECTED, CONFIRMING, CONFIRMED, REORG_DROPPED"
    }

    SWEEP_TASKS {
        uuid id PK
        uuid merchant_id FK
        uuid invoice_id FK,UK
        varchar source_address
        varchar destination_address "Treasury Wallet"
        numeric amount_to_sweep "DECIMAL(36,18)"
        varchar gas_topup_tx_hash
        numeric gas_topup_eth "DECIMAL(36,18)"
        varchar sweep_tx_hash
        numeric sweep_gas_fee_eth "DECIMAL(36,18)"
        varchar status "PENDING, AWAITING_GAS, TX_SENT, COMPLETED, FAILED_MANUAL"
        integer retry_count
    }

    REFUND_REQUESTS {
        uuid id PK
        uuid merchant_id FK
        uuid order_id FK
        uuid invoice_id FK
        varchar refund_code UK
        varchar reason_type "OVERPAYMENT, UNDERPAID_EXPIRED, LATE_REJECTED, ORDER_CANCELLED, DUPLICATE_ATTEMPT"
        varchar source_wallet_type "INVOICE_WALLET, SHOP_REFUND_WALLET"
        numeric amount_refund "DECIMAL(36,18)"
        varchar recipient_address "Locked after approval"
        uuid requested_by_user_id FK
        uuid approved_by_user_id FK
        varchar refund_tx_hash
        numeric gas_fee_eth "DECIMAL(36,18)"
        varchar status "AWAITING_ADDRESS, PENDING_APPROVAL, AWAITING_FUNDS, AWAITING_GAS, TX_SENT, COMPLETED, REJECTED"
    }

    WEBHOOK_DELIVERIES {
        uuid id PK
        uuid merchant_id FK
        uuid invoice_id FK
        varchar event_id UK
        varchar event_type "invoice.paid, invoice.reconciliation, refund.completed, order.cancelled"
        jsonb payload_json
        integer attempt_count "0..5"
        integer last_http_status
        timestamptz next_retry_at
        varchar status "PENDING, SENDING, RETRY_SCHEDULED, SUCCEEDED, EXHAUSTED"
    }

    AUDIT_LOGS {
        uuid id PK
        uuid merchant_id FK
        uuid actor_user_id FK
        varchar action_code
        varchar entity_type
        uuid entity_id
        jsonb metadata_json
        timestamptz created_at
    }
"""

# 7. Section 6.2: Architecture Component & Package Diagram
ARCH_COMPONENT_MERMAID = r"""flowchart TB
    subgraph CLIENT["TẦNG GIAO DIỆN NGƯỜI DÙNG (NEXT.JS + TYPESCRIPT + WAGMI/VIEM)"]
      SHOP_UI["Website Cửa hàng Mẫu\n(Shop A & Shop B Storefront)"]
      CHK_UI["Cổng Checkout & Hoàn tiền\n(Web3 Wallet / QR / SSE Client)"]
      DASH_UI["Dashboard Chủ Shop, Nhân viên\n& Quản trị viên Cổng"]
    end

    subgraph API_PROC["TIẾN TRÌNH BACKEND API (NESTJS APPLICATION SERVER)"]
      MOD_AUTH["Merchant & Access Module\n(RBAC, Multi-tenant Guard, API HMAC)"]
      MOD_PAY["Payment & Invoice Module\n(Idempotency, HD Public Derivation, SSE)"]
      MOD_RECON["Reconciliation & Refund Module\n(Extension, Late Decision, Refund Lock)"]
      MOD_REPORT["Reporting & Audit Module\n(Sales vs Liability Ledger, Gas Cost)"]
    end

    subgraph BG_PROC["CÁC TIẾN TRÌNH NỀN ĐỘC LẬP (BACKGROUND PROCESSES)"]
      WATCHER["Blockchain Watcher Process\n(ERC-20 Transfer Scanner, Block Checkpoint, Reorg Detector)"]
      TX_WORKER["Transaction Worker Process\n(Gas Station Top-up, Token Sweep, Dual-Source Refund)"]
      WH_WORKER["Webhook Worker Process\n(HMAC Signer, 5-Step Backoff Retry: 10s..15m)"]
      SIGNER["Isolated Signing Service\n(BIP44 Private Key Vault, Per-Wallet Nonce Mutex)"]
    end

    subgraph DATA_INFRA["TẦNG LƯU TRỮ & HÀNG ĐỢI NỘI BỘ (DOCKER COMPOSE NETWORK)"]
      PG[("PostgreSQL 16\n(ACID Business DB + Outbox + Checkpoint)")]
      REDIS[("Redis 7 + BullMQ\n(Sweep, Refund, Webhook & Retry Queues)")]
    end

    subgraph EXT_CHAIN["MẠNG BLOCKCHAIN BÊN NGOÀI"]
      RPC["Ethereum Sepolia RPC Node\n& ERC-20 Stablecoin Contract"]
    end

    SHOP_UI <-->|"REST API + HMAC Webhook"| MOD_PAY
    CHK_UI <-->|"REST + SSE Stream"| MOD_PAY
    CHK_UI <-->|"Web3 JSON-RPC"| RPC
    DASH_UI <-->|"JWT RBAC REST API"| MOD_AUTH
    DASH_UI <-->|"REST API"| MOD_RECON
    DASH_UI <-->|"REST API"| MOD_REPORT

    MOD_AUTH --> PG
    MOD_PAY --> PG
    MOD_RECON --> PG
    MOD_REPORT --> PG
    MOD_PAY --> REDIS
    MOD_RECON --> REDIS

    WATCHER <-->|"eth_getLogs / eth_getBlockByNumber"| RPC
    WATCHER -->|"Upsert Transfer & Outbox TX"| PG
    WATCHER -->|"Enqueue Confirm / Webhook"| REDIS

    REDIS --> TX_WORKER
    REDIS --> WH_WORKER
    TX_WORKER <-->|"Reserve Fund & Update Status"| PG
    TX_WORKER <-->|"Request Raw Signed TX"| SIGNER
    SIGNER <-->|"eth_sendRawTransaction / Receipt"| RPC
    WH_WORKER <-->|"Update Delivery Log"| PG
    WH_WORKER -->|"POST Signed Webhook"| SHOP_UI
"""

# 8. Section 6.4: Domain Class Diagram
CLASS_DIAGRAM_MERMAID = r"""classDiagram
    class MerchantService {
        +createMerchant(dto: CreateMerchantDto) Merchant
        +createStaffUser(merchantId: UUID, dto: StaffDto) User
        +verifyApiSignature(apiKey: string, signature: string, payload: string) MerchantConfig
    }

    class HdWalletService {
        +deriveInvoiceAddress(merchantIdx: int, attemptIdx: int) DerivedAddress
        +reserveNextNonce(walletAddress: string) bigint
        +estimateSweepGas(depositAddr: string, treasuryAddr: string, amount: Decimal) GasEstimate
    }

    class InvoicePaymentService {
        +createOrReuseInvoice(merchantId: UUID, orderCode: string, amount: Decimal) Invoice
        +processConfirmedTransfer(invoiceId: UUID, transfer: OnchainTransfer) InvoiceStateResult
        +extendInvoiceDeadline(merchantId: UUID, invoiceId: UUID, ownerId: UUID) Invoice
        +resolveLatePayment(merchantId: UUID, invoiceId: UUID, accept: boolean) Invoice
    }

    class BlockchainWatcherService {
        +pollBlocksFromCheckpoint() void
        +detectAndHandleReorg(blockNumber: bigint, blockHash: string) void
        +ingestTransferEvent(log: Erc20TransferLog, blockTime: DateTime) void
        +updateConfirmations(currentHead: bigint) void
    }

    class SweepWorkerService {
        +enqueueSweepIfEligible(invoiceId: UUID) SweepTask
        +executeGasTopup(taskId: UUID) TxReceipt
        +executeTokenSweep(taskId: UUID) TxReceipt
        +recoverInFlightTransactions() void
    }

    class RefundService {
        +createRefundRequest(invoiceId: UUID, reason: RefundReason, amount: Decimal) RefundRequest
        +submitCustomerRecipientAddress(refundId: UUID, customerId: UUID, address: string) RefundRequest
        +approveRefund(merchantId: UUID, refundId: UUID, ownerId: UUID) RefundRequest
        +executeRefundTransaction(refundId: UUID) TxReceipt
    }

    class WebhookDispatcherService {
        +scheduleOutboxEvent(merchantId: UUID, eventType: string, payload: Json) WebhookDelivery
        +deliverWithBackoff(deliveryId: UUID) DeliveryResult
        +manualReplay(merchantId: UUID, deliveryId: UUID, actorId: UUID) DeliveryResult
    }

    InvoicePaymentService --> HdWalletService : derives unique BIP44 address
    InvoicePaymentService --> WebhookDispatcherService : writes transactional outbox
    InvoicePaymentService --> SweepWorkerService : triggers sweep on PAID
    InvoicePaymentService --> RefundService : auto-creates overpayment/duplicate refund
    BlockchainWatcherService --> InvoicePaymentService : feeds transfer & 40-conf events
    SweepWorkerService --> HdWalletService : signs gas top-up & token sweep
    RefundService --> HdWalletService : routes from Invoice or Refund Wallet
"""

# 9. Section 6.5a: Sequence Diagram - Normal Payment, 40 Confirmations, Webhook & Auto-Sweep
SEQ_PAYMENT_MERMAID = r"""sequenceDiagram
    autonumber
    actor Cust as Khach hang
    participant Shop as Website Shop A_B
    participant API as Payment API NestJS
    participant DB as PostgreSQL va Redis
    participant Watch as Blockchain Watcher
    participant Chain as Ethereum Sepolia RPC
    participant Work as Transaction Worker

    Cust->>Shop: Nhan Thanh toan Stablecoin cho don SHOP-A-001 (20 TOKEN)
    Shop->>API: POST /api/v1/invoices (HMAC Signed orderCode, amount=20)
    API->>DB: Kiem tra hoa don dang mo (Chong bam lap) va Cap chi so HD BIP44
    DB-->>API: Tra ve Invoice INV-001 (depositAddress, expiresAt = +15 phut)
    API-->>Shop: 201 Created (checkoutUrl, invoiceId, depositAddress)
    Shop-->>Cust: Chuyen huong sang Trang Checkout (UI-01)

    Cust->>Chain: Ky giao dich vi Web3 chuyen 20 TOKEN toi depositAddress
    Chain-->>Watch: Phat su kien Transfer(from, depositAddress, 20 TOKEN) tai Block B
    Watch->>DB: Kiem tra UK(chain_id, tx_hash, log_index) va blockTimestamp <= expiresAt
    Watch->>DB: Luu ONCHAIN_TRANSFERS (CONFIRMING, 1/40) va Cap nhat Invoice CONFIRMING
    API-->>Cust: SSE day tien do truc tiep Dang xac nhan (1/40 den 40/40)

    loop Moi Block moi den khi du 40 xac nhan
        Chain-->>Watch: Block B + 39 (Dat 40/40 xac nhan)
        Watch->>DB: Cap nhat Transfer CONFIRMED va Cong don amount_confirmed_ontime = 20
    end

    Watch->>DB: Giao dich DB nguyen tu Invoice PAID + Tao Outbox Webhook + Tao SWEEP_TASK
    DB-->>Work: Kich hoat Webhook Worker va Transaction Worker
    Work->>Shop: POST Webhook (invoice.paid, signature HMAC)
    Shop->>Shop: Xac minh chu ky va Cap nhat don SHOP-A-001 sang Cho chuan bi hang

    Work->>Chain: Kiem tra so du ETH tai Vi hoa don va Gui ETH tu Vi cap phi neu thieu
    Chain-->>Work: Xac nhan giao dich cap phi Gas thanh cong
    Work->>Chain: Ky va gui giao dich ERC-20 transfer(Vi tong Shop A, 20 TOKEN)
    Chain-->>Work: Xac nhan giao dich gom tien thanh cong (sweep_tx_hash)
    Work->>DB: Cap nhat SWEEP_TASK COMPLETED va Ghi nhan chi phi Gas ETH cho Shop A
"""

# 10. Section 6.5b: Sequence Diagram - Reconciliation, Extension & Dual-Source Refund
SEQ_RECON_REFUND_MERMAID = r"""sequenceDiagram
    autonumber
    actor Cust as Khach hang
    participant Shop as Website Shop va Checkout
    participant API as Payment API NestJS
    participant DB as PostgreSQL va Redis
    actor Owner as Chu Shop
    participant Work as Transaction Worker
    participant Chain as Ethereum Sepolia RPC

    Note over Cust,DB: Kich ban A - Tra thieu (12/20 TOKEN) roi het han 15 phut sang Can doi soat
    API->>DB: Het han 15 phut (confirmed = 12 < 20) chuyen Invoice sang NEEDS_RECONCILIATION
    Owner->>API: POST /api/v1/invoices/id/extend (Duyet gia han lan 1)
    API->>DB: Kiem tra extension_count == 0 cap nhat extension_count = 1, expiresAt = +15m
    API-->>Cust: Mo lai han thanh toan moi (+15 phut) cho phan thieu 8 TOKEN

    Note over Cust,Chain: Kich ban B - Hoan tien (Tra thua 22/20 hoac Hoan do Tu choi / Huy don)
    Cust->>Shop: Dang nhap tai khoan mua hang va Mo trang Yeu cau hoan tien
    Shop->>API: Xac minh phien chu don hang va Lay thong tin REFUND_REQUEST (AWAITING_ADDRESS)
    Cust->>API: PUT /api/v1/refunds/id/address (Nhap recipient_address)
    API->>DB: Luu recipient_address va Chuyen trang thai sang PENDING_APPROVAL

    Owner->>API: POST /api/v1/refunds/id/approve (Bam duyet hoan - Idempotent)
    API->>DB: Khoa cung recipient_address, dat sweep_hold_flag va chon nguon tien hoan
    alt Tien con giu tai Vi hoa don (Tra thieu het han hoac Tien muon bi tu choi)
        DB-->>Work: Day tac vu hoan tu INVOICE_WALLET
        Work->>Chain: Cap ETH tu Vi cap phi (neu can) va Chuyen Token tu Vi hoa don ve vi khach
    else Tien da gom ve Vi tong (Hoan phan du 2 TOKEN khi tra thua 22 TOKEN)
        DB-->>Work: Day tac vu hoan tu SHOP_REFUND_WALLET
        Work->>Chain: Kiem tra so du Token trong Vi hoan tien rieng cua Shop
        opt Thieu so du Token trong Vi hoan rieng
            Work->>DB: Chuyen trang thai sang AWAITING_FUNDS va Thu lai moi 60 giay
        end
        Work->>Chain: Ky va chuyen 2 TOKEN tu Vi hoan rieng cua Shop ve recipient_address
    end
    Chain-->>Work: Tra ve refund_tx_hash thanh cong
    Work->>DB: Cap nhat REFUND_REQUEST COMPLETED (va Don hang CANCELLED neu la huy don)
"""

# 11. Section 6.5c: State Machine Diagram (Invoice, Order, Sweep, Refund Lifecycle)
STATE_DIAGRAM_MERMAID = r"""stateDiagram-v2
    direction LR

    state "1. Vong doi Luot thanh toan (Invoice)" as INV {
        [*] --> PENDING_PAYMENT : Tao hoa don (Han 15p)
        PENDING_PAYMENT --> CONFIRMING : Phat hien Transfer dung han
        PENDING_PAYMENT --> EXPIRED : Het 15p va Chua nhan tien
        PENDING_PAYMENT --> CANCELLED : Khach huy khi chua chuyen tien
        CONFIRMING --> UNDERPAID : Du 40 xac nhan nhung Tong < Gia tri don
        UNDERPAID --> CONFIRMING : Khach chuyen bo sung trong han
        CONFIRMING --> PAID : Tong dung han du 40 xac nhan >= Gia tri don
        UNDERPAID --> NEEDS_RECONCILIATION : Het han 15p ma van thieu
        PENDING_PAYMENT --> NEEDS_RECONCILIATION : Tien vao block sau han 15p (Tien muon)
        EXPIRED --> NEEDS_RECONCILIATION : Tien den sau vao hoa don cu
        NEEDS_RECONCILIATION --> UNDERPAID : Chu shop duyet Gia han (+15p, toi da 1 lan)
        NEEDS_RECONCILIATION --> CONFIRMING : Chu shop Chap nhan tien muon
        NEEDS_RECONCILIATION --> CANCELLED : Chu shop Tu choi va Duyet hoan tra
    }

    state "2. Vong doi Tac vu Gom quy (Sweep Task)" as SWP {
        [*] --> SW_PENDING : Hoa don PAID hoac Chap nhan doi soat
        SW_PENDING --> AWAITING_GAS : Vi hoa don thieu ETH
        AWAITING_GAS --> AWAITING_GAS : Vi cap phi het ETH (Thu lai moi 60s)
        AWAITING_GAS --> TX_SENT : Cap ETH xong va Phat lenh gom Token
        SW_PENDING --> TX_SENT : Du ETH va Phat lenh gom Token
        TX_SENT --> COMPLETED : Giao dich gom thanh cong tren chuoi
        TX_SENT --> FAILED_MANUAL : Loi vuot nguong tu phuc hoi
    }

    state "3. Vong doi Yeu cau Hoan tien (Refund Request)" as REF {
        [*] --> AWAITING_ADDRESS : He thong hoac Nhan vien tao yeu cau hoan
        AWAITING_ADDRESS --> PENDING_APPROVAL : Khach xac minh va Luu dia chi vi nhan
        PENDING_APPROVAL --> REJECTED : Chu shop tu choi
        PENDING_APPROVAL --> AWAITING_FUNDS : Duyet hoan (Vi hoan rieng thieu Token - Quet 60s)
        PENDING_APPROVAL --> REF_AWAITING_GAS : Duyet hoan (Du Token, cho cap phi ETH)
        AWAITING_FUNDS --> REF_AWAITING_GAS : Da nap bo sung du Token
        REF_AWAITING_GAS --> REF_TX_SENT : Phat giao dich hoan len chuoi khoi
        REF_TX_SENT --> REF_COMPLETED : Hoan tat va Luu ma giao dich
    }
"""

# 12. Section 6.6: Algorithm Flowchart - Multi-Transfer Accumulation, 15m Block Timestamp & 40-Confirmation Rule
FLOWCHART_ALGO_MERMAID = r"""flowchart TD
    START(["Watcher nhận sự kiện ERC-20 Transfer từ RPC"]) --> CHK_CONTRACT{"Đúng hợp đồng Token\n& Địa chỉ nhận thuộc\nVí hóa đơn?"}
    CHK_CONTRACT -- "Sai" --> IGNORE(["Bỏ qua sự kiện"])
    CHK_CONTRACT -- "Đúng" --> CHK_DUP{"Đã tồn tại khóa\n(chain_id, tx_hash, log_index)\ntrong DB?"}
    CHK_DUP -- "Đã tồn tại" --> UPD_CONF["Chỉ cập nhật số xác nhận:\nconfirmations = currentHead - blockNumber + 1"]
    CHK_DUP -- "Sự kiện mới" --> CHK_ORDER_PAID{"Đơn hàng đã PAID\nbằng hóa đơn mới khác?"}

    CHK_ORDER_PAID -- "Đã PAID ở lượt khác" --> AUTO_DUP_REF["Ghi nhận tiền đến hóa đơn cũ,\nGiữ tiền tại Ví hóa đơn &\nTạo Yêu cầu hoàn toàn bộ (Đơn chỉ giao 1 lần)"]
    CHK_ORDER_PAID -- "Chưa PAID" --> CHK_TIME{"block_timestamp <=\nexpires_at hiện tại?"}

    CHK_TIME -- "Sau hạn (Tiền muộn)" --> MARK_LATE["Đánh dấu is_late_transfer = true,\nGiữ tiền tại Ví hóa đơn,\nChuyển Invoice -> NEEDS_RECONCILIATION"]
    CHK_TIME -- "Trong hạn (Đúng hạn)" --> MARK_ONTIME["Đánh dấu is_late_transfer = false,\nChuyển Invoice -> CONFIRMING"]

    MARK_ONTIME --> UPD_CONF
    UPD_CONF --> CHK_40{"confirmations >= 40\n& Không bị Reorg?"}
    CHK_40 -- "Chưa đủ 40" --> WAIT_BLOCK(["Chờ Block tiếp theo & Đẩy tiến độ x/40 qua SSE"])
    CHK_40 -- "Đủ 40 xác nhận" --> SUM_CONF["Tính tổng S = SUM(amount) của các khoản\nis_late_transfer = false & confirmations >= 40"]

    SUM_CONF --> CMP_AMT{"So sánh tổng S với\namount_expected (E)?"}
    CMP_AMT -- "S < E (Trả thiếu)" --> CHK_EXP{"Đã quá thời hạn\nexpires_at?"}
    CHK_EXP -- "Còn hạn" --> ST_UNDER["Chuyển Invoice -> UNDERPAID,\nHiển thị số còn thiếu (E - S) trên Checkout"]
    CHK_EXP -- "Đã hết hạn" --> ST_RECON["Chuyển Invoice -> NEEDS_RECONCILIATION\n(Chờ Chủ shop Gia hạn 1 lần hoặc Hoàn)"]

    CMP_AMT -- "S == E (Đúng số tiền)" --> ST_PAID["Ghi nhận Invoice -> PAID,\nGửi Webhook -> Đơn sang Chờ chuẩn bị hàng,\nĐưa toàn bộ S vào hàng đợi Gom quỹ"]
    CMP_AMT -- "S > E (Trả thừa)" --> ST_OVER["Ghi nhận Invoice -> PAID (Doanh thu = E),\nGhi nhận nghĩa vụ hoàn (S - E),\nGom toàn bộ S về Ví tổng &\nTạo Yêu cầu hoàn (S - E) từ Ví hoàn riêng"]
"""


def build_activity_diagrams() -> None:
    """Build 4 UniHome 2022 vertical swimlane Activity Diagrams using ActivityBuilder."""
    print("[ActivityBuilder] Rendering 4 UniHome 2022 Activity Diagrams...")

    # AD-01: Đặt hàng, Tạo hóa đơn Ví HD & Thanh toán xác nhận 40 blocks
    ad1 = ActivityBuilder(
        [("Khách hàng", 220), ("Website Shop", 220), ("Payment Gateway API", 250), ("Watcher & Blockchain", 250)],
        height=760,
    )
    ad1.init_node(0, 80)
    ad1.action(0, 115, 185, 44, "Nhấn 'Thanh toán Stablecoin'\ntrên màn hình Đặt hàng")
    ad1.flow([(ad1.cx(0), 91), (ad1.cx(0), 115)])

    ad1.action(1, 115, 185, 44, "Gửi yêu cầu tạo hóa đơn\n(Mã đơn, Số tiền, Chữ ký)")
    ad1.flow([(ad1.cx(0) + 92.5, 137), (ad1.cx(1) - 92.5, 137)], "1", (ad1.cx(0) + ad1.cx(1)) / 2, 132)

    ad1.diamond(2, 137, 20)
    ad1.flow([(ad1.cx(1) + 92.5, 137), (ad1.cx(2) - 20, 137)], "2", (ad1.cx(1) + ad1.cx(2)) / 2, 132)

    ad1.action(2, 200, 210, 44, "Trả về hóa đơn đang mở\n(Chống tạo trùng do bấm lặp)")
    ad1.flow([(ad1.cx(2) - 20, 137), (ad1.cx(2) - 115, 137), (ad1.cx(2) - 115, 222), (ad1.cx(2) - 105, 222)], "[Đã có HĐ mở]", ad1.cx(2) - 70, 178)

    ad1.action(2, 275, 210, 46, "Dẫn xuất địa chỉ Ví HD BIP44\n& Tạo hóa đơn mới (Hạn 15p)")
    ad1.flow([(ad1.cx(2), 157), (ad1.cx(2), 275)], "3 [Chưa có]", ad1.cx(2) + 38, 262)

    ad1.action(0, 275, 190, 46, "Mở trang Checkout, kết nối Ví\nhoặc quét QR & Ký chuyển Token")
    ad1.flow([(ad1.cx(2) - 105, 222), (ad1.cx(0), 222), (ad1.cx(0), 275)], "4a", ad1.cx(1), 217)
    ad1.flow([(ad1.cx(2) - 105, 298), (ad1.cx(0) + 95, 298)], "4b", (ad1.cx(0) + ad1.cx(2)) / 2, 293)

    ad1.action(3, 355, 215, 46, "Phát hiện sự kiện Transfer,\nkiểm tra hợp đồng & giờ vào khối")
    ad1.flow([(ad1.cx(0), 321), (ad1.cx(0), 378), (ad1.cx(3) - 107.5, 378)], "5", (ad1.cx(0) + ad1.cx(3)) / 2, 373)

    ad1.action(3, 435, 215, 46, "Theo dõi tiến độ x/40 xác nhận\n& Cộng dồn các khoản đúng hạn")
    ad1.flow([(ad1.cx(3), 401), (ad1.cx(3), 435)], "6", ad1.cx(3) + 14, 422)

    ad1.diamond(3, 520, 20)
    ad1.flow([(ad1.cx(3), 481), (ad1.cx(3), 500)], "7", ad1.cx(3) + 14, 494)

    ad1.action(2, 500, 210, 44, "Chuyển trạng thái Cần đối soát\n(Thiếu tiền hết hạn / Tiền muộn)")
    ad1.flow([(ad1.cx(3) - 20, 520), (ad1.cx(2) + 105, 520)], "8a [Bất thường]", (ad1.cx(2) + ad1.cx(3)) / 2, 515)

    ad1.action(2, 580, 210, 46, "Công nhận Đã thanh toán,\nLưu Outbox Webhook & Tác vụ Gom")
    ad1.flow([(ad1.cx(3), 540), (ad1.cx(3), 603), (ad1.cx(2) + 105, 603)], "8b [Đủ tiền & 40 conf]", (ad1.cx(2) + ad1.cx(3)) / 2, 598)

    ad1.action(1, 580, 190, 46, "Nhận Webhook hợp lệ & Chuyển\nđơn sang Chờ chuẩn bị hàng")
    ad1.flow([(ad1.cx(2) - 105, 603), (ad1.cx(1) + 95, 603)], "9", (ad1.cx(1) + ad1.cx(2)) / 2, 598)

    ad1.action(0, 665, 190, 42, "Xem trạng thái Đã thanh toán\n& Tiến độ đơn hàng")
    ad1.flow([(ad1.cx(1), 626), (ad1.cx(1), 686), (ad1.cx(0) + 95, 686)], "10", (ad1.cx(0) + ad1.cx(1)) / 2, 681)

    ad1.final_node(0, 730)
    ad1.flow([(ad1.cx(0), 707), (ad1.cx(0), 719)])
    ad1.save(OUT_DIR / "ad_01_checkout_payment.svg", OUT_DIR / "ad_01_checkout_payment.png")

    # AD-02: Đối soát hóa đơn bất thường (Gia hạn 1 lần / Chấp nhận tiền muộn / Từ chối hoàn)
    ad2 = ActivityBuilder(
        [("Chủ Shop", 230), ("Dashboard Đối soát", 230), ("Payment Gateway API", 250), ("Khách hàng / Worker", 240)],
        height=720,
    )
    ad2.init_node(0, 80)
    ad2.action(0, 115, 190, 44, "Mở danh sách Hóa đơn\nCần đối soát trên Dashboard")
    ad2.flow([(ad2.cx(0), 91), (ad2.cx(0), 115)])

    ad2.action(1, 115, 195, 44, "Hiển thị chi tiết khoản thực nhận,\nlý do thiếu/muộn & số lần gia hạn")
    ad2.flow([(ad2.cx(0) + 95, 137), (ad2.cx(1) - 97.5, 137)], "1", (ad2.cx(0) + ad2.cx(1)) / 2, 132)

    ad2.action(0, 200, 190, 44, "Chọn hành động xử lý:\nGia hạn / Chấp nhận / Hoàn trả")
    ad2.flow([(ad2.cx(1), 159), (ad2.cx(1), 180), (ad2.cx(0), 180), (ad2.cx(0), 200)], "2", (ad2.cx(0) + ad2.cx(1)) / 2, 175)

    ad2.diamond(2, 222, 22)
    ad2.flow([(ad2.cx(0) + 95, 222), (ad2.cx(2) - 22, 222)], "3", ad2.cx(1), 217)

    ad2.action(2, 300, 215, 46, "Kiểm tra extension_count == 0,\ncộng thêm +15 phút từ lúc duyệt")
    ad2.flow([(ad2.cx(2), 244), (ad2.cx(2), 300)], "4a [Gia hạn]", ad2.cx(2) + 38, 275)

    ad2.action(3, 300, 205, 46, "Khách chuyển bổ sung phần thiếu\nvào cùng địa chỉ trong hạn mới")
    ad2.flow([(ad2.cx(2) + 107.5, 323), (ad2.cx(3) - 102.5, 323)], "5a", (ad2.cx(2) + ad2.cx(3)) / 2, 318)

    ad2.action(2, 400, 215, 46, "Công nhận tiền muộn khi đủ\n40 xác nhận & Cập nhật đơn PAID")
    ad2.flow([(ad2.cx(2) - 22, 222), (ad2.cx(2) - 120, 222), (ad2.cx(2) - 120, 423), (ad2.cx(2) - 107.5, 423)], "4b [Chấp nhận muộn]", ad2.cx(2) - 65, 375)

    ad2.action(3, 400, 205, 46, "Worker đưa khoản tiền đã duyệt\nvào hàng đợi gom về Ví tổng")
    ad2.flow([(ad2.cx(2) + 107.5, 423), (ad2.cx(3) - 102.5, 423)], "5b", (ad2.cx(2) + ad2.cx(3)) / 2, 418)

    ad2.action(2, 500, 215, 46, "Khởi tạo Yêu cầu hoàn toàn bộ\nsố tiền đang giữ tại Ví hóa đơn")
    ad2.flow([(ad2.cx(2) + 22, 222), (ad2.cx(2) + 120, 222), (ad2.cx(2) + 120, 523), (ad2.cx(2) + 107.5, 523)], "4c [Từ chối / Hoàn]", ad2.cx(2) + 65, 475)

    ad2.action(3, 500, 205, 46, "Khách nhập địa chỉ ví nhận hoàn\n& Worker hoàn từ Ví hóa đơn")
    ad2.flow([(ad2.cx(2) + 107.5, 535), (ad2.cx(3) - 102.5, 535)], "5c", (ad2.cx(2) + ad2.cx(3)) / 2, 530)

    ad2.action(1, 600, 200, 44, "Cập nhật kết quả đối soát &\nGhi nhật ký Audit Log")
    ad2.flow([(ad2.cx(3), 546), (ad2.cx(3), 622), (ad2.cx(1) + 100, 622)], "6", (ad2.cx(1) + ad2.cx(3)) / 2, 617)

    ad2.final_node(1, 675)
    ad2.flow([(ad2.cx(1), 644), (ad2.cx(1), 664)])
    ad2.save(OUT_DIR / "ad_02_reconciliation.svg", OUT_DIR / "ad_02_reconciliation.png")

    # AD-03: Quy trình Hoàn tiền 2 nguồn (Ví hóa đơn vs Ví hoàn riêng của Shop)
    ad3 = ActivityBuilder(
        [("Khách hàng", 220), ("Chủ Shop / Nhân viên", 220), ("Payment Gateway API", 250), ("Transaction Worker", 250)],
        height=760,
    )
    ad3.init_node(0, 80)
    ad3.action(0, 115, 185, 44, "Đăng nhập tài khoản mua hàng\n& Mở trang Yêu cầu hoàn tiền")
    ad3.flow([(ad3.cx(0), 91), (ad3.cx(0), 115)])

    ad3.action(2, 115, 210, 44, "Xác minh chủ đơn hàng & Hiển thị\nsố tiền được hoàn (Trạng thái Chờ ví)")
    ad3.flow([(ad3.cx(0) + 92.5, 137), (ad3.cx(2) - 105, 137)], "1", ad3.cx(1), 132)

    ad3.action(0, 200, 185, 44, "Nhập hoặc cập nhật địa chỉ ví\nnhận hoàn (Khi đang Chờ duyệt)")
    ad3.flow([(ad3.cx(2), 159), (ad3.cx(2), 180), (ad3.cx(0), 180), (ad3.cx(0), 200)], "2", ad3.cx(1), 175)

    ad3.action(1, 285, 190, 44, "Chủ shop kiểm tra hồ sơ hoàn\n& Nhấn nút 'Phê duyệt hoàn'")
    ad3.flow([(ad3.cx(0) + 92.5, 222), (ad3.cx(1), 222), (ad3.cx(1), 285)], "3", (ad3.cx(0) + ad3.cx(1)) / 2, 217)

    ad3.action(2, 285, 210, 46, "Khóa cứng địa chỉ ví nhận hoàn,\nChống bấm duyệt lặp & Khóa gom")
    ad3.flow([(ad3.cx(1) + 95, 307), (ad3.cx(2) - 105, 307)], "4", (ad3.cx(1) + ad3.cx(2)) / 2, 302)

    ad3.diamond(3, 307, 22)
    ad3.flow([(ad3.cx(2) + 105, 307), (ad3.cx(3) - 22, 307)], "5", (ad3.cx(2) + ad3.cx(3)) / 2, 302)

    ad3.action(3, 390, 215, 46, "Nguồn 1: Tiền còn tại Ví hóa đơn\n-> Cấp phí ETH (nếu thiếu) & Hoàn")
    ad3.flow([(ad3.cx(3), 329), (ad3.cx(3), 390)], "6a [Tại Ví HĐ]", ad3.cx(3) + 42, 362)

    ad3.action(3, 475, 215, 46, "Nguồn 2: Tiền đã gom về Ví tổng\n-> Kiểm tra số dư Ví hoàn riêng")
    ad3.flow([(ad3.cx(3) + 22, 307), (ad3.cx(3) + 118, 307), (ad3.cx(3) + 118, 498), (ad3.cx(3) + 107.5, 498)], "6b [Đã gom]", ad3.cx(3) + 75, 458)

    ad3.diamond(3, 560, 20)
    ad3.flow([(ad3.cx(3), 521), (ad3.cx(3), 540)], "7", ad3.cx(3) + 12, 534)

    ad3.action(2, 538, 210, 44, "Chuyển trạng thái Chờ bổ sung tiền\n& Định kỳ kiểm tra lại mỗi 60 giây")
    ad3.flow([(ad3.cx(3) - 20, 560), (ad3.cx(2) + 105, 560)], "8a [Thiếu Token]", (ad3.cx(2) + ad3.cx(3)) / 2, 555)
    ad3.flow([(ad3.cx(2), 538), (ad3.cx(2), 498), (ad3.cx(3) - 107.5, 498)], "Nạp đủ", (ad3.cx(2) + ad3.cx(3)) / 2, 493)

    ad3.action(3, 625, 215, 46, "Ký giao dịch chuyển trả Token,\nlưu mã giao dịch & ghi phí ETH")
    ad3.flow([(ad3.cx(3), 580), (ad3.cx(3), 625)], "8b [Đủ số dư]", ad3.cx(3) + 40, 605)
    ad3.flow([(ad3.cx(3) - 107.5, 413), (ad3.cx(3) - 118, 413), (ad3.cx(3) - 118, 648), (ad3.cx(3) - 107.5, 648)], "", 0, 0)

    ad3.action(0, 625, 185, 46, "Nhận đủ Token hoàn về ví &\nXem mã giao dịch trên Hóa đơn")
    ad3.flow([(ad3.cx(3) - 107.5, 655), (ad3.cx(0) + 92.5, 655)], "9", ad3.cx(1), 650)

    ad3.final_node(0, 715)
    ad3.flow([(ad3.cx(0), 671), (ad3.cx(0), 704)])
    ad3.save(OUT_DIR / "ad_03_refund_process.svg", OUT_DIR / "ad_03_refund_process.png")

    # AD-04: Tự động Cấp phí Gas (ETH Top-up) & Gom quỹ (Auto-Sweep) về Ví tổng
    ad4 = ActivityBuilder(
        [("Payment Gateway DB", 235), ("Transaction Worker", 245), ("Signing & Gas Service", 245), ("Ethereum Sepolia RPC", 235)],
        height=700,
    )
    ad4.init_node(0, 80)
    ad4.action(0, 115, 200, 44, "Hóa đơn đạt Đã thanh toán (PAID)\nvà không bị khóa chờ hủy đơn")
    ad4.flow([(ad4.cx(0), 91), (ad4.cx(0), 115)])

    ad4.action(1, 115, 210, 44, "Khóa dành riêng số tiền gom &\nƯớc tính phí Gas ERC-20 transfer")
    ad4.flow([(ad4.cx(0) + 100, 137), (ad4.cx(1) - 105, 137)], "1", (ad4.cx(0) + ad4.cx(1)) / 2, 132)

    ad4.diamond(1, 210, 22)
    ad4.flow([(ad4.cx(1), 159), (ad4.cx(1), 188)], "2", ad4.cx(1) + 14, 176)

    ad4.action(2, 188, 210, 44, "Kiểm tra số dư Ví cấp phí ETH\ndùng chung của Cổng")
    ad4.flow([(ad4.cx(1) + 22, 210), (ad4.cx(2) - 105, 210)], "3a [Thiếu ETH]", (ad4.cx(1) + ad4.cx(2)) / 2, 205)

    ad4.diamond(2, 285, 20)
    ad4.flow([(ad4.cx(2), 232), (ad4.cx(2), 265)], "4", ad4.cx(2) + 14, 250)

    ad4.action(0, 263, 200, 44, "Giữ đơn Đã thanh toán, báo Admin\n& Thử lại cấp phí mỗi 60 giây")
    ad4.flow([(ad4.cx(2) - 20, 285), (ad4.cx(0) + 100, 285)], "5a [Ví phí hết ETH]", ad4.cx(1), 280)

    ad4.action(3, 355, 200, 46, "Phát giao dịch cấp ETH tới\nVí hóa đơn & Chờ xác nhận")
    ad4.flow([(ad4.cx(2), 305), (ad4.cx(2), 378), (ad4.cx(3) - 100, 378)], "5b [Đủ ETH]", (ad4.cx(2) + ad4.cx(3)) / 2, 373)

    ad4.action(2, 445, 210, 46, "Cấp phát Nonce tuần tự, Ký lệnh\ngom toàn bộ Token về Ví tổng")
    ad4.flow([(ad4.cx(1), 232), (ad4.cx(1), 468), (ad4.cx(2) - 105, 468)], "3b [Đủ ETH sẵn]", (ad4.cx(1) + ad4.cx(2)) / 2, 463)
    ad4.flow([(ad4.cx(3), 401), (ad4.cx(3), 468), (ad4.cx(2) + 105, 468)], "6", (ad4.cx(2) + ad4.cx(3)) / 2, 463)

    ad4.action(3, 535, 200, 46, "Thực thi ERC-20 transfer về\nVí tổng cố định của Shop")
    ad4.flow([(ad4.cx(2), 491), (ad4.cx(2), 558), (ad4.cx(3) - 100, 558)], "7", (ad4.cx(2) + ad4.cx(3)) / 2, 553)

    ad4.action(0, 535, 200, 46, "Cập nhật Gom Hoàn tất, lưu TxHash\n& Ghi nhận phí ETH theo Shop")
    ad4.flow([(ad4.cx(3) - 100, 570), (ad4.cx(0) + 100, 570)], "8", (ad4.cx(0) + ad4.cx(3)) / 2, 565)

    ad4.final_node(0, 635)
    ad4.flow([(ad4.cx(0), 581), (ad4.cx(0), 624)])
    ad4.save(OUT_DIR / "ad_04_gas_and_sweep.svg", OUT_DIR / "ad_04_gas_and_sweep.png")
    print("  -> Saved all 4 UniHome 2022 Activity Diagrams.")


def main() -> None:
    render_kroki("bpmn_01_main_payment", "plantuml", BPMN_MAIN_PUML)
    render_kroki("bpmn_02_cancel_refund", "plantuml", BPMN_REFUND_PUML)
    render_kroki("fdd_system_decomposition", "mermaid", FDD_MERMAID)
    render_kroki("uc_01_master_usecase", "plantuml", UC_PUML)
    render_kroki("ui_00_screen_flow", "mermaid", SCREEN_FLOW_MERMAID)
    render_kroki("erd_01_database_schema", "mermaid", ERD_MERMAID)
    render_kroki("arch_01_component_package", "mermaid", ARCH_COMPONENT_MERMAID)
    render_kroki("cls_01_domain_class", "mermaid", CLASS_DIAGRAM_MERMAID)
    render_kroki("seq_01_normal_payment_sweep", "mermaid", SEQ_PAYMENT_MERMAID)
    render_kroki("seq_02_reconciliation_refund", "mermaid", SEQ_RECON_REFUND_MERMAID)
    render_kroki("stm_01_business_states", "mermaid", STATE_DIAGRAM_MERMAID)
    render_kroki("flw_01_payment_decision_algo", "mermaid", FLOWCHART_ALGO_MERMAID)
    build_activity_diagrams()
    print("ALL DIAGRAMS GENERATED SUCCESSFULLY!")


if __name__ == "__main__":
    main()
