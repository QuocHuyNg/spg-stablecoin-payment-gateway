# -*- coding: utf-8 -*-
"""Part 1 of SRS Data Repository: Sections 0, 1, 2, 3, and 4 (UC-01..UC-12, FR-01..FR-24, BR-01..BR-28, AC-US-01..AC-US-14)."""
from __future__ import annotations

DOC_META = {
    "project_name": "HỆ THỐNG CỔNG THANH TOÁN THƯƠNG MẠI ĐIỆN TỬ CHẤP NHẬN STABLECOIN VÀ TỰ ĐỘNG GOM QUỸ (SPG)",
    "doc_code": "SRS-SPG-2026-V1.5",
    "version": "1.5 (Watcher Fast-Forward, Anti-Double-Pay UX & Unified Swiss Fintech UI)",
    "date": "31/12/2026",
    "status": "Đã triển khai & Nghiệm thu thực tế trên Ethereum Sepolia (Live E2E Verified)",
    "standard": "UniHome 2022 & VeriChain SRS v2.7 Standard (10-Section Specification)",
    "scope_summary": "Cổng thanh toán đa cửa hàng (Shop A — TechGear VN, Shop B — FashionHub Global) chấp nhận Stablecoin ERC-20 tUSDP (Test USD Payment, 6 decimals, contract 0x36236d0Fd0466386BfeCD7E6093aed16985F9c4f) trên Ethereum Sepolia, ví HD BIP44, 40 xác nhận, tự động cấp phí Gas động (estimateGas +25%) & gom quỹ (Threshold Sweep & RBF Speed-Up), đối soát, hoàn tiền hai nguồn, Webhook Sandbox, Secret Rotation, Idempotency-Key và Audit Trail.",
}

# Section 0.1: Revision History
REVISION_HISTORY = [
    ["1.0", "26/11/2026", "Nhóm Phân tích Nghiệp vụ & Kiến trúc Hệ thống (SPG Team)", "Ban hành phiên bản SRS hoàn chỉnh chuẩn 10 mục (0 → 9) từ tài liệu chốt nghiệp vụ và đề xuất kiến trúc ngày 26/11/2026."],
    ["1.1", "03/12/2026", "Nhóm Kỹ thuật & Thiết kế UI/UX SPG", "Cập nhật đồng bộ sau triển khai thực tế: chốt OQ-01/03/04/09 (6 decimals, công thức H-B+1, Signed Return Token, RBF Speed-Up +20% sau 180s), bổ sung 7 tính năng Nhóm 2 & 3 (Threshold Sweep, Gas Alert & RBF, Đối soát On-chain/CSV, Secret Rotation, Webhook Sandbox, Idempotency-Key, Audit Trail & Observability), và nâng cấp UI/UX Fintech đầy đủ (ảnh studio thật, đăng nhập khách hàng, kết nối ví xem trước trên Shop A/B, 7 thẻ KPI UI-04, Admin Console trực quan)."],
    ["1.2", "03/12/2026", "Nhóm Kỹ thuật & Kiểm thử Blockchain SPG", "Triển khai hợp đồng ERC-20 tUSDP (Test USD Payment, 6 decimals) lên Ethereum Sepolia (0x36236d0Fd0466386BfeCD7E6093aed16985F9c4f), mint sẵn 10,000 tUSDP cho Khách hàng Shop A và 2,000 tUSDP cho mỗi Ví hoàn tiền Shop A/B; bổ sung ước lượng gas động (estimateGas +25%, sàn phí >= 1.5 gwei) xử lý yêu cầu ~204,600 gas cho địa chỉ mới trên Sepolia, tăng BullMQ lockDuration 180s + jobId chống lặp, sửa luồng ngắt kết nối/chọn lại tài khoản MetaMask (EIP-2255), và ghi nhận bằng chứng kiểm thử E2E thực tế trên Sepolia (TC-15..TC-17)."],
    ["1.3", "04/12/2026", "Nhóm Kỹ thuật & Vận hành SPG", "Tích hợp Embedded Checkout (UI-01 & UI-02) trực tiếp vào Shop A/B; đồng bộ dẫn xuất HD BIP44 (0 / 10-11 / 100+); gia cố bảo mật & đồng thời (scrypt salted hash, rawBody HMAC, tenant Idempotency-Key, pg_advisory_xact_lock, cô lập MASTER_MNEMONIC trong signer); Watcher 2.5s (10-block) + SSE 2s; bổ sung 18/18 test và bộ script 1-click."],
    ["1.4", "05/12/2026", "Nhóm Kỹ thuật & Thiết kế UI/UX SPG", "Gỡ bỏ trang /checkout/[invoiceCode] trùng lặp trên gateway-web; gỡ thanh cảnh báo Testnet và nhãn chú thích nội bộ khỏi giao diện; chuẩn hóa 100% UI sang tiếng Anh; thêm Left Sidebar cố định & mở rộng 10 sản phẩm/shop; nâng cấp Fintech background trên gateway-web và rút gọn Total ETH Network Fees còn 5 chữ số thập phân; bổ sung nút thao tác mới và API-21..API-23."],
    ["1.5", "31/12/2026", "Nhóm Kỹ thuật & Thiết kế UI/UX SPG", "Bổ sung Smart Checkpoint Fast-Forward (lag > 500 blocks) & chỉ expire hóa đơn khi watcher bắt kịp head; bổ sung API-24 (POST /api/v1/admin/watcher/resync) và nút Fast-Sync trên Admin Console; khắc phục hoàn tiền thừa cho nhiều giao dịch xác nhận nối tiếp sau PAID; bổ sung khóa chống thanh toán đúp (pendingTxHash), nhãn Remaining to Send & nút hủy đơn theo ngữ cảnh trên Embedded Checkout; đồng bộ hóa giao diện Minimalism & Swiss Fintech (IBM Plex Sans, #0B1120 + #0F766E, 7 KPI cân đối 4+3) trên toàn bộ gateway-web."],
]

