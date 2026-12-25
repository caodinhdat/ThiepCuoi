# Triển khai và bàn giao
## Local / CI
Node 24 LTS; npm ci; npm run typecheck; npm test; npm run build; npm run test:worker; npm run test:workerd; npm run test:e2e:pilot sau khi cài Chromium. CI kiểm tra chứ không deploy.
- npm run preview:pilot chạy Worker build + SQLite in-memory test adapter ở 127.0.0.1:5173/studio, mã login tại terminal.
- npm run pilot:setup rồi npm run dev:pilot dùng Workerd/D1 local; secret và code lưu riêng, không commit. Local không cần Cloudflare cloud account.
## Cloudflare staging — chưa cấu hình
Không push/deploy tự động; workers_dev=false, preview_urls=false, PILOT_ENABLED=0. Pilot env có database ID placeholder. Trước khi phát hành, đọc và làm đủ từng mục trong [Security release gate](docs/SECURITY.md): WAF edge, Access staging, host allowlist, separate D1, Turnstile, secret, limits, smoke test, verified metrics. Không bật remote LOCAL_PILOT. Chưa kích hoạt R2, chi phí hoặc DNS.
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
