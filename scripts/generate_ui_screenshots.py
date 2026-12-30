# -*- coding: utf-8 -*-
"""Generate interactive HTML UI prototypes for SPG (UI-00 to UI-07) and capture real screenshots via Edge headless."""
from __future__ import annotations

from pathlib import Path
import subprocess

PROTO_DIR = Path(r"d:\SPG\docs\prototypes")
SHOT_DIR = Path(r"d:\SPG\docs\assets\screenshots")
PROTO_DIR.mkdir(parents=True, exist_ok=True)
SHOT_DIR.mkdir(parents=True, exist_ok=True)

EDGE_EXE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

BASE_CSS = """
* { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', Inter, -apple-system, sans-serif; }
body { background: #F1F5F9; color: #0F172A; width: 1440px; height: 900px; overflow: hidden; display: flex; flex-direction: column; }
.topbar { height: 60px; background: #0F172A; color: #FFFFFF; display: flex; align-items: center; justify-content: space-between; padding: 0 28px; border-bottom: 3px solid #0F766E; }
.brand { display: flex; align-items: center; gap: 12px; font-weight: 700; font-size: 18px; letter-spacing: 0.3px; }
.badge-pill { background: #0F766E; color: #FFFFFF; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 600; }
.badge-amber { background: #FEF3C7; color: #B45309; border: 1px solid #F59E0B; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; }
.badge-green { background: #DCFCE7; color: #15803D; border: 1px solid #22C55E; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; }
.badge-red { background: #FEE2E2; color: #B91C1C; border: 1px solid #EF4444; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; }
.badge-blue { background: #DBEAFE; color: #1D4ED8; border: 1px solid #3B82F6; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; }
.main { flex: 1; padding: 24px 28px; display: flex; gap: 22px; overflow: hidden; }
.card { background: #FFFFFF; border-radius: 12px; border: 1px solid #CBD5E1; box-shadow: 0 2px 6px rgba(15,23,42,0.04); padding: 20px; }
.card-title { font-size: 16px; font-weight: 700; color: #0F172A; margin-bottom: 14px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #E2E8F0; padding-bottom: 10px; }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 18px; border-radius: 8px; font-weight: 600; font-size: 13.5px; border: none; cursor: pointer; }
.btn-teal { background: #0F766E; color: #FFFFFF; }
.btn-outline { background: #FFFFFF; color: #0F172A; border: 1px solid #94A3B8; }
.btn-amber { background: #D97706; color: #FFFFFF; }
.btn-danger { background: #DC2626; color: #FFFFFF; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th { background: #0F766E; color: #FFFFFF; text-align: left; padding: 10px 12px; font-weight: 600; }
td { padding: 10px 12px; border-bottom: 1px solid #E2E8F0; color: #1E293B; vertical-align: middle; }
tr:nth-child(even) td { background: #F8FAFC; }
.mono { font-family: 'Consolas', 'Courier New', monospace; font-size: 12.5px; background: #F1F5F9; padding: 3px 7px; border-radius: 5px; border: 1px solid #CBD5E1; }
.kpi-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px; margin-bottom: 18px; }
.kpi-box { background: #FFFFFF; border: 1px solid #CBD5E1; border-top: 4px solid #0F766E; border-radius: 10px; padding: 14px 16px; }
.kpi-label { font-size: 12px; color: #64748B; font-weight: 600; text-transform: uppercase; }
.kpi-val { font-size: 21px; font-weight: 800; color: #0F172A; margin-top: 6px; }
.kpi-sub { font-size: 11.5px; color: #0F766E; margin-top: 4px; font-weight: 600; }
.progress-wrap { width: 100%; background: #E2E8F0; height: 14px; border-radius: 999px; overflow: hidden; margin: 8px 0; }
.progress-fill { background: linear-gradient(90deg, #0F766E, #14B8A6); height: 100%; border-radius: 999px; }
.field-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px dashed #E2E8F0; font-size: 13.5px; }
.field-label { color: #64748B; font-weight: 500; }
.field-val { color: #0F172A; font-weight: 700; }
"""

