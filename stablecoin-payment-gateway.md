# Cổng thanh toán thương mại điện tử chấp nhận stablecoin và tự động gom quỹ

Ngày tổng hợp 26/11/2026.

## 1. Mục tiêu và phạm vi

Xây dựng cổng thanh toán dùng chung cho nhiều cửa hàng, chấp nhận stablecoin ERC-20 trên Ethereum, cấp địa chỉ nhận riêng cho từng lượt thanh toán bằng ví HD BIP44, theo dõi giao dịch và tự gom token về ví tổng của từng doanh nghiệp.

Bản demo ưu tiên chạy hoàn chỉnh từ đặt hàng, kết nối ví, thanh toán, xác nhận, cập nhật đơn, gom tiền đến đối soát và hoàn tiền. Phạm vi đã thống nhất gồm hai website cửa hàng mẫu, một mạng Ethereum thử nghiệm và một token ERC-20 thử nghiệm mô phỏng stablecoin.

Shop A và Shop B là hai doanh nghiệp độc lập cùng tích hợp cổng. Một giao dịch mua hàng chỉ thuộc một shop. Shop B được dùng để chứng minh khả năng phục vụ nhiều doanh nghiệp và phân quyền dữ liệu. Mỗi shop có mã riêng. Số thứ tự đơn có thể được từng shop tự đặt, ví dụ SHOP-A-001 và SHOP-B-001. Cổng cấp định danh hóa đơn duy nhất và địa chỉ nhận riêng cho mỗi lượt thanh toán.

## 2. Vai trò và quyền truy cập đã chốt

| Vai trò | Quyền và trách nhiệm |
| --- | --- |
| Quản trị viên cổng | Tạo cửa hàng và tài khoản chủ shop, cấp thông tin tích hợp, cấu hình ví tổng, theo dõi hệ thống, ví cấp phí và tác vụ lỗi |
| Chủ shop | Xem dữ liệu shop mình, tạo và khóa tài khoản nhân viên, đối soát, gia hạn hóa đơn, duyệt hủy và hoàn tiền |
| Nhân viên shop | Tra cứu hóa đơn, hỗ trợ khách, xử lý chuẩn bị hàng, tạo đề nghị hoàn để chủ shop duyệt |
| Khách hàng | Đăng nhập website shop, đặt hàng, thanh toán, xem tiến độ, yêu cầu hủy và cung cấp địa chỉ hoàn |
| Watcher và worker | Theo dõi blockchain, xác nhận, cấp phí, gom tiền, hoàn tiền và thông báo kết quả |

Ví tổng được chốt lúc thêm cửa hàng và giữ cố định trong bản demo. Khách dùng tài khoản mua hàng tại shop để xác minh quyền gửi yêu cầu hoàn. Khách mở checkout trực tiếp từ shop và dùng lại đường dẫn để theo dõi thanh toán.

## 3. Phạm vi chức năng

### 3.1. Website cửa hàng

- Đăng nhập khách hàng và đặt hàng.
- Chọn phương thức thanh toán stablecoin.
- Yêu cầu cổng tạo hóa đơn qua backend đã xác thực.
- Hiển thị kết quả trong mục Đơn hàng của tôi.
- Nhận webhook và tự chuyển đơn sang Chờ chuẩn bị hàng sau thanh toán thành công.
- Tiếp nhận yêu cầu hủy và xác minh chủ đơn khi yêu cầu hoàn.

### 3.2. Checkout của cổng

- Kết nối ví để điền sẵn token, số tiền và địa chỉ nhận. Khách xác nhận giao dịch trong ví.
- Cung cấp QR và địa chỉ để khách thanh toán bằng ví khác.
- Hiển thị tên shop, mã đơn, token, mạng, số tiền cần trả, địa chỉ, thời hạn, số đã nhận, số còn thiếu và tiến độ x/40 xác nhận.
- Hiển thị mã giao dịch và liên kết trình khám phá blockchain.
- Cập nhật kết quả khi khách quay lại trang.

### 3.3. Dashboard

Chủ shop xem tổng tiền đã nhận, đã gom, chờ gom, phí ETH, yêu cầu cần đối soát và yêu cầu hoàn chờ duyệt. Mỗi mục mở được danh sách hóa đơn liên quan. Số tiền bán hàng và nghĩa vụ phải hoàn được thể hiện riêng để khoản trả thừa không làm tăng doanh thu bán hàng.