# Section 0.2: Full Terms & Abbreviations
GLOSSARY_TERMS = [
    ["Software Requirements Specification (Đặc tả yêu cầu phần mềm - SRS)", "SRS", "Tài liệu đặc tả toàn diện các yêu cầu nghiệp vụ, chức năng, phi chức năng, giao diện và thiết kế kỹ thuật của hệ thống."],
    ["Functional Requirement (Yêu cầu chức năng - FR)", "FR", "Đặc tả hành vi, chức năng xử lý dữ liệu và phản hồi của hệ thống trước các tác nhân."],
    ["Non-Functional Requirement (Yêu cầu phi chức năng - NFR)", "NFR", "Các chỉ tiêu định lượng về hiệu năng, độ tin cậy, bảo mật, khả năng phục hồi và tính nhất quán của hệ thống."],
    ["Business Rule (Quy tắc nghiệp vụ - BR)", "BR", "Các ràng buộc, điều kiện và chính sách nghiệp vụ bắt buộc áp dụng xuyên suốt các luồng xử lý."],
    ["Use Case (Ca sử dụng - UC)", "UC", "Kịch bản tương tác chuẩn hóa giữa tác nhân (Actor) và hệ thống bắt đầu từ một kích hoạt vật lý trên giao diện hoặc sự kiện hệ thống."],
    ["User Story (Câu chuyện người dùng - US)", "US", "Mô tả nhu cầu nghiệp vụ từ góc nhìn của từng vai trò theo cấu trúc As a <Role>, I want <Goal>, so that <Business Value>."],
    ["Acceptance Criteria (Tiêu chí nghiệm thu - AC)", "AC", "Tiêu chí kiểm chứng kết quả nghiệm thu ánh xạ trực tiếp 1-1 với từng User Story theo cấu trúc Given — When — Then."],
    ["Requirements Traceability Matrix (Ma trận truy vết yêu cầu - RTM)", "RTM", "Bảng đối chiếu truy vết hai chiều từ User Story / Acceptance Criteria tới Use Case, Business Rule, Thực thể DB, API và Kịch bản kiểm thử."],
    ["Open Question (Câu hỏi mở - OQ)", "OQ", "Các chi tiết thiết kế hoặc tham số cấu hình cần được chốt thêm trước hoặc trong giai đoạn triển khai."],
    ["Change Request (Yêu cầu thay đổi - CR)", "CR", "Đề xuất thay đổi hoặc mở rộng kiến trúc/nghiệp vụ để kiểm soát rủi ro tranh chấp dữ liệu và nguồn tiền."],
    ["Functional Decomposition Diagram (Sơ đồ phân rã chức năng - FDD)", "FDD", "Sơ đồ cây phân rã toàn bộ hệ thống thành các phân hệ và nhóm chức năng chi tiết."],
    ["Business Process Model and Notation (Mô hình quy trình nghiệp vụ - BPMN)", "BPMN", "Chuẩn ký hiệu mô hình hóa quy trình nghiệp vụ theo các làn bơi (Swimlane) của các bên tham gia."],
    ["Entity Relationship Diagram (Sơ đồ thực thể liên kết - ERD)", "ERD", "Sơ đồ biểu diễn cấu trúc dữ liệu, các bảng thực thể và mối quan hệ khóa chính - khóa ngoại."],
    ["Role-Based Access Control (Kiểm soát truy cập dựa trên vai trò - RBAC)", "RBAC", "Cơ chế phân quyền và cô lập dữ liệu theo vai trò người dùng và mã cửa hàng (Multi-tenant Isolation)."],
    ["Hierarchical Deterministic Wallet (Ví tiền số phân cấp tất định - HD Wallet BIP44)", "HD BIP44", "Chuẩn dẫn xuất cây địa chỉ ví nhận riêng biệt cho từng lượt thanh toán từ khóa công khai mở rộng mà không lộ khóa bí mật."],
    ["Ethereum Request for Comments 20 (Chuẩn hợp đồng thông minh Token - ERC-20)", "ERC-20", "Chuẩn token trên mạng Ethereum phát sự kiện Transfer(from, to, value) khi chuyển khoản."],
    ["Ví hóa đơn (Invoice Deposit Wallet)", "Ví HĐ", "Địa chỉ ví riêng được dẫn xuất cho từng lượt thanh toán để nhận tiền của khách, gom về ví tổng hoặc hoàn trực tiếp."],
    ["Ví tổng doanh nghiệp (Merchant Treasury Wallet)", "Ví tổng", "Địa chỉ ví cố định của từng cửa hàng (được chốt khi tạo shop trong bản demo) dùng để nhận tiền gom tự động."],
    ["Ví hoàn tiền riêng (Merchant Refund Wallet)", "Ví hoàn", "Ví riêng của từng cửa hàng dùng để chi trả hoàn tiền cho các khoản tiền đã được gom về Ví tổng (như hoàn phần dư trả thừa)."],
    ["Ví cấp phí mạng lưới (Gas Station Wallet)", "Ví cấp phí", "Ví ETH dùng chung của cổng thanh toán trong bản demo để cấp phí mạng lưới cho Ví hóa đơn và hạch toán chi phí theo từng shop."],
]

