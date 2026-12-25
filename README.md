# ThiepCuoi — Hỷ Studio (tên làm việc)
SaaS thiệp cưới online và album ảnh cho thị trường Việt Nam, ưu tiên thiết bị di động. Mốc 01 là prototype dùng dữ liệu hư cấu, không phát hành cho khách thật.

## Chạy thử
Yêu cầu: Node.js 22.12+ hoặc 24 LTS, npm.
```bash
npm ci
npm run dev
```
Mở địa chỉ localhost mà Vite in ra (mặc định http://localhost:5173).
- `/`: editor thay đổi nội dung, lịch hai nhà, lựa chọn 6 phong cách với bìa ảnh nền riêng và xem trước.
- `/demo?template=do-son`: thiệp độc lập render phía server bằng fixture; cũng hỗ trợ trang-moc, ban-in, giay-hoa, vuon-hoa, dong-co. Ảnh/illustration demo AI, nhân vật hư cấu.
- Editor lưu state trong phiên, không ghi database; link mẫu **không** mang nội dung vừa chỉnh.

## Xem demo offline
`npm run export:demo` tạo `build/offline/ThiepCuoi-demo.html`; mở file trong trình duyệt, không cần server. Đây là bản frontend fixture, không chứng minh SSR/Workers hay tính năng lưu trữ.

## Kiểm tra
```bash
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```
Xem [DEPLOY.md](DEPLOY.md), [PRD](docs/PRD.md), [kiến trúc](docs/ARCHITECTURE.md), [handoff mốc 01](tasks/001-prototype.md), [mốc 02a — nền thiệp](tasks/002a-template-art.md). Tài liệu là nguồn chung giữa các session. Chưa deploy hoặc bật tài nguyên tính phí.
