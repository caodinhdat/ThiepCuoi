# Task 001 — demo đầu tiên
## Tiêu chí
- Editor chạy, thay đổi tên cập nhật preview, 3 template sử dụng chung dữ liệu.
- Thiệp mẫu SSR có ngày cưới, nhà trai/gái và album minh hoạ; không tràn ở kích thước mobile.
- Không tự lưu hoặc công khai dữ liệu; không deploy production.
## Bàn giao
- Spec: docs/PRD.md và docs/ARCHITECTURE.md (dự thảo).
- Thiết kế hiện thực bằng CSS; chưa có Figma được duyệt.
- Kiểm thử: typecheck và build Workers chạy; 5 test logic/component qua Vitest + jsdom. Playwright chưa chạy được các ca vì môi trường cloud chặn lệnh đọc network interface của Worker dev server (ERR_SYSTEM_ERROR); Chromium hệ thống thiếu binary. Chạy lại trên laptop để xác nhận layout và SSR trực tiếp.
- Demo offline: npm run export:demo (HTML tự chứa).
- Tiếp theo: chủ sản phẩm duyệt demo; sau đó xác thực, persistent draft và publish.

- Test file HTML tự chứa bằng jsdom: mount editor, đổi template, SVG nhúng và route mẫu qua hash đều pass. Chưa kiểm thử visual bằng Chromium.
