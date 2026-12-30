# HỆ THỐNG CỔNG THANH TOÁN THƯƠNG MẠI ĐIỆN TỬ CHẤP NHẬN STABLECOIN VÀ TỰ ĐỘNG GOM QUỸ (SPG)

- **Mã tài liệu (`Document ID`):** `SRS-SPG-2026-V1.5`
- **Phiên bản (`Version`):** `1.5 (Watcher Fast-Forward, Anti-Double-Pay UX & Unified Swiss Fintech UI)`
- **Ngày ban hành (`Release Date`):** `31/12/2026`
- **Trạng thái (`Status`):** Đã triển khai & Nghiệm thu thực tế trên Ethereum Sepolia (Live E2E Verified)
- **Chuẩn áp dụng (`Standard`):** UniHome 2022 & VeriChain SRS v2.7 Standard (10-Section Specification)

---

## 0. Thông tin tài liệu (`Document Control`)

### 0.1. Lịch sử thay đổi tài liệu (`Revision History`)

| Phiên bản | Ngày | Tác giả | Mô tả thay đổi |
| --- | --- | --- | --- |
| 1.0 | 26/11/2026 | Nhóm Phân tích Nghiệp vụ & Kiến trúc Hệ thống (SPG Team) | Ban hành phiên bản SRS hoàn chỉnh chuẩn 10 mục (0 → 9) từ tài liệu chốt nghiệp vụ và đề xuất kiến trúc ngày 26/11/2026. |
| 1.1 | 03/12/2026 | Nhóm Kỹ thuật & Thiết kế UI/UX SPG | Cập nhật đồng bộ sau triển khai thực tế: chốt OQ-01/03/04/09 (6 decimals, công thức H-B+1, Signed Return Token, RBF Speed-Up +20% sau 180s), bổ sung 7 tính năng Nhóm 2 & 3 (Threshold Sweep, Gas Alert & RBF, Đối soát On-chain/CSV, Secret Rotation, Webhook Sandbox, Idempotency-Key, Audit Trail & Observability), và nâng cấp UI/UX Fintech đầy đủ (ảnh studio thật, đăng nhập khách hàng, kết nối ví xem trước trên Shop A/B, 7 thẻ KPI UI-04, Admin Console trực quan). |
| 1.2 | 03/12/2026 | Nhóm Kỹ thuật & Kiểm thử Blockchain SPG | Triển khai hợp đồng ERC-20 tUSDP (Test USD Payment, 6 decimals) lên Ethereum Sepolia (0x36236d0Fd0466386BfeCD7E6093aed16985F9c4f), mint sẵn 10,000 tUSDP cho Khách hàng Shop A và 2,000 tUSDP cho mỗi Ví hoàn tiền Shop A/B; bổ sung ước lượng gas động (estimateGas +25%, sàn phí >= 1.5 gwei) xử lý yêu cầu ~204,600 gas cho địa chỉ mới trên Sepolia, tăng BullMQ lockDuration 180s + jobId chống lặp, sửa luồng ngắt kết nối/chọn lại tài khoản MetaMask (EIP-2255), và ghi nhận bằng chứng kiểm thử E2E thực tế trên Sepolia (TC-15..TC-17). |
| 1.3 | 04/12/2026 | Nhóm Kỹ thuật & Vận hành SPG | Tích hợp Embedded Checkout (UI-01 & UI-02) trực tiếp vào Shop A/B; đồng bộ dẫn xuất HD BIP44 (0 / 10-11 / 100+); gia cố bảo mật & đồng thời (scrypt salted hash, rawBody HMAC, tenant Idempotency-Key, pg_advisory_xact_lock, cô lập MASTER_MNEMONIC trong signer); Watcher 2.5s (10-block) + SSE 2s; bổ sung 18/18 test và bộ script 1-click. |
| 1.4 | 05/12/2026 | Nhóm Kỹ thuật & Thiết kế UI/UX SPG | Gỡ bỏ trang /checkout/[invoiceCode] trùng lặp trên gateway-web; gỡ thanh cảnh báo Testnet và nhãn chú thích nội bộ khỏi giao diện; chuẩn hóa 100% UI sang tiếng Anh; thêm Left Sidebar cố định & mở rộng 10 sản phẩm/shop; nâng cấp Fintech background trên gateway-web và rút gọn Total ETH Network Fees còn 5 chữ số thập phân; bổ sung nút thao tác mới và API-21..API-23. |
| 1.5 | 31/12/2026 | Nhóm Kỹ thuật & Thiết kế UI/UX SPG | Bổ sung Smart Checkpoint Fast-Forward (`lag > 500 blocks`) & chỉ expire hóa đơn khi watcher bắt kịp head; bổ sung `API-24` (`POST /api/v1/admin/watcher/resync`) và nút Fast-Sync trên Admin Console; khắc phục hoàn tiền thừa cho nhiều giao dịch xác nhận nối tiếp sau `PAID`; bổ sung khóa chống thanh toán đúp (`pendingTxHash`), nhãn `Remaining to Send` & nút hủy đơn theo ngữ cảnh trên Embedded Checkout; đồng bộ hóa giao diện Minimalism & Swiss Fintech (`IBM Plex Sans`, `#0B1120` + `#0F766E`, 7 KPI cân đối 4+3) trên toàn bộ `gateway-web`. |


### 0.2. Danh mục Thuật ngữ & Từ viết tắt đầy đủ (`Glossary & Abbreviations`)

| Thuật ngữ đầy đủ (Full Term) | Viết tắt | Định nghĩa & Ngữ cảnh áp dụng |
| --- | --- | --- |
| Software Requirements Specification (Đặc tả yêu cầu phần mềm - SRS) | SRS | Tài liệu đặc tả toàn diện các yêu cầu nghiệp vụ, chức năng, phi chức năng, giao diện và thiết kế kỹ thuật của hệ thống. |
| Functional Requirement (Yêu cầu chức năng - FR) | FR | Đặc tả hành vi, chức năng xử lý dữ liệu và phản hồi của hệ thống trước các tác nhân. |
| Non-Functional Requirement (Yêu cầu phi chức năng - NFR) | NFR | Các chỉ tiêu định lượng về hiệu năng, độ tin cậy, bảo mật, khả năng phục hồi và tính nhất quán của hệ thống. |
| Business Rule (Quy tắc nghiệp vụ - BR) | BR | Các ràng buộc, điều kiện và chính sách nghiệp vụ bắt buộc áp dụng xuyên suốt các luồng xử lý. |
| Use Case (Ca sử dụng - UC) | UC | Kịch bản tương tác chuẩn hóa giữa tác nhân (Actor) và hệ thống bắt đầu từ một kích hoạt vật lý trên giao diện hoặc sự kiện hệ thống. |
| User Story (Câu chuyện người dùng - US) | US | Mô tả nhu cầu nghiệp vụ từ góc nhìn của từng vai trò theo cấu trúc As a <Role>, I want <Goal>, so that <Business Value>. |
| Acceptance Criteria (Tiêu chí nghiệm thu - AC) | AC | Tiêu chí kiểm chứng kết quả nghiệm thu ánh xạ trực tiếp 1-1 với từng User Story theo cấu trúc Given — When — Then. |
| Requirements Traceability Matrix (Ma trận truy vết yêu cầu - RTM) | RTM | Bảng đối chiếu truy vết hai chiều từ User Story / Acceptance Criteria tới Use Case, Business Rule, Thực thể DB, API và Kịch bản kiểm thử. |
| Open Question (Câu hỏi mở - OQ) | OQ | Các chi tiết thiết kế hoặc tham số cấu hình cần được chốt thêm trước hoặc trong giai đoạn triển khai. |
| Change Request (Yêu cầu thay đổi - CR) | CR | Đề xuất thay đổi hoặc mở rộng kiến trúc/nghiệp vụ để kiểm soát rủi ro tranh chấp dữ liệu và nguồn tiền. |
| Functional Decomposition Diagram (Sơ đồ phân rã chức năng - FDD) | FDD | Sơ đồ cây phân rã toàn bộ hệ thống thành các phân hệ và nhóm chức năng chi tiết. |
| Business Process Model and Notation (Mô hình quy trình nghiệp vụ - BPMN) | BPMN | Chuẩn ký hiệu mô hình hóa quy trình nghiệp vụ theo các làn bơi (Swimlane) của các bên tham gia. |
| Entity Relationship Diagram (Sơ đồ thực thể liên kết - ERD) | ERD | Sơ đồ biểu diễn cấu trúc dữ liệu, các bảng thực thể và mối quan hệ khóa chính - khóa ngoại. |
| Role-Based Access Control (Kiểm soát truy cập dựa trên vai trò - RBAC) | RBAC | Cơ chế phân quyền và cô lập dữ liệu theo vai trò người dùng và mã cửa hàng (Multi-tenant Isolation). |
| Hierarchical Deterministic Wallet (Ví tiền số phân cấp tất định - HD Wallet BIP44) | HD BIP44 | Chuẩn dẫn xuất cây địa chỉ ví nhận riêng biệt cho từng lượt thanh toán từ khóa công khai mở rộng mà không lộ khóa bí mật. |
| Ethereum Request for Comments 20 (Chuẩn hợp đồng thông minh Token - ERC-20) | ERC-20 | Chuẩn token trên mạng Ethereum phát sự kiện Transfer(from, to, value) khi chuyển khoản. |
| Ví hóa đơn (Invoice Deposit Wallet) | Ví HĐ | Địa chỉ ví riêng được dẫn xuất cho từng lượt thanh toán để nhận tiền của khách, gom về ví tổng hoặc hoàn trực tiếp. |
| Ví tổng doanh nghiệp (Merchant Treasury Wallet) | Ví tổng | Địa chỉ ví cố định của từng cửa hàng (được chốt khi tạo shop trong bản demo) dùng để nhận tiền gom tự động. |
| Ví hoàn tiền riêng (Merchant Refund Wallet) | Ví hoàn | Ví riêng của từng cửa hàng dùng để chi trả hoàn tiền cho các khoản tiền đã được gom về Ví tổng (như hoàn phần dư trả thừa). |
| Ví cấp phí mạng lưới (Gas Station Wallet) | Ví cấp phí | Ví ETH dùng chung của cổng thanh toán trong bản demo để cấp phí mạng lưới cho Ví hóa đơn và hạch toán chi phí theo từng shop. |


---
## 1. Tổng quan dự án (`Business Overview` — Thuần nghiệp vụ)

### 1.1. Bối cảnh & Vấn đề nghiệp vụ (`Business Problems`)

| Mã vấn đề | Tên vấn đề nghiệp vụ | Mô tả thực trạng & Hệ quả |
| --- | --- | --- |
| BP-01 | Rủi ro nhầm lẫn khi dùng chung một địa chỉ ví nhận tiền | Khi cửa hàng thương mại điện tử chỉ công bố một địa chỉ ví cố định cho mọi khách hàng, nhiều đơn hàng trùng giá trị chuyển tiền cùng lúc sẽ không thể phân biệt tự động ai đã trả cho đơn hàng nào. |
| BP-02 | Xử lý thủ công các tình huống chuyển tiền bất thường | Trong thanh toán tiền số, khách hàng có thể chuyển thiếu (chia nhiều lần chuyển), chuyển thừa so với giá trị đơn, hoặc chuyển tiền muộn sau khi hóa đơn hết hạn, gây sai lệch doanh thu bán hàng và tranh chấp hoàn tiền. |
| BP-03 | Tắc nghẽn vận hành khi gom tiền lẻ từ hàng trăm địa chỉ hóa đơn | Mỗi lượt thanh toán có địa chỉ nhận riêng chỉ chứa token ổn định (Stablecoin) mà không có sẵn phí mạng lưới để chuyển tiếp về quỹ tập trung của doanh nghiệp hoặc hoàn trả cho khách. |
| BP-04 | Yêu cầu cô lập dữ liệu và tài chính giữa nhiều doanh nghiệp | Khi một cổng thanh toán phục vụ nhiều cửa hàng độc lập (như Shop A và Shop B), mỗi cửa hàng cần quản lý mã đơn riêng, nhân sự riêng, ví tổng riêng và tuyệt đối không được nhìn thấy hay can thiệp vào dữ liệu của cửa hàng khác. |


### 1.2. Mục tiêu dự án (`Project Objectives`)

| Mã mục tiêu | Mục tiêu nghiệp vụ cốt lõi | Giá trị nghiệp vụ mang lại |
| --- | --- | --- |
| BG-01 | Phục vụ đa cửa hàng độc lập với phân quyền chặt chẽ | Cung cấp nền tảng cổng thanh toán dùng chung cho nhiều cửa hàng độc lập (Shop A, Shop B), đảm bảo mỗi giao dịch mua hàng chỉ thuộc một cửa hàng và tách biệt hoàn toàn quyền truy cập dữ liệu giữa các doanh nghiệp. |
| BG-02 | Định danh thanh toán chính xác tuyệt đối cho từng lượt mua | Cấp mã hóa đơn duy nhất kèm một địa chỉ nhận riêng biệt và thời hạn 15 phút cho mỗi lượt thanh toán; tự động cộng dồn nhiều lần chuyển đúng hạn và chỉ công nhận thanh toán khi đạt đủ 40 xác nhận trên mạng chuỗi khối. |
| BG-03 | Tự động hóa gom quỹ về ví tổng và cấp phí mạng lưới | Tự động cấp phí mạng lưới khi cần và gom toàn bộ số tiền hợp lệ từ địa chỉ hóa đơn về Ví tổng cố định của từng cửa hàng, đồng thời ghi nhận minh bạch chi phí phí mạng lưới theo từng cửa hàng. |
| BG-04 | Chuẩn hóa quy trình đối soát, gia hạn và hoàn tiền hai nguồn | Hỗ trợ đầy đủ các kịch bản trả thiếu, trả thừa, trả muộn, gia hạn tối đa 1 lần (+15 phút), hủy đơn và hoàn tiền từ đúng nguồn tiền (hoàn trực tiếp từ Ví hóa đơn hoặc từ Ví hoàn tiền riêng của cửa hàng), đồng thời tách bạch doanh thu bán hàng với nghĩa vụ phải hoàn. |


### 1.3. Phạm vi nghiệp vụ & Lộ trình phân kỳ (`In Scope` vs `Out of Scope`)

| Phân loại | Hạng mục nghiệp vụ | Chi tiết phạm vi đã thống nhất |
| --- | --- | --- |
| Trong phạm vi (In Scope) | Hai cửa hàng thương mại điện tử mẫu độc lập (Shop A và Shop B) | Hỗ trợ đăng nhập khách hàng, đặt đơn với mã tự đặt (VD: SHOP-A-001, SHOP-B-001), chọn thanh toán Stablecoin, xem mục Đơn hàng của tôi, tự động chuyển đơn sang Chờ chuẩn bị hàng và gửi yêu cầu hủy/hoàn tiền. |
| Trong phạm vi (In Scope) | Trải nghiệm thanh toán (Checkout) và theo dõi xác nhận | Hỗ trợ kết nối ví tiền số để điền sẵn thông tin hoặc quét mã QR, hiển thị thời hạn 15 phút, số tiền đã nhận, số còn thiếu, tiến độ x/40 xác nhận và liên kết trình khám phá chuỗi khối. |
| Trong phạm vi (In Scope) | Giám sát giao dịch, tự động cấp phí và gom quỹ | Theo dõi giao dịch chuyển token trên mạng Ethereum thử nghiệm, cộng dồn khoản đúng hạn đủ 40 xác nhận, tự động cấp phí ETH từ Ví cấp phí dùng chung và gom token về Ví tổng cố định của từng cửa hàng. |
| Trong phạm vi (In Scope) | Đối soát, gia hạn hóa đơn, hủy đơn và hoàn tiền | Xử lý trả thiếu, trả thừa, trả muộn; cho phép Chủ shop gia hạn tối đa 1 lần (+15 phút), chấp nhận hoặc từ chối tiền muộn; xác minh tài khoản khách mua hàng khi hoàn tiền, khóa địa chỉ sau khi duyệt và hoàn tiền từ Ví hóa đơn hoặc Ví hoàn riêng. |
| Trong phạm vi (In Scope) | Bảng điều khiển (Dashboard) cho Chủ shop, Nhân viên và Quản trị viên cổng | Hiển thị tổng tiền đã nhận, đã gom, chờ gom, phí ETH, doanh thu bán hàng tách riêng khỏi nghĩa vụ phải hoàn, danh sách đối soát, duyệt hoàn, quản lý nhân viên và giám sát tác vụ vận hành. |
| Ngoài phạm vi (Out of Scope) | Quy đổi tiền pháp định (Fiat On/Off-Ramp) và Đa chuỗi (Multi-chain) | Bản demo sử dụng 1 mạng Ethereum thử nghiệm và 1 đồng token ERC-20 thử nghiệm mô phỏng Stablecoin; chưa bao gồm quy đổi trực tiếp ra tiền mặt ngân hàng hoặc cầu nối xuyên chuỗi. |
| Ngoài phạm vi (Out of Scope) | Thay đổi Ví tổng của cửa hàng sau khi khởi tạo | Ví tổng của mỗi cửa hàng được chốt ngay lúc Quản trị viên thêm cửa hàng và được giữ cố định xuyên suốt phạm vi bản demo. |


### 1.4. Sơ đồ Tổng quan Hệ thống (`Product Overview Diagram`)

![Hình 1.4 — Sơ đồ Tổng quan Hệ thống SPG](docs/assets/diagrams/overview_01_product.png)


---
## 2. Các bên liên quan & Phân quyền nghiệp vụ (`Stakeholders & Business Access`)

### 2.1. Hồ sơ các bên tham gia (`Stakeholder Profiles`)

| Mã vai trò | Vai trò nghiệp vụ | Mô tả vị trí | Quyền hạn và Trách nhiệm đã chốt |
| --- | --- | --- | --- |
| SH-01 | Quản trị viên cổng (Gateway Administrator) | Người vận hành toàn bộ cổng thanh toán dùng chung | Khởi tạo cửa hàng mới (Shop A, Shop B) và tài khoản Chủ shop, cấp thông tin tích hợp, chốt cấu hình Ví tổng cố định, theo dõi toàn hệ thống, giám sát Ví cấp phí dùng chung và xử lý các tác vụ vận hành gặp lỗi. |
| SH-02 | Chủ shop (Merchant Owner) | Chủ sở hữu doanh nghiệp thương mại điện tử tích hợp cổng | Chỉ xem dữ liệu của cửa hàng mình; tạo và khóa tài khoản nhân viên; theo dõi doanh thu bán hàng, nghĩa vụ phải hoàn và chi phí phí mạng lưới; ra quyết định đối soát (gia hạn hóa đơn tối đa 1 lần, chấp nhận hoặc từ chối tiền muộn); phê duyệt yêu cầu hủy đơn và phê duyệt hoàn tiền. |
| SH-03 | Nhân viên shop (Merchant Staff) | Nhân sự vận hành đơn hàng và chăm sóc khách hàng tại cửa hàng | Tra cứu hóa đơn của cửa hàng mình, hỗ trợ khách hàng kiểm tra trạng thái thanh toán, thực hiện chuẩn bị hàng và giao hàng cho đơn đã thanh toán, khởi tạo đề nghị hoàn tiền để trình Chủ shop phê duyệt (không có quyền tự duyệt hoàn hay gia hạn). |
| SH-04 | Khách hàng (Customer) | Người mua sắm trên website cửa hàng (Shop A hoặc Shop B) | Đăng nhập website cửa hàng, đặt đơn hàng, mở trang thanh toán để chuyển Stablecoin qua ví kết nối hoặc mã QR, theo dõi tiến độ x/40 xác nhận, gửi yêu cầu hủy đơn và dùng tài khoản mua hàng tại shop để xác minh quyền cung cấp/chỉnh sửa địa chỉ ví nhận hoàn tiền. |
| SH-05 | Bộ phận Tự động hóa Chuỗi khối (Watcher & Worker) | Tác nhân tự động giám sát và thực thi giao dịch của cổng | Theo dõi liên tục các giao dịch chuyển token trên mạng chuỗi khối, đếm đủ 40 xác nhận, tự động cấp phí mạng lưới, gom tiền về Ví tổng, thực thi lệnh hoàn tiền đã duyệt và gửi thông báo kết quả về cho cửa hàng. |


### 2.2. Ma trận phân quyền nghiệp vụ (`Business Access Matrix`)

| Nghiệp vụ / Hoạt động | Quản trị viên cổng | Chủ shop | Nhân viên shop | Khách hàng | Watcher & Worker |
| --- | --- | --- | --- | --- | --- |
| 1. Tạo cửa hàng mới, cấp tài khoản Chủ shop, cấp thông tin tích hợp & chốt Ví tổng cố định | Toàn quyền (Thực hiện) | Không có quyền | Không có quyền | Không có quyền | Không áp dụng |
| 2. Giám sát Ví cấp phí dùng chung, tiến độ theo dõi chuỗi khối & xử lý tác vụ hệ thống lỗi | Toàn quyền (Thực hiện) | Chỉ xem phí của shop mình | Không có quyền | Không có quyền | Tự động thực thi & cảnh báo |
| 3. Tạo mới, xem danh sách và khóa/mở khóa tài khoản Nhân viên cửa hàng | Không can thiệp nội bộ shop | Toàn quyền (Trong shop mình) | Không có quyền | Không có quyền | Không áp dụng |
| 4. Xem bảng tổng hợp doanh thu bán hàng, nghĩa vụ phải hoàn, tiền đã gom/chờ gom & phí ETH | Xem tổng hợp vận hành cổng | Toàn quyền (Trong shop mình) | Chỉ tra cứu hóa đơn phục vụ khách | Không có quyền | Tự động cập nhật số liệu |
| 5. Tra cứu hóa đơn, hỗ trợ khách hàng & cập nhật trạng thái chuẩn bị/giao hàng | Không có quyền | Toàn quyền (Trong shop mình) | Thực hiện (Trong shop mình) | Chỉ xem đơn của chính mình | Tự động chuyển sang Chờ chuẩn bị hàng |
| 6. Khởi tạo đề nghị hoàn tiền cho khách hàng | Không có quyền | Thực hiện (Trong shop mình) | Thực hiện (Tạo đề nghị chờ duyệt) | Gửi yêu cầu hủy / hoàn | Tự động tạo khi trả thừa / trùng lượt |
| 7. Đối soát hóa đơn: Duyệt gia hạn (+15 phút, tối đa 1 lần), chấp nhận hoặc từ chối tiền muộn | Không có quyền | Độc quyền phê duyệt (Shop mình) | Không có quyền duyệt | Không có quyền | Thực thi theo quyết định Chủ shop |
| 8. Phê duyệt yêu cầu hủy đơn hàng đã có tiền & Phê duyệt chi hoàn tiền | Không có quyền | Độc quyền phê duyệt (Shop mình) | Không có quyền duyệt | Không có quyền | Thực thi hoàn tiền sau khi duyệt |
| 9. Đặt hàng, thanh toán Stablecoin, xác minh chủ đơn & nhập/sửa địa chỉ ví nhận hoàn (khi Chờ duyệt) | Không có quyền | Không có quyền | Không có quyền | Toàn quyền (Trên đơn của mình) | Cố định địa chỉ sau khi Chủ shop duyệt |
| 10. Kích hoạt gửi lại thông báo kết quả thanh toán khi hết 5 lượt tự động | Thực hiện (Toàn cổng) | Thực hiện (Trong shop mình) | Không có quyền | Không có quyền | Tự động thử lại tối đa 5 lần |


---
## 3. Quy trình nghiệp vụ & Câu chuyện người dùng (`Business Processes & User Stories`)

### 3.1. Mô hình Quy trình nghiệp vụ chuẩn BPMN 2.0 (4 làn thuần nghiệp vụ)

![Hình 3.1a — BPMN Luồng Thanh toán chính, Đối soát và Gom quỹ](docs/assets/diagrams/bpmn_01_main_payment.png)

![Hình 3.1b — BPMN Luồng Hủy đơn hàng và Hoàn tiền hai nguồn](docs/assets/diagrams/bpmn_02_cancel_refund.png)


### 3.2. Danh sách Câu chuyện người dùng (`User Stories — US-01..US-14`)

