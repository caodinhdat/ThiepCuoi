# Triển khai và bàn giao
## Local / CI
Node 24 LTS; npm ci; npm run typecheck; npm test; npm run build; npm run test:worker; npm run test:workerd; npm run test:e2e:pilot sau khi cài Chromium. CI kiểm tra chứ không deploy.
- npm run preview:pilot chạy Worker build + SQLite in-memory test adapter ở 127.0.0.1:5173/studio, mã login tại terminal.
- npm run pilot:setup rồi npm run dev:pilot dùng Workerd/D1 local; secret và code lưu riêng, không commit. Local không cần Cloudflare cloud account.
## Cloudflare staging — chưa cấu hình
Public demo (owner đã mở workers.dev): workers_dev=true, preview_urls=false, PILOT_ENABLED=0; không bind D1/R2. GitHub Workers Builds có thể tự redeploy demo bằng npm run deploy. Staging có cấu hình riêng, mặc định route tắt. Pilot env có database ID placeholder. Trước khi phát hành, đọc và làm đủ từng mục trong [Security release gate](docs/SECURITY.md): WAF edge, Access staging, host allowlist, separate D1, Turnstile, secret, limits, smoke test, verified metrics. Không bật remote LOCAL_PILOT. Chưa kích hoạt R2, chi phí hoặc DNS.
## Hai mốc nghiệm thu riêng biệt
- [x] Review UI: bản ChatGPT Sites riêng tư hoạt động bằng localStorage giả lập; không dùng API, D1, R2 hay dữ liệu thật. Không phải backend staging.
- [ ] Staging có backend thật, riêng tư: được chủ dự án cho phép, bật Access trước khi mở workers.dev (hoặc hostname riêng đã bảo vệ), kiểm tra cả URL phụ; xác minh lỗi khi chưa đăng nhập; migration D1 staging, Turnstile thật, secrets và cấu hình theo security gate. Chỉ dùng dữ liệu hư cấu.
- [ ] E2E staging: tạo/sửa/lưu/xuất bản; mở link trên thiết bị hoặc trình duyệt thứ hai được Access cho phép; RSVP hiện ở màn quản lý của creator; unpublish làm link không còn đọc được. Kiểm tra giao diện mobile, trạng thái từ chối, ranh giới tenant. Ghi kết quả browser/Workerd/D1 thật và commit triển khai.
- [ ] Public edge gate: zone sở hữu + rate-limit rule Free còn slot; tách kết quả rule và app 429. Bounded smoke test, Security Events và Workers/D1 metrics chứng minh chặn trước Worker; xác minh không còn URL bypass, kiểm tra IP dùng chung, CPU/quotas cả account, phương án tắt route và rollback. Không stress test remote. Chưa đạt thì HOLD, không tự upgrade.
## Biên bản deploy
- URL: có bản review UI riêng tư; backend staging/production chưa deploy
- Worker/version/deploy ID: chưa có
- Kết quả test: tasks/003-pilot-lifecycle.md
- Resources: chưa kết nối D1/R2 cloud
- Rollback: ghi version tốt và dữ liệu staging/production tách biệt; trước migration production cần backup/rollback và xác nhận.

## V5 — Album R2 local, chưa triển khai backend cloud
- Migration mới 0003 thêm metadata, reservation + quota UTC, hồ sơ. `npm run pilot:setup` chỉ apply local và bật MEDIA_ENABLED local; `npm run preview:pilot` chạy adapter in-memory. `npm run test:workerd` kiểm thử R2/D1 local thật.
- **HOLD remote media:** cần phê duyệt account/plan, xác nhận bucket Standard riêng tư và tên binding, không tự kích hoạt R2 billing; MEDIA_ENABLED=0 giữ nguyên đến khi đủ staging gate. Không sử dụng ảnh cưới thật trong demo riêng tư. Kiểm tra số liệu R2/Workers/D1, per-IP/owner và global cap; app 429 vẫn consume invocation, R2 có thể tính phí vượt allowance.
- Nghiệm thu staging (tách public gate): upload ảnh mẫu từ thiết bị thật, A published, đổi draft B không đổi guest, republish B, thử truy cập URL A cũ, unpublish rồi thử URL B, ảnh không đọc được bởi tenant khác. Kết quả local không suy ra cloud.

## V7 — khách mời cá nhân
Áp dụng migration 0004 trước khi triển khai backend staging, sau backup và xác nhận. Nghiệm thu riêng link đúng khách trên trình duyệt thứ hai, RSVP một lần, headcount về dashboard, xoá khách/dừng xuất bản không còn truy cập, import batch không trùng, log không lộ bearer token. ChatGPT Sites chỉ thử UI cùng trình duyệt, không có backend cloud thật; xem tasks/007-personal-guests-storybook.md.

## V10 — Google sign-in private staging, HOLD remote
Backend và staging config builder đã chuẩn bị, migration 0005 cần apply staging sau khi xác nhận account. Không có thông tin đăng nhập remote. Xem [hướng dẫn triển khai V10](docs/STAGING-V10.md) (locked → Access protected/probe → active). R2 binding không có trong staging V10, MEDIA_ENABLED=0, preview_urls=false, logs off (không rò code OAuth hoặc token khách); không dùng production. Dry-run không deploy. Google và Turnstile thực, Access và xác nhận nhiều thiết bị chỉ nghiệm thu sau khi có cấu hình.

## V11
Migration 0006 trước backend staging mới. Nghiệm thu public wish consent/hide, RSVP tổng và pagination, correction revision; cover/QR chỉ visible đúng snapshot và gift enabled. V10 staging giữ MEDIA_ENABLED=0 khi chưa có quyền và giới hạn chi phí R2. Sites V11 tiếp tục demo browser-local riêng tư, không dùng dữ liệu thật hay QR thanh toán thật.

## V21–V27
Migrations 0001–0018; xem pending trước khi áp dụng đúng staging DB. Session cũ sẽ hết hiệu lực sau V21; người dùng đăng nhập lại. R2 staging chỉ opt-in sau kiểm chứng Access, bucket riêng tư và đồng ý ngân sách; script sinh config không tạo tài nguyên. Không deploy public backend. Checklist tích hợp, backup/rollback, kiểm thử thiết bị thật và điều kiện phát hành: [RELEASE-CHECKLIST](docs/RELEASE-CHECKLIST.md).
