# SPG — Stablecoin Payment Gateway & Auto-Sweep System

Cổng thanh toán thương mại điện tử đa cửa hàng (**Shop A — TechGear VN**, **Shop B — FashionHub Global**) chấp nhận Stablecoin ERC-20 **`tUSDP` (`Test USD Payment`, 6 decimals)** trên **Ethereum Sepolia**, dẫn xuất địa chỉ nhận riêng cho từng lượt thanh toán bằng **HD Wallet BIP44**, theo dõi **40 xác nhận**, tự động ước lượng phí Gas động (`estimateGas +25%`), bơm phí ETH & gom quỹ về Ví tổng cố định, hỗ trợ đối soát, hoàn tiền hai nguồn và bộ công cụ vận hành Fintech.

## Tài liệu Dự án
- **Nghiệp vụ & Kiến trúc gốc**: [stablecoin-payment-gateway.md](stablecoin-payment-gateway.md)
- **SRS chuẩn 10 mục v1.3 (Live Sepolia Verified)**: [SRS_Stablecoin_Payment_Gateway_v1.0.md](SRS_Stablecoin_Payment_Gateway_v1.0.md) | [Word (.docx)](SRS_Stablecoin_Payment_Gateway_v1.0.docx) | [PDF](SRS_Stablecoin_Payment_Gateway_v1.0.pdf)

## Kiến trúc Monorepo & 10 Dịch vụ Docker Compose
| Dịch vụ | Port | Vai trò |
| :--- | :--- | :--- |
| `gateway-web` | `3000` | Next.js 15 + Tailwind CSS (Swiss Fintech UI — IBM Plex Sans, Obsidian Slate `#0B1120` & Deep Teal `#0F766E`): Operations Control Plane (`/`), Merchant Operations (`7` balanced KPIs, `/merchant`), Admin Console (`/admin` with Watcher Fast-Sync) |
| `shop-a` | `3001` | Next.js Storefront **TechGear Global** (`UI-00`, `UI-03` + **Embedded Checkout `UI-01`/`UI-02` ngay trên Shop** với khóa chống thanh toán đúp `pendingTxHash`, `Remaining to Send`, hủy đơn theo ngữ cảnh, tính giá server-side, giữ kết nối ví MetaMask) |
| `shop-b` | `3002` | Next.js Storefront **StyleHub Atelier** (`UI-00`, `UI-03` + **Embedded Checkout `UI-01`/`UI-02` ngay trên Shop**, 10 sản phẩm thời trang, đăng nhập khách hàng, kết nối ví MetaMask) |
| `api` | `4000` | NestJS API (`API-01..API-24` gồm `rejectRefund`, `admin/tasks/:type/:id/retry`, `admin/watcher/resync`), RBAC cô lập theo shop, `rawBody` HMAC, SSE `2s`, `Idempotency-Key` cô lập theo tenant, `pg_advisory_xact_lock`, `scrypt` salted hash, tự động phủ hoàn tiền thừa sau `PAID` |
| `signer` | `4100` | Isolated Signing Service nội bộ (cô lập `MASTER_MNEMONIC` duy nhất tại đây, HD BIP44, Nonce Mutex, Dynamic `estimateGas +25%`, sàn phí `>= 1.5 gwei`, RBF Speed-Up `+20%`) |
| `watcher` | — | Blockchain Watcher (quét `2.5s`/lần theo lô `10 block` chuẩn Alchemy Free Tier, **Smart Checkpoint Fast-Forward** khi `lag > 500 blocks`, chỉ expire hóa đơn khi đã bắt kịp `head`, deep Reorg detection, 40 xác nhận) |
| `tx-worker` | — | Transaction Worker (Gas Top-up & Sweep/Refund kiểm tra `status=1` + `2` xác nhận, Threshold Sweep, Hoàn tiền 2 nguồn chờ đủ 40 xác nhận, BullMQ `removeOnComplete/Fail` retry 60s, RBF `> 180s` cho cả Sweep & Refund) |
| `webhook-worker` | — | Webhook Worker (HMAC-SHA256, retry 5 bậc `10s, 30s, 1m, 5m, 15m`, hỗ trợ `invoice.paid`, `order.cancelled`, `order.fulfillment_updated`, `refund.completed`) |
| `postgres` / `redis` | `5432` / `6379` | PostgreSQL 16 (12 bảng Prisma + Outbox) & Redis 7 (BullMQ) |