# Section 1: Business Overview (PURE BUSINESS - NO Frontend/Backend/DB/Port/Tech terms)
BUSINESS_PROBLEMS = [
    ["BP-01", "Rủi ro nhầm lẫn khi dùng chung một địa chỉ ví nhận tiền", "Khi cửa hàng thương mại điện tử chỉ công bố một địa chỉ ví cố định cho mọi khách hàng, nhiều đơn hàng trùng giá trị chuyển tiền cùng lúc sẽ không thể phân biệt tự động ai đã trả cho đơn hàng nào."],
    ["BP-02", "Xử lý thủ công các tình huống chuyển tiền bất thường", "Trong thanh toán tiền số, khách hàng có thể chuyển thiếu (chia nhiều lần chuyển), chuyển thừa so với giá trị đơn, hoặc chuyển tiền muộn sau khi hóa đơn hết hạn, gây sai lệch doanh thu bán hàng và tranh chấp hoàn tiền."],
    ["BP-03", "Tắc nghẽn vận hành khi gom tiền lẻ từ hàng trăm địa chỉ hóa đơn", "Mỗi lượt thanh toán có địa chỉ nhận riêng chỉ chứa token ổn định (Stablecoin) mà không có sẵn phí mạng lưới để chuyển tiếp về quỹ tập trung của doanh nghiệp hoặc hoàn trả cho khách."],
    ["BP-04", "Yêu cầu cô lập dữ liệu và tài chính giữa nhiều doanh nghiệp", "Khi một cổng thanh toán phục vụ nhiều cửa hàng độc lập (như Shop A và Shop B), mỗi cửa hàng cần quản lý mã đơn riêng, nhân sự riêng, ví tổng riêng và tuyệt đối không được nhìn thấy hay can thiệp vào dữ liệu của cửa hàng khác."],
]