| Mã US | Vai trò | Câu chuyện người dùng (As a... I want... so that...) | Ưu tiên |
| --- | --- | --- | --- |
| US-01 | Khách hàng (Customer) | As a **Khách hàng (Customer)**, I want to **đăng nhập vào website cửa hàng, đặt đơn hàng với phương thức thanh toán Stablecoin và mở lại được đúng hóa đơn đang hiệu lực nếu vô tình bấm thanh toán nhiều lần**, so that **tôi có được địa chỉ nhận riêng kèm thời hạn 15 phút rõ ràng và không bị tạo trùng nhiều hóa đơn cho cùng một đơn hàng**. | P0 (Bắt buộc) |
| US-02 | Khách hàng (Customer) | As a **Khách hàng (Customer)**, I want to **kết nối ví tiền số để hệ thống điền sẵn token, số tiền, địa chỉ nhận hoặc quét mã QR, đồng thời theo dõi trực tiếp số tiền đã nhận, số còn thiếu và tiến độ x/40 xác nhận ngay cả khi đóng trang rồi mở lại**, so that **tôi chuyển đúng số tiền cần trả trên đúng mạng lưới và nắm bắt minh bạch thời điểm đơn hàng được công nhận thanh toán**. | P0 (Bắt buộc) |
| US-03 | Khách hàng (Customer) | As a **Khách hàng (Customer)**, I want to **chuyển bổ sung phần tiền còn thiếu vào cùng địa chỉ hóa đơn khi còn trong thời hạn (hoặc trong thời gian được gia hạn) để hệ thống cộng dồn các lần chuyển**, so that **tôi hoàn tất được thanh toán cho đơn hàng mà không bị mất khoản tiền đã chuyển ở lần đầu**. | P0 (Bắt buộc) |
| US-04 | Khách hàng (Customer) | As a **Khách hàng (Customer)**, I want to **tạo được một lượt thanh toán mới với mã hóa đơn và địa chỉ ví mới cho cùng đơn hàng khi hóa đơn cũ đã hết hạn 15 phút mà chưa nhận được khoản tiền nào**, so that **tôi vẫn có thể tiếp tục mua đơn hàng đó một cách an toàn mà không dùng lại hóa đơn đã hết hạn**. | P1 (Cao) |
| US-05 | Khách hàng (Customer) | As a **Khách hàng (Customer)**, I want to **xác minh quyền chủ đơn bằng tài khoản mua hàng tại website cửa hàng, gửi yêu cầu hủy đơn và cung cấp hoặc chỉnh sửa địa chỉ ví nhận hoàn tiền khi yêu cầu đang ở trạng thái Chờ duyệt**, so that **tôi nhận lại đúng số token được hoàn về ví cá nhân của mình một cách chính xác và an toàn**. | P0 (Bắt buộc) |
| US-06 | Nhân viên shop (Merchant Staff) | As a **Nhân viên shop (Merchant Staff)**, I want to **tra cứu chi tiết hóa đơn thuộc cửa hàng mình, kiểm tra tiến độ xác nhận để hỗ trợ khách, xử lý chuẩn bị hàng cho đơn Đã thanh toán và lập đề nghị hoàn tiền trình Chủ shop duyệt**, so that **cửa hàng phục vụ khách hàng nhanh chóng trong khi vẫn đảm bảo kiểm soát chặt chẽ thẩm quyền phê duyệt tài chính**. | P1 (Cao) |
| US-07 | Chủ shop (Merchant Owner) | As a **Chủ shop (Merchant Owner)**, I want to **xem bảng tổng hợp tách biệt rõ doanh thu bán hàng với nghĩa vụ phải hoàn, cùng tổng tiền đã nhận, đã gom, chờ gom, chi phí phí ETH và danh sách hóa đơn liên quan chỉ của cửa hàng mình**, so that **khoản tiền khách trả thừa không làm sai lệch doanh thu bán hàng và dữ liệu kinh doanh được bảo mật tuyệt đối trước các cửa hàng khác**. | P0 (Bắt buộc) |
| US-08 | Chủ shop (Merchant Owner) | As a **Chủ shop (Merchant Owner)**, I want to **xử lý các hóa đơn Cần đối soát bằng cách chọn gia hạn thêm 15 phút (tối đa 1 lần cho hóa đơn trả thiếu hết hạn), chấp nhận khoản tiền đến muộn để giao hàng và gom quỹ, hoặc từ chối để tạo yêu cầu hoàn tiền**, so that **mọi khoản tiền chuyển thiếu hoặc chuyển muộn đều được giải quyết minh bạch, không bị thất thoát hay treo vô thời hạn**. | P0 (Bắt buộc) |
| US-09 | Chủ shop (Merchant Owner) | As a **Chủ shop (Merchant Owner)**, I want to **kiểm tra và phê duyệt các yêu cầu hủy đơn đã có tiền và các yêu cầu hoàn tiền (với cơ chế chống phát sinh giao dịch lặp khi bấm duyệt nhiều lần)**, so that **khách hàng nhận lại đúng số tiền được duyệt từ nguồn ví phù hợp và mỗi yêu cầu hoàn chỉ được chi trả duy nhất một lần**. | P0 (Bắt buộc) |
| US-10 | Chủ shop (Merchant Owner) | As a **Chủ shop (Merchant Owner)**, I want to **tạo mới, phân quyền, khóa tài khoản nhân viên thuộc cửa hàng mình và chủ động bấm gửi lại thông báo kết quả thanh toán từ bảng điều khiển khi hết 5 lượt gửi tự động**, so that **tôi kiểm soát hoàn toàn đội ngũ vận hành nội bộ và đồng bộ được trạng thái đơn hàng ngay cả khi website cửa hàng vừa trải qua sự cố gián đoạn**. | P1 (Cao) |
| US-11 | Quản trị viên cổng (Gateway Admin) | As a **Quản trị viên cổng (Gateway Admin)**, I want to **khởi tạo cửa hàng mới (Shop A, Shop B) cùng tài khoản Chủ shop, cấp thông tin tích hợp và chốt địa chỉ Ví tổng cố định ngay khi thêm cửa hàng**, so that **cổng thanh toán dễ dàng mở rộng phục vụ nhiều doanh nghiệp độc lập trên cùng một hạ tầng dùng chung**. | P0 (Bắt buộc) |
| US-12 | Quản trị viên cổng (Gateway Admin) | As a **Quản trị viên cổng (Gateway Admin)**, I want to **theo dõi số dư Ví cấp phí ETH dùng chung, giám sát tiến độ đọc chuỗi khối và kiểm tra/kích hoạt lại các tác vụ gom tiền, hoàn tiền hoặc thông báo gặp lỗi vận hành**, so that **hệ thống duy trì hoạt động liên tục và kịp thời được bổ sung phí mạng lưới khi Ví cấp phí cạn số dư**. | P1 (Cao) |
| US-13 | Bộ phận Tự động hóa (Watcher & Worker) | As a **Bộ phận Tự động hóa (Watcher & Worker)**, I want to **theo dõi liên tục sự kiện chuyển token, đọc bù từ tiến độ đã lưu khi mất kết nối, chống ghi nhận trùng sự kiện, công nhận thanh toán khi tổng khoản đúng hạn đủ 40 xác nhận đạt giá trị hóa đơn và tự động gửi thông báo cho cửa hàng**, so that **trạng thái thanh toán và đơn hàng luôn chính xác tuyệt đối ngay cả khi khách đóng trang hoặc mạng kết nối bị chập chờn**. | P0 (Bắt buộc) |
| US-14 | Bộ phận Tự động hóa (Watcher & Worker) | As a **Bộ phận Tự động hóa (Watcher & Worker)**, I want to **tự động ước tính phí, cấp ETH cho Ví hóa đơn nếu cần, gom toàn bộ token hợp lệ (kể cả phần trả thừa) về Ví tổng của cửa hàng, hoặc trích hoàn tiền từ Ví hóa đơn / Ví hoàn riêng (tự động chờ và kiểm tra lại mỗi 60 giây khi thiếu phí hoặc thiếu token hoàn)**, so that **luồng luân chuyển tiền tệ trên chuỗi khối diễn ra hoàn toàn tự động, an toàn và tự phục hồi sau gián đoạn**. | P0 (Bắt buộc) |


---
## 4. Yêu cầu chức năng & Đặc tả Ca sử dụng (`Functional Requirements & Use Cases`)

### 4.0. Sơ đồ Phân rã Chức năng Hệ thống (`Functional Decomposition Diagram — FDD`)

![Hình 4.0 — Sơ đồ Phân rã Chức năng FDD](docs/assets/diagrams/fdd_system_decomposition.png)


### 4.1. Sơ đồ Ca sử dụng Tổng thể (`PlantUML Use Case Diagram`)

![Hình 4.1 — Sơ đồ Ca sử dụng Tổng thể](docs/assets/diagrams/uc_01_master_usecase.png)


### 4.2. Danh mục Ca sử dụng (`Use Case List`)

| Mã UC | Tên Ca sử dụng | Tác nhân chính | Tác nhân phụ | Ưu tiên | Tóm tắt mục tiêu |
| --- | --- | --- | --- | --- | --- |
| UC-01 | Đặt đơn hàng & Khởi tạo lượt thanh toán Stablecoin | Khách hàng | Website Shop, Payment API | P0 (Cao) | Đặt đơn tại Shop, chọn thanh toán Stablecoin, cấp hóa đơn kèm địa chỉ ví HD BIP44 riêng (hạn 15 phút) hoặc mở lại hóa đơn đang hiệu lực khi bấm lặp. |
| UC-02 | Thực hiện thanh toán qua Ví Web3 hoặc Mã QR & Theo dõi tiến độ | Khách hàng | Ví Web3, Watcher, Payment API | P0 (Cao) | Kết nối ví điền sẵn thông tin hoặc quét QR để chuyển token, xem tiến độ x/40 xác nhận, cộng dồn nhiều lần chuyển trong hạn. |
| UC-03 | Yêu cầu hủy đơn hàng & Cung cấp địa chỉ ví nhận hoàn tiền | Khách hàng | Website Shop, Payment API | P0 (Cao) | Hủy ngay nếu chưa chuyển tiền, hoặc gửi yêu cầu hủy chờ duyệt khi đã có tiền; xác minh bằng tài khoản mua hàng tại Shop và nhập/sửa địa chỉ ví nhận hoàn khi Chờ duyệt. |
| UC-04 | Tra cứu hóa đơn, Chuẩn bị hàng & Lập đề nghị hoàn tiền | Nhân viên Shop / Chủ Shop | Merchant Dashboard, Payment API | P1 (Trung bình) | Tra cứu hóa đơn của shop mình, cập nhật chuẩn bị/giao hàng cho đơn Đã thanh toán và tạo đề nghị hoàn tiền trình Chủ shop phê duyệt. |
| UC-05 | Đối soát hóa đơn bất thường (Gia hạn / Chấp nhận / Từ chối) | Chủ Shop | Merchant Dashboard, Payment API | P0 (Cao) | Xử lý hóa đơn trả thiếu hết hạn hoặc tiền đến muộn: duyệt gia hạn thêm 15 phút (tối đa 1 lần), chấp nhận tiền muộn để giao hàng & gom quỹ, hoặc từ chối để hoàn trả. |
| UC-06 | Phê duyệt hủy đơn & Phê duyệt yêu cầu hoàn tiền | Chủ Shop | Merchant Dashboard, Transaction Worker | P0 (Cao) | Duyệt yêu cầu hủy/hoàn tiền với cơ chế chống bấm duyệt lặp, cố định địa chỉ ví khách nhận, tạm giữ tác vụ gom và kích hoạt hoàn tiền từ nguồn phù hợp. |
| UC-07 | Quản lý nhân viên, Xem báo cáo doanh thu - nghĩa vụ hoàn & Gửi lại Webhook | Chủ Shop | Merchant Dashboard, Webhook Worker | P1 (Trung bình) | Tạo/khóa tài khoản nhân viên, xem thống kê doanh thu tách riêng nghĩa vụ phải hoàn, chi phí phí ETH và kích hoạt gửi lại thông báo Webhook khi hết 5 lượt tự động. |
| UC-08 | Khởi tạo Cửa hàng, Cấu hình Ví tổng & Giám sát Ví cấp phí / Tác vụ lỗi | Quản trị viên Cổng | Admin Dashboard, Payment API | P0 (Cao) | Tạo cửa hàng mới (Shop A, Shop B) và tài khoản Chủ shop, cấp khóa tích hợp, chốt Ví tổng cố định, theo dõi Ví cấp phí ETH dùng chung và xử lý tác vụ lỗi. |
| UC-09 | Giám sát sự kiện ERC-20 Transfer, Cộng dồn & Công nhận đủ 40 xác nhận | Blockchain Watcher | Ethereum RPC, Payment DB, Webhook Worker | P0 (Cao) | Đọc sự kiện Transfer, đọc bù từ tiến độ đã lưu, chống ghi trùng sự kiện, xét hạn 15 phút theo thời điểm vào block, cộng dồn khoản đủ 40 xác nhận và công nhận Đã thanh toán. |
| UC-10 | Cấp phí ETH (Gas Top-up) & Tự động gom Token về Ví tổng | Transaction Worker | Signing Service, Ethereum RPC, Ví cấp phí | P0 (Cao) | Ước tính phí Gas, cấp ETH cho Ví hóa đơn từ Ví cấp phí chung (thử lại mỗi 60s nếu thiếu), chuyển toàn bộ token hợp lệ (kể cả phần trả thừa) về Ví tổng của shop. |
| UC-11 | Thực thi giao dịch Hoàn tiền tự động hai nguồn trên Chuỗi khối | Transaction Worker | Signing Service, Ethereum RPC, Ví hoàn riêng | P0 (Cao) | Chọn nguồn hoàn theo vị trí tiền (Ví hóa đơn hoặc Ví hoàn riêng của shop), tự động chờ và kiểm tra mỗi 60s nếu Ví hoàn riêng thiếu token, phát giao dịch hoàn và lưu mã giao dịch. |
| UC-12 | Phát thông báo Webhook kết quả & Tự động thử lại theo lịch biểu | Webhook Worker | Website Shop Backend, Payment DB | P0 (Cao) | Gửi thông báo kết quả thanh toán đã ký xác thực tới đúng cửa hàng, tự động thử lại tối đa 5 lần (10s, 30s, 1p, 5p, 15p) khi thất bại để shop chuyển đơn sang Chờ chuẩn bị hàng. |


### 4.3. Đặc tả chi tiết Ca sử dụng chuẩn UniHome 2022 (`UC-01` đến `UC-12`)


#### UC-01: Đặt đơn hàng & Khởi tạo lượt thanh toán Stablecoin

| Thuộc tính | Giá trị | Thuộc tính | Giá trị |
| --- | --- | --- | --- |
| **ID and Name** | UC-01: Đặt đơn hàng & Khởi tạo lượt thanh toán Stablecoin | **Date Created** | 26/11/2026 |
| **Created By** | Nhóm Phân tích Nghiệp vụ SPG | **Priority / Frequency** | P0 (Cao - Cốt lõi) / Rất cao (Mỗi lượt mua hàng trên tất cả các cửa hàng tích hợp) |
| **Primary Actor** | Khách hàng (Customer) | **Secondary Actor** | Website Cửa hàng (Shop A / Shop B), Hệ thống Cổng thanh toán (Payment API & HD Wallet Service) |
| **Trigger (Vật lý)** | Khách hàng nhấn nút vật lý 'Thanh toán bằng Stablecoin' trên màn hình Đặt hàng hoặc màn hình Đơn hàng của tôi tại Website Cửa hàng. | **Business Rules** | BR-01, BR-02, BR-03, BR-04, BR-12 |
| **Description** | Cho phép khách hàng đã đăng nhập tại website cửa hàng khởi tạo yêu cầu thanh toán bằng Stablecoin cho đơn hàng. Hệ thống xác thực cửa hàng, kiểm tra chống tạo trùng hóa đơn khi khách bấm lặp, hoặc dẫn xuất một địa chỉ ví HD BIP44 mới kèm thời hạn 15 phút cho lượt thanh toán. | **Assumptions** | Dịch vụ tạo hóa đơn chỉ sử dụng khóa công khai mở rộng (xpub) để dẫn xuất địa chỉ nhận, không truy cập khóa bí mật. |
| **Preconditions** | 1. Khách hàng đã đăng nhập tài khoản mua hàng hợp lệ trên Website Cửa hàng (Shop A hoặc Shop B).<br>2. Cửa hàng đã được Quản trị viên cổng khởi tạo, chốt Ví tổng cố định và cấp thông tin xác thực tích hợp hợp lệ.<br>3. Đơn hàng thuộc cửa hàng có giá trị cần thanh toán lớn hơn 0 và chưa ở trạng thái Đã thanh toán / Đã giao / Đã hủy. | **Post-conditions** | **Success:**<br>1. Nếu chưa có hóa đơn đang mở: Một bản ghi Hóa đơn (Invoice) mới được tạo với mã định danh duy nhất, một địa chỉ ví nhận riêng biệt (dẫn xuất theo chuẩn HD BIP44), thời hạn thanh toán 15 phút và trạng thái Chờ thanh toán (PENDING_PAYMENT).<br>2. Nếu đã có hóa đơn đang hiệu lực: Hệ thống trả về đúng hóa đơn hiện có, không sinh thêm địa chỉ hay lượt thanh toán trùng lặp.<br>3. Trình duyệt của khách hàng được chuyển hướng tới Trang Checkout của Cổng thanh toán (UI-01).<br>**Failed:**<br>1. Không có hóa đơn mới nào được sinh ra; trạng thái đơn hàng tại cửa hàng được giữ nguyên.<br>2. Hệ thống hiển thị thông báo lỗi cụ thể trên màn hình cửa hàng. |
| **Alternative Flows** | 3A. Khách hàng bấm nút 'Thanh toán bằng Stablecoin' lặp lại nhiều lần khi hóa đơn hiện tại vẫn đang hiệu lực (Chờ thanh toán / Đang xác nhận / Trả thiếu còn hạn): Hệ thống không tạo hóa đơn mới mà trả về ngay đường dẫn và dữ liệu của hóa đơn hiện có.<br>3B. Hóa đơn cũ của đơn hàng đã chuyển sang trạng thái Hết hạn (EXPIRED) và chưa nhận bất kỳ khoản tiền nào: Khi khách hàng nhấn nút 'Tạo lượt thanh toán mới', hệ thống đóng lượt cũ (nhưng vẫn ngầm theo dõi địa chỉ cũ phòng tiền đến muộn) và thực hiện Bước 4 để cấp mã hóa đơn mới cùng địa chỉ ví HD BIP44 mới. | **Other Information** | Khách hàng có thể lưu lại hoặc mở lại đường dẫn Checkout trực tiếp từ mục Đơn hàng của tôi tại shop để theo dõi tiến độ. |


**Normal Flow:**

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Khách hàng chọn sản phẩm, kiểm tra giỏ hàng, chọn phương thức 'Thanh toán Stablecoin (ERC-20)' và nhấn nút 'Thanh toán bằng Stablecoin'. | Website Cửa hàng ghi nhận đơn hàng ở trạng thái Chờ thanh toán với mã đơn của shop (VD: SHOP-A-001) và khóa nút bấm tạm thời để gửi yêu cầu. |
| 2 | Backend Website Cửa hàng gửi yêu cầu tạo hóa đơn đã ký xác thực (gồm mã đơn hàng và số tiền cần thu) tới Cổng thanh toán. | Cổng thanh toán xác định chính xác cửa hàng từ thông tin xác thực và kiểm tra tính hợp lệ của số tiền cần thu [Exception 1]. |
| 3 | Hệ thống kiểm tra các lượt thanh toán hiện có của đơn hàng. | Hệ thống xác nhận đơn hàng chưa có hóa đơn nào đang mở [Alternative 3A, 3B] và chưa được thanh toán thành công [Exception 2]. |
| 4 | Hệ thống gọi dịch vụ Ví HD để cấp địa chỉ nhận tiền riêng. | Dịch vụ Ví HD tăng chỉ số dẫn xuất BIP44 tuần tự, sinh địa chỉ nhận công khai duy nhất cho lượt thanh toán và lưu bản ghi Hóa đơn với thời hạn 15 phút. |
| 5 | Khách hàng tiếp nhận màn hình thanh toán. | Hệ thống trả về đường dẫn Checkout và hiển thị Trang Checkout (UI-01) gồm tên shop, mã đơn, token, mạng, số tiền cần trả, địa chỉ ví riêng, mã QR và bộ đếm ngược 15 phút. |


**Exceptions:**

| No | Cause | System Response |
| --- | --- | --- |
| 1 | Thông tin xác thực của cửa hàng không hợp lệ hoặc cửa hàng đang bị tạm khóa. | Cổng thanh toán từ chối yêu cầu (HTTP 401/403), ghi nhận nhật ký bảo mật và trả thông báo lỗi về Website Cửa hàng. |
| 2 | Đơn hàng đã ở trạng thái Đã thanh toán hoặc Đã hủy. | Cổng thanh toán từ chối tạo lượt thanh toán mới (HTTP 409 Conflict) và điều hướng khách về trang Đơn hàng của tôi. |


#### UC-02: Thực hiện thanh toán qua Ví Web3 hoặc Mã QR & Theo dõi tiến độ

| Thuộc tính | Giá trị | Thuộc tính | Giá trị |
| --- | --- | --- | --- |
| **ID and Name** | UC-02: Thực hiện thanh toán qua Ví Web3 hoặc Mã QR & Theo dõi tiến độ | **Date Created** | 26/11/2026 |
| **Created By** | Nhóm Phân tích Nghiệp vụ SPG | **Priority / Frequency** | P0 (Cao - Cốt lõi) / Rất cao (Mỗi lượt thanh toán) |
| **Primary Actor** | Khách hàng (Customer) | **Secondary Actor** | Ứng dụng Ví tiền số của khách (Web3 Wallet), Blockchain Watcher, Payment API (SSE) |
| **Trigger (Vật lý)** | Khách hàng nhấn nút vật lý 'Kết nối Ví & Thanh toán' hoặc quét mã QR trên Trang Checkout của Cổng thanh toán (UI-01). | **Business Rules** | BR-05, BR-06, BR-07, BR-08, BR-22 |
| **Description** | Khách hàng thực hiện chuyển token ERC-20 vào địa chỉ ví riêng của hóa đơn thông qua ví kết nối trực tiếp trên trình duyệt hoặc ví di động quét mã QR, đồng thời theo dõi trực tiếp số tiền đã nhận, số còn thiếu và tiến độ x/40 xác nhận. | **Assumptions** | Kênh SSE tự động tải lại toàn bộ dữ liệu trạng thái hóa đơn mới nhất mỗi khi khách kết nối lại. |
| **Preconditions** | 1. Hóa đơn đã được khởi tạo hợp lệ và đang được mở trên Trang Checkout (UI-01).<br>2. Khách hàng sở hữu ví tiền số có số dư token ERC-20 thử nghiệm và ETH làm phí mạng lưới trên mạng Ethereum Sepolia. | **Post-conditions** | **Success:**<br>1. Giao dịch chuyển token được phát lên mạng chuỗi khối tới đúng địa chỉ ví nhận của hóa đơn.<br>2. Trang Checkout hiển thị trực tiếp trạng thái Đang xác nhận, mã giao dịch (TxHash), liên kết trình khám phá chuỗi khối, số tiền đã nhận, số còn thiếu và tiến độ x/40 xác nhận cho đến khi hoàn tất.<br>**Failed:**<br>1. Nếu khách từ chối ký trong ví hoặc không chuyển tiền trong 15 phút: Hóa đơn chuyển sang Hết hạn (EXPIRED).<br>2. Nếu khách chuyển thiếu hoặc chuyển muộn sau hạn: Hóa đơn được chuyển sang luồng Trả thiếu hoặc Cần đối soát. |
| **Alternative Flows** | 1A. Khách hàng thanh toán bằng ví khác qua Mã QR hoặc sao chép địa chỉ: Khách hàng nhấn nút 'Sao chép địa chỉ' hoặc dùng ví di động quét mã QR trên Trang Checkout rồi tự phát giao dịch; hệ thống vẫn tự động phát hiện và cập nhật từ Bước 3.<br>3A. Khách hàng chuyển thiếu trong thời hạn (VD: hóa đơn 20 token nhưng lần 1 chỉ chuyển 12 token): Hệ thống cộng dồn khoản đã nhận (12 token), hiển thị rõ số tiền còn thiếu (8 token) và cho phép khách nhấn chuyển bổ sung vào cùng địa chỉ hóa đơn trong thời hạn còn lại.<br>4A. Khách hàng đóng trình duyệt trong lúc đang chờ xác nhận: Hệ thống vẫn tiếp tục theo dõi trên chuỗi khối; khi khách mở lại đường dẫn hóa đơn hoặc xem mục Đơn hàng của tôi, kết quả mới nhất được tải lại đầy đủ. | **Other Information** | Giao dịch đã vào block trước thời hạn 15 phút vẫn tiếp tục được đếm cho đủ 40 xác nhận ngay cả sau khi đồng hồ đếm ngược 15 phút kết thúc. |


**Normal Flow:**

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Khách hàng nhấn nút 'Kết nối Ví Web3' trên Trang Checkout (UI-01) và chọn ví cá nhân. | Giao diện Checkout kết nối ví, kiểm tra đúng mạng Ethereum Sepolia [Exception 1] và điền sẵn địa chỉ hợp đồng token, địa chỉ ví nhận của hóa đơn cùng số tiền cần trả. |
| 2 | Khách hàng nhấn nút 'Ký & Gửi Token' trên giao diện và bấm xác nhận giao dịch trong cửa sổ ví cá nhân. | Ví cá nhân phát giao dịch chuyển token lên mạng Ethereum Sepolia. Giao diện Checkout hiển thị thông báo đã phát giao dịch và lắng nghe kênh cập nhật trực tiếp (SSE). |
| 3 | Giao dịch được đưa vào khối trên mạng chuỗi khối. | Watcher phát hiện sự kiện Transfer từ đúng hợp đồng token tới địa chỉ hóa đơn; Cổng thanh toán chuyển hóa đơn sang Đang xác nhận (CONFIRMING) và hiển thị mã giao dịch kèm tiến độ 1/40 xác nhận. |
| 4 | Khách hàng theo dõi tiến độ hoặc đóng trang rồi mở lại sau. | Khi mỗi khối mới được tạo, tiến độ xác nhận tăng dần (x/40). Khi đạt đủ 40/40 xác nhận và tổng tiền đúng hạn đạt giá trị hóa đơn, màn hình hiển thị Đã thanh toán (PAID) và cập nhật kết quả về Website Cửa hàng. |


**Exceptions:**

| No | Cause | System Response |
| --- | --- | --- |
| 1 | Ví của khách hàng đang chọn sai mạng chuỗi khối (không phải Ethereum Sepolia). | Giao diện Checkout hiển thị cảnh báo sai mạng và yêu cầu khách nhấn nút chuyển mạng sang Ethereum Sepolia trước khi ký giao dịch. |
| 2 | Khách hàng hủy thao tác ký giao dịch trên ví cá nhân. | Giao diện Checkout giữ nguyên trạng thái Chờ thanh toán và cho phép khách bấm thực hiện lại trong thời hạn còn lại. |


#### UC-03: Yêu cầu hủy đơn hàng & Cung cấp địa chỉ ví nhận hoàn tiền

| Thuộc tính | Giá trị | Thuộc tính | Giá trị |
| --- | --- | --- | --- |
| **ID and Name** | UC-03: Yêu cầu hủy đơn hàng & Cung cấp địa chỉ ví nhận hoàn tiền | **Date Created** | 26/11/2026 |
| **Created By** | Nhóm Phân tích Nghiệp vụ SPG | **Priority / Frequency** | P0 (Cao - Cốt lõi) / Trung bình (Khi khách hủy đơn hoặc phát sinh hoàn tiền trả thừa/thiếu/muộn) |
| **Primary Actor** | Khách hàng (Customer) | **Secondary Actor** | Website Cửa hàng, Hệ thống Cổng thanh toán (Payment & Refund API) |
| **Trigger (Vật lý)** | Khách hàng nhấn nút vật lý 'Yêu cầu hủy đơn' tại mục Đơn hàng của tôi (UI-03) hoặc nhấn nút 'Lưu / Cập nhật Địa chỉ Hoàn' trên Trang Hóa đơn / Hoàn tiền (UI-02). | **Business Rules** | BR-15, BR-16, BR-18, BR-19, BR-20, BR-21 |
| **Description** | Cho phép khách hàng hủy đơn hàng hoặc cung cấp địa chỉ ví nhận hoàn tiền (khi hủy đơn đã có tiền, trả thừa, trả thiếu hết hạn hoặc bị từ chối tiền muộn). Khách hàng bắt buộc xác minh quyền bằng tài khoản mua hàng tại website cửa hàng và được phép sửa địa chỉ khi yêu cầu đang Chờ duyệt. | **Assumptions** | Khách hàng nhận hoàn trên cùng mạng Ethereum Sepolia và cùng loại token ERC-20 của hóa đơn. |
| **Preconditions** | 1. Khách hàng đã đăng nhập đúng tài khoản mua hàng sở hữu đơn hàng tại Website Cửa hàng.<br>2. Đơn hàng chưa chuyển sang giai đoạn Đang chuẩn bị hàng / Đã giao (đối với yêu cầu hủy đơn) hoặc đã có một Yêu cầu hoàn tiền được khởi tạo cho hóa đơn. | **Post-conditions** | **Success:**<br>1. Nếu hủy khi chưa chuyển tiền: Đơn hàng và lượt thanh toán chuyển ngay sang Đã hủy (CANCELLED); địa chỉ ví vẫn được tiếp tục theo dõi ngầm.<br>2. Nếu hủy khi đã có tiền hoặc nhập ví cho yêu cầu hoàn: Địa chỉ ví nhận hoàn của khách được lưu hợp lệ, yêu cầu hoàn chuyển sang Chờ duyệt (PENDING_APPROVAL) và tác vụ gom quỹ của hóa đơn liên quan được tạm giữ.<br>**Failed:**<br>1. Nếu tài khoản đang đăng nhập không phải chủ đơn hàng hoặc yêu cầu hoàn đã được Chủ shop phê duyệt trước đó: Thao tác cập nhật địa chỉ bị từ chối. |
| **Alternative Flows** | 2A. Khách hàng nhấn 'Yêu cầu hủy đơn' khi hóa đơn chưa phát sinh bất kỳ giao dịch chuyển tiền nào: Hệ thống hủy ngay đơn hàng, đóng lượt thanh toán sang Đã hủy (CANCELLED), nhưng vẫn duy trì theo dõi địa chỉ ví đó để phát hiện nếu có tiền chuyển đến sau. | **Other Information** | Cờ tạm giữ gom quỹ (sweep_hold_flag) ngăn không cho Worker gom tiền về Ví tổng trong lúc yêu cầu hủy đang chờ Chủ shop duyệt. |