## Hợp đồng & Địa chỉ ví trên Ethereum Sepolia (`Chain ID: 11155111`)
| Đối tượng | Nhánh HD / Loại | Địa chỉ (Sepolia) | Công dụng |
| :--- | :--- | :--- | :--- |
| **Smart Contract `tUSDP`** | ERC-20 (`6` decimals) | `0x36236d0Fd0466386BfeCD7E6093aed16985F9c4f` | Token thanh toán `Test USD Payment` (`TestStablecoin.sol`) |
| **Ví cấp phí ETH (Gas Station) & Owner `tUSDP`** | `m/44'/60'/0'/0/0` (index `0`) | `0x31aC242192F2fA8223c0Be893fD839Dc0c4EBd98` | Chủ hợp đồng `tUSDP` (quyền `mint`) & Ví cấp phí ETH dùng chung của cổng (`~3.85 ETH`), do `spg-signer` tự ký |
| **Ví tổng Shop A (Treasury)** | Ví ngoài cố định | `0xe66C49056E7D3EBdCa34d98558322C5B030A97e3` | Nhận toàn bộ `tUSDP` sau khi gom quỹ (`Sweep`) cho Shop A |
| **Ví hoàn tiền Shop A** | `m/44'/60'/0'/0/10` (index `10`) | `0xeBAd455C3624C31A3120A81B04a9C787E085F611` | Hoàn tiền các khoản đã gom của Shop A (đã mint sẵn `2,000 tUSDP`), do `spg-signer` tự ký |
| **Ví Khách hàng Shop A** | MetaMask cá nhân | `0x4a5842dFA0540A93D24ef594918a1b1a190EA41F` | Ví người mua test trên Shop A (đã mint sẵn `10,000 tUSDP`) |
| **Ví tổng Shop B (Treasury)** | Ví ngoài cố định | `0x8001aaF0EB0279cC016231FD1FE0aE4Dc2Db306b` | Nhận toàn bộ `tUSDP` sau khi gom quỹ cho Shop B |
| **Ví hoàn tiền Shop B** | `m/44'/60'/0'/0/11` (index `11`) | `0x9a0274Ef9E4253e1278C452522E1e23914465975` | Hoàn tiền các khoản đã gom của Shop B (đã mint sẵn `2,000 tUSDP`), do `spg-signer` tự ký |
| **Ví hóa đơn động** | `m/44'/60'/0'/0/100+` | *Sinh riêng cho từng hóa đơn* | Định danh giao dịch từng đơn hàng, nhận `tUSDP` rồi gom hoặc hoàn |

## Kết quả Kiểm thử Thực tế trên Ethereum Sepolia (Live E2E)
- **TC-15 (Đặt đơn → Thanh toán `3 tUSDP` → 40/40 xác nhận → Tự động bơm Gas & Gom quỹ)**: **PASSED**
  - Ví hóa đơn: `0x790564026cc0428F603D25DFd1f3646eC4e39364` → Ví tổng Shop A: `0xe66C49056E7D3EBdCa34d98558322C5B030A97e3`
  - Tx bơm Gas ETH (`status: 1`, `gasUsed: 204,600`): `0xf32dca0339ab3b748e1ad81bcd67d9eabc151132fa05fa06e770d7d7015508de`
  - Tx gom quỹ `3 tUSDP` (`COMPLETED`, phí `0.00001298 ETH`): `0x4b24d9f2b3fcd0cfe5a8186b0f675b9c44f9c23191f3f8a81ca33dc75a4b4e5a`
- **TC-16 (Kết nối / Ngắt kết nối & Chuyển tài khoản MetaMask trên Shop A)**: **PASSED** — Thu hồi quyền `wallet_revokePermissions`, mở bộ chọn tài khoản `wallet_requestPermissions` khi ngắt kết nối, giữ phiên ví tự động khi F5/thanh toán trực tiếp trên Shop, hiển thị đúng `10,000 tUSDP` từ contract `0x3623...9c4f`.
- **TC-17 (Giám sát RPC Sepolia & Ví cấp phí trên Admin Console)**: **PASSED** — Xác minh đúng `Chain ID 11155111`, đồng bộ block head và trạng thái cảnh báo gas.

## Khởi chạy nhanh từ GitHub & Script 1-Click (Docker Compose)
1. **Clone từ GitHub & Tạo `.env` (dành cho người cài mới):**
   ```bash
   git clone https://github.com/QuocHuyNg/spg-stablecoin-payment-gateway.git
   cd spg-stablecoin-payment-gateway
   cp .env.example .env   # Windows: copy .env.example .env
   ```
   Điền `SEPOLIA_RPC_URL` (Alchemy/Infura) và `MASTER_MNEMONIC` (ví testnet Sepolia) vào file `.env` (tuyệt đối không commit `.env`).
2. **Cách 1 (Windows 1-Click Batch Scripts):**
   - Nhấp đúp `REBUILD_SPG.bat` (lần đầu hoặc sau khi sửa code): Build image, khởi chạy 10 container, đẩy Prisma schema và seed dữ liệu.
   - Nhấp đúp `START_SPG.bat`: Khởi chạy nhanh hằng ngày (~5 giây, không build lại).
   - Nhấp đúp `STOP_SPG.bat`: Tắt toàn bộ container và dọn sạch các tiến trình chiếm cổng `3000, 3001, 3002, 4000, 4100`.
3. **Cách 2 (Thủ công bằng PowerShell / macOS / Linux):**
   ```powershell
   $env:COMPOSE_BAKE="false"
   docker compose up -d --build
   docker compose exec api npx prisma db push --schema=prisma/schema.prisma
   docker compose exec signer node prisma/seed.mjs
   ```

## Tài khoản Demo mặc định
- **Gateway Admin (`http://localhost:3000/admin`)**: `admin@spg-gateway.io` / `Admin@123`
- **Chủ Shop A / B (`http://localhost:3000/merchant`)**: `owner@shop-a.vn` / `Owner@123`, `owner@shop-b.vn` / `Owner@123`
- **Nhân viên Shop A (`http://localhost:3000/merchant`)**: `staff@shop-a.vn` / `Staff@123`
- **Khách hàng Shop A (`http://localhost:3001`)**: `khachhang.a@techgear.vn` / `Customer@123`
- **Khách hàng Shop B (`http://localhost:3002`)**: `khachhang.b@fashionhub.vn` / `Customer@123`
