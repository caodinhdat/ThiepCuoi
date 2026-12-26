# V24 — Lưu trữ, tải dữ liệu và yêu cầu xóa tài khoản
Tình trạng: triển khai tại feature/v24 từ 8607277; pilot riêng tư; không tác động cloud.

## Tiêu chí
- Màn Lưu trữ & dữ liệu chỉ dành cho chính chủ tài khoản đã xác thực. Hiển thị thiệp hoạt động/lưu trữ, có xác nhận và version trước khi đổi.
- Lưu trữ thu hồi công khai và lịch cũ trong cùng UPDATE; tăng revision nên link duyệt cũ hết hiệu lực. Không mất draft, khách, RSVP, ảnh, quota. Không xuất bản trong khi lưu trữ. Khôi phục về nháp, không tự mở link; nếu người dùng xuất bản lại thủ công, link cũ có thể dùng lại. Không xóa cứng.
- Tải JSON theo từng thiệp chỉ sau yêu cầu rõ ràng của chính chủ; văn bản thiệp, danh sách khách/RSVP (tối đa 200/500), không chứa ID khách, token duyệt, media ID, session, hash, ghi chú studio hoặc tài khoản mừng cưới. Không phải file khôi phục tự động, không bao gồm ảnh/QR/metadata hệ thống, chỉ dữ liệu văn bản được mô tả; giữ riêng vì có thông tin cá nhân.
- Yêu cầu xóa tài khoản (không phải xóa tức thời), một row/tài khoản, có phiên bản, xác nhận và tùy chọn hủy. Không vô hiệu/tự xóa tài khoản; quản trị chỉ xử lý sau xác minh và quy trình xóa D1 + R2 được duyệt.
- API POST cùng origin, rate limits trước body/DB; xác minh chủ sở hữu/creator active, max 16 KiB; thử sai owner, stale, body/CSRF/rate, thu hồi link và bảo toàn dữ liệu, xuất bản lại chỉ thủ công.

## Vận hành yêu cầu xóa (chưa kích hoạt xóa thật)
Màn Cấu hình > Tài khoản & quyền hiển thị yêu cầu chờ cho admin đã xác thực (ID, version, thời gian yêu cầu; không cho khóa/xóa). Quản trị có thể đối chiếu trong D1 staging bằng câu SELECT giới hạn; không trích các hash, token hay hồ sơ khách:

```sql
SELECT owner_id, revision, requested_at
FROM account_deletion_requests
WHERE state='requested'
ORDER BY requested_at ASC
LIMIT 20;
```

Trước khi khóa tài khoản: xác minh người gửi chính chủ và yêu cầu còn hiệu lực (revision + state, cần xác thực phù hợp), kiểm tra đơn/gói, quyền admin duy nhất, dữ liệu cộng tác/ảnh và mọi tranh chấp giữ dữ liệu. Đảm bảo có backup cho việc rollback theo policy được thông báo. Quy trình thao tác xóa thật cần được chủ sản phẩm xác nhận: đóng tất cả public snapshot và vô hiệu tài khoản/session ngay trong bước khóa, chặn các đường ghi mới và link duyệt; đối chiếu toàn bộ R2 keys đã biết từ cả invitation_media và memory_photos, xử lý reservation đang chờ/in-flight, xác minh xóa từng object và object mồ côi; sau đó mới xóa dữ liệu quan hệ theo FK, không xóa dòng D1 trước khi reconcile R2. Không tận dụng false positive từ một lượt kiểm tra; có retry, audit, xác nhận backup và retention hợp lệ. Không chạy lệnh phá hủy trong pilot tự động. Hiện chỉ lưu yêu cầu/cancel, chưa có tác vụ operator khóa và xóa, chưa tự gửi thông báo. Đừng ghi nhận đã xóa cho đến khi thực sự kiểm chứng D1, R2 và điều kiện hết hạn backup.

## Giới hạn rõ ràng
- JSON xuất bản nháp hiện đang lưu và dữ liệu riêng tư theo từng thiệp, không phải backup toàn bộ tài khoản. Dữ liệu RSVP có thể thay đổi giữa các truy vấn; đừng xem bản xuất là snapshot giao dịch chính xác. Định dạng JSON sao chép văn bản cho chủ dữ liệu, khác CSV lập tiệc nâng cao; không nhập lại tự động.
- Không có TTL tự động hoặc chính sách lưu dài hạn cho ảnh; giá và thời hạn cần chủ sản phẩm chốt. Không khóa tài khoản hoặc xóa thật chỉ vì yêu cầu được ghi nhận. Không tự gửi thông báo, không khẳng định đã xóa.