**Normal Flow:**

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Khách hàng mở mục Đơn hàng của tôi (UI-03) tại Website Cửa hàng và nhấn nút 'Yêu cầu hủy đơn' (hoặc nút 'Nhập ví nhận hoàn'). | Website Cửa hàng xác minh phiên đăng nhập của khách chính là chủ sở hữu đơn hàng [Exception 1] và gửi yêu cầu sang Cổng thanh toán. |
| 2 | Cổng thanh toán kiểm tra tình trạng giao dịch tiền trên hóa đơn hiện tại. | Hệ thống phát hiện hóa đơn đã có tiền đang xác nhận hoặc đã thanh toán (chưa chuẩn bị hàng) [Alternative 2A], chuyển đơn sang Chờ hủy, đặt cờ tạm giữ tác vụ gom quỹ và mở biểu mẫu Yêu cầu hoàn tiền ở trạng thái Chờ địa chỉ (AWAITING_ADDRESS). |
| 3 | Khách hàng nhập địa chỉ ví Ethereum nhận hoàn vào ô nhập liệu trên màn hình (UI-02) và nhấn nút 'Lưu / Cập nhật Địa chỉ Hoàn'. | Hệ thống kiểm tra định dạng địa chỉ ví Ethereum hợp lệ [Exception 2], lưu địa chỉ nhận hoàn và chuyển yêu cầu hoàn sang trạng thái Chờ duyệt (PENDING_APPROVAL). |
| 4 | Khi yêu cầu hoàn vẫn đang ở trạng thái Chờ duyệt, khách hàng có thể sửa lại địa chỉ và nhấn 'Lưu / Cập nhật Địa chỉ Hoàn'. | Hệ thống cho phép ghi đè địa chỉ mới khi trạng thái là Chờ duyệt [Exception 3] và thông báo yêu cầu đã sẵn sàng để Chủ shop phê duyệt. |


**Exceptions:**

| No | Cause | System Response |
| --- | --- | --- |
| 1 | Người dùng truy cập trang hóa đơn nhưng chưa đăng nhập hoặc đăng nhập tài khoản khác không phải chủ đơn hàng tại Website Cửa hàng. | Hệ thống từ chối quyền thao tác hoàn tiền (HTTP 403) và yêu cầu đăng nhập đúng tài khoản mua hàng tại shop. |
| 2 | Địa chỉ ví nhận hoàn nhập vào không đúng chuẩn địa chỉ Ethereum (EIP-55 / 42 ký tự hex). | Hệ thống báo lỗi định dạng trên giao diện và không lưu dữ liệu. |
| 3 | Chủ shop đã bấm Phê duyệt yêu cầu hoàn tiền trước thời điểm khách bấm sửa địa chỉ. | Hệ thống từ chối thay đổi vì địa chỉ nhận hoàn đã bị khóa cố định ngay khi Chủ shop duyệt. |


#### UC-04: Tra cứu hóa đơn, Chuẩn bị hàng & Lập đề nghị hoàn tiền

| Thuộc tính | Giá trị | Thuộc tính | Giá trị |
| --- | --- | --- | --- |
| **ID and Name** | UC-04: Tra cứu hóa đơn, Chuẩn bị hàng & Lập đề nghị hoàn tiền | **Date Created** | 26/11/2026 |
| **Created By** | Nhóm Phân tích Nghiệp vụ SPG | **Priority / Frequency** | P1 (Cao) / Cao (Hoạt động vận hành hàng ngày tại cửa hàng) |
| **Primary Actor** | Nhân viên Shop (Merchant Staff) / Chủ Shop (Merchant Owner) | **Secondary Actor** | Hệ thống Cổng thanh toán & Hệ thống Quản lý Đơn hàng Cửa hàng |
| **Trigger (Vật lý)** | Nhân viên Shop nhấn nút vật lý 'Tìm kiếm hóa đơn', 'Xác nhận Chuẩn bị hàng' hoặc 'Tạo đề nghị hoàn tiền' trên màn hình Dashboard Cửa hàng (UI-04 / UI-05). | **Business Rules** | BR-01, BR-07, BR-15, BR-27 |
| **Description** | Nhân viên cửa hàng tra cứu danh sách và chi tiết hóa đơn thuộc cửa hàng mình để hỗ trợ khách, chuyển trạng thái đơn hàng từ Chờ chuẩn bị hàng sang Đang chuẩn bị / Đã giao, hoặc lập đề nghị hoàn tiền kèm lý do để trình Chủ shop phê duyệt. | **Assumptions** | Mỗi nhân viên chỉ thuộc một cửa hàng duy nhất. |
| **Preconditions** | 1. Nhân viên Shop đã đăng nhập tài khoản đang hoạt động (ACTIVE) thuộc cửa hàng (Shop A hoặc Shop B). | **Post-conditions** | **Success:**<br>1. Nhân viên chỉ xem được các hóa đơn và đơn hàng thuộc đúng cửa hàng của mình.<br>2. Trạng thái đơn hàng được cập nhật sang Đang chuẩn bị / Đã giao, hoặc một bản ghi Đề nghị hoàn tiền mới được tạo để chờ Chủ shop duyệt.<br>**Failed:**<br>1. Mọi truy vấn sang hóa đơn của cửa hàng khác hoặc thao tác phê duyệt vượt thẩm quyền đều bị chặn. |
| **Alternative Flows** | 2A. Hóa đơn đã Đã thanh toán nhưng tác vụ gom tiền đang ở trạng thái Chờ cấp phí (AWAITING_GAS): Hệ thống vẫn cho phép nhân viên bắt đầu chuẩn bị hàng và giao hàng bình thường vì việc giao hàng bắt đầu ngay từ kết quả thanh toán đã xác nhận. | **Other Information** | Nhân viên chỉ có quyền tạo đề nghị hoàn tiền, tuyệt đối không có quyền bấm duyệt chi hoàn hay gia hạn hóa đơn. |


**Normal Flow:**

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Nhân viên Shop nhập mã đơn hàng hoặc mã hóa đơn và nhấn nút 'Tìm kiếm hóa đơn' trên Dashboard. | Hệ thống lọc dữ liệu theo mã cửa hàng của nhân viên (Multi-tenant Filter) và hiển thị chi tiết số tiền, tiến độ xác nhận, danh sách giao dịch và trạng thái gom/hoàn. |
| 2 | Đối với đơn hàng đã ở trạng thái Chờ chuẩn bị hàng (sau khi hóa đơn Đã thanh toán), nhân viên nhấn nút 'Bắt đầu chuẩn bị hàng' và sau đó nhấn 'Xác nhận Đã giao'. | Hệ thống cập nhật trạng thái đơn hàng tương ứng (PREPARING -> DELIVERED) và lưu lịch sử thao tác của nhân viên. |
| 3 | Khi cần hỗ trợ khách hoàn tiền, nhân viên nhấn nút 'Tạo đề nghị hoàn tiền', chọn lý do, kiểm tra số tiền và nhấn 'Gửi Chủ shop duyệt'. | Hệ thống tạo bản ghi Yêu cầu hoàn tiền gắn với hóa đơn (ở trạng thái Chờ địa chỉ hoặc Chờ duyệt nếu khách đã nhập địa chỉ) và đưa vào danh sách chờ Chủ shop phê duyệt. |


**Exceptions:**

| No | Cause | System Response |
| --- | --- | --- |
| 1 | Tài khoản nhân viên đã bị Chủ shop khóa hoặc nhân viên cố tình gọi đường dẫn phê duyệt hoàn tiền / gia hạn hóa đơn. | Hệ thống từ chối truy cập (HTTP 403 Forbidden) và ghi nhật ký kiểm toán. |


#### UC-05: Đối soát hóa đơn bất thường (Gia hạn / Chấp nhận / Từ chối)

| Thuộc tính | Giá trị | Thuộc tính | Giá trị |
| --- | --- | --- | --- |
| **ID and Name** | UC-05: Đối soát hóa đơn bất thường (Gia hạn / Chấp nhận / Từ chối) | **Date Created** | 26/11/2026 |
| **Created By** | Nhóm Phân tích Nghiệp vụ SPG | **Priority / Frequency** | P0 (Cao - Cốt lõi) / Trung bình (Các ca thanh toán thiếu hoặc muộn) |
| **Primary Actor** | Chủ Shop (Merchant Owner) | **Secondary Actor** | Hệ thống Cổng thanh toán (Reconciliation Service), Transaction Worker |
| **Trigger (Vật lý)** | Chủ Shop nhấn một trong ba nút vật lý 'Gia hạn +15 phút', 'Chấp nhận & Gom tiền' hoặc 'Từ chối & Hoàn tiền' tại Bàn làm việc Đối soát (UI-05). | **Business Rules** | BR-09, BR-10, BR-11, BR-13, BR-14 |
| **Description** | Cho phép Chủ shop xử lý các hóa đơn đang ở trạng thái Cần đối soát (NEEDS_RECONCILIATION) do khách trả thiếu rồi hết hạn hoặc chuyển tiền muộn sau thời hạn. Tiền của các hóa đơn này luôn được giữ tại Ví hóa đơn cho đến khi Chủ shop ra quyết định. | **Assumptions** | Khoản trả thiếu hoặc trả muộn luôn được giữ nguyên tại Ví hóa đơn, không tự động gom trước khi Chủ shop quyết định. |
| **Preconditions** | 1. Chủ shop đã đăng nhập vào Dashboard Cửa hàng của mình.<br>2. Hóa đơn thuộc cửa hàng đang ở trạng thái Cần đối soát (NEEDS_RECONCILIATION) và khoản tiền thực nhận đang được giữ tại Ví hóa đơn. | **Post-conditions** | **Success:**<br>1. Nếu chọn Gia hạn: Thời hạn hóa đơn được cộng thêm 15 phút tính từ lúc Chủ shop bấm duyệt, số lần gia hạn tăng lên 1/1 và hóa đơn chuyển sang Trả thiếu (UNDERPAID) để nhận chuyển bổ sung.<br>2. Nếu chọn Chấp nhận tiền muộn: Khi khoản tiền đạt đủ 40 xác nhận, hóa đơn được công nhận Đã thanh toán, đơn hàng chuyển sang Chờ chuẩn bị hàng và khoản tiền được đưa vào hàng đợi gom quỹ.<br>3. Nếu chọn Từ chối / Hoàn trả: Hệ thống tạo Yêu cầu hoàn trả toàn bộ số token thực nhận trực tiếp từ Ví hóa đơn.<br>**Failed:**<br>1. Nếu hóa đơn đã dùng hết 1 lần gia hạn mà Chủ shop bấm gia hạn tiếp: Hệ thống từ chối và chỉ cho phép xử lý hoàn tiền. |
| **Alternative Flows** | 2A. Trường hợp hóa đơn nhận tiền muộn sau thời hạn và Chủ shop nhấn nút 'Chấp nhận & Gom tiền': Hệ thống ghi nhận quyết định chấp nhận; ngay khi khoản tiền muộn đạt đủ 40 xác nhận, hệ thống chuyển hóa đơn sang Đã thanh toán, gửi Webhook chuyển đơn sang Chờ chuẩn bị hàng và đưa tiền vào hàng đợi gom về Ví tổng.<br>2B. Trường hợp Chủ shop nhấn nút 'Từ chối & Hoàn tiền' (cho hóa đơn trả thiếu hoặc trả muộn): Hệ thống tạo Yêu cầu hoàn tiền cho toàn bộ số token đã nhận đang giữ tại Ví hóa đơn để hoàn trả lại cho khách.<br>3A. Sau khi hết 15 phút gia hạn lần 1 mà tổng tiền khách chuyển vẫn thiếu: Hệ thống tự động đưa hóa đơn trở lại trạng thái Cần đối soát (NEEDS_RECONCILIATION) với nút Gia hạn bị khóa để Chủ shop chuyển sang xử lý hoàn tiền. | **Other Information** | Toàn bộ quyết định đối soát của Chủ shop đều được ghi vào bảng Audit Logs kèm dấu thời gian. |


**Normal Flow:**

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Chủ shop mở mục 'Yêu cầu cần đối soát' trên Dashboard (UI-04 / UI-05) để xem danh sách các hóa đơn trả thiếu hết hạn hoặc trả muộn. | Hệ thống hiển thị mã hóa đơn, số tiền cần thu, số tiền thực nhận, thời điểm tiền vào block, số lần đã gia hạn (0/1 hoặc 1/1) và vị trí tiền đang giữ tại Ví hóa đơn. |
| 2 | Trường hợp hóa đơn trả thiếu hết hạn lần đầu (extension_count = 0), Chủ shop nhấn nút 'Gia hạn +15 phút'. | Hệ thống kiểm tra số lần gia hạn bằng 0 [Exception 1], cập nhật extension_count = 1, đặt thời hạn mới bằng thời điểm duyệt cộng thêm 15 phút, chuyển hóa đơn sang Trả thiếu (UNDERPAID) và mở lại khả năng nhận tiền bổ sung trên cùng địa chỉ ví. |
| 3 | Khách hàng chuyển bổ sung phần còn thiếu trong 15 phút gia hạn ( hoặc hết 15 phút gia hạn mà vẫn thiếu [Alternative 3A]). | Khi tổng tiền đạt giá trị hóa đơn và đủ 40 xác nhận, hệ thống công nhận Đã thanh toán và tự động gom về Ví tổng. |


**Exceptions:**

| No | Cause | System Response |
| --- | --- | --- |
| 1 | Hóa đơn đã từng được gia hạn 1 lần (extension_count >= 1). | Hệ thống từ chối yêu cầu gia hạn (HTTP 422 Unprocessable Entity) theo quy tắc chỉ được gia hạn tối đa một lần. |
| 2 | Đơn hàng của hóa đơn cũ này đã được khách thanh toán thành công bằng một hóa đơn mới khác. | Hệ thống không cho phép chấp nhận thanh toán trùng cho cùng đơn hàng mà bắt buộc chuyển sang tạo yêu cầu hoàn toàn bộ khoản đến thêm (đơn chỉ được giao một lần). |


#### UC-06: Phê duyệt hủy đơn & Phê duyệt yêu cầu hoàn tiền

| Thuộc tính | Giá trị | Thuộc tính | Giá trị |
| --- | --- | --- | --- |
| **ID and Name** | UC-06: Phê duyệt hủy đơn & Phê duyệt yêu cầu hoàn tiền | **Date Created** | 26/11/2026 |
| **Created By** | Nhóm Phân tích Nghiệp vụ SPG | **Priority / Frequency** | P0 (Cao - Cốt lõi) / Trung bình (Mỗi khi phát sinh hoàn trả thừa, hủy đơn hoặc từ chối đối soát) |
| **Primary Actor** | Chủ Shop (Merchant Owner) | **Secondary Actor** | Hệ thống Cổng thanh toán (Refund Service), Transaction Worker |
| **Trigger (Vật lý)** | Chủ Shop nhấn nút vật lý 'Duyệt hoàn tiền' hoặc 'Từ chối hoàn' trên bảng Quản lý Duyệt Hoàn tiền (UI-06). | **Business Rules** | BR-14, BR-15, BR-16, BR-17, BR-18, BR-19, BR-20, BR-21 |
| **Description** | Chủ shop kiểm tra và phê duyệt các yêu cầu hoàn tiền (do khách trả thừa, trả thiếu hết hạn, tiền muộn bị từ chối, tiền đến hóa đơn cũ sau khi đơn đã trả bằng hóa đơn mới, hoặc khách yêu cầu hủy đơn đã có tiền). Hệ thống đảm bảo tính bất biến (idempotent) khi bấm duyệt lặp, cố định địa chỉ ví nhận hoàn và định tuyến đúng nguồn tiền hoàn. | **Assumptions** | Mỗi cửa hàng có một Ví hoàn tiền riêng để chi trả cho các khoản hoàn mà tiền gốc đã được gom về Ví tổng. |
| **Preconditions** | 1. Chủ shop đã đăng nhập Dashboard Cửa hàng của mình.<br>2. Yêu cầu hoàn tiền thuộc cửa hàng đã được khách hàng xác minh và cung cấp địa chỉ ví nhận hoàn (trạng thái PENDING_APPROVAL). | **Post-conditions** | **Success:**<br>1. Địa chỉ ví nhận hoàn của khách bị khóa cố định vĩnh viễn cho yêu cầu hoàn đó.<br>2. Hệ thống tự động chọn nguồn hoàn (Ví hóa đơn hoặc Ví hoàn tiền riêng của shop) và đẩy tác vụ cho Transaction Worker thực thi.<br>3. Nếu Chủ shop bấm nút Duyệt lặp lại nhiều lần: Hệ thống chỉ thực hiện giao dịch hoàn duy nhất một lần và trả về tiến độ hiện có.<br>**Failed:**<br>1. Nếu Chủ shop chọn Từ chối hoàn (đối với yêu cầu hủy đơn không hợp lệ): Yêu cầu hoàn chuyển sang Bị từ chối (REJECTED) và giải phóng cờ tạm giữ gom quỹ. |
| **Alternative Flows** | 2A. Chủ shop bấm nút 'Duyệt hoàn tiền' lặp lại nhiều lần cho cùng một yêu cầu hoàn: Hệ thống nhận diện yêu cầu đã được duyệt trước đó, không sinh thêm tác vụ hay giao dịch chuỗi khối thứ hai và trả về ngay tiến độ thực thi hiện có.<br>2B. Khách gửi yêu cầu hủy khi tiền vừa được phát hiện nhưng đang trong quá trình chờ đủ 40 xác nhận: Hệ thống ghi nhận quyết định duyệt, tạm giữ gom quỹ và chờ khoản tiền đạt đủ 40 xác nhận rồi mới phát giao dịch hoàn trả. | **Other Information** | Shop chịu chi phí phí mạng lưới (ETH) cho giao dịch hoàn để khách hàng nhận đủ 100% số token được duyệt hoàn. |


**Normal Flow:**

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Chủ shop mở mục 'Yêu cầu hoàn chờ duyệt' trên Dashboard (UI-06) để kiểm tra mã hóa đơn, lý do hoàn, số tiền hoàn, nguồn ví trích hoàn và địa chỉ ví khách nhận. | Hệ thống hiển thị chi tiết hồ sơ hoàn tiền; riêng khoản trả thừa chỉ hiển thị đúng phần tiền dư cần hoàn. |
| 2 | Chủ shop nhấn nút 'Duyệt hoàn tiền'. | Hệ thống kiểm tra khóa chống bấm duyệt lặp [Alternative 2A], ghi nhận người duyệt, khóa cứng trường địa chỉ ví nhận hoàn (recipient_address) và kiểm tra các khoản tiền đang xác nhận [Alternative 2B]. |
| 3 | Hệ thống xác định nguồn tiền hoàn dựa trên vị trí tiền thực tế của hóa đơn. | Nếu tiền còn giữ tại Ví hóa đơn: Hệ thống chọn nguồn INVOICE_WALLET. Nếu tiền đã được gom về Ví tổng (như hoàn phần dư trả thừa hoặc hủy đơn sau khi đã gom): Hệ thống chọn nguồn SHOP_REFUND_WALLET (Ví hoàn riêng của shop). |
| 4 | Hệ thống đẩy lệnh thực thi hoàn tiền sang Transaction Worker. | Transaction Worker kiểm tra số dư token và phí ETH, phát giao dịch hoàn tiền trên chuỗi khối (chi tiết tại UC-11) và cập nhật trạng thái Hoàn tất kèm mã giao dịch. |


**Exceptions:**

| No | Cause | System Response |
| --- | --- | --- |
| 1 | Yêu cầu hoàn tiền vẫn đang ở trạng thái Chờ địa chỉ (AWAITING_ADDRESS) do khách hàng chưa cung cấp địa chỉ ví nhận hoàn. | Nút 'Duyệt hoàn tiền' bị vô hiệu hóa và hệ thống nhắc chờ khách hàng xác minh, nhập địa chỉ ví nhận hoàn. |


#### UC-07: Quản lý nhân viên, Xem báo cáo doanh thu - nghĩa vụ hoàn & Gửi lại Webhook

| Thuộc tính | Giá trị | Thuộc tính | Giá trị |
| --- | --- | --- | --- |
| **ID and Name** | UC-07: Quản lý nhân viên, Xem báo cáo doanh thu - nghĩa vụ hoàn & Gửi lại Webhook | **Date Created** | 26/11/2026 |
| **Created By** | Nhóm Phân tích Nghiệp vụ SPG | **Priority / Frequency** | P1 (Cao) / Hàng ngày |
| **Primary Actor** | Chủ Shop (Merchant Owner) | **Secondary Actor** | Hệ thống Cổng thanh toán (Reporting, Access & Webhook Modules) |
| **Trigger (Vật lý)** | Chủ Shop nhấn nút vật lý '+ Tạo Nhân viên', 'Khóa tài khoản', chọn thẻ chỉ số trên Dashboard (UI-04) hoặc nhấn nút 'Gửi lại' tại dòng Webhook lỗi (UI-05). | **Business Rules** | BR-01, BR-08, BR-25, BR-27 |
| **Description** | Chủ shop quản lý vòng đời tài khoản nhân viên của cửa hàng mình, theo dõi các chỉ số tài chính (doanh thu bán hàng tách riêng nghĩa vụ phải hoàn, tiền đã gom, chờ gom, chi phí phí ETH) và chủ động kích hoạt gửi lại thông báo Webhook khi hệ thống đã hết 5 lượt tự động thử lại. | **Assumptions** | Dữ liệu báo cáo được truy vấn trực tiếp từ cơ sở dữ liệu PostgreSQL đã phân tách theo merchant_id. |
| **Preconditions** | 1. Chủ shop đã đăng nhập hợp lệ vào Dashboard Cửa hàng của mình. | **Post-conditions** | **Success:**<br>1. Tài khoản nhân viên mới được tạo hoặc bị khóa ngay lập tức.<br>2. Các chỉ số tài chính hiển thị chính xác danh sách hóa đơn liên quan khi bấm mở.<br>3. Sự kiện Webhook hết lượt tự gửi được đẩy lại ngay tới Website Cửa hàng.<br>**Failed:**<br>1. Nếu email nhân viên bị trùng: Hệ thống báo lỗi và không tạo tài khoản trùng. |
| **Alternative Flows** | 3A. Quản trị viên cổng cũng có thể nhấn nút 'Gửi lại ngay' từ Bảng điều khiển Quản trị Cổng (UI-07) để hỗ trợ cửa hàng đồng bộ lại Webhook sau khi cửa hàng khắc phục xong sự cố máy chủ. | **Other Information** | Mọi thao tác tạo/khóa nhân viên và gửi lại Webhook đều được lưu vào Audit Logs. |


**Normal Flow:**

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Trên màn hình Tổng quan Dashboard (UI-04), Chủ shop xem 6 chỉ số: Tổng tiền đã nhận, Đã gom, Chờ gom, Chi phí phí ETH, Yêu cầu cần đối soát và Yêu cầu hoàn chờ duyệt, rồi nhấp vào từng mục. | Hệ thống tách riêng Số tiền bán hàng (Doanh thu) và Nghĩa vụ phải hoàn (để khoản trả thừa không làm tăng doanh thu bán hàng) và mở danh sách các hóa đơn chi tiết tương ứng với mục được chọn. |
| 2 | Chủ shop nhấn nút '+ Tạo Nhân viên', nhập email, mật khẩu khởi tạo và nhấn 'Lưu' (hoặc nhấn 'Khóa tài khoản' đối với nhân viên hiện có). | Hệ thống tạo tài khoản với vai trò MERCHANT_STAFF gắn chặt với mã cửa hàng của Chủ shop (hoặc thu hồi phiên đăng nhập của nhân viên bị khóa) [Exception 1]. |
| 3 | Khi phát hiện một hóa đơn có trạng thái Webhook là 'Hết lượt tự gửi (EXHAUSTED - 5/5)', Chủ shop nhấn nút 'Gửi lại'. | Hệ thống đặt lại tác vụ gửi thông báo và phát ngay bản tin Webhook đã ký tới Website Cửa hàng để đồng bộ trạng thái đơn hàng. |


**Exceptions:**

| No | Cause | System Response |
| --- | --- | --- |
| 1 | Email nhân viên mới nhập vào đã tồn tại trên hệ thống. | Hệ thống từ chối tạo mới (HTTP 409 Conflict) và hiển thị thông báo email đã được sử dụng. |


#### UC-08: Khởi tạo Cửa hàng, Cấu hình Ví tổng & Giám sát Ví cấp phí / Tác vụ lỗi

| Thuộc tính | Giá trị | Thuộc tính | Giá trị |
| --- | --- | --- | --- |
| **ID and Name** | UC-08: Khởi tạo Cửa hàng, Cấu hình Ví tổng & Giám sát Ví cấp phí / Tác vụ lỗi | **Date Created** | 26/11/2026 |
| **Created By** | Nhóm Phân tích Nghiệp vụ SPG | **Priority / Frequency** | P0 (Cao - Cốt lõi) / Theo đợt khởi tạo cửa hàng và giám sát vận hành hàng ngày |
| **Primary Actor** | Quản trị viên Cổng (Gateway Administrator) | **Secondary Actor** | Hệ thống Cổng thanh toán (Merchant, Wallet & Operations Modules) |
| **Trigger (Vật lý)** | Quản trị viên Cổng nhấn nút vật lý '+ Thêm Cửa hàng & Chủ Shop' hoặc nút 'Kích hoạt ngay / Gửi lại ngay' trên màn hình Quản trị Cổng (UI-07). | **Business Rules** | BR-01, BR-02, BR-17, BR-24, BR-25 |
| **Description** | Quản trị viên cổng khởi tạo cửa hàng mới (như Shop A, Shop B) cùng tài khoản Chủ shop, cấp thông tin tích hợp API/Webhook, chốt địa chỉ Ví tổng cố định của cửa hàng, đồng thời theo dõi Ví cấp phí ETH dùng chung và các tác vụ nền gặp lỗi. | **Assumptions** | Ví cấp phí ETH được dùng chung cho toàn cổng trong bản demo nhưng chi phí cấp phí luôn được hạch toán riêng theo từng shop. |
| **Preconditions** | 1. Quản trị viên cổng đã đăng nhập vào Bảng điều khiển Quản trị Cổng (UI-07) với quyền GATEWAY_ADMIN. | **Post-conditions** | **Success:**<br>1. Cửa hàng mới, tài khoản Chủ shop, Ví tổng cố định, Ví hoàn tiền riêng và cặp khóa tích hợp API/Webhook được khởi tạo hoàn chỉnh.<br>2. Các tác vụ gom quỹ/hoàn tiền/webhook bị treo sau khi khắc phục nguyên nhân (như nạp thêm ETH vào Ví cấp phí) được kích hoạt chạy tiếp thành công.<br>**Failed:**<br>1. Nếu mã cửa hàng bị trùng hoặc địa chỉ Ví tổng không đúng chuẩn Ethereum: Hệ thống từ chối lưu cấu hình. |
| **Alternative Flows** | 2A. Khi Ví cấp phí hết ETH: Hệ thống tự động giữ nguyên trạng thái đơn hàng là Đã thanh toán, phát cảnh báo cho Quản trị viên cổng và tự động thử lại tác vụ cấp phí mỗi 60 giây ngay khi Quản trị viên nạp bổ sung ETH. | **Other Information** | Theo quy tắc đã chốt, địa chỉ Ví tổng của mỗi cửa hàng được chốt lúc thêm cửa hàng và giữ cố định trong toàn bộ bản demo. |