SCREENS: dict[str, str] = {
    "ui_01_storefront_orders": f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>
    <div class="topbar">
      <div class="brand"><span>SHOP-A STOREFRONT (TECHGEAR VN)</span><span class="badge-pill">Tích hợp Cổng Stablecoin SPG</span></div>
      <div style="display:flex;gap:18px;align-items:center;font-size:13.5px;">
        <span>Tài khoản khách: <b>khachhang.a@techgear.vn</b> (Đã xác minh chủ đơn)</span>
        <span class="badge-green">Mạng thử nghiệm: Ethereum Sepolia</span>
      </div>
    </div>
    <div class="main">
      <div class="card" style="width: 440px; display:flex; flex-direction:column; justify-content:space-between;">
        <div>
          <div class="card-title"><span>UI-00: Đặt đơn hàng & Chọn phương thức thanh toán</span><span class="badge-blue">SHOP-A</span></div>
          <div class="field-row"><span class="field-label">Mã đơn hàng cửa hàng:</span><span class="field-val mono">SHOP-A-001</span></div>
          <div class="field-row"><span class="field-label">Sản phẩm:</span><span class="field-val">Bàn phím cơ Keychron Q1 Pro Wireless</span></div>
          <div class="field-row"><span class="field-label">Tổng tiền thanh toán:</span><span class="field-val" style="color:#0F766E;font-size:16px;">20.00 USDT-TEST (ERC-20)</span></div>
          <div style="margin-top:16px;padding:12px;background:#F0FDFA;border:1px solid #0F766E;border-radius:8px;">
            <div style="font-weight:700;color:#0F766E;font-size:13.5px;margin-bottom:6px;">[x] Thanh toán bằng Stablecoin (ERC-20 trên Ethereum Sepolia)</div>
            <div style="font-size:12px;color:#334155;line-height:1.45;">• Cấp địa chỉ ví HD BIP44 riêng biệt cho lượt thanh toán.<br>• Thời hạn chuyển tiền: 15 phút (xét theo thời điểm vào block).<br>• Bấm lặp nút thanh toán sẽ mở lại hóa đơn đang hiệu lực.</div>
          </div>
        </div>
        <div>
          <button class="btn btn-teal" style="width:100%;padding:13px;font-size:14.5px;">Thanh toán bằng Stablecoin (Mở / Tiếp tục Hóa đơn INV-2026-0001)</button>
        </div>
      </div>

      <div class="card" style="flex:1;">
        <div class="card-title"><span>UI-03: Đơn hàng của tôi (Đồng bộ Webhook tự động & Quản lý Hủy / Hoàn tiền)</span><span class="badge-pill">Tài khoản: khachhang.a@techgear.vn</span></div>
        <table>
          <thead>
            <tr>
              <th>Mã đơn Shop</th>
              <th>Mã hóa đơn Cổng</th>
              <th>Số tiền</th>
              <th>Đã nhận / Xác nhận</th>
              <th>Trạng thái Đơn hàng</th>
              <th>Trạng thái Hóa đơn</th>
              <th>Thao tác Khách hàng</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><span class="mono">SHOP-A-001</span></td>
              <td><span class="mono">INV-2026-0001</span></td>
              <td><b>20.00 USDT</b></td>
              <td>20.00 USDT (40/40)</td>
              <td><span class="badge-green">Chờ chuẩn bị hàng</span></td>
              <td><span class="badge-green">Đã thanh toán</span></td>
              <td><button class="btn btn-danger" style="padding:6px 10px;font-size:12px;">Yêu cầu hủy & Hoàn tiền</button></td>
            </tr>
            <tr>
              <td><span class="mono">SHOP-A-002</span></td>
              <td><span class="mono">INV-2026-0002</span></td>
              <td><b>20.00 USDT</b></td>
              <td>12.00 USDT (40/40)<br><span style="color:#B45309;font-size:11.5px;">Còn thiếu: 8.00 USDT</span></td>
              <td><span class="badge-amber">Chờ thanh toán</span></td>
              <td><span class="badge-amber">Trả thiếu (Đã gia hạn +15p)</span></td>
              <td><button class="btn btn-teal" style="padding:6px 10px;font-size:12px;">Mở lại Checkout (Trả bù 8 USDT)</button></td>
            </tr>
            <tr>
              <td><span class="mono">SHOP-A-003</span></td>
              <td><span class="mono">INV-2026-0003</span></td>
              <td><b>20.00 USDT</b></td>
              <td>22.00 USDT (40/40)<br><span style="color:#0F766E;font-size:11.5px;">Trả thừa: +2.00 USDT</span></td>
              <td><span class="badge-green">Chờ chuẩn bị hàng</span></td>
              <td><span class="badge-green">Đã thanh toán</span></td>
              <td><button class="btn btn-amber" style="padding:6px 10px;font-size:12px;">Nhập ví nhận hoàn 2.00 USDT</button></td>
            </tr>
            <tr>
              <td><span class="mono">SHOP-A-004</span></td>
              <td><span class="mono">INV-2026-0004</span></td>
              <td><b>50.00 USDT</b></td>
              <td>0.00 USDT (Hết hạn)</td>
              <td><span class="badge-red">Hết hạn lượt cũ</span></td>
              <td><span class="badge-red">Hết hạn (Chưa nhận tiền)</span></td>
              <td><button class="btn btn-outline" style="padding:6px 10px;font-size:12px;">Tạo lượt thanh toán mới</button></td>
            </tr>
          </tbody>
        </table>
        <div style="margin-top:16px;padding:14px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;display:flex;justify-content:space-between;align-items:center;">
          <div>
            <div style="font-weight:700;font-size:13.5px;color:#0F172A;">Chi tiết Yêu cầu Hoàn tiền đang mở: <span class="mono">REF-2026-0019</span> (Đơn <span class="mono">SHOP-A-003</span> — Hoàn trả thừa 2.00 USDT)</div>
            <div style="font-size:12.5px;color:#475569;margin-top:4px;">Trạng thái: <b>Chờ duyệt (PENDING_APPROVAL)</b> — Bạn vẫn được phép chỉnh sửa địa chỉ ví nhận hoàn trước khi Chủ shop bấm Duyệt.</div>
          </div>
          <button class="btn btn-teal">Cập nhật địa chỉ ví nhận hoàn</button>
        </div>
      </div>
    </div>
    </body></html>""",

    "ui_02_gateway_checkout": f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>
    <div class="topbar">
      <div class="brand"><span>SPG CHECKOUT — CỔNG THANH TOÁN STABLECOIN</span><span class="badge-pill">BIP44 HD Wallet Isolated Address</span></div>
      <div style="display:flex;gap:14px;align-items:center;">
        <span class="badge-blue">Ví Web3 đã kết nối: 0x71C8...9A2F (MetaMask - Sepolia)</span>
        <span class="badge-amber">Thời hạn còn lại: 11:42 (Đã gia hạn 1/1 lần)</span>
      </div>
    </div>
    <div class="main">
      <div class="card" style="width: 520px; display:flex; flex-direction:column; justify-content:space-between;">
        <div>
          <div class="card-title"><span>UI-01: Thông tin Hóa đơn & Địa chỉ Ví nhận riêng</span><span class="badge-amber">Đang xác nhận / Trả nhiều lần</span></div>
          <div class="field-row"><span class="field-label">Tên cửa hàng:</span><span class="field-val">Shop A — TechGear VN (Mã: SHOP-A)</span></div>
          <div class="field-row"><span class="field-label">Mã đơn hàng / Mã hóa đơn:</span><span class="field-val"><span class="mono">SHOP-A-002</span> / <span class="mono">INV-2026-0002</span></span></div>
          <div class="field-row"><span class="field-label">Mạng lưới & Hợp đồng Token:</span><span class="field-val">Ethereum Sepolia • <span class="mono">USDT-TEST (0x9fE4...67e1)</span></span></div>
          <div class="field-row"><span class="field-label">Địa chỉ ví hóa đơn (HD BIP44):</span><span class="field-val mono" style="color:#0F766E;">0x4B20993Bc481177ec7E8f571ceCaE8A9e22C02db</span></div>
          <div class="field-row"><span class="field-label">Tổng số tiền cần thanh toán:</span><span class="field-val" style="font-size:16px;">20.000000 USDT-TEST</span></div>
          <div class="field-row"><span class="field-label">Số tiền đã nhận (Đúng hạn):</span><span class="field-val" style="color:#15803D;">12.000000 USDT-TEST (Đã đủ 40/40 xác nhận)</span></div>
          <div class="field-row"><span class="field-label">Khoản chuyển bổ sung đang chờ:</span><span class="field-val" style="color:#D97706;">8.000000 USDT-TEST (Đang xác nhận: 28/40 blocks)</span></div>
          <div class="field-row"><span class="field-label">Số tiền còn thiếu cần chuyển thêm:</span><span class="field-val" style="color:#0F766E;">0.000000 USDT-TEST (Chờ đủ 40 xác nhận)</span></div>

          <div style="margin-top:14px;display:flex;gap:14px;align-items:center;background:#F8FAFC;padding:12px;border-radius:10px;border:1px solid #CBD5E1;">
            <div style="width:108px;height:108px;background:#0F172A;color:#FFF;display:flex;align-items:center;justify-content:center;font-size:11px;text-align:center;border-radius:8px;padding:8px;font-family:monospace;">[QR EIP-681]<br>ethereum:0x9fE4<br>/transfer?<br>address=0x4B20<br>&uint256=8e6</div>
            <div style="flex:1;font-size:12.5px;color:#334155;line-height:1.5;">
              <b>Thanh toán qua Ví kết nối hoặc Quét mã QR</b><br>
              • Tự động điền sẵn hợp đồng Token, địa chỉ nhận riêng và số tiền còn thiếu.<br>
              • Giao dịch vào block trước thời hạn vẫn tiếp tục đếm đủ 40 xác nhận sau khi hết giờ.
            </div>
          </div>
        </div>
        <div style="display:flex;gap:10px;">
          <button class="btn btn-teal" style="flex:1;">Ký & Gửi Token qua Ví đã kết nối (wagmi/viem)</button>
          <button class="btn btn-outline">Sao chép Địa chỉ</button>
        </div>
      </div>

      <div class="card" style="flex:1;display:flex;flex-direction:column;justify-content:space-between;">
        <div>
          <div class="card-title"><span>Tiến độ Xác nhận Chuỗi khối Trực tiếp (SSE Stream — Tiêu chuẩn 40 Xác nhận)</span><span class="badge-green">SSE Connected</span></div>
          <div style="margin-bottom:16px;">
            <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;">
              <span>Tổng tiến độ công nhận thanh toán (Cộng dồn 2 khoản chuyển: 12.00 + 8.00 = 20.00 USDT-TEST)</span>
              <span style="color:#0F766E;">Khoản #2: 28 / 40 Xác nhận (70%)</span>
            </div>
            <div class="progress-wrap"><div class="progress-fill" style="width: 70%;"></div></div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Đợt chuyển</th>
                <th>Mã giao dịch (TxHash) & Log Index</th>
                <th>Block & Thời điểm vào Block</th>
                <th>Số tiền</th>
                <th>Tiến độ Xác nhận</th>
                <th>Trình khám phá</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><b>Lần #1</b></td>
                <td><span class="mono">0x8a3f...c912 (logIndex: 0)</span></td>
                <td>Block #7102400 • 01:12:04 (Đúng hạn)</td>
                <td><b>12.00 USDT</b></td>
                <td><span class="badge-green">40 / 40 (Đã xác nhận)</span></td>
                <td><span style="color:#0F766E;font-weight:600;text-decoration:underline;">Sepolia Etherscan ↗</span></td>
              </tr>
              <tr>
                <td><b>Lần #2</b></td>
                <td><span class="mono">0x5d19...e408 (logIndex: 2)</span></td>
                <td>Block #7102455 • 01:23:18 (Trong hạn gia hạn)</td>
                <td><b>8.00 USDT</b></td>
                <td><span class="badge-amber">28 / 40 (Đang xác nhận)</span></td>
                <td><span style="color:#0F766E;font-weight:600;text-decoration:underline;">Sepolia Etherscan ↗</span></td>
              </tr>
            </tbody>
          </table>

          <div style="margin-top:18px;padding:14px;background:#FFFBEB;border:1px solid #F59E0B;border-radius:10px;">
            <div style="font-weight:700;color:#B45309;font-size:13.5px;margin-bottom:6px;">UI-02: Khu vực Yêu cầu Hoàn tiền / Cung cấp Địa chỉ Ví nhận hoàn</div>
            <div style="font-size:12.5px;color:#78350F;margin-bottom:10px;">Khi phát sinh khoản trả thừa, hủy đơn hoặc từ chối thanh toán, khách hàng xác minh bằng tài khoản mua hàng tại Shop và nhập địa chỉ ví nhận hoàn tại đây (địa chỉ được phép sửa khi <b>Chờ duyệt</b> và bị khóa cứng ngay sau khi Chủ shop duyệt):</div>
            <div style="display:flex;gap:10px;">
              <input type="text" value="0x71C8656EC7ab88b098defB751B7401B5f6d89A2F" style="flex:1;padding:9px 12px;border:1px solid #CBD5E1;border-radius:6px;font-family:monospace;font-size:13px;" readonly />
              <button class="btn btn-amber">Lưu / Cập nhật Địa chỉ Hoàn</button>
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;padding-top:12px;border-top:1px solid #E2E8F0;font-size:12.5px;color:#475569;">
          <span>Bạn có thể đóng trang này bất kỳ lúc nào; Watcher vẫn tiếp tục theo dõi trên chuỗi khối.</span>
          <button class="btn btn-outline">← Quay lại Website Shop A (Đơn hàng của tôi)</button>
        </div>
      </div>
    </div>
    </body></html>""",

    "ui_03_merchant_dashboard": f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>
    <div class="topbar">
      <div class="brand"><span>SPG MERCHANT DASHBOARD — SHOP A (TECHGEAR VN)</span><span class="badge-pill">Dữ liệu cô lập theo Shop (Multi-Tenant RBAC)</span></div>
      <div style="display:flex;gap:16px;align-items:center;font-size:13px;">
        <span>Ví tổng cố định: <span class="mono" style="color:#0F172A;">0x99A1...F801</span></span>
        <span>Ví hoàn riêng: <span class="mono" style="color:#0F172A;">0x33B7...C410 (Số dư: 145.00 USDT)</span></span>
        <span class="badge-green">Vai trò: Chủ Shop (owner@shop-a.vn)</span>
      </div>
    </div>
    <div style="padding: 18px 28px 0 28px;">
      <div class="kpi-grid">
        <div class="kpi-box">
          <div class="kpi-label">1. Doanh thu bán hàng</div>
          <div class="kpi-val">1,240.00 USDT</div>
          <div class="kpi-sub">Không gộp khoản trả thừa</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">2. Đã gom về Ví tổng</div>
          <div class="kpi-val">1,182.00 USDT</div>
          <div class="kpi-sub">Bao gồm cả 2.00 USDT trả thừa</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">3. Chờ gom / Chờ cấp phí</div>
          <div class="kpi-val">60.00 USDT</div>
          <div class="kpi-sub">3 hóa đơn (1 HĐ chờ cấp ETH)</div>
        </div>
        <div class="kpi-box" style="border-top-color:#D97706;">
          <div class="kpi-label">4. Nghĩa vụ phải hoàn</div>
          <div class="kpi-val" style="color:#D97706;">34.00 USDT</div>
          <div class="kpi-sub">Tách biệt khỏi doanh thu bán</div>
        </div>
        <div class="kpi-box" style="border-top-color:#DC2626;">
          <div class="kpi-label">5. Cần đối soát / Chờ duyệt hoàn</div>
          <div class="kpi-val" style="color:#DC2626;">04 yêu cầu</div>
          <div class="kpi-sub">2 Đối soát • 2 Hoàn chờ duyệt</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">6. Tổng chi phí Gas ETH</div>
          <div class="kpi-val">0.0184 ETH</div>
          <div class="kpi-sub">Cấp phí gom & phí hoàn Shop chịu</div>
        </div>
      </div>
    </div>
    <div class="main" style="padding-top:0;">
      <div class="card" style="flex: 1.15;">
        <div class="card-title"><span>UI-05: Bàn làm việc Đối soát Hóa đơn Bất thường (Trả thiếu hết hạn / Tiền đến muộn)</span><span class="badge-amber">2 Hóa đơn cần quyết định</span></div>
        <table>
          <thead>
            <tr>
              <th>Mã Hóa đơn / Đơn</th>
              <th>Tình trạng bất thường</th>
              <th>Cần trả / Thực nhận</th>
              <th>Vị trí tiền hiện tại</th>
              <th>Gia hạn</th>
              <th>Quyết định của Chủ Shop</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><span class="mono">INV-2026-0005</span><br><span style="font-size:11.5px;color:#64748B;">Đơn: SHOP-A-005</span></td>
              <td><span class="badge-amber">Trả thiếu rồi hết hạn</span></td>
              <td>Cần: 40.00 USDT<br><b>Nhận: 30.00 USDT (40/40)</b></td>
              <td>Giữ tại Ví hóa đơn<br><span class="mono">0x81A2...1109</span></td>
              <td><b>0 / 1 lần</b><br>(Còn quyền gia hạn)</td>
              <td>
                <div style="display:flex;gap:6px;">
                  <button class="btn btn-teal" style="padding:5px 9px;font-size:11.5px;">Gia hạn +15p (Lần 1)</button>
                  <button class="btn btn-danger" style="padding:5px 9px;font-size:11.5px;">Từ chối & Hoàn 30 USDT</button>
                </div>
              </td>
            </tr>
            <tr>
              <td><span class="mono">INV-2026-0006</span><br><span style="font-size:11.5px;color:#64748B;">Đơn: SHOP-A-006</span></td>
              <td><span class="badge-blue">Chuyển tiền muộn sau hạn</span></td>
              <td>Cần: 25.00 USDT<br><b>Nhận: 25.00 USDT (40/40)</b></td>
              <td>Giữ tại Ví hóa đơn<br><span class="mono">0x62F0...883C</span></td>
              <td>Không áp dụng</td>
              <td>
                <div style="display:flex;gap:6px;">
                  <button class="btn btn-teal" style="padding:5px 9px;font-size:11.5px;">Chấp nhận & Gom tiền</button>
                  <button class="btn btn-danger" style="padding:5px 9px;font-size:11.5px;">Từ chối & Hoàn 25 USDT</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <div class="card-title" style="margin-top:16px;"><span>Theo dõi Tiến độ Gom quỹ (Auto-Sweep) & Trạng thái Webhook</span><span class="badge-blue">Độc lập với trạng thái Đơn hàng</span></div>
        <table>
          <thead>
            <tr>
              <th>Mã Hóa đơn</th>
              <th>Số tiền gom</th>
              <th>Trạng thái Thanh toán</th>
              <th>Trạng thái Gom quỹ</th>
              <th>TxHash Gom & Phí ETH</th>
              <th>Webhook tới Shop</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><span class="mono">INV-2026-0001</span></td>
              <td>20.00 USDT</td>
              <td><span class="badge-green">Đã thanh toán</span></td>
              <td><span class="badge-green">Hoàn tất (COMPLETED)</span></td>
              <td><span class="mono">0x91c4...77a1</span> (0.00042 ETH)</td>
              <td><span class="badge-green">Thành công (HTTP 200)</span></td>
            </tr>
            <tr>
              <td><span class="mono">INV-2026-0003</span></td>
              <td>22.00 USDT (Gom cả dư)</td>
              <td><span class="badge-green">Đã thanh toán</span></td>
              <td><span class="badge-amber">Chờ cấp phí (AWAITING_GAS)</span></td>
              <td>Đang chờ Ví cấp phí (Quét 60s)</td>
              <td><span class="badge-red">Hết lượt tự gửi (5/5)</span> <button class="btn btn-outline" style="padding:3px 7px;font-size:11px;">Gửi lại</button></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="card" style="flex: 0.85;">
        <div class="card-title"><span>UI-06: Phê duyệt Hoàn tiền (Chống bấm duyệt lặp & Định tuyến 2 nguồn)</span><span class="badge-red">2 Yêu cầu chờ duyệt</span></div>
        <table>
          <thead>
            <tr>
              <th>Mã Hoàn / Lý do</th>
              <th>Số tiền hoàn</th>
              <th>Nguồn tiền trích hoàn</th>
              <th>Ví khách nhận (Khóa sau duyệt)</th>
              <th>Trạng thái / Hành động</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><span class="mono">REF-2026-0019</span><br><span style="font-size:11.5px;">Trả thừa (22/20 USDT)</span></td>
              <td><b>2.00 USDT</b></td>
              <td><span class="badge-blue">Ví hoàn riêng Shop A</span><br><span style="font-size:11px;">(Do 22 USDT đã gom)</span></td>
              <td><span class="mono">0x71C8...9A2F</span><br><span style="font-size:11px;color:#15803D;">Đã xác minh chủ đơn</span></td>
              <td><button class="btn btn-teal" style="padding:6px 10px;font-size:12px;">Duyệt hoàn 2.00 USDT</button></td>
            </tr>
            <tr>
              <td><span class="mono">REF-2026-0020</span><br><span style="font-size:11.5px;">Sau gia hạn vẫn thiếu</span></td>
              <td><b>12.00 USDT</b></td>
              <td><span class="badge-amber">Trực tiếp Ví hóa đơn</span><br><span style="font-size:11px;">(Đang giữ tại Ví HĐ)</span></td>
              <td><span class="mono">0x44E1...2B90</span><br><span style="font-size:11px;color:#15803D;">Đã xác minh chủ đơn</span></td>
              <td><button class="btn btn-teal" style="padding:6px 10px;font-size:12px;">Duyệt hoàn 12.00 USDT</button></td>
            </tr>
            <tr>
              <td><span class="mono">REF-2026-0018</span><br><span style="font-size:11.5px;">Hủy đơn sau thanh toán</span></td>
              <td><b>20.00 USDT</b></td>
              <td><span class="badge-blue">Ví hoàn riêng Shop A</span></td>
              <td><span class="mono">0x19A0...8C11</span> (Đã khóa)</td>
              <td><span class="badge-amber">Chờ bổ sung tiền (Quét 60s)</span></td>
            </tr>
          </tbody>
        </table>

        <div class="card-title" style="margin-top:16px;"><span>Quản lý Nhân viên Shop A (Phân quyền Chủ shop vs Nhân viên)</span><button class="btn btn-outline" style="padding:4px 10px;font-size:12px;">+ Tạo Nhân viên</button></div>
        <table>
          <thead>
            <tr>
              <th>Tài khoản Nhân viên</th>
              <th>Vai trò</th>
              <th>Quyền hạn nghiệp vụ</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><b>nhanvien01@shop-a.vn</b></td>
              <td>Nhân viên Shop</td>
              <td>Tra cứu HĐ, Chuẩn bị hàng, Tạo đề nghị hoàn (Không được duyệt)</td>
              <td><span class="badge-green">Đang hoạt động</span></td>
              <td><button class="btn btn-danger" style="padding:4px 8px;font-size:11.5px;">Khóa tài khoản</button></td>
            </tr>
            <tr>
              <td><b>nhanvien02@shop-a.vn</b></td>
              <td>Nhân viên Shop</td>
              <td>Tra cứu HĐ, Chuẩn bị hàng, Tạo đề nghị hoàn</td>
              <td><span class="badge-red">Đã khóa</span></td>
              <td><button class="btn btn-outline" style="padding:4px 8px;font-size:11.5px;">Mở khóa</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    </body></html>""",

    "ui_04_admin_operations": f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>
    <div class="topbar">
      <div class="brand"><span>SPG GATEWAY ADMIN CONSOLE — QUẢN TRỊ CỔNG THANH TOÁN ĐA CỬA HÀNG</span><span class="badge-pill">System & Operations</span></div>
      <div style="display:flex;gap:16px;align-items:center;font-size:13px;">
        <span class="badge-green">Watcher Checkpoint: Block #7,102,483 (Đồng bộ)</span>
        <span class="badge-amber">Ví cấp phí ETH chung: 0.4210 ETH (0xGas0...0001)</span>
        <span>Quản trị viên: <b>admin@spg-gateway.io</b></span>
      </div>
    </div>
    <div class="main">
      <div class="card" style="flex:1.1;">
        <div class="card-title"><span>UI-07: Quản lý Cửa hàng Độc lập (Multi-Tenant Onboarding & Ví tổng cố định)</span><button class="btn btn-teal" style="padding:6px 12px;font-size:12.5px;">+ Thêm Cửa hàng & Chủ Shop</button></div>
        <table>
          <thead>
            <tr>
              <th>Mã Shop & Tên doanh nghiệp</th>
              <th>Tài khoản Chủ Shop</th>
              <th>Ví tổng nhận gom (Cố định)</th>
              <th>Ví hoàn tiền riêng của Shop</th>
              <th>API Key & Webhook</th>
              <th>Phí ETH lũy kế</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><b>SHOP-A</b><br>TechGear VN Store</td>
              <td>owner@shop-a.vn<br><span class="badge-green">ACTIVE</span></td>
              <td><span class="mono">0x99A1...F801</span><br><span style="font-size:11px;color:#64748B;">Đã khóa cố định</span></td>
              <td><span class="mono">0x33B7...C410</span><br><span style="font-size:11px;color:#15803D;">Số dư: 145.00 USDT</span></td>
              <td>Key: <span class="mono">ak_live_shopA_91f</span><br>WH: <span class="badge-green">Hoạt động</span></td>
              <td><b>0.0184 ETH</b><br>(28 giao dịch)</td>
            </tr>
            <tr>
              <td><b>SHOP-B</b><br>FashionHub Global</td>
              <td>owner@shop-b.vn<br><span class="badge-green">ACTIVE</span></td>
              <td><span class="mono">0x77D4...E219</span><br><span style="font-size:11px;color:#64748B;">Đã khóa cố định</span></td>
              <td><span class="mono">0x55E9...A104</span><br><span style="font-size:11px;color:#D97706;">Số dư: 15.00 USDT</span></td>
              <td>Key: <span class="mono">ak_live_shopB_44c</span><br>WH: <span class="badge-green">Hoạt động</span></td>
              <td><b>0.0092 ETH</b><br>(14 giao dịch)</td>
            </tr>
          </tbody>
        </table>

        <div class="card-title" style="margin-top:18px;"><span>Giám sát Ví Cấp Phí ETH Chung (Gas Station) & Tiến độ Đọc Bù Blockchain Watcher</span><span class="badge-green">Auto-Recovery Active</span></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
          <div style="padding:14px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:10px;">
            <div style="font-weight:700;font-size:13.5px;color:#0F172A;margin-bottom:8px;">Ví Cấp Phí ETH Dùng Chung (Gas Station Wallet)</div>
            <div class="field-row"><span class="field-label">Địa chỉ Ví cấp phí:</span><span class="field-val mono">0x1111222233334444555566667777888899990001</span></div>
            <div class="field-row"><span class="field-label">Số dư hiện tại / Ngưỡng cảnh báo:</span><span class="field-val" style="color:#15803D;">0.4210 ETH / 0.0500 ETH</span></div>
            <div class="field-row"><span class="field-label">Cơ chế khi hết ETH:</span><span class="field-val">Giữ đơn PAID, thử lại mỗi 60 giây</span></div>
          </div>
          <div style="padding:14px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:10px;">
            <div style="font-weight:700;font-size:13.5px;color:#0F172A;margin-bottom:8px;">Trạng thái Đồng bộ Blockchain Watcher</div>
            <div class="field-row"><span class="field-label">Mạng & Hợp đồng Token:</span><span class="field-val">Sepolia (11155111) • USDT-TEST</span></div>
            <div class="field-row"><span class="field-label">Block đã lưu (last_scanned_block):</span><span class="field-val mono">#7,102,483 (Đọc bù khi kết nối lại)</span></div>
            <div class="field-row"><span class="field-label">Khóa chống trùng sự kiện:</span><span class="field-val mono">UK(chain_id, tx_hash, log_index)</span></div>
          </div>
        </div>
      </div>

      <div class="card" style="flex:0.9;">
        <div class="card-title"><span>Giám sát Tác vụ Nền Lỗi, Hàng đợi Phục hồi Worker & Gửi lại Webhook</span><span class="badge-amber">BullMQ + PostgreSQL Outbox</span></div>
        <table>
          <thead>
            <tr>
              <th>Mã Tác vụ / Sự kiện</th>
              <th>Shop</th>
              <th>Loại tác vụ</th>
              <th>Tình trạng & Nguyên nhân</th>
              <th>Lần thử</th>
              <th>Hành động Quản trị</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><span class="mono">WH-EVT-0089</span></td>
              <td>SHOP-A</td>
              <td>Webhook <span class="mono">invoice.paid</span></td>
              <td><span class="badge-red">Hết lượt tự gửi (5/5)</span><br><span style="font-size:11px;">Đã thử: 10s, 30s, 1m, 5m, 15m</span></td>
              <td>5 / 5</td>
              <td><button class="btn btn-teal" style="padding:5px 9px;font-size:11.5px;">Gửi lại ngay</button></td>
            </tr>
            <tr>
              <td><span class="mono">SWP-TASK-0041</span></td>
              <td>SHOP-A</td>
              <td>Gom quỹ (22.00 USDT)</td>
              <td><span class="badge-amber">Chờ cấp phí (AWAITING_GAS)</span><br><span style="font-size:11px;">Tự động kiểm tra mỗi 60 giây</span></td>
              <td>2 (Auto)</td>
              <td><button class="btn btn-outline" style="padding:5px 9px;font-size:11.5px;">Kích hoạt ngay</button></td>
            </tr>
            <tr>
              <td><span class="mono">REF-TASK-0018</span></td>
              <td>SHOP-A</td>
              <td>Hoàn tiền (20.00 USDT)</td>
              <td><span class="badge-amber">Chờ bổ sung tiền (AWAITING_FUNDS)</span><br><span style="font-size:11px;">Ví hoàn riêng thiếu Token (Quét 60s)</span></td>
              <td>6 (Auto)</td>
              <td><button class="btn btn-outline" style="padding:5px 9px;font-size:11.5px;">Kiểm tra số dư</button></td>
            </tr>
            <tr>
              <td><span class="mono">SWP-TASK-0039</span></td>
              <td>SHOP-B</td>
              <td>Gom quỹ (85.00 USDT)</td>
              <td><span class="badge-green">Đã phục hồi sau Restart</span><br><span style="font-size:11px;">Đối chiếu Nonce #14 & Tx đang chờ</span></td>
              <td>1 / 3</td>
              <td><span class="badge-green">Hoàn tất</span></td>
            </tr>
          </tbody>
        </table>

        <div style="margin-top:16px;padding:14px;background:#F0FDFA;border:1px solid #0F766E;border-radius:10px;font-size:12.5px;color:#134E4A;line-height:1.5;">
          <b>Cơ chế Bảo toàn Nhất quán & Phục hồi của Worker:</b><br>
          • <b>Quản lý Nonce theo Ví ký:</b> Khóa tuần tự theo từng ví (<span class="mono">last_reserved_nonce</span>) để hai tác vụ đồng thời không dùng chung Nonce.<br>
          • <b>Phục hồi khi Worker khởi động lại:</b> Tự động đọc bảng giao dịch đã ký trước khi phát (<span class="mono">SIGNED_BEFORE_BROADCAST</span>) và kiểm tra trạng thái trên RPC trước khi gửi thay thế.
        </div>
      </div>
    </div>
    </body></html>""",
}


def main() -> None:
    for name, html in SCREENS.items():
        html_path = PROTO_DIR / f"{name}.html"
        png_path = SHOT_DIR / f"{name}.png"
        html_path.write_text(html, encoding="utf-8")
        print(f"[Screenshot] Capturing {png_path.name} from {html_path.name}...")
        subprocess.run(
            [
                EDGE_EXE,
                "--headless=new",
                "--disable-gpu",
                "--force-device-scale-factor=2",
                "--window-size=1440,900",
                f"--screenshot={png_path}",
                html_path.as_uri(),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        print(f"  -> Saved {png_path}")


if __name__ == "__main__":
    main()

