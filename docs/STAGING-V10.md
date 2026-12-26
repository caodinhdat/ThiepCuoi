# Hỷ Studio V10 — triển khai staging có bảo vệ
**Trạng thái 25/12/2026:** GitHub đã được kết nối và public demo đã deploy theo xác nhận chủ dự án tại https://thiepcuoi.caodat2210.workers.dev. Staging backend Cloudflare và Google thật chưa kết nối. Link Sites cũ vẫn là bản review UI localStorage, KHÔNG phải thiệp thật. Không gửi secret qua chat, không đưa secret trong repo.
## 1. Việc cần chủ dự án
1. Tài khoản [Cloudflare](https://dash.cloudflare.com/) trên Workers Free, thiết lập subdomain workers.dev. Chọn tên bên dưới là phần trước .workers.dev, ví dụ `<subdomain>` (không dùng ví dụ thật). Worker mặc định là **thiepcuoi-staging**.
2. Tài khoản GitHub đã có repo [ThiepCuoi](https://github.com/caodinhdat/ThiepCuoi). Kết nối máy laptop đang có checkout và GitHub đã xác thực, hoặc tự chạy Git theo hướng dẫn bên dưới. Không gửi PAT/password.
3. Tạo project Google Cloud / Google Auth Platform, Audience = External, publishing status = Testing, chỉ thêm email chủ dự án và 1–2 email thử được phép. Data access: openid và email. Tạo OAuth Client ID loại Web application. Authorized redirect URL là **`https://thiepcuoi-staging.<subdomain>.workers.dev/auth/google/callback`** (thay subdomain thật, không thêm slash). Giữ client secret trong Cloudflare secret store, không gửi chat.
4. Tạo Turnstile widget Free đúng hostname staging, giữ site key và secret. Staging không mở đăng ký tự do; allowlist Google phải là tài khoản Gmail hoặc Workspace xác minh domain của chủ/beta tester.
## 2. Đồng bộ Git không phá lịch sử
Trên máy Windows, mở PowerShell tại checkout hiện có. Nếu GitHub chưa nhận source của Dot (hiện đã push main), tải Git bundle V10 vào thư mục Downloads (không ghi đè repo). Chạy:
```powershell
cd 'D:\Work Tools\Thiepcuoi\ThiepCuoi'
git status
git bundle verify "$env:USERPROFILE\Downloads\ThiepCuoi-pilot-v10.bundle"
git fetch "$env:USERPROFILE\Downloads\ThiepCuoi-pilot-v10.bundle" main:refs/heads/dot-v10
git log --graph --oneline --decorate --all -20
```
Chỉ `git merge --ff-only dot-v10` khi branch hiện tại là main, working tree sạch và lịch sử nối được đúng hướng. Nếu lịch sử khác, dừng để kiểm tra và hợp nhất có chủ đích; không `--force` hoặc reset --hard. Sau đó `git push origin main`. Nếu repo trống, clone từ bundle vào thư mục mới rồi thêm origin sau khi xác minh. Không ghi đè code laptop.
## 3. Tạo staging đóng trước, không chạy tài nguyên R2
Sau khi pull đúng commit, Node 24 LTS và npm:
```powershell
npm ci
npm run typecheck
npm test
npm run test:staging
npm run build
npm run test:worker
npm run test:workerd
npm run test:staging-oauth
npx wrangler login
npx wrangler whoami
npx wrangler d1 list
```
Database staging đã tạo tên `thiepcuoi-db`. Kiểm tra đúng tên và UUID trong danh sách; không tạo thêm database. Xác nhận đúng account Free, không dùng database sản phẩm thật. Ghi database_id ra nơi an toàn; đây là ID cấu hình, không phải credential. R2 chưa tạo, không có binding PHOTOS, MEDIA_ENABLED=0. Các commands bên dưới là mẫu, thay ID/label.
```powershell
npm run staging:prepare -- --phase locked --database-id <UUID-D1-STAGING> --database-name thiepcuoi-db --subdomain <LABEL>
npx wrangler deploy --config build/server/wrangler.staging.json --dry-run
npx wrangler d1 migrations apply DB --config build/server/wrangler.staging.json --remote
npx wrangler deploy --config build/server/wrangler.staging.json
```
Kiểm tra toàn bộ migration hiện có trong migrations/; chỉ apply các migration còn thiếu khi triển khai đúng D1 staging, không chạy migration cho demo. Script chỉ sinh config trong build đã gitignore; chưa tạo tài nguyên/tự deploy. Pha locked có workers_dev=false, preview_urls=false, PILOT_ENABLED=0, GOOGLE_OAUTH_ENABLED=0, logs disabled. Không tạo URL public. Kiểm tra namespace rate-limit 732201–732207 không trùng tài nguyên trong account; nếu trùng, điều chỉnh trước khi deploy.
## 4. Bảo vệ Worker bằng Access trước khi mở route
Cloudflare Workers & Pages > thiepcuoi-staging > Access > Protect this Worker behind Access > All traffic. Chọn policy chỉ email tester cụ thể (chỉnh trong Zero Trust ở phần policies nếu cần). Không dùng email-domain gmail.com, không chọn Everyone hoặc Bypass. Worker-level Access bảo vệ mọi URL; không thay đổi Access account-wide của các Worker khác.
Sau khi xác minh policy đã lưu mới tạo config pha access (chưa có backend):
```powershell
npm run staging:prepare -- --phase access --database-id <UUID-D1-STAGING> --database-name thiepcuoi-db --subdomain <LABEL> --access-protected
npx wrangler deploy --config build/server/wrangler.staging.json
```
Kiểm tra cửa sổ ẩn danh, chưa đăng nhập Access bị chặn trước Worker (root, /studio và /api), không thấy nội dung. Đăng nhập email được phép tới trang đóng backend; kiểm tra domain routes và preview URLs đều không có đường bypass. Chưa xác minh thì giữ PILOT_ENABLED=0, đừng dùng phase active. Screenshot/log đã redacted chỉ phản ánh test, không chứa URL OAuth callback hay guest token.
## 5. Secret và bật app sau kiểm tra
Trong Worker dashboard Settings > Variables and Secrets / Secret, thêm:
- SESSION_SECRET: 32 byte random base64url trở lên (>=43 ký tự). Tạo local bằng Node crypto, không paste vào chat.
- TURNSTILE_SECRET: giá trị widget staging.
- GOOGLE_CLIENT_SECRET: từ Google Cloud OAuth client.
- GOOGLE_TEST_EMAILS: danh sách email test chính xác, phân cách dấu phẩy; không vượt 20; phải khớp Access/Google Test users.
Secret có thể đặt bằng `npx wrangler secret put TEN_SECRET --config build/server/wrangler.staging.json` rồi dán qua prompt trong terminal đã xác thực, trực tiếp trên máy chủ dự án. Không dùng secret làm tham số dòng lệnh. Google Client ID và Turnstile site key là public config; nhập trực tiếp khi chuẩn bị config:
```powershell
npm run staging:prepare -- --phase active --database-id <UUID-D1-STAGING> --database-name thiepcuoi-db --subdomain <LABEL> --turnstile-sitekey <SITE_KEY_STAGING> --google-client-id <CLIENT_ID_STAGING> --access-protected --access-verified
npx wrangler deploy --config build/server/wrangler.staging.json
```
Hai cờ xác nhận không tự đo Access; chỉ cung cấp sau khi verified. Pha active yêu cầu bốn secret trong Wrangler. Không phát hành public, không tự nâng plan. R2 mặc định tắt; khi operator đã được duyệt ngân sách và xác minh bucket staging riêng tư, xem hướng dẫn opt-in trong [Release checklist](RELEASE-CHECKLIST.md).
## 6. Nghiệm thu backend thật
- Hai browser độc lập đều có Access. A Google login -> tạo thiệp -> sửa -> lưu -> publish. Đăng xuất app rồi Google login lại cùng subject thấy đúng thiệp. B Google login khác không thấy thiệp nháp/owner của A; không thể sửa bằng URL/API trực tiếp.
- B hoặc một trình duyệt khác đã được Access cấp quyền, không có session app A, mở link chung/cá nhân, RSVP thật với dữ liệu minh họa. A tải phản hồi và thấy đúng số người. Copy QR quét trên thiết bị B. Unpublish hoặc xóa khách -> link tương ứng 404. Test các trường hợp denied Google, state replay, lặp RSVP, cross-tenant.
- Kiểm tra iOS Safari/Android Zalo in-app: mở im lặng, định vị địa chỉ, nút bật/tắt nhạc và xác nhận. Không hứa hoạt động trong Zalo cho tới khi test thật.
- Đo quota/CPU ở dashboard cho vài lượt được phép; không stress test remote. Workers Free request limit theo account; a 429 trả bởi Worker vẫn tốn invocation. Kiểm tra metrics D1. Với public sau này cần domain sở hữu, WAF edge + rate limit, đăng ký được kiểm soát, hồi phục tài khoản, session revocation, retention, cảnh báo ngân sách, audit.
- Nếu cấu hình lỗi, tạo lại `--phase locked` rồi deploy để tắt route và tắt PILOT (giữ D1); nếu gần cạn quota, disable route tại dashboard ngay. Không xóa D1. Ghi version/SHA lần deploy và check rollback trước khi remote migration.
Sau khi xác minh Google/D1/Access, cấp admin theo [task V13](../tasks/013-admin-roles.md) bằng operator trên đúng creator ID; không mở HTTP cấp admin.
## Tài liệu chính thức
- [Cloudflare Worker-level Access](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)
- [workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)
- [D1 Wrangler](https://developers.cloudflare.com/workers/wrangler/commands/d1/)
- [Cloudflare secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
- [Google OAuth Web Server](https://developers.google.com/identity/protocols/oauth2/web-server)
- [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect)
- [GitHub CLI](https://docs.github.com/en/github-cli/github-cli/quickstart)

**Lưu ý tài khoản:** Google subject tạo creator riêng, không tự nối vào tài khoản dùng mã pilot cũ chỉ vì trùng email; migration quyền sở hữu phải được kiểm tra và đồng ý riêng. Đăng xuất xoá cookie, phiên bị chiếm đoạt có thể tồn tại tối đa 8 giờ nếu account vẫn enabled; cần session revocation phía server trước khi mở production. Khôi phục Google account do Google xử lý, không có hệ thống reset mật khẩu riêng.