**Normal Flow:**

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Quản trị viên nhấn nút '+ Thêm Cửa hàng & Chủ Shop' trên màn hình Quản trị Cổng (UI-07), nhập mã shop (VD: SHOP-A, SHOP-B), tên shop, email Chủ shop, đường dẫn nhận Webhook và địa chỉ Ví tổng rồi nhấn 'Khởi tạo Cửa hàng'. | Hệ thống kiểm tra tính hợp lệ của mã shop và địa chỉ Ví tổng [Exception 1], tạo bản ghi Cửa hàng, chốt cố định địa chỉ Ví tổng, dẫn xuất Ví hoàn tiền riêng cho shop, sinh thông tin xác thực tích hợp và tạo tài khoản Chủ shop. |
| 2 | Quản trị viên theo dõi bảng Giám sát Ví cấp phí ETH dùng chung và Tiến độ đọc chuỗi khối của Watcher. | Hệ thống hiển thị số dư ETH hiện tại của Ví cấp phí, tổng phí ETH đã cấp theo từng shop, số thứ tự block mới nhất đã đọc và cảnh báo nổi bật nếu Ví cấp phí sắp hết ETH. |
| 3 | Khi có tác vụ gom quỹ đang Chờ cấp phí, hoàn tiền đang Chờ bổ sung tiền hoặc Webhook Hết lượt tự gửi, Quản trị viên kiểm tra nguyên nhân và nhấn nút 'Kích hoạt ngay' (hoặc hệ thống tự động thử lại theo chu kỳ 60 giây). | Hệ thống đưa tác vụ vào hàng đợi xử lý ngay lập tức và cập nhật kết quả trực tiếp trên bảng giám sát. |


**Exceptions:**

| No | Cause | System Response |
| --- | --- | --- |
| 1 | Mã cửa hàng đã tồn tại hoặc địa chỉ Ví tổng không hợp lệ. | Hệ thống báo lỗi kiểm tra dữ liệu (HTTP 400/409) và yêu cầu Quản trị viên nhập lại. |


#### UC-09: Giám sát sự kiện ERC-20 Transfer, Cộng dồn & Công nhận đủ 40 xác nhận

| Thuộc tính | Giá trị | Thuộc tính | Giá trị |
| --- | --- | --- | --- |
| **ID and Name** | UC-09: Giám sát sự kiện ERC-20 Transfer, Cộng dồn & Công nhận đủ 40 xác nhận | **Date Created** | 26/11/2026 |
| **Created By** | Nhóm Phân tích Nghiệp vụ SPG | **Priority / Frequency** | P0 (Cao - Cốt lõi) / Liên tục theo từng khối mới trên mạng chuỗi khối |
| **Primary Actor** | Blockchain Watcher (Tiến trình giám sát chuỗi khối) | **Secondary Actor** | Ethereum Sepolia RPC, Cơ sở dữ liệu PostgreSQL, Webhook Worker, Transaction Worker |
| **Trigger (Vật lý)** | Tiến trình Blockchain Watcher kích hoạt chu kỳ quét khối mới từ nút Ethereum RPC hoặc khởi động lại từ điểm kiểm tra (block checkpoint) đã lưu trong cơ sở dữ liệu. | **Business Rules** | BR-05, BR-06, BR-07, BR-08, BR-09, BR-11, BR-12, BR-13, BR-22, BR-23, BR-28 |
| **Description** | Watcher theo dõi các sự kiện ERC-20 Transfer trên mạng Ethereum Sepolia, đọc bù các khối bị bỏ lỡ khi mất kết nối, chống ghi trùng sự kiện, kiểm tra thời hạn 15 phút theo thời điểm giao dịch vào block, cộng dồn các khoản chuyển đúng hạn đã đạt đủ 40 xác nhận và công nhận hóa đơn Đã thanh toán. | **Assumptions** | Ngưỡng công nhận thanh toán được chuẩn hóa thống nhất là đủ 40 xác nhận khối. |
| **Preconditions** | 1. Hợp đồng token ERC-20 thử nghiệm đã được cấu hình địa chỉ hợp lệ trên mạng Ethereum Sepolia.<br>2. Các địa chỉ ví hóa đơn (kể cả hóa đơn đang mở và hóa đơn cũ đã hết hạn/đã hủy) đều nằm trong danh sách theo dõi của hệ thống. | **Post-conditions** | **Success:**<br>1. Mỗi sự kiện chuyển token chỉ được ghi nhận duy nhất một lần theo bộ khóa (mạng, mã giao dịch, vị trí sự kiện).<br>2. Khi tổng các khoản đúng hạn đạt đủ 40 xác nhận bằng hoặc vượt giá trị hóa đơn: Hóa đơn chuyển sang Đã thanh toán (PAID), sự kiện Webhook và tác vụ Gom quỹ được lưu trong cùng một giao dịch cơ sở dữ liệu nguyên tử.<br>3. Tiến độ block đã đọc (last_scanned_block) được cập nhật an toàn để phục vụ đọc bù khi gián đoạn.<br>**Failed:**<br>1. Nếu mất kết nối tới Ethereum RPC: Watcher giữ nguyên điểm checkpoint cuối cùng đã lưu và tự động đọc bù ngay khi kết nối phục hồi. |
| **Alternative Flows** | 2A. Tiền chuyển vào block sau khi hóa đơn đã hết hạn (Tiền muộn) hoặc tiền chuyển vào hóa đơn cũ trong khi đơn hàng chưa thanh toán: Watcher ghi nhận số tiền thực nhận, giữ nguyên tiền tại Ví hóa đơn và chuyển hóa đơn sang Cần đối soát (NEEDS_RECONCILIATION) chờ Chủ shop quyết định.<br>2B. Tiền chuyển đến một hóa đơn cũ sau khi đơn hàng đó đã được thanh toán thành công bằng một hóa đơn mới: Watcher ghi nhận khoản tiền đến thêm, giữ tại Ví hóa đơn và tự động tạo Yêu cầu hoàn trả toàn bộ khoản đến thêm (đảm bảo một đơn hàng chỉ được công nhận và giao một lần).<br>4A. Tổng các khoản đúng hạn đã đủ 40 xác nhận lớn hơn giá trị hóa đơn (Chuyển thừa, VD: hóa đơn 20 token nhận 22 token): Hệ thống vẫn công nhận hóa đơn Đã thanh toán (doanh thu bán hàng = 20 token), đưa toàn bộ 22 token vào tác vụ gom quỹ, đồng thời ghi nhận khoản dư 2 token là nghĩa vụ phải hoàn và tự động tạo Yêu cầu hoàn tiền 2 token.<br>4B. Khoản chuyển đã đủ 40 xác nhận nhưng tổng tiền vẫn nhỏ hơn giá trị hóa đơn (Trả thiếu): Nếu còn hạn thì hiển thị số còn thiếu để khách chuyển bổ sung; nếu đã hết hạn thì chuyển hóa đơn sang Cần đối soát. | **Other Information** | Định danh sự kiện duy nhất bằng bộ ba (chain_id, tx_hash, log_index) giúp việc quét bù nhiều lần luôn đạt tính bất biến. |


**Normal Flow:**

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Watcher đọc số thứ tự khối đã lưu gần nhất từ cơ sở dữ liệu và truy vấn các khối mới cùng sự kiện Transfer từ đúng địa chỉ hợp đồng token ERC-20. | Nút Ethereum RPC trả về danh sách sự kiện Transfer và thông tin dấu thời gian của từng khối (block timestamp) [Exception 1]. |
| 2 | Watcher lọc các sự kiện có địa chỉ nhận trùng với địa chỉ Ví hóa đơn trong hệ thống và kiểm tra khóa định danh (mạng, mã giao dịch, vị trí sự kiện). | Nếu sự kiện đã được đọc trước đó, hệ thống bỏ qua việc tạo mới để đảm bảo mỗi sự kiện chỉ ghi nhận một lần [Alternative 2A]. Nếu là sự kiện mới, hệ thống lưu bản ghi khoản nhận và đối chiếu thời điểm giao dịch vào block với thời hạn hóa đơn. |
| 3 | Đối với các khoản chuyển vào block trước hoặc đúng hạn (block_timestamp <= expires_at), Watcher chuyển hóa đơn sang Đang xác nhận (CONFIRMING) và cập nhật số lượng xác nhận theo mỗi khối mới. | Giao diện Checkout hiển thị trực tiếp tiến độ x/40 xác nhận cho từng khoản chuyển (kể cả khi thời gian thực đã qua mốc 15 phút). |
| 4 | Khi một hoặc nhiều khoản chuyển đúng hạn đạt đủ 40 xác nhận, Watcher cộng dồn tổng số tiền của các khoản đã đủ 40 xác nhận. | Nếu tổng số tiền đã xác nhận đạt đúng giá trị hóa đơn [Alternative 4A, 4B]: Hệ thống mở giao dịch PostgreSQL nguyên tử để cập nhật hóa đơn sang Đã thanh toán (PAID), ghi bản ghi thông báo Webhook cần gửi và tạo tác vụ Gom quỹ. |


**Exceptions:**

| No | Cause | System Response |
| --- | --- | --- |
| 1 | Watcher mất kết nối mạng với Ethereum RPC hoặc tiến trình bị khởi động lại. | Khi hoạt động trở lại, Watcher đọc bù toàn bộ các khối tính từ tiến độ block đã lưu gần nhất và không bỏ sót hay nhân đôi bất kỳ giao dịch nào. |
| 2 | Phát hiện thay đổi nhánh khối (Block Reorg) làm thay đổi mã băm của khối đã đọc. | Watcher tự động đánh dấu lại khoản chuyển bị ảnh hưởng và tính toán lại số lượng xác nhận của các khoản đang trong giai đoạn Đang xác nhận. |


#### UC-10: Cấp phí ETH (Gas Top-up) & Tự động gom Token về Ví tổng

| Thuộc tính | Giá trị | Thuộc tính | Giá trị |
| --- | --- | --- | --- |
| **ID and Name** | UC-10: Cấp phí ETH (Gas Top-up) & Tự động gom Token về Ví tổng | **Date Created** | 26/11/2026 |
| **Created By** | Nhóm Phân tích Nghiệp vụ SPG | **Priority / Frequency** | P0 (Cao - Cốt lõi) / Mỗi khi có hóa đơn thanh toán thành công |
| **Primary Actor** | Transaction Worker (Tiến trình thực thi giao dịch chuỗi khối) | **Secondary Actor** | Dịch vụ Ký giao dịch (Signing Service), Ethereum Sepolia RPC, Cơ sở dữ liệu PostgreSQL |
| **Trigger (Vật lý)** | Transaction Worker nhận tác vụ gom quỹ mới từ hàng đợi sau khi hóa đơn đạt trạng thái Đã thanh toán (hoặc được Chủ shop chấp nhận đối soát và đã đủ 40 xác nhận). | **Business Rules** | BR-07, BR-08, BR-14, BR-17, BR-21, BR-24, BR-26, BR-28 |
| **Description** | Worker tự động ước tính phí mạng lưới, cấp ETH từ Ví cấp phí dùng chung cho Ví hóa đơn nếu thiếu, sau đó ký và phát giao dịch chuyển toàn bộ số token hợp lệ (bao gồm cả phần trả thừa nếu có) từ Ví hóa đơn về Ví tổng cố định của cửa hàng. | **Assumptions** | Dịch vụ ký quản lý khóa bí mật của Ví hóa đơn và Ví cấp phí tách biệt khỏi cơ sở dữ liệu nghiệp vụ. |
| **Preconditions** | 1. Hóa đơn đã ở trạng thái Đã thanh toán (PAID) và đủ 40 xác nhận.<br>2. Hóa đơn không bị đặt cờ tạm giữ gom quỹ (sweep_hold_flag = false) do đang có yêu cầu hủy đơn chờ Chủ shop duyệt. | **Post-conditions** | **Success:**<br>1. Toàn bộ số token cần gom tại Ví hóa đơn được chuyển thành công về đúng địa chỉ Ví tổng cố định của cửa hàng.<br>2. Trạng thái tác vụ gom chuyển sang Hoàn tất (COMPLETED); mã giao dịch cấp phí, mã giao dịch gom và chi phí phí ETH được ghi nhận theo đúng cửa hàng.<br>**Failed:**<br>1. Nếu Ví cấp phí hết ETH: Đơn hàng vẫn giữ nguyên trạng thái Đã thanh toán, tác vụ gom hiển thị Chờ cấp phí (AWAITING_GAS), báo Quản trị viên và tự động thử lại mỗi 60 giây. |
| **Alternative Flows** | 1A. Hóa đơn đang có yêu cầu hủy đơn chờ Chủ shop duyệt (sweep_hold_flag = true): Worker tạm hoãn tác vụ gom để tránh tranh chấp cùng một nguồn tiền với luồng hoàn tiền hủy đơn.<br>3A. Tiến trình Worker bị khởi động lại giữa chừng khi đang gửi giao dịch: Khi khởi động lại, Worker tự động đọc dữ liệu giao dịch đã ký và kiểm tra trạng thái giao dịch đang chờ trên chuỗi khối trước khi tiếp tục hoặc thay thế, tuyệt đối không phát sinh giao dịch trùng lặp. | **Other Information** | Trạng thái thanh toán của hóa đơn và trạng thái gom quỹ được theo dõi độc lập hoàn toàn. |


**Normal Flow:**

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Transaction Worker nhận tác vụ gom quỹ, kiểm tra cờ tạm giữ hủy đơn và khóa dành riêng số tiền cần gom trong cơ sở dữ liệu. | Hệ thống đảm bảo khoản tiền tại Ví hóa đơn được dành riêng cho tác vụ gom này, tránh hai tác vụ xử lý cùng một khoản tiền hai lần [Alternative 1A]. |
| 2 | Worker kiểm tra số dư ETH hiện tại của Ví hóa đơn và ước tính chi phí Gas cần thiết để gọi lệnh chuyển token ERC-20. | Nếu Ví hóa đơn chưa đủ ETH làm phí mạng lưới, Worker chuyển tác vụ sang Chờ cấp phí (AWAITING_GAS) và yêu cầu cấp ETH từ Ví cấp phí dùng chung [Exception 1]. |
| 3 | Dịch vụ Ký giao dịch cấp phát số thứ tự Nonce tuần tự cho Ví cấp phí, lưu bản ghi giao dịch đã ký trước khi phát và gửi ETH sang Ví hóa đơn. | Giao dịch cấp phí ETH được xác nhận trên mạng chuỗi khối; chi phí ETH cấp phát được ghi sổ cho cửa hàng sở hữu hóa đơn. |
| 4 | Sau khi Ví hóa đơn đã có đủ ETH, Dịch vụ Ký giao dịch cấp Nonce cho Ví hóa đơn, ký giao dịch chuyển toàn bộ số token (VD: cả 22 token nếu hóa đơn 20 nhận 22) về Ví tổng cố định của cửa hàng. | Giao dịch gom token được phát và xác nhận thành công trên chuỗi khối; Worker cập nhật trạng thái gom sang Hoàn tất (COMPLETED) và lưu mã giao dịch kèm chi phí Gas lên Dashboard. |


**Exceptions:**

| No | Cause | System Response |
| --- | --- | --- |
| 1 | Ví cấp phí ETH dùng chung không đủ số dư ETH để cấp cho Ví hóa đơn. | Hệ thống giữ nguyên trạng thái đơn hàng là Đã thanh toán (để cửa hàng vẫn chuẩn bị và giao hàng bình thường), hiển thị trạng thái gom là Chờ cấp phí trên Dashboard, phát cảnh báo cho Quản trị viên cổng và tự động thử lại mỗi 60 giây. |


#### UC-11: Thực thi giao dịch Hoàn tiền tự động hai nguồn trên Chuỗi khối

| Thuộc tính | Giá trị | Thuộc tính | Giá trị |
| --- | --- | --- | --- |
| **ID and Name** | UC-11: Thực thi giao dịch Hoàn tiền tự động hai nguồn trên Chuỗi khối | **Date Created** | 26/11/2026 |
| **Created By** | Nhóm Phân tích Nghiệp vụ SPG | **Priority / Frequency** | P0 (Cao - Cốt lõi) / Mỗi khi có yêu cầu hoàn tiền được Chủ shop phê duyệt |
| **Primary Actor** | Transaction Worker (Tiến trình thực thi giao dịch chuỗi khối) | **Secondary Actor** | Dịch vụ Ký giao dịch (Signing Service), Ethereum Sepolia RPC, Cơ sở dữ liệu PostgreSQL |
| **Trigger (Vật lý)** | Transaction Worker nhận tác vụ hoàn tiền đã được Chủ shop phê duyệt từ hàng đợi (hoặc từ bộ lập lịch tự động thử lại mỗi 60 giây). | **Business Rules** | BR-14, BR-15, BR-17, BR-18, BR-19, BR-20, BR-21, BR-26, BR-28 |
| **Description** | Worker thực thi chi trả hoàn tiền trên mạng chuỗi khối tới địa chỉ ví đã khóa cố định của khách hàng từ đúng nguồn tiền: hoàn trực tiếp từ Ví hóa đơn (nếu tiền còn giữ tại Ví hóa đơn) hoặc hoàn từ Ví hoàn tiền riêng của cửa hàng (nếu tiền gốc đã được gom về Ví tổng). | **Assumptions** | Worker khi khởi động lại sẽ đối chiếu giao dịch đang chờ trên RPC trước khi phát lại để không bao giờ hoàn tiền 2 lần. |
| **Preconditions** | 1. Yêu cầu hoàn tiền đã được Chủ shop phê duyệt, có địa chỉ ví khách nhận đã khóa cố định và số tiền hoàn lớn hơn 0. | **Post-conditions** | **Success:**<br>1. Khách hàng nhận đủ 100% số token được duyệt hoàn về địa chỉ ví đã đăng ký (cửa hàng chịu phí mạng lưới).<br>2. Yêu cầu hoàn tiền chuyển sang Hoàn tất (COMPLETED) kèm mã giao dịch (refund_tx_hash); nếu là hoàn tiền cho yêu cầu hủy đơn thì đơn hàng chuyển sang Đã hủy (CANCELLED).<br>**Failed:**<br>1. Nếu Ví hoàn tiền riêng của shop thiếu số dư token: Yêu cầu chuyển sang Chờ bổ sung tiền (AWAITING_FUNDS) và tự động kiểm tra lại mỗi 60 giây cho đến khi đủ số dư. |
| **Alternative Flows** | 2A. Nguồn hoàn là Ví hóa đơn (INVOICE_WALLET) hoặc Ví hoàn riêng nhưng ví đó đang thiếu ETH làm phí mạng lưới: Worker chuyển trạng thái yêu cầu hoàn sang Chờ cấp phí (AWAITING_GAS), tự động cấp ETH từ Ví cấp phí dùng chung (hạch toán phí cho shop) rồi thực hiện Bước 3. | **Other Information** | Khoản hoàn trả thừa chỉ hoàn đúng phần dư (VD: trả 22 cho hóa đơn 20 thì chỉ hoàn 2 token từ Ví hoàn riêng của shop). |


**Normal Flow:**

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Transaction Worker đọc thông tin Yêu cầu hoàn tiền đã duyệt và khóa dành riêng số tiền cần hoàn. | Hệ thống kiểm tra đảm bảo yêu cầu hoàn này chưa từng có giao dịch hoàn tất hoặc đang bay trên mạng chuỗi khối. |
| 2 | Worker kiểm tra nguồn ví trích hoàn đã được xác định (INVOICE_WALLET hoặc SHOP_REFUND_WALLET) và kiểm tra số dư token tại ví nguồn. | Ví nguồn có đủ số dư token cần hoàn [Exception 1] và Worker tiếp tục kiểm tra số dư ETH làm phí mạng lưới [Alternative 2A]. |
| 3 | Dịch vụ Ký giao dịch cấp phát Nonce theo ví nguồn, lưu bản ghi giao dịch đã ký trước khi phát và gửi lệnh ERC-20 transfer chuyển đúng số token được duyệt tới địa chỉ ví nhận hoàn của khách. | Mạng chuỗi khối xác nhận giao dịch hoàn tiền thành công và trả về mã giao dịch (refund_tx_hash). |
| 4 | Worker lưu mã giao dịch hoàn, ghi nhận chi phí phí ETH cho cửa hàng và cập nhật trạng thái Yêu cầu hoàn sang Hoàn tất (COMPLETED). | Nếu yêu cầu hoàn gắn với một yêu cầu hủy đơn hàng, hệ thống đồng thời chuyển trạng thái đơn hàng sang Đã hủy (CANCELLED) và thông báo cho Website Cửa hàng. |


**Exceptions:**

| No | Cause | System Response |
| --- | --- | --- |
| 1 | Nguồn hoàn là Ví hoàn tiền riêng của shop (SHOP_REFUND_WALLET) nhưng số dư token trong Ví hoàn riêng đang nhỏ hơn số tiền cần hoàn. | Worker chuyển trạng thái yêu cầu hoàn sang Chờ bổ sung tiền (AWAITING_FUNDS), hiển thị cảnh báo trên Dashboard của Chủ shop, tự động kiểm tra lại số dư mỗi 60 giây và tự động tiếp tục Bước 3 ngay khi đủ số dư. |


#### UC-12: Phát thông báo Webhook kết quả & Tự động thử lại theo lịch biểu

| Thuộc tính | Giá trị | Thuộc tính | Giá trị |
| --- | --- | --- | --- |
| **ID and Name** | UC-12: Phát thông báo Webhook kết quả & Tự động thử lại theo lịch biểu | **Date Created** | 26/11/2026 |
| **Created By** | Nhóm Phân tích Nghiệp vụ SPG | **Priority / Frequency** | P0 (Cao - Cốt lõi) / Mỗi khi có hóa đơn hoàn tất thanh toán, hoàn tiền hoặc hủy đơn |
| **Primary Actor** | Webhook Worker (Tiến trình gửi thông báo sự kiện) | **Secondary Actor** | Backend Website Cửa hàng (Shop A / Shop B), Cơ sở dữ liệu PostgreSQL |
| **Trigger (Vật lý)** | Bản ghi sự kiện thông báo mới (invoice.paid, order.cancelled, refund.completed) được ghi vào bảng Outbox trong cơ sở dữ liệu hoặc đến thời điểm thử lại theo lịch biểu. | **Business Rules** | BR-07, BR-25, BR-27, BR-28 |
| **Description** | Gửi thông báo Webhook có chữ ký xác thực từ Cổng thanh toán tới đúng Website Cửa hàng để cửa hàng tự động chuyển đơn hàng sang Chờ chuẩn bị hàng (hoặc Đã hủy). Nếu gửi thất bại, hệ thống tự động thử lại tối đa 5 lần theo lịch biểu cố định trước khi chuyển sang chờ gửi lại thủ công từ Dashboard. | **Assumptions** | Đồng hồ hệ thống giữa Cổng thanh toán và Website Cửa hàng được đồng bộ NTP để kiểm tra chữ ký và dấu thời gian. |
| **Preconditions** | 1. Cửa hàng đã cấu hình đường dẫn nhận Webhook (webhook_url) và khóa bí mật xác thực Webhook (webhook_secret).<br>2. Một sự kiện nghiệp vụ đã được ghi nhận cùng giao dịch cơ sở dữ liệu với thay đổi trạng thái hóa đơn/hoàn tiền. | **Post-conditions** | **Success:**<br>1. Website Cửa hàng xác minh đúng nguồn thông báo, chỉ xử lý mỗi mã sự kiện (event_id) duy nhất một lần và tự động chuyển đơn hàng sang Chờ chuẩn bị hàng (khi hóa đơn Đã thanh toán).<br>2. Bản ghi Webhook trên Cổng thanh toán chuyển sang trạng thái Thành công (SUCCEEDED).<br>**Failed:**<br>1. Sau 5 lần tự động gửi lại vẫn thất bại: Bản ghi Webhook chuyển sang trạng thái Hết lượt tự gửi (EXHAUSTED) để Chủ shop hoặc Quản trị viên cổng bấm gửi lại từ Dashboard. |
| **Alternative Flows** | 2A. Website Cửa hàng nhận lại một sự kiện có event_id đã từng được xử lý thành công trước đó: Website Cửa hàng không cập nhật lặp trạng thái đơn hàng mà trả về ngay HTTP 200 OK để đảm bảo tính bất biến (idempotent). | **Other Information** | Công nhận thanh toán và lưu bản ghi thông báo Webhook cần gửi luôn nằm trong cùng một giao dịch PostgreSQL (Transactional Outbox). |


**Normal Flow:**

| Step | Actor Action | System Response |
| --- | --- | --- |
| 1 | Webhook Worker lấy sự kiện đang ở trạng thái Chờ gửi (PENDING) hoặc Chờ gửi lại (RETRY_SCHEDULED) và chuyển sang Đang gửi (SENDING). | Worker đóng gói dữ liệu sự kiện kèm mã định danh sự kiện duy nhất (event_id) và tạo chữ ký xác thực HMAC bằng khóa bí mật của cửa hàng tương ứng. |
| 2 | Worker gửi yêu cầu HTTP POST tới đường dẫn Webhook của đúng cửa hàng sở hữu đơn hàng. | Backend Website Cửa hàng kiểm tra chữ ký xác thực nguồn thông báo và kiểm tra mã event_id trong bảng chống xử lý trùng [Alternative 2A]. |
| 3 | Website Cửa hàng ghi nhận sự kiện, tự động chuyển trạng thái đơn hàng sang Chờ chuẩn bị hàng (đối với sự kiện thanh toán thành công) và phản hồi mã HTTP 2xx. | Webhook Worker ghi nhận mã phản hồi và cập nhật trạng thái bản ghi Webhook sang Thành công (SUCCEEDED) [Exception 1]. |


**Exceptions:**

| No | Cause | System Response |
| --- | --- | --- |
| 1 | Website Cửa hàng ngừng hoạt động, quá thời gian chờ (timeout) hoặc trả về mã lỗi HTTP 4xx/5xx. | Webhook Worker tăng biến đếm số lần thử và lên lịch gửi lại tối đa 5 lần với thời gian chờ lần lượt giữa các lượt là: Lần 1 sau 10 giây, Lần 2 sau 30 giây, Lần 3 sau 1 phút, Lần 4 sau 5 phút và Lần 5 sau 15 phút. Nếu hết cả 5 lượt vẫn lỗi, hệ thống chuyển trạng thái sang Hết lượt tự gửi (EXHAUSTED). |


### 4.4. Danh mục Yêu cầu Chức năng (`Functional Requirements — FR-01..FR-24`)