Dashboard quản trị cổng phục vụ tạo cửa hàng, cấp tích hợp, theo dõi tác vụ nền và xử lý lỗi vận hành.

## 4. Luồng thanh toán chính

1. Khách đăng nhập shop và đặt đơn hàng.
2. Backend shop gửi yêu cầu thu tiền tới cổng với mã đơn và số tiền.
3. Cổng xác định shop từ thông tin xác thực, tạo lượt thanh toán có địa chỉ ví riêng và hạn 15 phút.
4. Khách mở checkout, kết nối ví hoặc dùng QR, kiểm tra mạng và số tiền rồi chuyển token.
5. Watcher phát hiện sự kiện Transfer từ đúng hợp đồng token, đối chiếu địa chỉ nhận, số tiền và thời điểm giao dịch vào block.
6. Cổng hiển thị Đang xác nhận khi nhận tiền và theo dõi xác nhận cho từng khoản chuyển.
7. Khi tổng các khoản đúng hạn đã đủ 40 xác nhận đạt giá trị hóa đơn, cổng ghi nhận Đã thanh toán.
8. Cổng gửi webhook cho đúng shop. Website shop tự chuyển đơn sang Chờ chuẩn bị hàng.
9. Worker ước tính phí, cấp ETH cho ví hóa đơn nếu cần, chuyển token về ví tổng của shop và theo dõi kết quả.
10. Dashboard hiển thị trạng thái gom, mã giao dịch và chi phí.

Hạn 15 phút được xét theo thời điểm giao dịch được ghi vào block. Giao dịch vào block trước hạn vẫn tiếp tục chờ đủ 40 xác nhận sau khi hết hạn. Nhiều lần chuyển được cộng dồn nhưng chỉ các khoản đạt điều kiện xác nhận mới được dùng để công nhận thanh toán.

Việc giao hàng bắt đầu từ kết quả thanh toán đã xác nhận. Nếu worker đang chờ ETH, đơn vẫn Đã thanh toán và dashboard hiển thị Chờ cấp phí để gom.

## 5. Quy tắc thanh toán và lượt thanh toán

| Tình huống | Quy tắc đã chốt |
| --- | --- |
| Bấm Thanh toán nhiều lần | Mở lại hóa đơn hiện có, tránh tạo nhiều lượt do bấm lặp |
| Chuyển thiếu trong hạn | Cộng dồn khoản nhận, hiển thị số còn thiếu, cho chuyển bổ sung vào cùng địa chỉ |
| Trả thiếu rồi hết hạn | Chuyển Cần đối soát, chủ shop chọn gia hạn hoặc hoàn |
| Gia hạn | Tối đa một lần, thêm 15 phút từ lúc chủ shop duyệt |
| Sau gia hạn vẫn thiếu | Trở lại Cần đối soát để xử lý hoàn |
| Chuyển thừa | Công nhận thanh toán khi đủ xác nhận, tiếp tục chuẩn bị hàng, ghi nhận khoản dư và tạo yêu cầu hoàn |
| Chuyển muộn | Ghi nhận thực nhận, giữ tiền tại ví hóa đơn và chờ chủ shop quyết định |
| Chấp nhận tiền muộn | Khi đủ 40 xác nhận, công nhận thanh toán, chuyển đơn sang Chờ chuẩn bị hàng và đưa vào hàng đợi gom |
| Từ chối tiền muộn | Tạo yêu cầu hoàn toàn bộ số token đã nhận |
| Hết hạn và chưa nhận tiền | Cho tạo lượt thanh toán mới cho cùng đơn, với hóa đơn và địa chỉ mới |
| Tiền đến hóa đơn cũ sau khi đơn đã trả bằng hóa đơn mới | Tạo yêu cầu hoàn toàn bộ khoản đến thêm, đơn chỉ được giao một lần |

Hóa đơn cũ vẫn được theo dõi để phát hiện tiền đến sau. Trường hợp nhiều lượt có tiền đồng thời phải được xử lý nhất quán để một đơn chỉ được công nhận thanh toán một lần.

## 6. Gom quỹ và nguồn hoàn tiền

| Tình trạng tiền | Xử lý |
| --- | --- |
| Thanh toán hợp lệ | Gom về ví tổng sau khi đủ điều kiện |
| Hóa đơn 20 token nhận 22 token | Gom toàn bộ 22 token, ghi nhận 2 token phải hoàn |
| Khoản trả thiếu hoặc muộn đang chờ đối soát | Giữ tại ví hóa đơn đến khi chủ shop quyết định |
| Chủ shop chấp nhận khoản đang đối soát | Gom khi đã đủ điều kiện xác nhận |
| Chủ shop hoàn khoản còn tại ví hóa đơn | Hoàn trực tiếp từ ví hóa đơn, cấp ETH khi cần |
| Khoản cần hoàn đã gom | Chi từ ví hoàn tiền riêng của shop |

