# V17 — Hai gia đình, duyệt thiệp trước khi gửi
**Scope:** ghép hai thiệp riêng của cùng chủ, tạo bản nháp thứ hai từ hồ sơ chung, lọc lịch khách theo bên nhận, link duyệt nội dung dành cho bố mẹ có hạn 48 giờ.

## Nghiệm thu
- Trong màn Lịch cưới, chọn Cả hai nhà / Chỉ nhà trai / Chỉ nhà gái. Thiệp khách chỉ thấy ngày, giờ và địa điểm bên được chọn; dòng lịch còn lại không hiện trong dữ liệu public. Dữ liệu cũ mặc định cả hai nhà. Cần lưu và xuất bản lại; thao tác ghép/bỏ ghép không thay đổi nội dung, guest link hoặc RSVP.
- Mục Hai gia đình từ thanh từng thiệp: ghép hai thiệp cùng tài khoản, chọn đúng vai, tạo bản nháp thứ hai (tên, gia đình, lịch lễ, mẫu; không ảnh/gift/khách/RSVP/publish), xem trạng thái và chuyển sang quản lý từng thiệp. Không đồng bộ tự động bản đã gửi. Hạn 20 thiệp và quyền template hiện có giữ nguyên.
- Chủ thiệp tạo hai link duyệt riêng theo người nhận nhà trai/nhà gái. Link `#` fragment không được gửi qua GET; UI gửi bearer 256 bit trong JSON same-origin POST và gửi một lần. DB chỉ giữ SHA-256, một hàng/thiệp/bên. Hạn 48 giờ, luân chuyển/thu hồi hoặc thay revision làm link cũ hết hiệu lực. Người nhận không cần tài khoản app; staging Access nếu bật vẫn giới hạn người thử nghiệm. Người nhận chỉ đọc tên cặp đôi, tên gia đình, lời mời, lịch đã chọn; không có ảnh, khách, RSVP, tiền mừng, draft JSON, quyền sửa hay publish. Góp ý từng mục tối đa 300 ký tự; chủ thiệp đọc lại và quyết định. Không tự gửi tin nhắn. Link bearer cần giữ riêng, gửi nhầm có thể thu hồi; không cam kết thu hồi dữ liệu đã đọc.
- Existing ready/owner/IP/global limit/body caps, per-review digest limiter, no-store and CSP/referrer policy. Không luồng upload, external messaging hay paid services mới. Chỉ pilots đã bảo vệ Cloudflare Access mới bật backend.

## Test
`npm run typecheck`, `npm test`, `npm run build`, `node scripts/check-family.mjs` (compiled Worker + local SQLite), `npm run test:workerd` (native binding and migrations), `npm run test:e2e:pilot` (Chromium mobile; CI if local executable unavailable). Handoff exact commit provided to root for merged CI. Migration 0010 only, no remote migration or deploy.

Local branch checks: typecheck, 78 unit tests, build, compiled Worker V17, native Workerd/D1 V17 passed. Playwright V17 local attempt could not launch (browser binary absent); E2E committed for CI, not claimed passed.