PROJECT_OBJECTIVES = [
    ["BG-01", "Phục vụ đa cửa hàng độc lập với phân quyền chặt chẽ", "Cung cấp nền tảng cổng thanh toán dùng chung cho nhiều cửa hàng độc lập (Shop A, Shop B), đảm bảo mỗi giao dịch mua hàng chỉ thuộc một cửa hàng và tách biệt hoàn toàn quyền truy cập dữ liệu giữa các doanh nghiệp."],
    ["BG-02", "Định danh thanh toán chính xác tuyệt đối cho từng lượt mua", "Cấp mã hóa đơn duy nhất kèm một địa chỉ nhận riêng biệt và thời hạn 15 phút cho mỗi lượt thanh toán; tự động cộng dồn nhiều lần chuyển đúng hạn và chỉ công nhận thanh toán khi đạt đủ 40 xác nhận trên mạng chuỗi khối."],
    ["BG-03", "Tự động hóa gom quỹ về ví tổng và cấp phí mạng lưới", "Tự động cấp phí mạng lưới khi cần và gom toàn bộ số tiền hợp lệ từ địa chỉ hóa đơn về Ví tổng cố định của từng cửa hàng, đồng thời ghi nhận minh bạch chi phí phí mạng lưới theo từng cửa hàng."],
    ["BG-04", "Chuẩn hóa quy trình đối soát, gia hạn và hoàn tiền hai nguồn", "Hỗ trợ đầy đủ các kịch bản trả thiếu, trả thừa, trả muộn, gia hạn tối đa 1 lần (+15 phút), hủy đơn và hoàn tiền từ đúng nguồn tiền (hoàn trực tiếp từ Ví hóa đơn hoặc từ Ví hoàn tiền riêng của cửa hàng), đồng thời tách bạch doanh thu bán hàng với nghĩa vụ phải hoàn."],
]