| Mã FR | Tên Yêu cầu chức năng | Đặc tả chi tiết | Ánh xạ UC | Ưu tiên |
| --- | --- | --- | --- | --- |
| FR-01 | Quản lý đa cửa hàng & Cô lập dữ liệu (Multi-Tenant Isolation) | Hệ thống phải hỗ trợ nhiều cửa hàng độc lập (Shop A, Shop B) trên cùng một cổng; mỗi cửa hàng có mã riêng, tự đặt mã đơn hàng riêng (VD: SHOP-A-001, SHOP-B-001) và mọi truy vấn/thao tác ở backend bắt buộc gắn chặt với mã cửa hàng. | UC-04, UC-07, UC-08 | P0 |
| FR-02 | Khởi tạo cửa hàng, Chủ shop & Chốt Ví tổng cố định | Hệ thống phải cho phép Quản trị viên cổng tạo cửa hàng mới, tạo tài khoản Chủ shop, cấp khóa tích hợp API/Webhook và chốt cố định địa chỉ Ví tổng của cửa hàng ngay khi thêm cửa hàng. | UC-08 | P0 |
| FR-03 | Quản lý tài khoản Nhân viên & Phân quyền nội bộ Shop | Hệ thống phải cho phép Chủ shop tạo mới, xem danh sách và khóa/mở khóa tài khoản Nhân viên của shop mình; nhân viên chỉ được tra cứu hóa đơn, chuẩn bị hàng và tạo đề nghị hoàn tiền, không được quyền duyệt hoàn hay gia hạn. | UC-04, UC-07 | P1 |
| FR-04 | Xác thực Backend Shop & Tạo hóa đơn chống bấm lặp | Hệ thống phải nhận số tiền tạo hóa đơn từ backend cửa hàng đã xác thực; nếu khách bấm Thanh toán nhiều lần khi hóa đơn hiện có vẫn đang hiệu lực thì phải mở lại hóa đơn hiện có thay vì tạo lượt mới. | UC-01 | P0 |
| FR-05 | Dẫn xuất địa chỉ nhận riêng bằng Ví HD BIP44 | Mỗi lượt thanh toán mới phải được cấp một mã hóa đơn duy nhất và một địa chỉ ví nhận riêng biệt dẫn xuất từ khóa công khai chuẩn HD BIP44 cùng thời hạn thanh toán 15 phút. | UC-01 | P0 |
| FR-06 | Tạo lượt thanh toán mới khi hóa đơn cũ hết hạn chưa nhận tiền | Khi một hóa đơn đã hết hạn 15 phút mà chưa nhận khoản tiền nào, hệ thống phải cho phép tạo lượt thanh toán mới cho cùng đơn hàng với mã hóa đơn mới và địa chỉ ví HD mới, đồng thời vẫn tiếp tục theo dõi địa chỉ cũ. | UC-01, UC-09 | P1 |
| FR-07 | Giao diện Checkout kết nối Ví Web3 & Mã QR | Trang Checkout phải hỗ trợ kết nối ví khách hàng (wagmi/viem) để điền sẵn hợp đồng token, số tiền, địa chỉ nhận để khách ký trong ví, đồng thời hiển thị mã QR và địa chỉ để thanh toán bằng ví khác. | UC-02 | P0 |
| FR-08 | Hiển thị trực tiếp thông tin Hóa đơn & Tiến độ x/40 xác nhận | Trang Checkout phải hiển thị tên shop, mã đơn, token, mạng, số tiền cần trả, địa chỉ nhận, thời hạn, số đã nhận, số còn thiếu, tiến độ x/40 xác nhận, mã giao dịch, liên kết trình khám phá chuỗi khối và tự cập nhật khi khách quay lại trang. | UC-02 | P0 |
| FR-09 | Giám sát sự kiện ERC-20 Transfer, Đọc bù & Chống ghi trùng | Watcher phải đọc sự kiện Transfer từ đúng hợp đồng token, định danh duy nhất từng sự kiện bằng (mạng, mã giao dịch, vị trí sự kiện) để chỉ ghi nhận một lần, lưu tiến độ block đã đọc và tự đọc bù khi kết nối lại. | UC-09 | P0 |
| FR-10 | Xét thời hạn 15 phút theo thời điểm vào Block & Đếm 40 xác nhận | Thời hạn 15 phút của hóa đơn phải được xét theo thời điểm giao dịch được ghi vào block; giao dịch đã vào block trước hạn vẫn tiếp tục được theo dõi cho đủ 40 xác nhận ngay cả sau khi thời gian thực hết hạn. | UC-09 | P0 |
| FR-11 | Cộng dồn nhiều lần chuyển & Công nhận thanh toán nguyên tử | Hệ thống phải cộng dồn nhiều khoản chuyển vào cùng địa chỉ hóa đơn nhưng chỉ tính các khoản đúng hạn đã đạt đủ 40 xác nhận; khi tổng đạt giá trị hóa đơn thì công nhận Đã thanh toán và lưu sự kiện Webhook cần gửi trong cùng một giao dịch PostgreSQL. | UC-02, UC-09 | P0 |
| FR-12 | Xử lý thay đổi nhánh khối (Block Reorg Detection) | Watcher phải lưu mã băm khối (block hash) kèm tiến độ và phát hiện thay đổi block để tự động tính lại số xác nhận cho các khoản đang ở trạng thái Đang xác nhận. | UC-09 | P1 |
| FR-13 | Xử lý Trả thiếu trong hạn & Trả thiếu hết hạn (Cần đối soát) | Khi khách chuyển thiếu trong hạn, hệ thống phải hiển thị số còn thiếu để khách chuyển bổ sung vào cùng địa chỉ; nếu hết hạn mà vẫn thiếu thì giữ tiền tại Ví hóa đơn và chuyển sang Cần đối soát để Chủ shop chọn gia hạn hoặc hoàn. | UC-02, UC-05 | P0 |
| FR-14 | Gia hạn hóa đơn tối đa 1 lần (+15 phút) | Chủ shop chỉ được duyệt gia hạn tối đa 1 lần cho hóa đơn trả thiếu hết hạn, cộng thêm 15 phút tính từ thời điểm Chủ shop bấm duyệt; nếu sau gia hạn vẫn thiếu thì hóa đơn trở lại Cần đối soát để xử lý hoàn tiền. | UC-05 | P0 |
| FR-15 | Xử lý Chuyển thừa (Overpayment) & Tách bạch Doanh thu - Nghĩa vụ hoàn | Khi khách chuyển thừa và đủ 40 xác nhận, hệ thống phải công nhận đơn Đã thanh toán để chuẩn bị hàng, gom toàn bộ số thực nhận về Ví tổng, ghi nhận riêng phần dư là nghĩa vụ phải hoàn (không làm tăng doanh thu bán hàng) và tự động tạo yêu cầu hoàn phần dư. | UC-07, UC-09, UC-10 | P0 |
| FR-16 | Xử lý Tiền đến muộn & Tiền đến hóa đơn cũ sau khi đơn đã thanh toán | Tiền đến muộn sau hạn phải được giữ tại Ví hóa đơn chờ Chủ shop chấp nhận (đủ 40 xác nhận thì công nhận đơn & gom quỹ) hoặc từ chối (hoàn toàn bộ). Nếu tiền đến hóa đơn cũ sau khi đơn đã trả bằng hóa đơn mới thì tự động tạo yêu cầu hoàn toàn bộ khoản đến thêm. | UC-05, UC-09 | P0 |
| FR-17 | Tự động Cấp phí Gas ETH & Gom quỹ về Ví tổng | Worker phải ước tính phí Gas, cấp ETH từ Ví cấp phí dùng chung cho Ví hóa đơn nếu thiếu (ghi chi phí theo từng shop), chuyển token về Ví tổng của shop; nếu Ví cấp phí hết ETH thì đơn vẫn giữ Đã thanh toán, báo Quản trị viên và thử lại mỗi 60 giây. | UC-08, UC-10 | P0 |
| FR-18 | Xác minh chủ đơn hàng & Quản lý khóa địa chỉ ví nhận hoàn | Khách hàng phải dùng tài khoản mua hàng tại website shop để xác minh quyền gửi yêu cầu hoàn và nhập địa chỉ nhận hoàn trên trang hóa đơn; được phép sửa địa chỉ khi đang Chờ duyệt và hệ thống phải khóa cố định địa chỉ ngay sau khi Chủ shop duyệt. | UC-03, UC-06 | P0 |
| FR-19 | Phê duyệt hoàn tiền bất biến & Định tuyến hoàn tiền hai nguồn | Mỗi yêu cầu hoàn chỉ được thực hiện một lần kể cả khi Chủ shop bấm duyệt nhiều lần; hệ thống tự động chọn hoàn trực tiếp từ Ví hóa đơn (nếu tiền còn tại Ví hóa đơn) hoặc chi từ Ví hoàn tiền riêng của shop (nếu tiền đã gom). Nếu Ví hoàn riêng thiếu token thì chuyển Chờ bổ sung tiền và kiểm tra lại mỗi 60 giây. | UC-06, UC-11 | P0 |
| FR-20 | Quản lý Hủy đơn hàng & Tạm giữ tác vụ gom quỹ | Cho phép hủy ngay và đóng lượt thanh toán nếu chưa chuyển tiền; nếu đang xác nhận hoặc đã thanh toán (chưa chuẩn bị hàng) thì chuyển sang chờ Chủ shop duyệt hoàn, tạm giữ tác vụ gom quỹ để tránh tranh chấp nguồn tiền và chuyển đơn sang Đã hủy sau khi hoàn thành công. | UC-03, UC-06, UC-10 | P0 |
| FR-21 | Quản lý Nonce theo Ví ký, Dành riêng số tiền & Phục hồi Worker | Hệ thống phải quản lý Nonce tuần tự theo từng ví ký, dành riêng số tiền trước khi ký, lưu giao dịch đã ký trước khi phát lên mạng và kiểm tra giao dịch đang chờ khi Worker khởi động lại trước khi thay thế. | UC-10, UC-11 | P0 |
| FR-22 | Gửi thông báo Webhook tự động thử lại 5 lần & Gửi lại thủ công | Hệ thống phải gửi Webhook xác thực cho đúng shop để shop tự chuyển đơn sang Chờ chuẩn bị hàng; nếu thất bại thì thử lại tối đa 5 lần với thời gian chờ 10s, 30s, 1p, 5p, 15p; hết 5 lượt thì cho phép Chủ shop hoặc Quản trị viên gửi lại từ Dashboard. | UC-07, UC-08, UC-12 | P0 |
| FR-23 | Đồng bộ PostgreSQL với Hàng đợi Redis/BullMQ | Hệ thống phải đồng bộ trạng thái tác vụ trong PostgreSQL với hàng đợi Redis để mọi tác vụ chưa kịp đẩy vào Redis hoặc bị gián đoạn đều được quét phục hồi tự động. | UC-09, UC-10, UC-11, UC-12 | P1 |
| FR-24 | Bảng điều khiển (Dashboard) Chủ shop & Quản trị viên cổng | Cung cấp Dashboard cho Chủ shop (tổng tiền đã nhận, đã gom, chờ gom, phí ETH, cần đối soát, chờ duyệt hoàn, mở danh sách hóa đơn chi tiết) và Dashboard Quản trị cổng (tạo cửa hàng, cấp tích hợp, giám sát Ví cấp phí và xử lý lỗi tác vụ nền). | UC-07, UC-08 | P0 |


### 4.5. Danh mục Quy tắc Nghiệp vụ (`Business Rules — BR-01..BR-28`)

| Mã BR | Tên Quy tắc nghiệp vụ | Nội dung quy định bắt buộc |
| --- | --- | --- |
| BR-01 | Cô lập doanh nghiệp và phân quyền theo cửa hàng (Multi-Tenant Isolation) | Mỗi giao dịch mua hàng và hóa đơn chỉ thuộc duy nhất một cửa hàng (Shop A hoặc Shop B). Chủ shop và nhân viên của cửa hàng nào chỉ được phép xem và thao tác trên dữ liệu của cửa hàng đó; số thứ tự đơn hàng do từng cửa hàng tự đặt (VD: SHOP-A-001, SHOP-B-001). |
| BR-02 | Cố định địa chỉ Ví tổng của cửa hàng | Địa chỉ Ví tổng nhận tiền gom của mỗi cửa hàng được chốt ngay tại thời điểm Quản trị viên thêm cửa hàng và giữ cố định xuyên suốt trong phạm vi bản demo. |
| BR-03 | Định danh hóa đơn duy nhất và Địa chỉ nhận riêng HD BIP44 | Mỗi lượt thanh toán được Cổng thanh toán cấp một mã định danh hóa đơn duy nhất, một địa chỉ ví nhận riêng biệt dẫn xuất bằng chuẩn ví HD BIP44 từ thông tin công khai và thời hạn thanh toán mặc định là 15 phút. |
| BR-04 | Chống tạo trùng lượt thanh toán khi bấm lặp | Khi khách hàng bấm nút Thanh toán nhiều lần cho cùng một đơn hàng mà hóa đơn hiện tại vẫn đang còn hiệu lực, hệ thống phải mở lại hóa đơn hiện có, tuyệt đối không tạo thêm lượt thanh toán mới do bấm lặp. |
| BR-05 | Quy tắc xét hạn 15 phút theo thời điểm giao dịch vào Block | Thời hạn 15 phút của hóa đơn được xét căn cứ theo thời điểm giao dịch chuyển token được ghi vào khối (block timestamp), không xét theo thời điểm đạt đủ 40 xác nhận. Giao dịch đã vào block trước thời hạn vẫn tiếp tục chờ đủ 40 xác nhận sau khi đồng hồ hết hạn. |
| BR-06 | Quy tắc cộng dồn nhiều lần chuyển và Ngưỡng 40 xác nhận | Khách hàng có thể chuyển tiền nhiều lần vào cùng địa chỉ hóa đơn; các khoản nhận được cộng dồn nhưng chỉ những khoản chuyển đúng hạn và đã đạt đủ 40 xác nhận từ đúng hợp đồng token mới được dùng để công nhận thanh toán. |
| BR-07 | Điều kiện bắt đầu chuẩn bị hàng và Tính độc lập giữa Thanh toán với Gom quỹ | Trạng thái thanh toán và trạng thái gom tiền được theo dõi độc lập. Ngay khi hóa đơn đạt Đã thanh toán và cửa hàng nhận thông báo Webhook, đơn hàng tự động chuyển sang Chờ chuẩn bị hàng để bắt đầu giao hàng, kể cả khi tác vụ gom tiền đang ở trạng thái Chờ cấp phí. |
| BR-08 | Tách bạch Doanh thu bán hàng và Nghĩa vụ phải hoàn khi chuyển thừa | Khi khách chuyển thừa (VD: hóa đơn 20 token nhưng nhận 22 token), hệ thống công nhận thanh toán khi đủ 40 xác nhận, gom toàn bộ 22 token về Ví tổng, nhưng trên sổ sách và Dashboard phải thể hiện riêng Doanh thu bán hàng (20 token) và Nghĩa vụ phải hoàn (2 token) để khoản trả thừa không làm tăng doanh thu bán hàng. |
| BR-09 | Xử lý chuyển thiếu trong hạn và trả thiếu khi hết hạn | Khi khách chuyển thiếu trong thời hạn, hệ thống cộng dồn khoản đã nhận, hiển thị số tiền còn thiếu và cho phép chuyển bổ sung vào cùng địa chỉ. Nếu hết hạn mà vẫn thiếu thì chuyển hóa đơn sang Cần đối soát và giữ tiền tại Ví hóa đơn chờ Chủ shop quyết định gia hạn hoặc hoàn. |
| BR-10 | Giới hạn gia hạn hóa đơn tối đa một lần (+15 phút) | Chủ shop chỉ được phép gia hạn hóa đơn tối đa 01 lần duy nhất, thời gian gia hạn là thêm 15 phút tính từ thời điểm Chủ shop bấm duyệt. Nếu sau thời gian gia hạn vẫn chưa nhận đủ tiền, hóa đơn trở lại trạng thái Cần đối soát để xử lý hoàn tiền. |
| BR-11 | Xử lý khoản tiền chuyển muộn sau thời hạn | Khi tiền vào block sau thời hạn của hóa đơn, hệ thống ghi nhận số thực nhận, giữ nguyên tiền tại Ví hóa đơn và chờ Chủ shop quyết định: Nếu chấp nhận thì khi đủ 40 xác nhận sẽ công nhận thanh toán, chuyển đơn sang Chờ chuẩn bị hàng và đưa vào hàng đợi gom; nếu từ chối thì tạo yêu cầu hoàn toàn bộ số token đã nhận. |
| BR-12 | Tạo lượt thanh toán mới và Theo dõi liên tục địa chỉ hóa đơn cũ | Chỉ khi hóa đơn cũ đã hết hạn và chưa nhận được khoản tiền nào, khách mới được tạo lượt thanh toán mới với mã hóa đơn và địa chỉ mới cho cùng đơn. Mọi địa chỉ hóa đơn cũ (đã hết hạn hoặc đã hủy) vẫn tiếp tục được Watcher theo dõi để phát hiện tiền đến sau. |
| BR-13 | Nguyên tắc một đơn hàng chỉ được công nhận và giao một lần | Nếu tiền chuyển đến hóa đơn cũ sau khi đơn hàng đó đã được thanh toán bằng một hóa đơn mới (hoặc nhiều lượt của cùng một đơn nhận tiền đồng thời), hệ thống chỉ công nhận thanh toán cho đơn hàng đúng một lần và tự động tạo yêu cầu hoàn trả toàn bộ khoản tiền đến thêm. |
| BR-14 | Quy tắc định tuyến hai nguồn tiền hoàn (Ví hóa đơn vs Ví hoàn riêng) | Các khoản tiền trả thiếu, trả muộn hoặc tiền đến thêm vào hóa đơn cũ đang được giữ tại Ví hóa đơn thì khi hoàn sẽ được chi trả trực tiếp từ chính Ví hóa đơn đó (cấp ETH khi cần). Các khoản cần hoàn mà tiền gốc đã được gom về Ví tổng (như hoàn phần dư trả thừa hoặc hủy đơn sau khi đã gom) phải được chi trả từ Ví hoàn tiền riêng của cửa hàng. |
| BR-15 | Phân tách thẩm quyền giữa Nhân viên shop và Chủ shop trong hoàn tiền | Hệ thống hoặc Nhân viên shop chỉ có quyền khởi tạo đề nghị hoàn tiền kèm số tiền và lý do; duy nhất Chủ shop của cửa hàng đó mới có thẩm quyền phê duyệt hủy đơn có tiền, phê duyệt đối soát và phê duyệt chi hoàn tiền. |
| BR-16 | Xác minh chủ đơn hàng và Khóa cố định địa chỉ ví nhận hoàn sau khi duyệt | Khách hàng bắt buộc xác minh bằng tài khoản mua hàng tại website cửa hàng để cung cấp địa chỉ ví nhận hoàn trên trang hóa đơn. Khách được phép chỉnh sửa địa chỉ khi yêu cầu hoàn đang ở trạng thái Chờ duyệt; ngay sau khi Chủ shop bấm duyệt, địa chỉ nhận hoàn bị khóa cố định cho yêu cầu đó. |
| BR-17 | Quy tắc chịu phí mạng lưới và Hạch toán Ví cấp phí ETH dùng chung | Trong bản demo, Ví cấp phí ETH được dùng chung cho cổng thanh toán nhưng toàn bộ chi phí ETH cấp ra được ghi nhận riêng theo từng cửa hàng. Cửa hàng chịu chi phí phí mạng lưới cho giao dịch hoàn tiền để khách hàng nhận đủ 100% số token được duyệt hoàn. |
| BR-18 | Chống thực thi hoàn tiền lặp khi bấm duyệt nhiều lần | Mỗi yêu cầu hoàn tiền chỉ được thực thi giao dịch chuỗi khối duy nhất một lần kể cả khi Chủ shop bấm nút Duyệt lặp lại nhiều lần; các lần bấm lặp chỉ trả về tiến độ của yêu cầu hiện có. |
| BR-19 | Quy tắc tính số tiền hoàn theo từng trường hợp nghiệp vụ | Đối với khoản hoàn trả thừa, hệ thống chỉ hoàn đúng phần tiền dư vượt giá trị hóa đơn. Đối với yêu cầu hủy đơn hoặc từ chối thanh toán (trả thiếu hết hạn / trả muộn / trùng lượt), hệ thống hoàn lại toàn bộ số tiền thực nhận được duyệt tương ứng. |
| BR-20 | Chính sách hủy đơn hàng theo từng thời điểm phát sinh tiền | Khi chưa chuyển tiền: cho phép khách hủy ngay và đóng lượt thanh toán (vẫn theo dõi ngầm địa chỉ). Khi đã phát hiện tiền đang xác nhận hoặc đã thanh toán nhưng chưa chuẩn bị hàng: khách gửi Yêu cầu hủy, hệ thống chờ đủ xác nhận để Chủ shop duyệt hoàn; chỉ sau khi giao dịch hoàn tiền thành công thì đơn hàng mới chuyển sang Đã hủy. |
| BR-21 | Tạm giữ tác vụ gom quỹ khi có yêu cầu hủy đơn chờ duyệt | Khi một hóa đơn phát sinh yêu cầu hủy đơn đang chờ Chủ shop phê duyệt, hệ thống tự động tạm giữ tác vụ gom quỹ của hóa đơn đó để tránh tranh chấp cùng một nguồn tiền giữa luồng gom và luồng hoàn. |
| BR-22 | Duy trì theo dõi khi khách đóng trang và Đọc bù khi Watcher mất kết nối | Khi khách hàng đóng trình duyệt, hệ thống vẫn tiếp tục theo dõi chuỗi khối bình thường. Khi Watcher mất kết nối rồi hoạt động lại, Watcher bắt buộc đọc bù từ tiến độ block đã lưu gần nhất. |
| BR-23 | Chống ghi nhận trùng sự kiện chuỗi khối | Mỗi sự kiện chuyển token trên chuỗi khối được định danh duy nhất bởi bộ ba (mạng, mã giao dịch, vị trí sự kiện - log_index); nếu sự kiện được đọc lại khi quét bù thì hệ thống chỉ ghi nhận đúng một lần. |
| BR-24 | Cơ chế tự động thử lại mỗi 60 giây khi thiếu phí ETH hoặc thiếu Token hoàn | Khi Ví cấp phí hết ETH (tác vụ gom giữ Chờ cấp phí, đơn giữ Đã thanh toán, báo Quản trị viên) hoặc khi Ví hoàn tiền riêng của shop thiếu số dư token (yêu cầu hoàn chuyển Chờ bổ sung tiền), hệ thống tự động kiểm tra và thử lại định kỳ mỗi 60 giây và tiếp tục ngay khi đủ số dư. |
| BR-25 | Chính sách thử lại Webhook 5 bậc và Gửi lại thủ công | Khi gửi Webhook cho cửa hàng thất bại, hệ thống tự động gửi lại tối đa 5 lần với khoảng thời gian chờ lần lượt là 10 giây, 30 giây, 1 phút, 5 phút và 15 phút giữa các lượt. Khi hết 5 lượt tự động, trạng thái chuyển sang Hết lượt tự gửi để Chủ shop hoặc Quản trị viên gửi lại từ Dashboard. |
| BR-26 | Quản lý Nonce theo ví ký, Dành riêng số tiền và Phục hồi Worker | Hệ thống quản lý Nonce tuần tự theo từng ví ký để hai tác vụ đồng thời không dùng chung Nonce; dành riêng số tiền cho tác vụ gom hoặc hoàn trước khi ký; lưu giao dịch đã ký trước khi phát và kiểm tra giao dịch đang chờ khi Worker khởi động lại trước khi thay thế. |
| BR-27 | Xác thực nguồn tạo hóa đơn và Chống xử lý trùng Webhook tại Shop | Số tiền tạo hóa đơn bắt buộc lấy từ yêu cầu của backend cửa hàng đã xác thực (không nhận trực tiếp từ trình duyệt khách). Ngược lại, website cửa hàng phải xác minh chữ ký nguồn thông báo Webhook và chỉ ghi nhận mỗi mã sự kiện Webhook một lần. |
| BR-28 | Bảo toàn tính nhất quán giữa PostgreSQL và Hàng đợi | Việc công nhận thanh toán và lưu thông báo cần gửi phải thực hiện trong cùng một giao dịch PostgreSQL; đồng thời dữ liệu tác vụ trong PostgreSQL được đồng bộ với hàng đợi Redis để tác vụ chưa kịp đẩy vào Redis có thể được phục hồi đầy đủ. |


### 4.6. Tiêu chí Nghiệm thu theo User Story (`Acceptance Criteria — AC-US-01..AC-US-14`)