Ví cấp phí ETH dùng chung cho cổng trong demo, chi phí được ghi theo từng shop. Shop chịu phí hoàn để khách nhận đủ số token được duyệt.

## 7. Quy trình hoàn tiền

1. Hệ thống hoặc nhân viên tạo yêu cầu hoàn, xác định khoản tiền và lý do.
2. Khách xác minh bằng tài khoản mua hàng tại website shop.
3. Khách cung cấp địa chỉ nhận hoàn trên trang hóa đơn.
4. Khách được sửa địa chỉ khi Chờ duyệt. Sau duyệt, địa chỉ được cố định cho yêu cầu đó.
5. Chủ shop kiểm tra và duyệt.
6. Hệ thống chọn nguồn hoàn theo vị trí tiền, kiểm tra token và ETH.
7. Nếu thiếu token trong ví hoàn riêng, yêu cầu chuyển Chờ bổ sung tiền. Hệ thống kiểm tra mỗi 60 giây và tiếp tục khi đủ số dư.
8. Worker gửi giao dịch, theo dõi kết quả và lưu mã giao dịch.
9. Khách và shop xem kết quả trên hóa đơn và website shop.

Mỗi yêu cầu hoàn chỉ được thực hiện một lần kể cả khi người dùng bấm duyệt nhiều lần. Khoản hoàn trả thừa chỉ hoàn phần dư. Yêu cầu hủy hoặc từ chối thanh toán hoàn số tiền được duyệt tương ứng.

## 8. Hủy đơn hàng

| Thời điểm | Cách xử lý |
| --- | --- |
| Chưa chuyển tiền | Cho hủy và đóng lượt thanh toán, địa chỉ tiếp tục được theo dõi để nhận biết tiền đến sau |
| Đã phát hiện tiền, đang xác nhận | Khách gửi Yêu cầu hủy, hệ thống chờ đủ xác nhận và chủ shop duyệt hoàn |
| Đã thanh toán, chưa chuẩn bị hàng | Khách gửi yêu cầu hủy, chủ shop duyệt và hệ thống hoàn |
| Hoàn thành công cho yêu cầu hủy | Chuyển đơn sang Đã hủy |

Đề xuất kiến trúc bổ sung là tạm giữ tác vụ gom khi yêu cầu hủy liên quan đang chờ duyệt để tránh tranh chấp cùng một nguồn tiền.

## 9. Xử lý gián đoạn

| Tình huống | Hành vi |
| --- | --- |
| Khách đóng trang | Tiếp tục theo dõi blockchain, khách mở lại hóa đơn hoặc xem Đơn hàng của tôi |
| Watcher mất kết nối | Đọc bù từ tiến độ đã lưu khi hoạt động lại |
| Sự kiện được đọc lại | Chỉ ghi nhận một lần |
| Ví cấp phí hết ETH | Đơn giữ Đã thanh toán, báo quản trị viên và thử lại mỗi 60 giây |
| Webhook thất bại | Gửi lại tối đa 5 lần, chờ lần lượt 10 giây, 30 giây, 1 phút, 5 phút và 15 phút giữa các lượt |
| Hết lượt webhook tự động | Chủ shop hoặc quản trị viên gửi lại từ dashboard |
| Worker khởi động lại | Kiểm tra giao dịch đang chờ và dữ liệu đã lưu trước khi tiếp tục |
| Duyệt hoàn lặp | Trả về tiến độ yêu cầu hiện có |

## 10. Trạng thái nghiệp vụ

| Đối tượng | Trạng thái chính |
| --- | --- |
| Lượt thanh toán | Chờ thanh toán, Trả thiếu, Đang xác nhận, Đã thanh toán, Hết hạn, Cần đối soát, Đã hủy |
| Đơn hàng | Chờ thanh toán, Chờ chuẩn bị hàng, Đang chuẩn bị, Đã giao, Chờ hủy, Đã hủy |
| Gom tiền | Chờ xử lý, Chờ cấp phí, Đã gửi giao dịch, Hoàn tất, Cần xử lý lỗi |
| Hoàn tiền | Chờ địa chỉ, Chờ duyệt, Chờ bổ sung tiền, Chờ cấp phí, Đã gửi giao dịch, Hoàn tất, Bị từ chối |
| Webhook | Chờ gửi, Đang gửi, Chờ gửi lại, Thành công, Hết lượt tự gửi |