SCOPE_IN_OUT = [
    ["Trong phạm vi (In Scope)", "Hai cửa hàng thương mại điện tử mẫu độc lập (Shop A và Shop B)", "Hỗ trợ đăng nhập khách hàng, đặt đơn với mã tự đặt (VD: SHOP-A-001, SHOP-B-001), chọn thanh toán Stablecoin, xem mục Đơn hàng của tôi, tự động chuyển đơn sang Chờ chuẩn bị hàng và gửi yêu cầu hủy/hoàn tiền."],
    ["Trong phạm vi (In Scope)", "Trải nghiệm thanh toán (Checkout) và theo dõi xác nhận", "Hỗ trợ kết nối ví tiền số để điền sẵn thông tin hoặc quét mã QR, hiển thị thời hạn 15 phút, số tiền đã nhận, số còn thiếu, tiến độ x/40 xác nhận và liên kết trình khám phá chuỗi khối."],
    ["Trong phạm vi (In Scope)", "Giám sát giao dịch, tự động cấp phí và gom quỹ", "Theo dõi giao dịch chuyển token trên mạng Ethereum thử nghiệm, cộng dồn khoản đúng hạn đủ 40 xác nhận, tự động cấp phí ETH từ Ví cấp phí dùng chung và gom token về Ví tổng cố định của từng cửa hàng."],
    ["Trong phạm vi (In Scope)", "Đối soát, gia hạn hóa đơn, hủy đơn và hoàn tiền", "Xử lý trả thiếu, trả thừa, trả muộn; cho phép Chủ shop gia hạn tối đa 1 lần (+15 phút), chấp nhận hoặc từ chối tiền muộn; xác minh tài khoản khách mua hàng khi hoàn tiền, khóa địa chỉ sau khi duyệt và hoàn tiền từ Ví hóa đơn hoặc Ví hoàn riêng."],
    ["Trong phạm vi (In Scope)", "Bảng điều khiển (Dashboard) cho Chủ shop, Nhân viên và Quản trị viên cổng", "Hiển thị tổng tiền đã nhận, đã gom, chờ gom, phí ETH, doanh thu bán hàng tách riêng khỏi nghĩa vụ phải hoàn, danh sách đối soát, duyệt hoàn, quản lý nhân viên và giám sát tác vụ vận hành."],
    ["Ngoài phạm vi (Out of Scope)", "Quy đổi tiền pháp định (Fiat On/Off-Ramp) và Đa chuỗi (Multi-chain)", "Bản demo sử dụng 1 mạng Ethereum thử nghiệm và 1 đồng token ERC-20 thử nghiệm mô phỏng Stablecoin; chưa bao gồm quy đổi trực tiếp ra tiền mặt ngân hàng hoặc cầu nối xuyên chuỗi."],
    ["Ngoài phạm vi (Out of Scope)", "Thay đổi Ví tổng của cửa hàng sau khi khởi tạo", "Ví tổng của mỗi cửa hàng được chốt ngay lúc Quản trị viên thêm cửa hàng và được giữ cố định xuyên suốt phạm vi bản demo."],
]

# Section 2: Stakeholders & Business Access Matrix (PURE BUSINESS)
STAKEHOLDER_PROFILES = [
    ["SH-01", "Quản trị viên cổng (Gateway Administrator)", "Người vận hành toàn bộ cổng thanh toán dùng chung", "Khởi tạo cửa hàng mới (Shop A, Shop B) và tài khoản Chủ shop, cấp thông tin tích hợp, chốt cấu hình Ví tổng cố định, theo dõi toàn hệ thống, giám sát Ví cấp phí dùng chung và xử lý các tác vụ vận hành gặp lỗi."],
    ["SH-02", "Chủ shop (Merchant Owner)", "Chủ sở hữu doanh nghiệp thương mại điện tử tích hợp cổng", "Chỉ xem dữ liệu của cửa hàng mình; tạo và khóa tài khoản nhân viên; theo dõi doanh thu bán hàng, nghĩa vụ phải hoàn và chi phí phí mạng lưới; ra quyết định đối soát (gia hạn hóa đơn tối đa 1 lần, chấp nhận hoặc từ chối tiền muộn); phê duyệt yêu cầu hủy đơn và phê duyệt hoàn tiền."],
    ["SH-03", "Nhân viên shop (Merchant Staff)", "Nhân sự vận hành đơn hàng và chăm sóc khách hàng tại cửa hàng", "Tra cứu hóa đơn của cửa hàng mình, hỗ trợ khách hàng kiểm tra trạng thái thanh toán, thực hiện chuẩn bị hàng và giao hàng cho đơn đã thanh toán, khởi tạo đề nghị hoàn tiền để trình Chủ shop phê duyệt (không có quyền tự duyệt hoàn hay gia hạn)."],
    ["SH-04", "Khách hàng (Customer)", "Người mua sắm trên website cửa hàng (Shop A hoặc Shop B)", "Đăng nhập website cửa hàng, đặt đơn hàng, mở trang thanh toán để chuyển Stablecoin qua ví kết nối hoặc mã QR, theo dõi tiến độ x/40 xác nhận, gửi yêu cầu hủy đơn và dùng tài khoản mua hàng tại shop để xác minh quyền cung cấp/chỉnh sửa địa chỉ ví nhận hoàn tiền."],
    ["SH-05", "Bộ phận Tự động hóa Chuỗi khối (Watcher & Worker)", "Tác nhân tự động giám sát và thực thi giao dịch của cổng", "Theo dõi liên tục các giao dịch chuyển token trên mạng chuỗi khối, đếm đủ 40 xác nhận, tự động cấp phí mạng lưới, gom tiền về Ví tổng, thực thi lệnh hoàn tiền đã duyệt và gửi thông báo kết quả về cho cửa hàng."],
]