| Mã AC | Mã US | Given (Tiền điều kiện) | When (Hành động) | Then (Kết quả nghiệm thu) |
| --- | --- | --- | --- | --- |
| AC-US-01 | US-01 | Given khách hàng đã đăng nhập vào Website Shop A và có đơn hàng SHOP-A-001 trị giá 20 token chưa thanh toán | When khách hàng nhấn nút 'Thanh toán bằng Stablecoin' lần đầu và sau đó bấm lặp lại nút này thêm 2 lần nữa trong khi hóa đơn còn hạn | Then hệ thống chỉ tạo duy nhất 01 hóa đơn với 01 địa chỉ ví HD BIP44 riêng (hạn 15 phút) ở lần bấm đầu tiên và mở lại đúng hóa đơn hiện có ở các lần bấm lặp. |
| AC-US-02 | US-02 | Given khách hàng đang mở Trang Checkout của hóa đơn 20 token và kết nối ví Web3 (hoặc quét mã QR) | When khách hàng ký gửi giao dịch chuyển token và giao dịch được đưa vào block trên mạng Ethereum Sepolia (kể cả khi khách đóng trang rồi mở lại) | Then Trang Checkout hiển thị trạng thái Đang xác nhận, mã giao dịch, liên kết trình khám phá và cập nhật chính xác tiến độ x/40 xác nhận cho đến khi đạt 40/40. |
| AC-US-03 | US-03 | Given hóa đơn 20 token đang còn trong thời hạn 15 phút và khách hàng đã chuyển lần 1 là 12 token (đạt 40/40 xác nhận) | When khách hàng chuyển bổ sung lần 2 là 8 token vào cùng địa chỉ hóa đơn trước khi hết hạn và khoản 8 token cũng đạt đủ 40/40 xác nhận | Then hệ thống cộng dồn hai khoản (12 + 8 = 20 token) và chỉ chuyển trạng thái hóa đơn sang Đã thanh toán sau khi tổng các khoản đã đủ 40 xác nhận đạt đủ 20 token. |
| AC-US-04 | US-04 | Given hóa đơn cũ của đơn hàng SHOP-A-004 đã hết thời hạn 15 phút và số tiền thực nhận bằng 0 | When khách hàng nhấn nút 'Tạo lượt thanh toán mới' cho đơn hàng đó (và giả sử sau khi hóa đơn mới đã thanh toán thì có tiền chuyển muộn vào địa chỉ hóa đơn cũ) | Then hệ thống cấp hóa đơn mới kèm địa chỉ ví HD mới để thanh toán đơn hàng, đồng thời vẫn phát hiện khoản tiền đến sau ở hóa đơn cũ và tự động tạo yêu cầu hoàn toàn bộ khoản đến thêm (đơn chỉ giao 1 lần). |
| AC-US-05 | US-05 | Given đơn hàng có yêu cầu hoàn tiền đang mở (hoặc khách gửi yêu cầu hủy đơn) và khách đã đăng nhập tài khoản mua hàng sở hữu đơn đó tại Website Shop | When khách hàng nhập địa chỉ ví nhận hoàn rồi sửa lại địa chỉ khi trạng thái là Chờ duyệt, sau đó Chủ shop bấm Phê duyệt hoàn và khách thử sửa địa chỉ một lần nữa | Then hệ thống cho phép lưu và sửa địa chỉ khi đang Chờ duyệt, nhưng khóa cứng địa chỉ ngay sau khi Chủ shop duyệt và từ chối mọi thao tác sửa sau thời điểm duyệt. |
| AC-US-06 | US-06 | Given một người dùng đăng nhập bằng tài khoản Nhân viên của Shop A | When nhân viên này tra cứu hóa đơn, cập nhật chuẩn bị hàng, tạo đề nghị hoàn tiền và thử truy cập dữ liệu của Shop B hoặc thử gọi chức năng Duyệt hoàn tiền | Then hệ thống cho phép tra cứu/chuẩn bị hàng/tạo đề nghị hoàn cho các đơn của Shop A, nhưng chặn hoàn toàn việc xem dữ liệu Shop B cũng như chặn quyền phê duyệt hoàn tiền. |
| AC-US-07 | US-07 | Given hóa đơn trị giá 20 token của Shop A nhận được khoản chuyển 22 token đúng hạn và đã đủ 40 xác nhận | When Chủ shop A mở Dashboard để kiểm tra số liệu doanh thu, tiền gom và nghĩa vụ hoàn (và Chủ shop B mở Dashboard của Shop B) | Then Dashboard Shop A ghi nhận Doanh thu bán hàng tăng đúng 20 token, Tiền gom là 22 token, Nghĩa vụ phải hoàn tách riêng là 2 token, và Chủ shop B không nhìn thấy bất kỳ dữ liệu nào của Shop A. |
| AC-US-08 | US-08 | Given Shop A có 01 hóa đơn trả thiếu hết hạn (nhận 12/20 token, chưa từng gia hạn) và 01 hóa đơn nhận tiền muộn sau thời hạn 15 phút | When Chủ shop A bấm 'Gia hạn' cho hóa đơn trả thiếu (rồi thử bấm gia hạn lần 2 sau khi hết hạn mới) và chọn 'Chấp nhận' hoặc 'Từ chối' cho hóa đơn trả muộn | Then hóa đơn trả thiếu chỉ được gia hạn đúng 1 lần (+15 phút từ lúc duyệt) và quay lại Cần đối soát để hoàn nếu vẫn thiếu; hóa đơn trả muộn nếu chấp nhận sẽ được công nhận & gom quỹ khi đủ 40 xác nhận, nếu từ chối sẽ tạo yêu cầu hoàn từ Ví hóa đơn. |
| AC-US-09 | US-09 | Given một yêu cầu hoàn tiền đã có địa chỉ ví khách nhận ở trạng thái Chờ duyệt | When Chủ shop nhấn nút 'Duyệt hoàn tiền' liên tiếp 3 lần (bấm lặp) | Then hệ thống chỉ tạo và thực thi duy nhất 01 giao dịch hoàn tiền trên chuỗi khối từ đúng nguồn ví (Ví hóa đơn hoặc Ví hoàn riêng của shop) và trả về tiến độ hiện có cho các lần bấm lặp. |
| AC-US-10 | US-10 | Given Chủ shop A đang ở màn hình Quản lý nhân viên và có một thông báo Webhook đã thất bại hết 5 lượt tự động (Hết lượt tự gửi) | When Chủ shop A khóa tài khoản của một nhân viên và nhấn nút 'Gửi lại' trên bản ghi Webhook đó | Then tài khoản nhân viên bị khóa quyền truy cập ngay lập tức và bản tin Webhook được gửi lại thành công tới Website Shop A để đồng bộ trạng thái đơn hàng. |
| AC-US-11 | US-11 | Given Quản trị viên cổng đăng nhập vào màn hình Quản trị Cổng (UI-07) | When Quản trị viên khởi tạo Shop A và Shop B kèm tài khoản Chủ shop, cấu hình Webhook và địa chỉ Ví tổng cho từng shop | Then cả hai cửa hàng được tạo độc lập với khóa tích hợp riêng, Ví hoàn riêng và địa chỉ Ví tổng được chốt cố định trong suốt quá trình vận hành demo. |
| AC-US-12 | US-12 | Given một hóa đơn đã đạt Đã thanh toán nhưng Ví cấp phí ETH dùng chung của cổng đang cạn số dư ETH | When tác vụ gom quỹ được kích hoạt trong lúc thiếu ETH và sau đó Quản trị viên nạp bổ sung ETH vào Ví cấp phí | Then đơn hàng vẫn giữ nguyên trạng thái Đã thanh toán (để shop chuẩn bị hàng), Dashboard hiển thị Chờ cấp phí kèm cảnh báo cho Quản trị viên, và Worker tự động thử lại mỗi 60 giây để hoàn tất gom quỹ sau khi có ETH. |
| AC-US-13 | US-13 | Given tiến trình Blockchain Watcher bị mất kết nối mạng trong 5 phút trong khi có giao dịch thanh toán của khách đã vào block trước hạn 15 phút | When Watcher kết nối lại với Ethereum RPC và quét lại các block từ tiến độ đã lưu (bao gồm cả các sự kiện đã đọc trước đó) | Then Watcher đọc bù đầy đủ các block bị lỡ, chỉ ghi nhận mỗi sự kiện đúng 1 lần, tiếp tục đếm đủ 40 xác nhận cho giao dịch vào block trước hạn và gửi Webhook chuyển đơn sang Chờ chuẩn bị hàng đúng 1 lần. |
| AC-US-14 | US-14 | Given Chủ shop đã duyệt yêu cầu hoàn 2 token trả thừa (nguồn từ Ví hoàn riêng của shop) nhưng Ví hoàn riêng đang chỉ còn 0.5 token, hoặc tiến trình Worker bị khởi động lại giữa lúc đang xử lý | When hệ thống kiểm tra số dư Ví hoàn riêng và sau đó shop nạp bổ sung đủ token (hoặc Worker khởi động lại xong) | Then yêu cầu hoàn chuyển sang Chờ bổ sung tiền, tự động kiểm tra mỗi 60 giây và phát giao dịch hoàn đủ 2 token ngay khi đủ số dư; khi Worker khởi động lại sẽ kiểm tra giao dịch đang chờ và Nonce đã lưu để hoàn tất mà không phát sinh giao dịch trùng. |


---
## 5. Giao diện & Trải nghiệm người dùng (`UI/UX & Screen Flow`)

### 5.1. Sơ đồ Luồng màn hình (`Screen Flow Diagram`)

![Hình 5.1 — Sơ đồ Luồng màn hình](docs/assets/diagrams/ui_00_screen_flow.png)


### 5.2. Hệ thống Design Tokens & Quy chuẩn Giao diện

| Nhóm Token | Biến CSS | Giá trị | Quy chuẩn áp dụng |
| --- | --- | --- | --- |
| Color — Primary Brand Teal | --spg-color-primary | #0F766E (RGB: 15, 118, 110) | Màu chủ đạo cho thanh tiêu đề bảng, nút hành động chính (Thanh toán, Duyệt hoàn, Gia hạn) và trạng thái kết nối ví. |
| Color — Dark Header Slate | --spg-color-header | #0F172A (RGB: 15, 23, 42) | Thanh điều hướng trên cùng (Topbar) của Storefront, Checkout, Merchant Dashboard và Admin Console. |
| Color — Success Confirmed | --spg-color-success | #15803D / Nền #DCFCE7 | Hiển thị trạng thái Đã thanh toán (PAID), Đủ 40/40 xác nhận, Gom tiền Hoàn tất và Webhook Thành công. |
| Color — Warning / Confirming | --spg-color-warning | #B45309 / Nền #FEF3C7 | Hiển thị trạng thái Đang xác nhận (x/40), Trả thiếu (UNDERPAID), Cần đối soát, Chờ cấp phí ETH và Chờ bổ sung tiền. |
| Color — Danger / Rejected | --spg-color-danger | #B91C1C / Nền #FEE2E2 | Hiển thị trạng thái Hết hạn (EXPIRED), Đã hủy, Từ chối hoàn, Hết lượt tự gửi Webhook (5/5) và nút Khóa nhân viên. |
| Typography — UI Sans-Serif | --spg-font-sans | Inter / Segoe UI /Calibri, 13px–18px | Phông chữ giao diện chuẩn, độ tương phản cao, hiển thị rõ số liệu tài chính và trạng thái đơn hàng. |
| Typography — Blockchain Mono | --spg-font-mono | Consolas / JetBrains Mono, 12.5px | Hiển thị địa chỉ ví Ethereum (42 ký tự hex), mã giao dịch (TxHash), số thứ tự Block, đường dẫn HD BIP44 và mã hóa đơn. |
| Layout — Desktop Viewport | --spg-viewport | 1440x900px (Grid 12 cột, Gap 22px) | Bố cục bàn làm việc không cuộn ngang, phân tách rõ cột thông tin hóa đơn và cột tiến độ chuỗi khối trực tiếp (SSE). |


### 5.3. Bảng đặc tả chi tiết các màn hình (`UI-00` đến `UI-07`)

| Mã UI | Tên màn hình | Vai trò | Thành phần hiển thị & Hành vi tương tác | Truy vết |
| --- | --- | --- | --- | --- |
| UI-00 | Cửa hàng, Left Sidebar, Giỏ hàng & Đặt đơn (shop-web) | Khách hàng | Giao diện tiếng Anh hoàn chỉnh với Left Sidebar cố định (Điều hướng, Danh mục kèm số lượng, Bộ lọc nhanh, Tóm tắt ví Web3), 10 sản phẩm/shop (Shop A TechGear Global / Shop B StyleHub Atelier) kèm thông số chi tiết (brand, warranty, deliveryEta, highlights, specs), Empty State có nút Reset Filters, Modal Đăng nhập (khachhang.a@techgear.vn / khachhang.b@fashionhub.vn), Widget Kết nối Ví MetaMask xem trước và Giỏ hàng trượt. | UC-01, FR-04, BR-01, BR-04 |
| UI-01 | Embedded Checkout trên Shop & Theo dõi x/40 xác nhận | Khách hàng | Nhúng trực tiếp trong shop-web (đã gỡ bỏ route /checkout/[invoiceCode] trùng lặp trên gateway-web), hiển thị 3 con số tách bạch, QR EIP-681 động, nút Copy Exact Remaining Amount, nút I've Paid — Check Status Now, tự khóa nút gửi & hiện Switch to Ethereum Sepolia khi ví sai mạng, tiến độ x/40 qua SSE và nút Back to My Orders khi hoàn tất. | UC-02, FR-07, FR-08, BR-05, BR-06 |
| UI-02 | Cổng Xác minh Chủ đơn & Cung cấp Địa chỉ Ví nhận hoàn tiền | Khách hàng | Nhúng chung trong Embedded Checkout, xác minh qua Signed Return Token từ phiên đăng nhập tại Shop, Stepper 5 bước tiến độ hoàn, hiển thị nguồn hoàn read-only, cho phép sửa địa chỉ khi Chờ duyệt và tự khóa cứng sau khi Chủ shop duyệt. | UC-03, FR-18, BR-16 |
| UI-03 | Màn hình Đơn hàng của tôi (My Orders trên Shop) | Khách hàng | Hiển thị danh sách đơn của đúng tài khoản đang đăng nhập kèm tìm kiếm, lọc trạng thái, nút sao chép mã đơn, nút Resume Checkout (đơn chờ trả), nút Retry Payment (đơn EXPIRED), nút View Invoice / TxHash cho mọi đơn đã có hóa đơn và nút Cancel / Refund Wallet. | UC-01, UC-03, UC-12, FR-06, FR-20 |
| UI-04 | Dashboard Tổng quan Cửa hàng (Merchant Operations) | Chủ Shop | Nền Fintech gradient + lưới chấm; Sidebar 240px + Topbar 64px; 7 thẻ KPI bấm lọc được (trong đó Total ETH Network Fees rút gọn còn 5 chữ số thập phân kèm tooltip giá trị gốc); ô tìm kiếm hóa đơn, lọc trạng thái và DetailDrawer có nút chuyển nhanh Go to Reconciliation / Force Sweep Now. | UC-07, FR-15, FR-24, BR-01, BR-08 |
| UI-05 | Bàn làm việc Đối soát, Gom quỹ & Webhook | Chủ Shop / Nhân viên Shop | Tab Đối soát (Extend +15m, Accept, Reject & Refund); Tab Gom quỹ hỗ trợ cấu hình Ngưỡng gom, lọc trạng thái, Force Sweep và Force Sweep All Pending; Tab Webhook có form Update Webhook URL, Send Test HMAC Webhook và Drawer xem JSON Payload. Tab Order Fulfillment cho Nhân viên có tìm kiếm, lọc trạng thái và nút Details. | UC-04, UC-05, UC-07, FR-13, FR-14, FR-16, FR-22, CR-04, CR-07 |
| UI-06 | Phê duyệt Hoàn tiền, Nhân viên, Sổ cái & Audit | Chủ Shop | Tab Hoàn tiền có bộ lọc trạng thái và cột link Refund TxHash trên Etherscan; Quản lý Nhân viên; Tab Sổ cái & Bảo mật có nút Refresh On-Chain Check, Export CSV, xoay vòng Secret và nút Export Audit CSV. | UC-06, UC-07, FR-03, FR-19, BR-14, BR-18, CR-06, CR-07, CR-08 |
| UI-07 | Bảng điều khiển Quản trị Cổng (Gateway Admin Console) | Quản trị viên Cổng | Nền Fintech gradient + lưới chấm; Fuel Gauge Ví cấp phí ETH (< 0.05 ETH cảnh báo đỏ), Watcher Block Lag, Webhook Reliability; Danh bạ Shop dạng Card có nút Suspend / Activate và sửa trực tiếp Webhook URL; Tab Tác vụ nền có bộ lọc Needs Attention và nút Retry All Pending/Failed; Global Audit Trail có Export Audit CSV. | UC-08, FR-01, FR-02, FR-17, FR-24, CR-05, CR-08 |


### 5.4. Ảnh chụp màn hình giao diện thực tế (`Captured UI Screenshots`)

![Hình 5.4a — Giao diện Website Cửa hàng UI-00 & UI-03](docs/assets/screenshots/ui_01_storefront_orders.png)

![Hình 5.4b — Giao diện Cổng Checkout & Hoàn tiền UI-01 & UI-02](docs/assets/screenshots/ui_02_gateway_checkout.png)

![Hình 5.4c — Giao diện Merchant Dashboard Chủ Shop UI-04, UI-05, UI-06](docs/assets/screenshots/ui_03_merchant_dashboard.png)

![Hình 5.4d — Giao diện Quản trị Cổng UI-07](docs/assets/screenshots/ui_04_admin_operations.png)


---
## 6. Kiến trúc & Thiết kế hệ thống chi tiết (`System Architecture & Detailed Design`)

### 6.1. Sơ đồ Thực thể Liên kết (`Mermaid ERD`)

![Hình 6.1 — Sơ đồ ERD](docs/assets/diagrams/erd_01_database_schema.png)


### 6.2. Kiến trúc Hệ thống, Component & Package

![Hình 6.2a — Sơ đồ Kiến trúc Tổng thể (Overall Architecture Design)](docs/assets/diagrams/arch_02_overall_architecture.png)

![Hình 6.2b — Sơ đồ Kiến trúc Component & Tiến trình nền](docs/assets/diagrams/arch_01_component_package.png)

| Tầng kiến trúc | Công nghệ đề xuất | Trách nhiệm cốt lõi | Xử lý sự cố & Phục hồi |
| --- | --- | --- | --- |
| 1. Tầng Giao diện & Kết nối Ví (Presentation & Web3 Client Layer) | Next.js (App Router), TypeScript, TailwindCSS, wagmi, viem, EventSource (SSE) | Phục vụ 2 Website cửa hàng mẫu (Shop A, Shop B), Trang Checkout cổng thanh toán và Dashboard (Chủ shop, Nhân viên, Quản trị viên cổng). Kết nối ví khách hàng để điền sẵn giao dịch ERC-20 hoặc hiển thị QR. | Khi khách đóng trang hoặc rớt mạng, kết nối lại trang Checkout sẽ tự động gọi API tải lại trạng thái mới nhất từ PostgreSQL và mở lại luồng SSE. |
| 2. Tầng Dịch vụ Nghiệp vụ & Phân quyền (Application API Layer) | Node.js, TypeScript, NestJS (Modular Monolith API Process) | Thực thi xác thực JWT/RBAC, cô lập dữ liệu theo merchant_id, xác thực chữ ký HMAC khi backend shop tạo hóa đơn, dẫn xuất địa chỉ công khai HD BIP44, đối soát, gia hạn, duyệt hoàn bất biến và ghi Transactional Outbox. | Mọi thao tác ghi trạng thái thanh toán và tạo sự kiện thông báo đều nằm trong giao dịch ACID của PostgreSQL; khóa chống bấm lặp ở cấp cơ sở dữ liệu. |
| 3. Tầng Giám sát Chuỗi khối (Blockchain Watcher Process) | Node.js Worker Process, ethers.js, Block Checkpoint & Reorg Engine | Quét sự kiện ERC-20 Transfer từ hợp đồng token trên Ethereum Sepolia, kiểm tra khóa duy nhất (chain_id, tx_hash, log_index), đối chiếu block timestamp với hạn 15 phút, cộng dồn và đếm đủ 40 xác nhận. | Lưu tiến độ last_scanned_block và block_hash vào PostgreSQL; khi mất kết nối RPC hoặc khởi động lại sẽ tự đọc bù từ block đã lưu và tính lại nếu có thay đổi block (reorg). |
| 4. Tầng Thực thi Giao dịch & Ký tách biệt (Transaction Worker & Signer) | Node.js Worker Process, BullMQ, ethers.js, Isolated Signing Service | Ước tính phí Gas, cấp ETH từ Ví cấp phí chung cho Ví hóa đơn, gom token về Ví tổng cố định của shop, hoặc hoàn tiền từ Ví hóa đơn / Ví hoàn riêng của shop. | Quản lý Nonce tuần tự theo từng ví ký, dành riêng số tiền trước khi ký, lưu giao dịch đã ký trước khi phát; tự thử lại mỗi 60 giây khi thiếu ETH hoặc thiếu token hoàn. |
| 5. Tầng Phát thông báo Sự kiện (Webhook Worker Process) | Node.js Worker Process, BullMQ Delayed Jobs, HMAC-SHA256 Signer | Đọc sự kiện từ bảng WEBHOOK_DELIVERIES, ký xác thực và gửi HTTP POST tới backend của đúng cửa hàng để tự động chuyển đơn sang Chờ chuẩn bị hàng. | Tự động thử lại tối đa 5 lần theo lịch chờ: 10 giây, 30 giây, 1 phút, 5 phút và 15 phút; hết 5 lượt chuyển sang EXHAUSTED chờ gửi lại từ Dashboard. |
| 6. Tầng Dữ liệu, Hàng đợi & Hạ tầng (Data & Container Infrastructure) | PostgreSQL 16 (Persistent Volume), Redis 7 (BullMQ), Docker Compose | Lưu trữ toàn bộ dữ liệu nghiệp vụ, sổ cái doanh thu tách biệt nghĩa vụ hoàn, tiến độ block, lịch sử giao dịch đã ký và hàng đợi tác vụ nền trong mạng nội bộ Docker. | Đồng bộ định kỳ giữa PostgreSQL và Redis để các tác vụ chưa kịp đẩy vào Redis khi sự cố vẫn được quét và phục hồi hoàn toàn. |



