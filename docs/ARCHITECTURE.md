# Kiến trúc
Modular monolith cho MVP: React + TypeScript + Tailwind và React Router framework mode SSR, Vite Cloudflare plugin. Worker phục vụ app và static assets. Tránh VPS/microservice trước khi cần.
```
editor -> wedding model -> invitation renderer (template)
                   -> D1 repository pilot (chưa bind cloud)
album               -> R2 private object storage (tương lai)
public slug -> SSR -> safe metadata + invitation
```
`app/lib/wedding.ts` là model và fixture; `app/components/Invitation.tsx` nhận data/template; `app/routes` giữ phần điều phối. Hình minh hoạ vector gốc tại public/art; 6 bìa WebP AI nguyên bản tại public/art/covers, không tải external images. Mỗi template khai báo cover/palette trong model, tên/ngày là DOM. Ảnh demo có cặp đôi là composite, cần tách layer ảnh người dùng khi triển khai upload.
Về sau: D1 migrations có lệnh local/remote độc lập; draft tách published snapshot; mọi route quản trị xác thực và kiểm tra tenant; R2 bucket không public, cấp quyền truy cập đúng scope, kiểm tra upload MIME/kích thước, quản lý TTL/xóa.
SSR share metadata chưa xác nhận preview Zalo/Facebook thực tế. Không phát link thật trước kiểm thử trên thiết bị.

V3: Worker xử lý /api trước RR SSR, cùng security boundary; app/server tách validator, session, queries, quota. Node preview adapter SQLite dùng schema giống D1, không thay thế test Workerd/D1 thực. Xem docs/SECURITY.md.