BUSINESS_ACCESS_MATRIX = [
    ["1. Tạo cửa hàng mới, cấp tài khoản Chủ shop, cấp thông tin tích hợp & chốt Ví tổng cố định", "Toàn quyền (Thực hiện)", "Không có quyền", "Không có quyền", "Không có quyền", "Không áp dụng"],
    ["2. Giám sát Ví cấp phí dùng chung, tiến độ theo dõi chuỗi khối & xử lý tác vụ hệ thống lỗi", "Toàn quyền (Thực hiện)", "Chỉ xem phí của shop mình", "Không có quyền", "Không có quyền", "Tự động thực thi & cảnh báo"],
    ["3. Tạo mới, xem danh sách và khóa/mở khóa tài khoản Nhân viên cửa hàng", "Không can thiệp nội bộ shop", "Toàn quyền (Trong shop mình)", "Không có quyền", "Không có quyền", "Không áp dụng"],
    ["4. Xem bảng tổng hợp doanh thu bán hàng, nghĩa vụ phải hoàn, tiền đã gom/chờ gom & phí ETH", "Xem tổng hợp vận hành cổng", "Toàn quyền (Trong shop mình)", "Chỉ tra cứu hóa đơn phục vụ khách", "Không có quyền", "Tự động cập nhật số liệu"],
    ["5. Tra cứu hóa đơn, hỗ trợ khách hàng & cập nhật trạng thái chuẩn bị/giao hàng", "Không có quyền", "Toàn quyền (Trong shop mình)", "Thực hiện (Trong shop mình)", "Chỉ xem đơn của chính mình", "Tự động chuyển sang Chờ chuẩn bị hàng"],
    ["6. Khởi tạo đề nghị hoàn tiền cho khách hàng", "Không có quyền", "Thực hiện (Trong shop mình)", "Thực hiện (Tạo đề nghị chờ duyệt)", "Gửi yêu cầu hủy / hoàn", "Tự động tạo khi trả thừa / trùng lượt"],
    ["7. Đối soát hóa đơn: Duyệt gia hạn (+15 phút, tối đa 1 lần), chấp nhận hoặc từ chối tiền muộn", "Không có quyền", "Độc quyền phê duyệt (Shop mình)", "Không có quyền duyệt", "Không có quyền", "Thực thi theo quyết định Chủ shop"],
    ["8. Phê duyệt yêu cầu hủy đơn hàng đã có tiền & Phê duyệt chi hoàn tiền", "Không có quyền", "Độc quyền phê duyệt (Shop mình)", "Không có quyền duyệt", "Không có quyền", "Thực thi hoàn tiền sau khi duyệt"],
    ["9. Đặt hàng, thanh toán Stablecoin, xác minh chủ đơn & nhập/sửa địa chỉ ví nhận hoàn (khi Chờ duyệt)", "Không có quyền", "Không có quyền", "Không có quyền", "Toàn quyền (Trên đơn của mình)", "Cố định địa chỉ sau khi Chủ shop duyệt"],
    ["10. Kích hoạt gửi lại thông báo kết quả thanh toán khi hết 5 lượt tự động", "Thực hiện (Toàn cổng)", "Thực hiện (Trong shop mình)", "Không có quyền", "Không có quyền", "Tự động thử lại tối đa 5 lần"],
]