| Đường dẫn Package | Tên Module | Trách nhiệm chi tiết |
| --- | --- | --- |
| src/modules/merchant-access/ | Merchant & Access Module | Quản lý cửa hàng (Shop A, Shop B), tài khoản Chủ shop/Nhân viên/Khách, kiểm tra phân quyền RBAC theo merchant_id, quản lý khóa API và cấu hình Ví tổng cố định. |
| src/modules/payment-invoice/ | Payment & Invoice Module | Tạo hóa đơn từ yêu cầu xác thực của backend shop, chống bấm lặp tạo trùng, quản lý lượt thanh toán mới khi hết hạn, cộng dồn khoản nhận, công nhận Đã thanh toán và phát luồng SSE. |
| src/modules/hd-wallet/ | Wallet & Signing Module | Dẫn xuất địa chỉ nhận riêng theo chuẩn HD BIP44 (m/44'/60'/merchant'/0/index), quản lý Ví hóa đơn, Ví tổng, Ví hoàn riêng, Ví cấp phí chung, cấp phát Nonce theo ví và ký giao dịch tách biệt. |
| src/modules/blockchain-watcher/ | Blockchain Watcher Process | Quét sự kiện Transfer từ Ethereum Sepolia RPC, kiểm tra hợp đồng token, lưu tiến độ block, đọc bù khi mất kết nối, phát hiện thay đổi block và đếm tiến độ x/40 xác nhận. |
| src/modules/transaction-worker/ | Transaction Worker Process | Xử lý hàng đợi cấp phí Gas ETH, gom toàn bộ token hợp lệ về Ví tổng, hoàn tiền từ Ví hóa đơn hoặc Ví hoàn riêng, chu kỳ thử lại 60 giây và phục hồi giao dịch đang chờ khi khởi động lại. |
| src/modules/reconciliation-refund/ | Reconciliation & Refund Module | Xử lý hóa đơn Cần đối soát (gia hạn tối đa 1 lần +15 phút, chấp nhận hoặc từ chối tiền muộn), xác minh chủ đơn hàng, khóa địa chỉ ví nhận hoàn, duyệt hoàn bất biến và tạm giữ gom quỹ khi chờ hủy. |
| src/modules/webhook/ | Webhook Worker Module | Ghi nhận sự kiện Outbox cùng giao dịch DB, gửi thông báo Webhook có chữ ký HMAC cho shop, thực thi lịch thử lại 5 lần (10s, 30s, 1p, 5p, 15p) và hỗ trợ gửi lại thủ công từ Dashboard. |
| src/modules/reporting-audit/ | Reporting & Audit Module | Tổng hợp doanh thu bán hàng tách riêng nghĩa vụ phải hoàn, thống kê tiền đã gom, chờ gom, chi phí phí ETH theo từng shop và ghi nhận lịch sử thao tác (Audit Logs). |


### 6.3. Sơ đồ Hoạt động chuẩn UniHome 2022 (`Activity Diagrams`)

![Hình 6.3a — AD-01: Đặt hàng, Tạo hóa đơn Ví HD & Thanh toán 40 xác nhận](docs/assets/diagrams/ad_01_checkout_payment.png)

![Hình 6.3b — AD-02: Đối soát hóa đơn (Gia hạn 1 lần / Chấp nhận / Từ chối)](docs/assets/diagrams/ad_02_reconciliation.png)

![Hình 6.3c — AD-03: Quy trình Hoàn tiền hai nguồn](docs/assets/diagrams/ad_03_refund_process.png)

![Hình 6.3d — AD-04: Cấp phí Gas ETH & Tự động gom quỹ về Ví tổng](docs/assets/diagrams/ad_04_gas_and_sweep.png)


### 6.4. Sơ đồ Lớp miền nghiệp vụ (`Domain Class Diagram`)

![Hình 6.4 — Sơ đồ Lớp miền nghiệp vụ](docs/assets/diagrams/cls_01_domain_class.png)

| Tên Lớp | Thuộc tính / Phụ thuộc | Phương thức chính | Bất biến lớp (Invariants) |
| --- | --- | --- | --- |
| MerchantService | merchantRepo, configRepo, userRepo | createMerchant(), createStaffUser(), lockStaffUser(), verifyApiSignature() | Địa chỉ treasury_wallet_address không được phép thay đổi sau khi cửa hàng đã được khởi tạo trong bản demo (BR-02). Mọi truy vấn nhân viên phải khớp merchant_id. |
| HdWalletService | xpubMasterKey, signerVaultClient, walletAddrRepo | deriveInvoiceAddress(), reserveNextNonce(), estimateSweepGas(), signRawTransaction() | Dịch vụ tạo hóa đơn chỉ dùng khóa công khai dẫn xuất địa chỉ; khóa bí mật của Ví hóa đơn, Ví cấp phí và Ví hoàn được giữ tách biệt trong dịch vụ ký. Nonce của mỗi ví ký phải tăng nghiêm ngặt không trùng lặp (BR-26). |
| InvoicePaymentService | invoiceRepo, orderRepo, transferRepo, outboxRepo | createOrReuseInvoice(), processConfirmedTransfer(), extendInvoiceDeadline(), resolveLatePayment() | Một đơn hàng tại một thời điểm chỉ có tối đa 01 hóa đơn đang mở (chống bấm lặp). Gia hạn chỉ hợp lệ khi extension_count == 0 (tối đa 1 lần +15 phút). Công nhận PAID phải ghi đồng thời Outbox Webhook trong cùng giao dịch DB. |
| BlockchainWatcherService | rpcProvider, checkpointRepo, transferRepo, invoiceService | pollBlocksFromCheckpoint(), detectAndHandleReorg(), ingestTransferEvent(), updateConfirmations() | Khóa (chain_id, tx_hash, log_index) là duy nhất toàn hệ thống (BR-23). Thời hạn 15 phút chỉ so sánh với block_timestamp. Chỉ các khoản đúng hạn và confirmations >= 40 mới được cộng vào amount_confirmed_ontime. |
| SweepWorkerService | sweepTaskRepo, walletService, rpcProvider | enqueueSweepIfEligible(), executeGasTopup(), executeTokenSweep(), recoverInFlightTransactions() | Không được thực thi gom quỹ nếu invoice.sweep_hold_flag == true (đang chờ duyệt hủy đơn). Khi Ví cấp phí thiếu ETH, tác vụ giữ AWAITING_GAS, đơn vẫn giữ PAID và tự thử lại mỗi 60 giây. |
| RefundService | refundRepo, invoiceRepo, orderRepo, walletService | createRefundRequest(), submitCustomerRecipientAddress(), approveRefund(), executeRefundTransaction() | Khách chỉ sửa được recipient_address khi status == PENDING_APPROVAL (hoặc AWAITING_ADDRESS); ngay khi approveRefund() chạy, địa chỉ bị khóa cứng. Bấm approveRefund() nhiều lần chỉ tạo tối đa 1 giao dịch chuỗi khối. |
| WebhookDispatcherService | webhookRepo, httpClient, hmacSigner | scheduleOutboxEvent(), deliverWithBackoff(), manualReplay() | Lịch thử lại cố định 5 bậc: 10s, 30s, 1m, 5m, 15m. Sau lần thử thứ 5 thất bại, status bắt buộc chuyển sang EXHAUSTED và chỉ gửi lại khi có lệnh manualReplay() từ Chủ shop hoặc Quản trị viên. |


### 6.5. Sơ đồ Tuần tự & Sơ đồ Trạng thái Nghiệp vụ (`Sequence & State Machine Diagrams`)

![Hình 6.5a — SEQ-01: Thanh toán, 40 xác nhận, Webhook & Gom quỹ](docs/assets/diagrams/seq_01_normal_payment_sweep.png)

![Hình 6.5b — SEQ-02: Đối soát, Gia hạn & Hoàn tiền hai nguồn](docs/assets/diagrams/seq_02_reconciliation_refund.png)

![Hình 6.5c — State Machine Diagram: Vòng đời Hóa đơn, Gom tiền & Hoàn tiền](docs/assets/diagrams/stm_01_business_states.png)


### 6.6. Thiết kế Thuật toán & Lưu đồ Xử lý Nghiệp vụ Cốt lõi (`Flowchart`)

![Hình 6.6 — Lưu đồ Thuật toán Xét hạn 15p, Cộng dồn 40 xác nhận & Phân nhánh Đối soát](docs/assets/diagrams/flw_01_payment_decision_algo.png)


### 6.7. Từ điển Dữ liệu Vật lý (`Physical Database Data Dictionary`)

| Tên Bảng | Khóa chính (PK) | Cột dữ liệu, FK/UK & Ràng buộc CheckConstraint | Mục đích lưu trữ |
| --- | --- | --- | --- |
| 1. MERCHANTS | id (UUID, PK) | merchant_code (VARCHAR(32), UK, NOT NULL), name (VARCHAR(120), NOT NULL), status (VARCHAR(20), CHECK IN ('ACTIVE','SUSPENDED')), created_at (TIMESTAMPTZ) | Lưu danh sách các doanh nghiệp/cửa hàng độc lập tích hợp cổng (Shop A, Shop B). |
| 2. MERCHANT_CONFIGS | id (UUID, PK) | merchant_id (UUID, FK -> MERCHANTS.id, UK), treasury_wallet_address (VARCHAR(42), NOT NULL), refund_wallet_address (VARCHAR(42), NOT NULL), refund_derivation_index (INT, NOT NULL), api_key_id (VARCHAR(64), UK), api_secret_hash (VARCHAR(128)), webhook_url (VARCHAR(255)), webhook_secret_hash (VARCHAR(128)), sweep_threshold (NUMERIC(36,18), DEFAULT 0) | Cấu hình tích hợp, khóa xác thực API/Webhook, địa chỉ Ví tổng cố định, Ví hoàn tiền riêng và ngưỡng gom tự động (Threshold Sweep) của từng cửa hàng. |
| 3. USERS | id (UUID, PK) | merchant_id (UUID, FK -> MERCHANTS.id, NULLABLE cho GATEWAY_ADMIN), email (VARCHAR(150), UK, NOT NULL), password_hash (VARCHAR(255), NOT NULL), role (VARCHAR(30), CHECK IN ('GATEWAY_ADMIN','MERCHANT_OWNER','MERCHANT_STAFF','CUSTOMER')), status (VARCHAR(20), CHECK IN ('ACTIVE','LOCKED')), created_at (TIMESTAMPTZ) | Quản lý tài khoản Quản trị viên cổng, Chủ shop, Nhân viên shop và Khách hàng mua sắm. |
| 4. ORDERS | id (UUID, PK) | merchant_id (UUID, FK -> MERCHANTS.id, NOT NULL), customer_user_id (UUID, FK -> USERS.id, NOT NULL), merchant_order_code (VARCHAR(64), NOT NULL), amount_expected (NUMERIC(36,18), CHECK > 0), token_symbol (VARCHAR(20), NOT NULL), status (VARCHAR(30), CHECK IN ('PENDING_PAYMENT','AWAITING_FULFILLMENT','PREPARING','DELIVERED','CANCEL_REQUESTED','CANCELLED')), active_invoice_id (UUID, NULLABLE), created_at (TIMESTAMPTZ) | Đơn hàng của từng cửa hàng; ràng buộc duy nhất UK(merchant_id, merchant_order_code) cho phép mỗi shop tự đặt mã đơn như SHOP-A-001, SHOP-B-001. |
| 5. INVOICES | id (UUID, PK) | merchant_id (UUID, FK -> MERCHANTS.id), order_id (UUID, FK -> ORDERS.id), invoice_code (VARCHAR(40), UK), attempt_no (INT, CHECK >= 1), deposit_address (VARCHAR(42), UK, NOT NULL), derivation_index (INT, UK, NOT NULL), amount_expected (NUMERIC(36,18)), amount_received_total (NUMERIC(36,18), DEFAULT 0), amount_confirmed_ontime (NUMERIC(36,18), DEFAULT 0), amount_overpaid_liability (NUMERIC(36,18), DEFAULT 0), status (VARCHAR(30), CHECK IN ('PENDING_PAYMENT','UNDERPAID','CONFIRMING','PAID','EXPIRED','NEEDS_RECONCILIATION','CANCELLED')), extension_count (INT, DEFAULT 0, CHECK IN (0, 1)), sweep_hold_flag (BOOLEAN, DEFAULT FALSE), expires_at (TIMESTAMPTZ), extended_at (TIMESTAMPTZ, NULLABLE), paid_at (TIMESTAMPTZ, NULLABLE) | Lượt thanh toán/hóa đơn có địa chỉ ví HD BIP44 riêng, theo dõi thời hạn 15 phút, giới hạn gia hạn tối đa 1 lần, tách riêng tiền bán hàng và nghĩa vụ phải hoàn. |
| 6. HD_WALLET_ADDRESSES | id (UUID, PK) | merchant_id (UUID, FK -> MERCHANTS.id, NULLABLE), wallet_role (VARCHAR(25), CHECK IN ('INVOICE','REFUND','GAS_STATION')), derivation_path (VARCHAR(64), UK, NOT NULL), derivation_index (INT, NOT NULL), address (VARCHAR(42), UK, NOT NULL), last_reserved_nonce (BIGINT, DEFAULT -1) | Quản lý danh mục địa chỉ dẫn xuất HD BIP44 và khóa tuần tự Nonce (last_reserved_nonce) theo từng ví ký. |
| 7. ONCHAIN_TRANSFERS | id (UUID, PK) | invoice_id (UUID, FK -> INVOICES.id, NOT NULL), chain_id (VARCHAR(32), NOT NULL), token_contract (VARCHAR(42), NOT NULL), tx_hash (VARCHAR(66), NOT NULL), log_index (INT, NOT NULL), from_address (VARCHAR(42)), to_address (VARCHAR(42)), amount (NUMERIC(36,18), CHECK > 0), block_number (BIGINT, NOT NULL), block_hash (VARCHAR(66), NOT NULL), block_timestamp (TIMESTAMPTZ, NOT NULL), confirmations_count (INT, DEFAULT 0), is_late_transfer (BOOLEAN, DEFAULT FALSE), status (VARCHAR(25), CHECK IN ('DETECTED','CONFIRMING','CONFIRMED','REORG_DROPPED')) | Ghi nhận từng khoản chuyển token trên chuỗi khối; ràng buộc chống ghi trùng UK(chain_id, tx_hash, log_index). |
| 8. SWEEP_TASKS | id (UUID, PK) | merchant_id (UUID, FK -> MERCHANTS.id), invoice_id (UUID, FK -> INVOICES.id, UK), source_address (VARCHAR(42), NOT NULL), destination_address (VARCHAR(42), NOT NULL), amount_to_sweep (NUMERIC(36,18), CHECK > 0), reserved_flag (BOOLEAN, DEFAULT TRUE), gas_topup_tx_hash (VARCHAR(66), NULLABLE), gas_topup_eth (NUMERIC(36,18), DEFAULT 0), signed_raw_tx (TEXT, NULLABLE), sweep_tx_hash (VARCHAR(66), NULLABLE), nonce (BIGINT, NULLABLE), sent_at (TIMESTAMPTZ, NULLABLE), sweep_gas_fee_eth (NUMERIC(36,18), DEFAULT 0), status (VARCHAR(25), CHECK IN ('PENDING','AWAITING_GAS','TX_SENT','COMPLETED','FAILED_MANUAL')), retry_count (INT, DEFAULT 0) | Tác vụ cấp phí ETH và gom quỹ từ Ví hóa đơn về Ví tổng; lưu giao dịch đã ký, nonce và sent_at để phục hồi khi khởi động lại và tự động RBF Speed-Up sau 180 giây. |
| 9. REFUND_REQUESTS | id (UUID, PK) | merchant_id (UUID, FK -> MERCHANTS.id), order_id (UUID, FK -> ORDERS.id), invoice_id (UUID, FK -> INVOICES.id), refund_code (VARCHAR(40), UK), reason_type (VARCHAR(30), CHECK IN ('OVERPAYMENT','UNDERPAID_EXPIRED','LATE_REJECTED','ORDER_CANCELLED','DUPLICATE_ATTEMPT')), source_wallet_type (VARCHAR(25), CHECK IN ('INVOICE_WALLET','SHOP_REFUND_WALLET')), amount_refund (NUMERIC(36,18), CHECK > 0), recipient_address (VARCHAR(42), NULLABLE), address_locked (BOOLEAN, DEFAULT FALSE), requested_by_user_id (UUID, FK -> USERS.id, NULLABLE), approved_by_user_id (UUID, FK -> USERS.id, NULLABLE), signed_raw_tx (TEXT, NULLABLE), refund_tx_hash (VARCHAR(66), NULLABLE), nonce (BIGINT, NULLABLE), sent_at (TIMESTAMPTZ, NULLABLE), gas_fee_eth (NUMERIC(36,18), DEFAULT 0), status (VARCHAR(25), CHECK IN ('AWAITING_ADDRESS','PENDING_APPROVAL','AWAITING_FUNDS','AWAITING_GAS','TX_SENT','COMPLETED','REJECTED')) | Quản lý yêu cầu hoàn tiền hai nguồn, khóa cứng địa chỉ ví khách nhận sau khi duyệt, lưu nonce/sent_at và chống thực thi lặp. |
| 10. WEBHOOK_DELIVERIES | id (UUID, PK) | merchant_id (UUID, FK -> MERCHANTS.id), invoice_id (UUID, FK -> INVOICES.id), event_id (VARCHAR(64), UK, NOT NULL), event_type (VARCHAR(40), NOT NULL), payload_json (JSONB, NOT NULL), attempt_count (INT, DEFAULT 0, CHECK BETWEEN 0 AND 5), last_http_status (INT, NULLABLE), next_retry_at (TIMESTAMPTZ, NULLABLE), status (VARCHAR(25), CHECK IN ('PENDING','SENDING','RETRY_SCHEDULED','SUCCEEDED','EXHAUSTED')) | Bảng Outbox và theo dõi lịch sử gửi thông báo Webhook (thử lại tự động tối đa 5 lần: 10s, 30s, 1p, 5p, 15p). |
| 11. BLOCKCHAIN_CHECKPOINTS, AUDIT_LOGS & IDEMPOTENCY_RECORDS | id (UUID, PK) | Checkpoint: chain_id, last_scanned_block, last_block_hash | Audit: merchant_id, actor_user_id, action_code, entity_type, entity_id, metadata_json | Idempotency: key (UK), method, path, status_code, response_json, expires_at | Lưu tiến độ block Watcher, nhật ký kiểm toán Audit Trail và bộ nhớ đệm Idempotency-Key (24h) chống ghi trùng lặp chuẩn Stripe. |


### 6.8. Danh mục API nội bộ & Bảng Mã lỗi chuẩn

| Mã API | Method & Endpoint | Xác thực / Quyền | Mô tả chức năng | HTTP Status |
| --- | --- | --- | --- | --- |
| API-01 | POST /api/v1/admin/merchants | GATEWAY_ADMIN (JWT) | Tạo cửa hàng mới (Shop A, Shop B), tạo tài khoản Chủ shop, cấp khóa API/Webhook và chốt cố định địa chỉ Ví tổng. | 201 Created | 400, 403, 409 |
| API-02 | POST /api/v1/merchant/staff | MERCHANT_OWNER (JWT) | Chủ shop tạo mới hoặc khóa/mở khóa tài khoản Nhân viên thuộc cửa hàng của mình. | 201 Created / 200 OK | 403, 409 |
| API-03 | POST /api/v1/invoices | Merchant Backend (HMAC Signature) | Cửa hàng gửi yêu cầu tạo hóa đơn với mã đơn và số tiền; trả về hóa đơn đang mở nếu bấm lặp hoặc cấp hóa đơn mới kèm địa chỉ ví HD BIP44 (hạn 15 phút). | 200 OK / 201 Created | 401, 409, 422 |
| API-04 | POST /api/v1/orders/{orderId}/retry-invoice | CUSTOMER (Shop Session) | Khách tạo lượt thanh toán mới (hóa đơn và địa chỉ HD mới) cho đơn hàng khi hóa đơn cũ đã hết hạn và chưa nhận tiền. | 201 Created | 403, 409, 422 |
| API-05 | GET /api/v1/checkout/invoices/{invoiceCode} | Public / Customer Checkout | Lấy thông tin chi tiết hóa đơn, địa chỉ ví nhận, thời hạn, số tiền đã nhận, số còn thiếu và danh sách các khoản chuyển kèm tiến độ x/40 xác nhận. | 200 OK | 404 |
| API-06 | GET /api/v1/checkout/invoices/{invoiceCode}/stream | Public / Customer (SSE) | Luồng Server-Sent Events (SSE) đẩy trực tiếp tiến độ xác nhận khối (x/40) và thay đổi trạng thái hóa đơn; tự đồng bộ lại khi kết nối lại. | 200 text/event-stream |
| API-07 | POST /api/v1/orders/{orderId}/cancel | CUSTOMER (Verified Shop Account) | Khách gửi yêu cầu hủy đơn: hủy ngay nếu chưa chuyển tiền; hoặc chuyển sang chờ duyệt hoàn và tạm giữ tác vụ gom quỹ nếu đã có tiền. | 200 OK | 403, 409 |
| API-08 | PUT /api/v1/refunds/{refundCode}/recipient-address | CUSTOMER (Verified Shop Account) | Khách xác minh bằng tài khoản mua hàng tại shop và nhập/sửa địa chỉ ví nhận hoàn khi yêu cầu đang ở trạng thái Chờ địa chỉ hoặc Chờ duyệt. | 200 OK | 400, 403, 423 Locked |
| API-09 | POST /api/v1/merchant/invoices/{invoiceId}/extend | MERCHANT_OWNER (JWT) | Chủ shop duyệt gia hạn thêm 15 phút (tối đa 1 lần duy nhất) cho hóa đơn trả thiếu hết hạn đang ở trạng thái Cần đối soát. | 200 OK | 403, 422 |
| API-10 | POST /api/v1/merchant/invoices/{invoiceId}/reconcile-late | MERCHANT_OWNER (JWT) | Chủ shop quyết định Chấp nhận (công nhận thanh toán khi đủ 40 xác nhận & gom quỹ) hoặc Từ chối (tạo yêu cầu hoàn toàn bộ) đối với khoản tiền chuyển muộn. | 200 OK | 403, 409, 422 |
| API-11 | POST /api/v1/merchant/refunds/{refundId}/approve | MERCHANT_OWNER (JWT) | Chủ shop phê duyệt yêu cầu hoàn tiền (Idempotent chống bấm duyệt lặp), khóa cố định địa chỉ ví khách nhận và kích hoạt hoàn tiền hai nguồn. | 200 OK | 403, 422 |
| API-12 | POST /api/v1/webhooks/{deliveryId}/replay | MERCHANT_OWNER / GATEWAY_ADMIN | Gửi lại thông báo Webhook từ Dashboard sau khi đã hết 5 lượt tự động thử lại. | 200 OK | 403, 404 |
| API-13 | GET /api/v1/merchant/dashboard/summary | MERCHANT_OWNER / STAFF (JWT) | Trả về 7 chỉ số KPI (doanh thu tách riêng nghĩa vụ hoàn, tổng thực nhận, đã gom, chờ gom, phí ETH, đối soát, chờ hoàn) và danh sách hóa đơn/gom/hoàn/webhook của riêng shop. | 200 OK | 403 |
| API-14 | PATCH /api/v1/merchant/config/sweep-threshold | MERCHANT_OWNER (JWT) | Cấu hình ngưỡng gom quỹ tối thiểu (Threshold Sweep) của cửa hàng (0 = gom ngay, >0 = chờ đạt ngưỡng hoặc gom thủ công). | 200 OK | 400, 403 |
| API-15 | POST /api/v1/merchant/sweeps/{sweepTaskId}/force | MERCHANT_OWNER (JWT) | Kích hoạt gom ngay một tác vụ gom đang chờ dưới ngưỡng Threshold Sweep. | 200 OK | 403, 404 |
| API-16 | GET /api/v1/merchant/reports/reconciliation | MERCHANT_OWNER (JWT) | Đối chiếu số dư On-Chain thực tế trên Ethereum Sepolia (balanceOf Ví tổng & Ví hoàn) với sổ cái PostgreSQL; hỗ trợ ?format=csv xuất báo cáo CSV. | 200 OK (JSON / text/csv) | 403 |
| API-17 | POST /api/v1/merchant/config/rotate-secrets | MERCHANT_OWNER (JWT) | Xoay vòng API Secret hoặc Webhook Secret mới (hiển thị đúng 1 lần và ghi Audit Log). | 200 OK | 400, 403 |
| API-18 | POST /api/v1/merchant/webhooks/test | MERCHANT_OWNER (JWT) | Webhook Sandbox Tester: gửi sự kiện webhook.test đã ký HMAC tới webhookUrl của shop và trả về HTTP Status, latencyMs, responseBody. | 200 OK | 403, 404 |
| API-19 | GET /api/v1/merchant/audit-logs & /admin/audit-logs | MERCHANT_OWNER / GATEWAY_ADMIN | Truy vấn Nhật ký Kiểm toán (Audit Trail) có lọc theo actionCode và entityId. | 200 OK | 403 |
| API-20 | GET /api/v1/admin/operations | GATEWAY_ADMIN (JWT) | Trả về Observability toàn cổng: số dư ETH Ví cấp phí & cảnh báo < 0.05 ETH, latestChainBlock, watcherBlockLag, webhookSuccessRate và danh sách tác vụ nền. | 200 OK | 403 |
| API-21 | PATCH /api/v1/merchant/config/webhook-url | MERCHANT_OWNER (JWT) | Cho phép Chủ shop cập nhật địa chỉ webhookUrl của cửa hàng và ghi nhận vào Audit Log. | 200 OK | 400, 403 |
| API-22 | PATCH /api/v1/admin/merchants/{merchantId}/status | GATEWAY_ADMIN (JWT) | Chuyển trạng thái cửa hàng giữa ACTIVE và SUSPENDED kèm ghi Audit Log. | 200 OK | 400, 403, 404 |
| API-23 | PATCH /api/v1/admin/merchants/{merchantId}/webhook-url | GATEWAY_ADMIN (JWT) | Quản trị viên Cổng cập nhật webhookUrl cho cửa hàng và ghi Audit Log. | 200 OK | 400, 403, 404 |
| API-24 | POST /api/v1/admin/watcher/resync | GATEWAY_ADMIN (JWT) | Kéo nhanh `blockchain_checkpoints` về gần Sepolia head (`head - 120` blocks) khi Watcher bị lag lớn và ghi nhận `ADMIN_WATCHER_RESYNCED` vào Audit Log. | 201 Created | 400, 403 |



| Mã lỗi | HTTP Status | Điều kiện kích hoạt | Hành vi xử lý |
| --- | --- | --- | --- |
| SPG-AUTH-401 | 401 Unauthorized | Chữ ký HMAC từ Backend Shop không khớp hoặc Token đăng nhập hết hạn. | Từ chối yêu cầu, ghi nhật ký cảnh báo bảo mật và yêu cầu xác thực lại. |
| SPG-RBAC-403 | 403 Forbidden | Người dùng truy cập dữ liệu của cửa hàng khác (Shop A truy cập Shop B) hoặc Nhân viên shop gọi API phê duyệt hoàn/gia hạn của Chủ shop. | Chặn truy cập tại tầng Guard ở Backend và ghi nhận vào bảng AUDIT_LOGS. |
| SPG-INV-200 | 200 OK (Idempotent Reuse) | Khách hàng bấm nút Thanh toán lặp lại nhiều lần trong khi hóa đơn hiện tại của đơn hàng vẫn đang hiệu lực. | Không sinh hóa đơn hay địa chỉ mới; trả về nguyên vẹn thông tin hóa đơn hiện có (BR-04). |
| SPG-EXT-422 | 422 Unprocessable Entity | Chủ shop bấm gia hạn cho hóa đơn đã từng được gia hạn 1 lần (extension_count >= 1). | Từ chối gia hạn, giữ hóa đơn ở trạng thái Cần đối soát và hướng dẫn Chủ shop chuyển sang xử lý hoàn tiền (BR-10). |
| SPG-REF-423 | 423 Locked | Khách hàng gửi yêu cầu chỉnh sửa địa chỉ ví nhận hoàn sau khi Chủ shop đã bấm Phê duyệt yêu cầu hoàn đó. | Từ chối cập nhật vì địa chỉ nhận hoàn đã bị khóa cố định sau khi duyệt (BR-16). |
| SPG-REF-200 | 200 OK (Idempotent Approval) | Chủ shop bấm nút 'Duyệt hoàn tiền' lặp lại nhiều lần trên cùng một yêu cầu hoàn. | Không phát sinh giao dịch chuỗi khối thứ hai; trả về ngay trạng thái và tiến độ của yêu cầu hoàn hiện có (BR-18). |
| SPG-GAS-503 | 202 Accepted (AWAITING_GAS) | Ví cấp phí ETH dùng chung không đủ ETH tại thời điểm Worker cần cấp phí để gom quỹ hoặc hoàn tiền từ Ví hóa đơn. | Giữ nguyên trạng thái đơn hàng là Đã thanh toán, chuyển tác vụ gom sang Chờ cấp phí, cảnh báo Quản trị viên và tự động thử lại mỗi 60 giây (BR-24). |
| SPG-FND-503 | 202 Accepted (AWAITING_FUNDS) | Ví hoàn tiền riêng của cửa hàng không đủ số dư token khi thực thi hoàn khoản tiền đã gom. | Chuyển yêu cầu hoàn sang Chờ bổ sung tiền, thông báo trên Dashboard của shop và tự động kiểm tra lại mỗi 60 giây cho đến khi đủ số dư (BR-24). |


---
## 7. Yêu cầu phi chức năng (`Non-Functional Requirements — NFR`)

| Mã NFR | Nhóm chỉ tiêu | Đặc tả định lượng | Phương pháp kiểm chứng |
| --- | --- | --- | --- |
| NFR-01 | Độ chính xác xác nhận chuỗi khối (Confirmation Finality) | 100% các khoản chuyển token đúng hạn chỉ được dùng để công nhận trạng thái Đã thanh toán khi đạt đủ tối thiểu 40/40 xác nhận khối hợp lệ trên mạng Ethereum Sepolia. | Kiểm thử tích hợp Watcher với 1 đến 40 khối liên tiếp và kiểm thử Reorg khối. |
| NFR-02 | Độ chính xác xét thời hạn hóa đơn (Invoice Window Accuracy) | Thời hạn thanh toán mặc định của mỗi hóa đơn là đúng 15 phút (900 giây) và thời gian gia hạn (tối đa 1 lần) là đúng +15 phút (900 giây), xét tuyệt đối theo dấu thời gian giao dịch vào khối (block_timestamp <= expires_at). | Kiểm thử giao dịch vào block ở giây 899 (đúng hạn, tiếp tục đếm 40 xác nhận sau khi hết giờ) và giây 901 (tiền muộn). |
| NFR-03 | Tính bất biến & Chống xử lý trùng lặp (Idempotency Guarantee) | 0% trường hợp phát sinh hóa đơn trùng khi bấm Thanh toán lặp, 0% sự kiện Transfer bị cộng dồn 2 lần khi đọc bù, 0% giao dịch hoàn tiền bị phát 2 lần khi bấm Duyệt hoàn lặp, và 0% sự kiện Webhook bị shop xử lý 2 lần. | Kiểm thử gửi đồng thời 10 yêu cầu trùng lặp cho tạo hóa đơn, quét lại block, duyệt hoàn và gọi Webhook. |
| NFR-04 | Độ chính xác số học tài chính & Token (Decimal Precision) | 100% các phép tính cộng dồn, trừ số còn thiếu, tách doanh thu bán hàng với nghĩa vụ hoàn trả thừa và hạch toán phí ETH phải sử dụng kiểu số nguyên lớn / NUMERIC(36,18), sai số làm tròn bằng 0 Wei. | Kiểm thử đối chiếu số dư trên hợp đồng ERC-20 và sổ cái PostgreSQL. |
| NFR-05 | Chu kỳ tự phục hồi khi thiếu phí ETH hoặc thiếu Token hoàn (Auto-Retry Cadence) | Khi Ví cấp phí hết ETH hoặc Ví hoàn riêng của shop thiếu số dư token, hệ thống phải tự động kiểm tra lại với chu kỳ định kỳ đúng 60 giây/lần (±2 giây) và tự động chạy tiếp ngay ở chu kỳ đầu tiên sau khi được nạp đủ. | Kiểm thử rút cạn ETH/Token rồi nạp bổ sung và đo thời gian hệ thống tự kích hoạt lại. |
| NFR-06 | Lịch biểu thử lại Webhook tự động (Webhook Retry Schedule) | Khi gửi Webhook thất bại, hệ thống phải thử lại tối đa đúng 5 lần với khoảng thời gian chờ lần lượt là 10 giây, 30 giây, 1 phút (60s), 5 phút (300s) và 15 phút (900s) trước khi chuyển sang trạng thái Hết lượt tự gửi. | Kiểm thử ngắt kết nối Website Shop và đo dấu thời gian 5 lần thử lại trong bảng WEBHOOK_DELIVERIES. |
| NFR-07 | Khả năng đọc bù và phục hồi tiến trình nền (Crash & Disconnect Recovery) | 100% các khối diễn ra trong thời gian Watcher mất kết nối phải được đọc bù từ tiến độ đã lưu; 100% giao dịch đang chờ khi Worker khởi động lại phải được kiểm tra đối chiếu trước khi gửi tiếp hoặc thay thế. | Kiểm thử tắt container Watcher và Worker giữa chừng bằng Docker rồi khởi động lại. |
| NFR-08 | Cô lập dữ liệu đa cửa hàng và phân quyền (Multi-Tenant Security) | 100% các API của Chủ shop và Nhân viên shop phải kiểm tra quyền gắn với merchant_id ở tầng Backend; 0% khả năng Shop A đọc hoặc tác động được vào đơn hàng, hóa đơn, ví hay nhân viên của Shop B. | Kiểm thử xâm nhập chéo (Cross-tenant Authorization Test) giữa tài khoản Shop A và Shop B. |
| NFR-09 | Bảo mật khóa ký và xác thực thông điệp (Key & Message Security) | Dịch vụ tạo hóa đơn chỉ dùng thông tin dẫn xuất công khai; khóa bí mật của Ví hóa đơn, Ví cấp phí và Ví hoàn phải được lưu tách biệt khỏi cơ sở dữ liệu nghiệp vụ. Mọi yêu cầu tạo hóa đơn và thông báo Webhook phải được ký xác thực. | Kiểm tra cấu trúc cơ sở dữ liệu PostgreSQL (không chứa khóa bí mật) và kiểm thử giả mạo Webhook. |
| NFR-10 | Hiệu năng phản hồi giao diện và cập nhật tiến độ (Latency & SSE) | Thời gian phản hồi API tạo/mở lại hóa đơn <= 500ms (P95); độ trễ cập nhật tiến độ xác nhận từ lúc Watcher phát hiện khối mới đến lúc hiển thị trên Trang Checkout qua SSE <= 2 giây. | Đo thời gian phản hồi trên môi trường Docker Compose khi chạy kịch bản thanh toán. |
| NFR-11 | Tính sẵn sàng của môi trường triển khai (Containerized Portability) | Toàn bộ hệ thống (Frontend, API, PostgreSQL, Redis, Watcher, Worker) phải khởi chạy hoàn chỉnh bằng một lệnh `docker compose up -d` và bảo toàn dữ liệu PostgreSQL qua volume khi tạo lại container. | Kiểm thử `docker compose down` và `docker compose up -d` rồi đối chiếu toàn bộ dữ liệu đã lưu. |
| NFR-12 | Khả năng kiểm toán và truy vết (Auditability) | 100% các quyết định đối soát (gia hạn, chấp nhận/từ chối tiền muộn), phê duyệt hoàn tiền, khóa nhân viên, gửi lại Webhook và chi phí phí ETH theo từng shop phải được lưu vết đầy đủ kèm mã giao dịch chuỗi khối. | Kiểm tra bảng AUDIT_LOGS, SWEEP_TASKS và REFUND_REQUESTS sau khi chạy trọn bộ kịch bản nghiệm thu. |


---
## 8. Ma trận Truy vết Yêu cầu (`Requirements Traceability Matrix — RTM`)

| Mã RTM | US / AC | Use Case | FR & BR | Thực thể DB & API | Kịch bản kiểm thử nghiệm thu |
| --- | --- | --- | --- | --- | --- |
| RTM-01 | US-01 / AC-US-01 | UC-01 | FR-04, FR-05 | BR-03, BR-04 | ORDERS, INVOICES, HD_WALLET_ADDRESSES | POST /api/v1/invoices | TC-01: Đặt đơn, tạo hóa đơn ví HD riêng (hạn 15p) và bấm lặp nút Thanh toán 3 lần -> Mở lại đúng hóa đơn hiện có. |
| RTM-02 | US-02 / AC-US-02 | UC-02, UC-09 | FR-07, FR-08, FR-10 | BR-05, BR-06 | INVOICES, ONCHAIN_TRANSFERS | GET /checkout/invoices/{code}/stream | TC-02: Thanh toán thông thường qua Ví Web3 / QR, đóng trang rồi mở lại -> Theo dõi đủ 40/40 xác nhận, đơn chuyển sang Chờ chuẩn bị hàng. |
| RTM-03 | US-03 / AC-US-03 | UC-02, UC-09 | FR-11, FR-13 | BR-06, BR-09 | INVOICES, ONCHAIN_TRANSFERS | Watcher Accumulation Engine | TC-03: Hai lần chuyển 12 token và 8 token cho hóa đơn 20 token -> Cộng dồn và chỉ công nhận Đã thanh toán khi tổng khoản đủ 40 xác nhận đạt 20 token. |
| RTM-04 | US-04 / AC-US-04 | UC-01, UC-09 | FR-06, FR-16 | BR-12, BR-13 | ORDERS, INVOICES, REFUND_REQUESTS | POST /orders/{id}/retry-invoice | TC-04: Hóa đơn cũ hết hạn chưa nhận tiền -> Tạo hóa đơn mới & thanh toán xong; sau đó hóa đơn cũ nhận thêm tiền -> Tự tạo yêu cầu hoàn khoản đến thêm, đơn chỉ giao 1 lần. |
| RTM-05 | US-05 / AC-US-05 | UC-03, UC-06 | FR-18, FR-20 | BR-16, BR-20, BR-21 | ORDERS, INVOICES, REFUND_REQUESTS | POST /orders/{id}/cancel, PUT /refunds/{code}/recipient-address | TC-05: Hủy đơn khi chưa có tiền (đóng ngay) và Hủy sau khi có tiền -> Xác minh tài khoản shop, sửa địa chỉ khi Chờ duyệt, khóa địa chỉ sau khi duyệt, hoàn xong mới chuyển đơn sang Đã hủy. |
| RTM-06 | US-06 / AC-US-06 | UC-04 | FR-01, FR-03 | BR-01, BR-15 | USERS, INVOICES, REFUND_REQUESTS | Merchant Staff Guard | TC-06: Nhân viên Shop A tra cứu hóa đơn, chuẩn bị hàng, tạo đề nghị hoàn -> Thành công; thử xem dữ liệu Shop B hoặc bấm Duyệt hoàn -> Bị chặn 403 Forbidden. |
| RTM-07 | US-07 / AC-US-07 | UC-07, UC-09, UC-10 | FR-01, FR-15, FR-24 | BR-01, BR-08 | INVOICES, SWEEP_TASKS, REFUND_REQUESTS | GET /merchant/dashboard/summary | TC-07: Trả 22 token cho hóa đơn 20 token & Kiểm thử hai shop (Shop A, Shop B) -> Công nhận đơn, gom cả 22 token, tách riêng Doanh thu (20) và Nghĩa vụ hoàn (2), duyệt hoàn 2 token từ Ví hoàn riêng; mỗi shop chỉ thấy dữ liệu của mình. |
| RTM-08 | US-08 / AC-US-08 | UC-05 | FR-13, FR-14, FR-16 | BR-09, BR-10, BR-11 | INVOICES, REFUND_REQUESTS | POST /merchant/invoices/{id}/extend, POST /reconcile-late | TC-08: Trả thiếu rồi hết hạn -> Gia hạn đúng 1 lần (+15p), nhận bổ sung hoặc hết hạn lại thì hoàn; Trả muộn -> Chủ shop chọn Chấp nhận (đủ 40 xác nhận thì gom) hoặc Từ chối (hoàn trực tiếp từ Ví hóa đơn). |
| RTM-09 | US-09 / AC-US-09 | UC-06, UC-11 | FR-19 | BR-14, BR-17, BR-18, BR-19 | REFUND_REQUESTS, HD_WALLET_ADDRESSES | POST /merchant/refunds/{id}/approve | TC-09: Chủ shop bấm nút Duyệt hoàn tiền lặp lại 3 lần -> Chỉ thực thi 1 giao dịch chuỗi khối từ đúng nguồn ví, trả về tiến độ hiện có. |
| RTM-10 | US-10 / AC-US-10 | UC-07, UC-12 | FR-03, FR-22 | BR-01, BR-25 | USERS, WEBHOOK_DELIVERIES | POST /merchant/staff, POST /webhooks/{id}/replay | TC-10: Chủ shop khóa tài khoản nhân viên và bấm Gửi lại Webhook sau khi đã hết 5 lượt tự động -> Đồng bộ đơn hàng thành công. |
| RTM-11 | US-11 / AC-US-11 | UC-08 | FR-01, FR-02 | BR-01, BR-02 | MERCHANTS, MERCHANT_CONFIGS, USERS | POST /admin/merchants | TC-11: Quản trị viên cổng tạo Shop A và Shop B, cấp tài khoản Chủ shop, khóa tích hợp và chốt địa chỉ Ví tổng cố định. |
| RTM-12 | US-12 / AC-US-12 | UC-08, UC-10 | FR-17, FR-24 | BR-07, BR-17, BR-24 | SWEEP_TASKS, HD_WALLET_ADDRESSES | Gas Station Monitor & 60s Retry Job | TC-12: Kịch bản thiếu Gas ETH -> Đơn vẫn giữ Đã thanh toán để giao hàng, Dashboard báo Chờ cấp phí, sau khi bổ sung ETH hệ thống tự thử lại (60s) và gom tiền về Ví tổng. |
| RTM-13 | US-13 / AC-US-13 | UC-09, UC-12 | FR-09, FR-12, FR-22 | BR-22, BR-23, BR-25, BR-27 | BLOCKCHAIN_CHECKPOINTS, ONCHAIN_TRANSFERS, WEBHOOK_DELIVERIES | Watcher & Webhook Worker | TC-13: Watcher hoặc Website Shop ngừng hoạt động rồi chạy lại -> Watcher đọc bù từ block đã lưu, chống ghi trùng sự kiện; Webhook tự thử lại (10s..15p) và shop chỉ cập nhật đơn đúng 1 lần. |
| RTM-14 | US-14 / AC-US-14 | UC-10, UC-11 | FR-19, FR-21, FR-23 | BR-24, BR-26, BR-28 | SWEEP_TASKS, REFUND_REQUESTS, HD_WALLET_ADDRESSES | Transaction Worker Recovery & 60s Funds Check | TC-14: Ví hoàn riêng thiếu token hoàn -> Chuyển Chờ bổ sung tiền, quét mỗi 60s và hoàn tiếp khi đủ tiền; Worker khởi động lại giữa chừng -> Kiểm tra Nonce và giao dịch đang chờ trước khi tiếp tục. |
| RTM-15 | US-02, US-13, US-14 (Live E2E Sepolia) | UC-01, UC-02, UC-09, UC-10 | FR-07..FR-17 | BR-05, BR-06, BR-24, BR-26 | INVOICES, ONCHAIN_TRANSFERS, SWEEP_TASKS | Signer estimateGas + TxWorker | TC-15 [PASSED — Sepolia Live]: Khách Shop A thanh toán 3 tUSDP vào Ví HĐ 0x7905...39364 -> Đủ 40/40 xác nhận -> Gas Station bơm ETH thành công (204,600 gas, tx 0xf32dca...08de, status=1) -> Tự động gom 3 tUSDP về Ví tổng Shop A 0xe66C...97e3 (tx 0x4b24d9...4e5a, COMPLETED, phí 0.00001298 ETH). |
| RTM-16 | US-01, US-02 (Shop Wallet Preview) | UC-01, UC-02 | FR-04, FR-07 | BR-16, BR-27 | UI-00 (wallet-connect-pill.tsx) | EIP-2255 wallet_revokePermissions & wallet_requestPermissions | TC-16 [PASSED — UI Live]: Trên Shop A, ngắt kết nối ví cũ (0xe66c...97e3) -> Không bị tự kết nối lại; bấm Kết nối Ví -> MetaMask mở bảng chọn tài khoản -> chọn Ví Khách hàng 0x4a58...EA41F -> hiển thị chính xác 10,000 tUSDP trực tiếp từ contract 0x3623...9c4f trên Sepolia. |
| RTM-17 | US-12 (Admin Observability & RPC) | UC-08, UC-10 | FR-17, FR-24 | BR-07, BR-24 | UI-07, GET /api/v1/admin/operations | Sepolia Chain ID 11155111 | TC-17 [PASSED — Sepolia Live]: Xác minh SEPOLIA_RPC_URL kết nối đúng Chain ID 11155111, Admin Console hiển thị đúng số dư Ví cấp phí (>= 0.05 ETH, tắt cảnh báo đỏ) và đồng bộ block head thực tế. |


---
## 9. Nhật ký Rủi ro, Câu hỏi mở & Yêu cầu thay đổi (`Risks, Open Questions & Change Requests`)

### 9.1. Nhật ký Quản trị Rủi ro (`Risk Register`)

| Mã RR | Mô tả rủi ro | Mức độ | Tác động | Giải pháp giảm thiểu |
| --- | --- | --- | --- | --- |
| RSK-01 | Tranh chấp cùng một nguồn tiền giữa tác vụ Gom quỹ và Yêu cầu hủy đơn | Cao | Nếu hóa đơn vừa đạt Đã thanh toán và Worker lập tức gom tiền về Ví tổng trong lúc khách vừa gửi yêu cầu hủy đơn đang chờ Chủ shop duyệt, tiền sẽ không còn ở Ví hóa đơn. | Áp dụng cờ tạm giữ tác vụ gom quỹ (sweep_hold_flag = true) ngay khi yêu cầu hủy liên quan đang chờ duyệt; nếu tiền đã gom trước khi hủy thì tự động chuyển nguồn hoàn sang Ví hoàn riêng của shop. |
| RSK-02 | Xung đột số thứ tự giao dịch (Nonce Collision) khi nhiều tác vụ ký đồng thời | Cao | Ví cấp phí ETH dùng chung hoặc Ví hoàn riêng của shop có thể được nhiều luồng Worker gọi ký cùng lúc, dẫn đến hai giao dịch dùng chung một Nonce và bị mạng chuỗi khối từ chối. | Quản lý Nonce tập trung theo từng địa chỉ ví ký bằng khóa bi quan (SELECT FOR UPDATE trên last_reserved_nonce) và lưu giao dịch đã ký trước khi phát lên RPC. |
| RSK-03 | Thay đổi nhánh khối (Block Reorg) làm sai lệch số lượng xác nhận | Trung bình | Mạng Ethereum testnet có thể xảy ra reorg ở các khối mới nhất, làm giao dịch đang đếm xác nhận bị đổi block hoặc bị loại khỏi khối. | Ghi nhận mã băm khối (block_hash) cùng tiến độ đọc; khi phát hiện thay đổi block thì tự động tính lại các khoản đang xác nhận và chỉ công nhận thanh toán khi đạt ngưỡng an toàn 40 xác nhận. |
| RSK-04 | Cạn kiệt số dư ETH tại Ví cấp phí hoặc cạn Token tại Ví hoàn riêng | Trung bình | Làm gián đoạn tạm thời việc gom token từ Ví hóa đơn về Ví tổng hoặc làm chậm chi trả hoàn tiền cho khách. | Tách độc lập trạng thái Thanh toán với Gom quỹ (đơn vẫn Đã thanh toán để giao hàng), chuyển tác vụ sang Chờ cấp phí / Chờ bổ sung tiền, cảnh báo trên Dashboard và tự động kiểm tra lại mỗi 60 giây. |
| RSK-05 | Mất đồng bộ giữa cơ sở dữ liệu PostgreSQL và hàng đợi Redis | Trung bình | Nếu tiến trình API hoặc Watcher gặp sự cố ngay sau khi commit PostgreSQL nhưng trước khi đẩy job vào Redis, tác vụ gom hoặc gửi Webhook có thể bị sót. | Sử dụng mẫu thiết kế Transactional Outbox trong PostgreSQL kết hợp tiến trình đối chiếu đồng bộ định kỳ để khôi phục mọi tác vụ chưa đẩy vào Redis. |
| RSK-06 | Giao dịch bơm Gas bị Out of Gas do chi phí khởi tạo địa chỉ mới trên Sepolia tăng cao (~204,600 gas) & BullMQ lặp job | Cao | Nếu đặt cứng gasLimit = 21,000 cho lệnh bơm ETH vào Ví hóa đơn mới và giữ lockDuration mặc định 30s của BullMQ, giao dịch bơm phí sẽ bị revert (status=0) và lặp lại liên tục mỗi phút. | Đã khắc phục triệt để (v1.2): Signer tự động gọi provider.estimateGas() + 25% dự phòng, đặt sàn maxFeePerGas >= 1.5 gwei; TxWorker kiểm tra receipt.status === 1, tăng BullMQ lockDuration lên 180s và khử trùng lặp job bằng jobId. |


### 9.2. Danh sách Câu hỏi mở (`Open Questions — OQ-01..OQ-11`)

| Mã OQ | Hạng mục | Chi tiết câu hỏi mở | Phương án đề xuất | Tham chiếu |
| --- | --- | --- | --- | --- |
| OQ-01 | Thông số hợp đồng Token ERC-20 thử nghiệm | Tên chính thức, ký hiệu (Symbol) và số chữ số thập phân (Decimals: 6 như USDT/USDC hay 18 như chuẩn ERC-20 mặc định) của đồng token thử nghiệm do nhóm tự triển khai trên Sepolia. | ĐÃ CHỐT & DEPLOY THẬT (v1.2): Tên `Test USD Payment`, ký hiệu `tUSDP`, `6` chữ số thập phân, hợp đồng trên Ethereum Sepolia tại `0x36236d0Fd0466386BfeCD7E6093aed16985F9c4f`; DB lưu `NUMERIC(36,18)`. | Mục 17 (Dòng 304) |
| OQ-02 | Nhà cung cấp RPC, Explorer và phiên bản thư viện | Đường dẫn kết nối Ethereum Sepolia RPC chính/dự phòng, đường dẫn trình khám phá chuỗi khối (Sepolia Etherscan) và phiên bản cố định của Next.js, NestJS, ethers.js, wagmi, viem. | Đề xuất cấu hình qua biến môi trường `.env` trong Docker Compose với cơ chế fallback giữa 2 endpoint RPC. | Mục 17 (Dòng 305) |
| OQ-03 | Công thức đếm 40 xác nhận thống nhất Backend - Giao diện | Quy ước công thức đếm xác nhận thống nhất: khi giao dịch vừa vào block `B` và block mới nhất là `H = B` thì tính là `1/40` (`H - B + 1`) hay `0/40` (`H - B`). | Đã chuẩn hóa trong thiết kế thuật toán Mục 6.6 là `confirmations = currentHead - txBlockNumber + 1` (vào block là 1/40, đủ 40 xác nhận tại block `B + 39`). | Mục 17 (Dòng 306) |
| OQ-04 | Cơ chế liên kết xác minh tài khoản Shop khi khách mở thao tác hoàn | Cách truyền và xác minh phiên đăng nhập của khách hàng khi chuyển từ trang hóa đơn (Checkout của cổng) sang thao tác yêu cầu hoàn tiền / nhập địa chỉ ví nhận hoàn. | Đề xuất sử dụng Signed Return Token (JWT ngắn hạn do Backend Shop ký chứa `customer_user_id`, `order_id`, `merchant_id`) hoặc thực hiện thao tác ngay tại mục Đơn hàng của tôi trên Website Shop rồi gọi API xác thực sang Cổng. | Mục 17 (Dòng 307) |
| OQ-05 | Chính sách xử lý khi người gửi chuyển sai Token hoặc sai Mạng | Hành vi hệ thống và quy trình hỗ trợ khi khách chuyển ETH gốc hoặc một token ERC-20 lạ khác vào địa chỉ Ví hóa đơn, hoặc chuyển trên mạng khác ngoài Ethereum Sepolia. | Watcher chỉ quét sự kiện `Transfer` từ đúng địa chỉ hợp đồng token đã cấu hình; các giao dịch sai token/sai mạng không tự động tính vào hóa đơn và được xử lý ngoài luồng tự động. | Mục 17 (Dòng 308) |
| OQ-06 | Giới hạn giá trị hóa đơn, dung sai số tiền và thông báo lỗi | Giá trị tối thiểu/tối đa của một hóa đơn, có áp dụng dung sai số tiền nhỏ (dust tolerance) hay yêu cầu khớp chính xác tuyệt đối 100%, cùng giới hạn độ dài các trường dữ liệu. | Đề xuất trong bản demo yêu cầu khớp chính xác 100% số lượng token (dung sai = 0), giá trị hóa đơn tối thiểu >= 1 token. | Mục 17 (Dòng 309) |
| OQ-07 | Chính sách hủy đơn khi cửa hàng đã bắt đầu chuẩn bị hàng hoặc đã giao | Quy định xử lý trên giao diện và API nếu khách hàng bấm yêu cầu hủy đơn sau khi nhân viên shop đã chuyển đơn sang trạng thái `Đang chuẩn bị` hoặc `Đã giao`. | Theo Mục 8 tài liệu gốc, luồng hủy tự động áp dụng cho tới giai đoạn 'Đã thanh toán, chưa chuẩn bị hàng'; khi đã sang `Đang chuẩn bị` hoặc `Đã giao`, nút hủy tự động của khách bị khóa và chỉ Nhân viên/Chủ shop mới có thể tạo đề nghị hoàn thủ công nếu đồng ý nhận trả hàng. | Mục 17 (Dòng 310) |
| OQ-08 | Xử lý tiền trả thiếu / trả muộn xuất hiện đồng thời ở nhiều lượt của cùng đơn | Quy tắc đối soát khi một đơn hàng chưa thanh toán có nhiều lượt hóa đơn (lượt cũ hết hạn, lượt mới đang mở) và cả hai lượt đều bất ngờ nhận tiền thiếu hoặc tiền muộn cùng lúc. | Đề xuất chỉ cho phép Chủ shop chọn công nhận/gia hạn tối đa 01 lượt hóa đơn duy nhất làm lượt chính cho đơn hàng; mọi lượt hóa đơn còn lại có tiền phát sinh đều bắt buộc chuyển sang tạo yêu cầu hoàn trả 100% từ Ví hóa đơn tương ứng. | Mục 17 (Dòng 311) |
| OQ-09 | Tiêu chí hoàn tất giao dịch Gom/Hoàn và xử lý giao dịch thay thế (Replace/Speed-up) | Số xác nhận cần thiết để coi giao dịch gom quỹ hoặc hoàn tiền là `Hoàn tất` (1 xác nhận hay nhiều hơn) và ngưỡng thời gian chờ trước khi phát giao dịch thay thế cùng Nonce với phí Gas cao hơn. | Đề xuất trên mạng thử nghiệm Sepolia coi giao dịch gom/hoàn đạt `Hoàn tất` sau 2 xác nhận khối; nếu giao dịch treo quá 180 giây thì Worker kiểm tra mempool và phát giao dịch thay thế cùng Nonce với phí Gas tăng 20%. | Mục 17 (Dòng 312) |
| OQ-10 | Cơ chế nạp, giám sát Ví hoàn riêng, giới hạn cấp Gas và lưu trữ khóa bí mật | Ngưỡng cảnh báo số dư Ví hoàn riêng, mức trần ETH tối đa được cấp cho một Ví hóa đơn và giải pháp mã hóa/sao lưu hạt giống (Mnemonic Seed) của dịch vụ ký. | Đề xuất áp dụng mã hóa AES-256-GCM cho Master Seed trong container dịch vụ ký tách biệt và đặt mức trần cấp phí tối đa cho mỗi lượt gom/hoàn để phòng biến động Gas đột biến. | Mục 17 (Dòng 313) |
| OQ-11 | Thời gian duy trì theo dõi địa chỉ hóa đơn cũ và đối chiếu số dư | Thời hạn tối đa hệ thống tiếp tục theo dõi các địa chỉ Ví hóa đơn cũ đã hết hạn hoặc đã hủy để phát hiện tiền đến muộn, cũng như chu kỳ đối chiếu tổng số dư sổ cái với số dư thực trên chuỗi khối. | Trong phạm vi bản demo 6 tuần, toàn bộ các địa chỉ Ví hóa đơn đã sinh đều được duy trì trong danh sách theo dõi của Watcher xuyên suốt thời gian chạy demo. | Mục 17 (Dòng 314) |


### 9.3. Yêu cầu Thay đổi & Đề xuất Kiến trúc (`Change Requests — CR-01..CR-03`)

| Mã CR | Tên đề xuất | Nguồn phát sinh | Nội dung thiết kế | Trạng thái |
| --- | --- | --- | --- | --- |
| CR-01 | Tạm giữ tác vụ gom quỹ khi có yêu cầu hủy đơn chờ duyệt (Sweep Hold on Pending Cancellation) | Mục 8 (Dòng 121) — Đề xuất kiến trúc bổ sung đã nêu trong tài liệu gốc | Thêm cờ `sweep_hold_flag` trên bảng `INVOICES`. Ngay khi khách gửi yêu cầu hủy đơn cho hóa đơn đang xác nhận hoặc vừa thanh toán (chưa chuẩn bị hàng), hệ thống bật cờ này để Worker tạm giữ tiền tại Ví hóa đơn cho đến khi Chủ shop quyết định duyệt hủy (hoàn trực tiếp từ Ví hóa đơn) hay từ chối hủy (tiếp tục gom về Ví tổng), tránh tranh chấp cùng một nguồn tiền. | Đã tích hợp vào SRS (Mục 3, 4, 6) |
| CR-02 | Mẫu thiết kế Transactional Outbox & Đồng bộ phục hồi PostgreSQL - Redis | Mục 12 (Dòng 225, 232) — Quyết định kỹ thuật bảo đảm nhất quán | Ghi nhận trạng thái `Đã thanh toán` và bản ghi sự kiện thông báo trong bảng `WEBHOOK_DELIVERIES` / `SWEEP_TASKS` trong cùng một giao dịch PostgreSQL, kèm tiến trình quét đồng bộ định kỳ để phục hồi mọi tác vụ chưa kịp đẩy vào hàng đợi Redis. | Đã tích hợp vào SRS (Mục 6.2, 6.6, 6.7) |
| CR-03 | Lưu giao dịch đã ký trước khi phát & Quản lý Nonce tuần tự theo từng ví ký | Mục 12 (Dòng 227, 228, 229) — Quyết định kỹ thuật chống phát giao dịch trùng khi Worker khởi động lại | Lưu chuỗi `signed_raw_tx` và `tx_hash` dự kiến vào PostgreSQL kèm khóa dành riêng số tiền (`reserved_flag`) và cấp phát `last_reserved_nonce` trước khi gọi `eth_sendRawTransaction`. Khi Worker khởi động lại, hệ thống kiểm tra giao dịch đang chờ trên RPC trước khi quyết định gửi lại hay thay thế. | Đã triển khai (v1.1) |
| CR-04 | Cơ chế Gom quỹ theo Ngưỡng (Threshold Sweep) & Gom thủ công | Nhóm cải tiến 2 (Idea 4) — Tối ưu chi phí Gas ETH trên chuỗi | Bổ sung `sweep_threshold` trên `MERCHANT_CONFIGS` (mặc định 0 = gom ngay) và endpoint `POST /merchant/sweeps/:id/force` cho phép Chủ shop chủ động tiết kiệm phí Gas khi xử lý nhiều đơn giá trị nhỏ. | Đã triển khai (v1.1) |
| CR-05 | Cảnh báo Số dư Ví cấp phí (< 0.05 ETH) & Tự động RBF Speed-Up (+20% phí sau 180s) | Nhóm cải tiến 2 (Idea 5) & Chốt OQ-09/OQ-10 | Bổ sung `nonce` và `sent_at` trên `SWEEP_TASKS`/`REFUND_REQUESTS`, hỗ trợ `overrideNonce` & `feeMultiplier = 1.2` trên Isolated Signer để tự động thay thế giao dịch treo > 180s, cùng Fuel Gauge cảnh báo đỏ < 0.05 ETH trên Admin Console. | Đã triển khai (v1.1) |
| CR-06 | Báo cáo Đối soát Sổ cái On-Chain vs Off-Chain & Xuất CSV | Nhóm cải tiến 2 (Idea 6) — Minh bạch kế toán tài chính | Bổ sung `GET /merchant/reports/reconciliation` đọc `balanceOf` trực tiếp trên Sepolia để đối chiếu chênh lệch với PostgreSQL và xuất file `.csv` tải trực tiếp trên Merchant Dashboard. | Đã triển khai (v1.1) |
| CR-07 | Xoay vòng Khóa tích hợp (Secret Rotation), Webhook Sandbox Tester & Idempotency-Key | Nhóm cải tiến 3 (Ideas 7, 8, 9) — Bảo mật & Tích hợp chuẩn Fintech | Bổ sung `POST /merchant/config/rotate-secrets` (hiển thị 1 lần), `POST /merchant/webhooks/test` (test HMAC live), và `IdempotencyInterceptor` + bảng `idempotency_records` (cache 24h) cho mọi API ghi. | Đã triển khai (v1.1) |
| CR-08 | Observability Dashboard, Audit Trail & Nâng cấp UI/UX Shop A/B Thực tế | Nhóm cải tiến 3 (Idea 10) & Yêu cầu nâng cấp UI/UX (03/12/2026) | Bổ sung chỉ số `Watcher Block Lag`, `Webhook Success Rate`, `Audit Trail` có lọc; nâng cấp 2 website Shop A (TechGear VN) và Shop B (FashionHub Global) với 8 ảnh chụp studio thật, Modal Đăng nhập Khách hàng xác thực thực sự và Widget Kết nối Ví MetaMask xem trước (read-only) tuân thủ ranh giới SRS. | Đã triển khai (v1.1) |
| CR-09 | Triển khai Token tUSDP trên Sepolia, Ước lượng Gas động (+25%), BullMQ Lock 180s & EIP-2255 Wallet Switch | Nghiệm thu thực tế trên Ethereum Sepolia (03/12/2026) | Deploy `TestStablecoin.sol` (`tUSDP`, 6 decimals) tại `0x36236d0Fd0466386BfeCD7E6093aed16985F9c4f`; cập nhật `signer` tự gọi `estimateGas` (+25%) và sàn phí `>= 1.5 gwei` xử lý yêu cầu `~204,600` gas cho địa chỉ mới trên Sepolia; tăng BullMQ `lockDuration = 180s` + khử lặp `jobId`; sửa ngắt kết nối & chọn lại tài khoản MetaMask (`wallet_revokePermissions` / `wallet_requestPermissions`). | Đã triển khai & Nghiệm thu Sepolia (v1.2) |
| CR-10 | Embedded Checkout trên Shop A/B, Đồng bộ HD BIP44 (0 / 10-11 / 100+), Watcher 2.5s (10-block) & Gia cố Bảo mật P0→P2 | Rà soát toàn diện & Tối ưu trải nghiệm người dùng (04/12/2026) | Nhúng trực tiếp EmbeddedCheckoutView (UI-01 & UI-02 + SSE 2s) vào shop-web; tách nhánh HD Ví hoàn Shop A/B sang index 10/11 và Hóa đơn từ 100+; cô lập MASTER_MNEMONIC duy nhất trong signer; gia cố bảo mật & đồng thời P0→P2; Watcher 2.5s (10-block) + 18/18 tests. | Đã triển khai & Kiểm chứng Live (v1.3) |
| CR-11 | Chuẩn hóa UI tiếng Anh, Left Sidebar & Catalog 10 SP, Gỡ Checkout trùng lặp & Bổ sung nút thao tác (API-21..23) | Rà soát UI/UX & Thao tác vận hành (05/12/2026) | Xóa trang /checkout/[invoiceCode] trùng lặp trên gateway-web; gỡ TestnetNotice và chú thích nội bộ khỏi giao diện; chuyển 100% UI sang tiếng Anh; thêm Left Sidebar & 10 sản phẩm/shop trên shop-web; nâng cấp Fintech background trên gateway-web và rút gọn Total ETH Network Fees còn 5 chữ số thập phân; bổ sung nút thao tác mới và API-21..23. | Đã triển khai & Verify Build (v1.4) |