Trạng thái thanh toán và gom tiền được theo dõi độc lập. Một hóa đơn có thể Đã thanh toán trong khi tác vụ gom đang Chờ cấp phí.

## 11. Proposal kiến trúc

Các công nghệ dưới đây là lựa chọn đề xuất cho triển khai, chưa phải kết quả đã kiểm chứng bằng chạy thử.

| Thành phần | Công nghệ đề xuất |
| --- | --- |
| Checkout, dashboard, shop demo | Next.js và TypeScript |
| Backend | Node.js, TypeScript, NestJS |
| Xử lý blockchain phía server | ethers.js |
| Kết nối ví phía khách | wagmi và viem, kết hợp giao diện chọn ví |
| Dữ liệu nghiệp vụ | PostgreSQL |
| Hàng đợi | Redis và BullMQ |
| Cập nhật tiến độ | SSE, tải lại dữ liệu khi kết nối lại |
| Môi trường demo | Docker Compose |
| Blockchain | Ethereum Sepolia, token ERC-20 thử nghiệm do nhóm triển khai |

Backend tổ chức theo module trong một ứng dụng. API, watcher và worker chạy thành các tiến trình riêng và dùng chung dữ liệu nghiệp vụ.

```mermaid
flowchart TD
    Customer["Khách hàng"] --> Shop["Website cửa hàng"]
    Shop --> API["Payment API"]
    Customer --> Checkout["Checkout và ví"]
    Checkout --> API
    Staff["Chủ shop và nhân viên"] --> Dashboard["Dashboard"]
    Dashboard --> API
    API --> DB[("PostgreSQL")]
    Watcher["Blockchain Watcher"] --> RPC["Ethereum RPC"]
    Watcher --> DB
    Worker["Transaction Worker"] --> DB
    Worker --> Signer["Dịch vụ ký giao dịch"]
    Signer --> RPC
    Webhook["Webhook Worker"] --> DB
    Webhook --> Shop
```

### 11.1. Trách nhiệm các module

| Module | Trách nhiệm |
| --- | --- |
| Merchant và Access | Shop, người dùng, phân quyền và thông tin tích hợp |
| Payment | Hóa đơn, lượt thanh toán, gia hạn, cộng dồn và công nhận thanh toán |
| Blockchain Watcher | Đọc Transfer, kiểm tra hợp đồng token, block và xác nhận |
| Wallet | Dẫn xuất địa chỉ HD, quản lý nguồn và đích tiền |
| Transaction Worker | Cấp gas, gom, hoàn, theo dõi giao dịch và phục hồi |
| Reconciliation | Quyết định chấp nhận, gia hạn hoặc hoàn khoản bất thường |
| Webhook | Lưu sự kiện, gửi thông báo, thử lại và theo dõi kết quả |
| Reporting và Audit | Tổng hợp tiền, phí và lịch sử thao tác |

### 11.2. Thiết kế ví đề xuất

| Ví | Phạm vi | Mục đích |
| --- | --- | --- |
| Ví khách | Khách tự quản lý | Ký giao dịch thanh toán |
| Ví hóa đơn | Mỗi lượt thanh toán | Nhận tiền, gom hoặc hoàn trực tiếp |
| Ví tổng | Mỗi shop | Nhận tiền gom |
| Ví hoàn tiền | Mỗi shop | Hoàn khoản đã gom |
| Ví cấp phí | Cổng dùng chung trong demo | Cấp ETH và ghi chi phí theo shop |

Dịch vụ tạo hóa đơn dùng thông tin dẫn xuất địa chỉ công khai. Dịch vụ ký quản lý khóa của ví hóa đơn, ví cấp phí và ví hoàn, lưu bí mật riêng khỏi cơ sở dữ liệu nghiệp vụ. Mô hình demo đề xuất nhóm quản lý các ví tự động ký và có khả năng thực hiện giao dịch từ các ví đó. Cách giữ khóa và sao lưu cần được thiết kế chi tiết trước triển khai.

## 12. Dữ liệu và tính nhất quán