# Section 3.2: User Stories (US-01 .. US-14)
USER_STORIES = [
    ["US-01", "Khách hàng (Customer)", "đăng nhập vào website cửa hàng, đặt đơn hàng với phương thức thanh toán Stablecoin và mở lại được đúng hóa đơn đang hiệu lực nếu vô tình bấm thanh toán nhiều lần", "tôi có được địa chỉ nhận riêng kèm thời hạn 15 phút rõ ràng và không bị tạo trùng nhiều hóa đơn cho cùng một đơn hàng", "P0 (Bắt buộc)"],
    ["US-02", "Khách hàng (Customer)", "kết nối ví tiền số để hệ thống điền sẵn token, số tiền, địa chỉ nhận hoặc quét mã QR, đồng thời theo dõi trực tiếp số tiền đã nhận, số còn thiếu và tiến độ x/40 xác nhận ngay cả khi đóng trang rồi mở lại", "tôi chuyển đúng số tiền cần trả trên đúng mạng lưới và nắm bắt minh bạch thời điểm đơn hàng được công nhận thanh toán", "P0 (Bắt buộc)"],
    ["US-03", "Khách hàng (Customer)", "chuyển bổ sung phần tiền còn thiếu vào cùng địa chỉ hóa đơn khi còn trong thời hạn (hoặc trong thời gian được gia hạn) để hệ thống cộng dồn các lần chuyển", "tôi hoàn tất được thanh toán cho đơn hàng mà không bị mất khoản tiền đã chuyển ở lần đầu", "P0 (Bắt buộc)"],
    ["US-04", "Khách hàng (Customer)", "tạo được một lượt thanh toán mới với mã hóa đơn và địa chỉ ví mới cho cùng đơn hàng khi hóa đơn cũ đã hết hạn 15 phút mà chưa nhận được khoản tiền nào", "tôi vẫn có thể tiếp tục mua đơn hàng đó một cách an toàn mà không dùng lại hóa đơn đã hết hạn", "P1 (Cao)"],
    ["US-05", "Khách hàng (Customer)", "xác minh quyền chủ đơn bằng tài khoản mua hàng tại website cửa hàng, gửi yêu cầu hủy đơn và cung cấp hoặc chỉnh sửa địa chỉ ví nhận hoàn tiền khi yêu cầu đang ở trạng thái Chờ duyệt", "tôi nhận lại đúng số token được hoàn về ví cá nhân của mình một cách chính xác và an toàn", "P0 (Bắt buộc)"],
    ["US-06", "Nhân viên shop (Merchant Staff)", "tra cứu chi tiết hóa đơn thuộc cửa hàng mình, kiểm tra tiến độ xác nhận để hỗ trợ khách, xử lý chuẩn bị hàng cho đơn Đã thanh toán và lập đề nghị hoàn tiền trình Chủ shop duyệt", "cửa hàng phục vụ khách hàng nhanh chóng trong khi vẫn đảm bảo kiểm soát chặt chẽ thẩm quyền phê duyệt tài chính", "P1 (Cao)"],
    ["US-07", "Chủ shop (Merchant Owner)", "xem bảng tổng hợp tách biệt rõ doanh thu bán hàng với nghĩa vụ phải hoàn, cùng tổng tiền đã nhận, đã gom, chờ gom, chi phí phí ETH và danh sách hóa đơn liên quan chỉ của cửa hàng mình", "khoản tiền khách trả thừa không làm sai lệch doanh thu bán hàng và dữ liệu kinh doanh được bảo mật tuyệt đối trước các cửa hàng khác", "P0 (Bắt buộc)"],
    ["US-08", "Chủ shop (Merchant Owner)", "xử lý các hóa đơn Cần đối soát bằng cách chọn gia hạn thêm 15 phút (tối đa 1 lần cho hóa đơn trả thiếu hết hạn), chấp nhận khoản tiền đến muộn để giao hàng và gom quỹ, hoặc từ chối để tạo yêu cầu hoàn tiền", "mọi khoản tiền chuyển thiếu hoặc chuyển muộn đều được giải quyết minh bạch, không bị thất thoát hay treo vô thời hạn", "P0 (Bắt buộc)"],
    ["US-09", "Chủ shop (Merchant Owner)", "kiểm tra và phê duyệt các yêu cầu hủy đơn đã có tiền và các yêu cầu hoàn tiền (với cơ chế chống phát sinh giao dịch lặp khi bấm duyệt nhiều lần)", "khách hàng nhận lại đúng số tiền được duyệt từ nguồn ví phù hợp và mỗi yêu cầu hoàn chỉ được chi trả duy nhất một lần", "P0 (Bắt buộc)"],
    ["US-10", "Chủ shop (Merchant Owner)", "tạo mới, phân quyền, khóa tài khoản nhân viên thuộc cửa hàng mình và chủ động bấm gửi lại thông báo kết quả thanh toán từ bảng điều khiển khi hết 5 lượt gửi tự động", "tôi kiểm soát hoàn toàn đội ngũ vận hành nội bộ và đồng bộ được trạng thái đơn hàng ngay cả khi website cửa hàng vừa trải qua sự cố gián đoạn", "P1 (Cao)"],
    ["US-11", "Quản trị viên cổng (Gateway Admin)", "khởi tạo cửa hàng mới (Shop A, Shop B) cùng tài khoản Chủ shop, cấp thông tin tích hợp và chốt địa chỉ Ví tổng cố định ngay khi thêm cửa hàng", "cổng thanh toán dễ dàng mở rộng phục vụ nhiều doanh nghiệp độc lập trên cùng một hạ tầng dùng chung", "P0 (Bắt buộc)"],
    ["US-12", "Quản trị viên cổng (Gateway Admin)", "theo dõi số dư Ví cấp phí ETH dùng chung, giám sát tiến độ đọc chuỗi khối và kiểm tra/kích hoạt lại các tác vụ gom tiền, hoàn tiền hoặc thông báo gặp lỗi vận hành", "hệ thống duy trì hoạt động liên tục và kịp thời được bổ sung phí mạng lưới khi Ví cấp phí cạn số dư", "P1 (Cao)"],
    ["US-13", "Bộ phận Tự động hóa (Watcher & Worker)", "theo dõi liên tục sự kiện chuyển token, đọc bù từ tiến độ đã lưu khi mất kết nối, chống ghi nhận trùng sự kiện, công nhận thanh toán khi tổng khoản đúng hạn đủ 40 xác nhận đạt giá trị hóa đơn và tự động gửi thông báo cho cửa hàng", "trạng thái thanh toán và đơn hàng luôn chính xác tuyệt đối ngay cả khi khách đóng trang hoặc mạng kết nối bị chập chờn", "P0 (Bắt buộc)"],
    ["US-14", "Bộ phận Tự động hóa (Watcher & Worker)", "tự động ước tính phí, cấp ETH cho Ví hóa đơn nếu cần, gom toàn bộ token hợp lệ (kể cả phần trả thừa) về Ví tổng của cửa hàng, hoặc trích hoàn tiền từ Ví hóa đơn / Ví hoàn riêng (tự động chờ và kiểm tra lại mỗi 60 giây khi thiếu phí hoặc thiếu token hoàn)", "luồng luân chuyển tiền tệ trên chuỗi khối diễn ra hoàn toàn tự động, an toàn và tự phục hồi sau gián đoạn", "P0 (Bắt buộc)"],
]

