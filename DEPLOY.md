# Triển khai và bàn giao
## Local / CI
Node 24 LTS; npm ci; npm run typecheck; npm test; npm run build; npm run test:worker; npm run test:workerd; npm run test:e2e:pilot sau khi cài Chromium. CI kiểm tra chứ không deploy.
- npm run preview:pilot chạy Worker build + SQLite in-memory test adapter ở 127.0.0.1:5173/studio, mã login tại terminal.
- npm run pilot:setup rồi npm run dev:pilot dùng Workerd/D1 local; secret và code lưu riêng, không commit. Local không cần Cloudflare cloud account.
## Cloudflare staging — chưa cấu hình
Không push/deploy tự động; workers_dev=false, preview_urls=false, PILOT_ENABLED=0. Pilot env có database ID placeholder. Trước khi phát hành, đọc và làm đủ từng mục trong [Security release gate](docs/SECURITY.md): WAF edge, Access staging, host allowlist, separate D1, Turnstile, secret, limits, smoke test, verified metrics. Không bật remote LOCAL_PILOT. Chưa kích hoạt R2, chi phí hoặc DNS.
## Biên bản deploy
- URL: chưa deploy
- Worker/version/deploy ID: chưa có
- Kết quả test: tasks/003-pilot-lifecycle.md
- Resources: chưa kết nối D1/R2 cloud
- Rollback: ghi version tốt và dữ liệu staging/production tách biệt; trước migration production cần backup/rollback và xác nhận.