| Nhóm | Thông tin cần lưu |
| --- | --- |
| Cửa hàng và người dùng | Chủ shop, nhân viên, quyền, trạng thái tài khoản |
| Cấu hình tích hợp | Thông tin xác thực, webhook, ví tổng cố định |
| Đơn và lượt thanh toán | Mã đơn shop, mã hóa đơn, số tiền, thời hạn, địa chỉ, lượt gia hạn |
| Khoản nhận | Mạng, token, mã giao dịch, vị trí sự kiện, block, thời điểm và số tiền |
| Gom và hoàn | Nguồn, đích, số tiền, người duyệt, trạng thái, giao dịch và phí |
| Vận hành | Block đã đọc, lần thử, sự kiện thông báo, lịch sử thao tác |

Các quyết định kỹ thuật đề xuất để bảo đảm nhất quán gồm những điểm sau.

- Gắn dữ liệu với shop và kiểm tra quyền trên backend.
- Lấy số tiền tạo hóa đơn từ backend shop đã xác thực.
- Định danh sự kiện bằng mạng, mã giao dịch và vị trí sự kiện.
- Công nhận thanh toán và lưu thông báo cần gửi trong cùng giao dịch PostgreSQL.
- Ghi tiến độ blockchain và phát hiện thay đổi block để tính lại khoản đang xác nhận.
- Lưu giao dịch đã ký trước khi phát và kiểm tra giao dịch đang chờ trước khi thay thế.
- Quản lý nonce theo ví ký, tránh hai tác vụ đồng thời sử dụng cùng nonce.
- Dành riêng số tiền cho tác vụ gom hoặc hoàn trước khi ký để tránh xử lý cùng khoản hai lần.
- Lưu quyết định duyệt hoàn và xử lý yêu cầu lặp theo cùng định danh.
- Website shop ghi nhận mỗi sự kiện webhook một lần và xác minh nguồn thông báo.
- Đồng bộ dữ liệu PostgreSQL với hàng đợi để tác vụ chưa đẩy vào Redis có thể được phục hồi.

## 13. Docker Compose trong dự án

Docker Compose dùng cấu hình chung để khởi chạy frontend, API, PostgreSQL, Redis, watcher và worker trong các container. Các dịch vụ giao tiếp qua mạng nội bộ. PostgreSQL được cấu hình volume lưu dữ liệu qua các lần tạo lại container.

```bash
docker compose up -d
```

Lệnh trên khởi chạy cấu hình đã chuẩn bị. Lệnh dừng các dịch vụ như sau.

```bash
docker compose down
```

Ethereum testnet là dịch vụ mạng bên ngoài. Watcher và worker kết nối qua Ethereum RPC. Nhóm cần cấu hình RPC, token, ví và bí mật trước khi chạy. Đây là mô tả kiến trúc, file compose và mã nguồn chưa được tạo trong tài liệu này.

## 14. Kế hoạch triển khai đề xuất

Giả định lập kế hoạch gồm 6 tuần và 3 thành viên. Đây là ước lượng từ cuộc trao đổi, cần điều chỉnh theo nhân lực và thời hạn thực tế.

| Tuần | Công việc | Kết quả nghiệm thu |
| --- | --- | --- |
| 1 | Chốt trạng thái, quy tắc, dựng môi trường, token và ví test | Chuyển thử token, có dữ liệu demo và danh sách ca kiểm thử |
| 2 | Hai shop, tài khoản, tạo hóa đơn, ví HD, checkout và kết nối ví | Hai shop có hóa đơn và địa chỉ riêng, bấm lặp mở lại hóa đơn |
| 3 | Watcher, xác nhận, cộng dồn, webhook cơ bản | Thanh toán đúng hóa đơn, đủ 40 xác nhận, shop tự cập nhật đơn |
| 4 | Cấp gas, gom và dashboard | Tiền về đúng ví, hiển thị phí và phục hồi khi worker khởi động lại |
| 5 | Đối soát, gia hạn, hoàn, hủy và quyền nhân viên | Chạy được thanh toán thiếu, thừa, muộn và hoàn token |
| 6 | Kiểm thử xuyên suốt, phục hồi, tài liệu tích hợp và diễn tập | Chạy trọn kịch bản, đối chiếu giao dịch và tiền |

### Phân công dự kiến

| Thành viên | Trách nhiệm |
| --- | --- |
| 1 | Backend nghiệp vụ, tích hợp shop, quyền và webhook |
| 2 | Token, HD wallet, watcher, ký giao dịch, cấp phí, gom và hoàn |
| 3 | Hai shop, checkout, dashboard và điều phối kiểm thử xuyên suốt |

