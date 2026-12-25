# Triển khai và bàn giao
## Local / CI
`npm ci`, `npm run typecheck`, `npm run build`, `npm test`, `npm run test:e2e` (sau khi cài browser). Dùng `npm run dev` để xem local.
## Cloudflare demo (chưa chạy)
1. Chủ repo đăng nhập Cloudflare, kết nối đúng repo GitHub thông qua Workers Builds và chọn một Worker demo riêng. Không cần thuê VPS, domain, D1/R2 hoặc thanh toán ở mốc fixture.
2. Đặt build `npm run build` và deploy `npx wrangler deploy` theo config; hoặc deploy thủ công qua script `npm run deploy` khi đã được cấp quyền và xác nhận môi trường.
3. Truy cập workers.dev. Test / và /demo; xem HTML metadata và test link trên thiết bị thật. Demo công khai chỉ chứa fixture; preview URL không phải cơ chế bảo mật.
4. Khi bật D1/R2 phải có bindings riêng staging vs production, secrets bằng hệ thống secrets, migrations local/remote rõ ràng. Không commit secrets.
## Biên bản deploy
- URL: chưa deploy
- Worker & version/deploy ID: chưa có
- Branch/commit: xem commit của release, lưu exact SHA
- Kết quả test: xem tasks/001-prototype.md
- Resources: chưa kết nối D1/R2
- Rollback: trước khi production phải ghi phiên bản tốt, migration/backup phù hợp.