## 15. Kịch bản nghiệm thu

| Kịch bản | Kết quả cần đạt |
| --- | --- |
| Thanh toán thông thường | Khách trả, đủ xác nhận, shop chuẩn bị hàng, tiền được gom |
| Hai shop | Shop chỉ thấy dữ liệu của mình, tiền về đúng ví tổng |
| Hai lần chuyển 12 và 8 token | Chỉ công nhận khi tổng khoản đã xác nhận đạt 20 token |
| Trả 22 cho hóa đơn 20 | Công nhận đơn, gom 22, duyệt và hoàn 2 |
| Trả thiếu rồi gia hạn | Chỉ gia hạn một lần, nhận bổ sung theo hạn mới |
| Trả muộn | Chủ shop chấp nhận hoặc duyệt hoàn trực tiếp từ ví hóa đơn |
| Hóa đơn mới đã thanh toán, hóa đơn cũ nhận thêm | Hoàn khoản đến thêm, xử lý đơn một lần |
| Thiếu gas | Đơn giữ Đã thanh toán, bổ sung ETH thì gom tiếp |
| Thiếu token hoàn | Chờ bổ sung tiền, đủ tiền thì tiếp tục |
| Watcher hoặc shop ngừng hoạt động | Đọc bù hoặc gửi lại, cập nhật đúng một lần |
| Bấm lặp tạo hóa đơn hoặc duyệt hoàn | Dùng lại kết quả hiện có, tránh phát sinh giao dịch lặp |
| Hủy sau khi có tiền | Chờ duyệt, hoàn thành công rồi cập nhật Đã hủy |

## 16. Sản phẩm tham khảo từ nghiên cứu trước

Các nguồn dưới đây đã được tra cứu trong cuộc trao đổi. Chúng là tài liệu tham khảo cho mô hình sản phẩm, cần kiểm tra lại khi triển khai tích hợp thực tế.

| Sản phẩm | Phần đáng tham khảo | Nguồn |
| --- | --- | --- |
| BlockBee | Địa chỉ nhận thanh toán và địa chỉ đích để chuyển tiếp tiền | https://docs.blockbee.io/api/create-payment-address |
| CoinGate | Tích hợp cổng bằng API, hóa đơn và quản lý thanh toán | https://developer.coingate.com/reference/cryptocurrency-payment-api |
| Coinbase Business | Checkout, theo dõi hóa đơn và webhook kết quả | https://help.coinbase.com/en/coinbase/other-topics/business/apis-and-developer-tools |
| ERC-20 | Chuẩn token và sự kiện Transfer | https://eips.ethereum.org/EIPS/eip-20 |
| Ethereum | Gas và phí giao dịch | https://ethereum.org/en/developers/docs/gas/ |

## 17. Các chi tiết còn phải xác định khi thiết kế triển khai

Nghiệp vụ chính đã được thống nhất. Những mục sau là chi tiết chưa được chốt bằng số liệu hoặc thiết kế cụ thể trong cuộc trao đổi.

- Tên, ký hiệu và số chữ số thập phân của token thử nghiệm.
- RPC, trình khám phá blockchain, cấu hình mạng và phiên bản thư viện tại thời điểm triển khai.
- Định nghĩa đếm 40 xác nhận thống nhất giữa backend và giao diện.
- Cách xác minh tài khoản shop khi khách chuyển từ trang hóa đơn sang thao tác hoàn.
- Xử lý người gửi chuyển sai token hoặc sai mạng.
- Giới hạn giá trị hóa đơn, dung sai số tiền, độ dài dữ liệu và thông báo lỗi chi tiết.
- Chính sách hủy khi shop đã bắt đầu chuẩn bị hàng hoặc đã giao.
- Xử lý khoản trả thiếu, trả muộn xuất hiện đồng thời ở nhiều lượt của cùng một đơn chưa thanh toán.
- Tiêu chí hoàn tất giao dịch gom và hoàn, xử lý giao dịch thay thế, lỗi hoặc thay đổi block.
- Cách nạp và giám sát ví hoàn, giới hạn cấp gas, lưu khóa và sao lưu.
- Thời gian duy trì theo dõi địa chỉ cũ, lưu trữ lịch sử và đối chiếu số dư.

Tài liệu này tổng hợp quyết định và proposal để triển khai. Mã nguồn, cấu hình vận hành và kết quả kiểm thử thực tế sẽ là sản phẩm của giai đoạn xây dựng.
