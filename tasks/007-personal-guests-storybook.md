# V7 — Album tranh truyện & khách mời cá nhân
Ngày 25/12/2026.
- Thay hai ảnh mẫu cũ trong mục “Ngày mình chung đôi” bằng hai tranh original tạo cho sản phẩm: đôi nam nữ và bóng bay, ngôi nhà nhỏ. Giữ IDs couple/lotus nhưng đổi đường dẫn WebP (1200×800, ~180 KiB mỗi ảnh); giữ ảnh người dùng, portrait cover, font và lightbox. Không dùng hình/nhân vật phim hoặc đối thủ.
- Nhập khách bằng CSV UTF-8, dán hai cột Excel hoặc văn bản; xem trước, 40 khách/lần, tối đa 200/thiệp, chống trùng tên+nhóm cùng NFC, nhập nguyên lô hoặc không. Không hỗ trợ tệp XLSX trực tiếp.
- Chủ thiệp xuất bản rồi sao chép/xem link cá nhân. Mỗi token ngẫu nhiên riêng theo thiệp; tên hiển thị lúc mở và điền sẵn ở RSVP. Một phản hồi/token, có lưu số người; owner xem trạng thái, CSV, xoá khách thu hồi link (lịch sử phản hồi còn). Không tự gửi lời mời.
- Security: migration 0004, index duy nhất slug+guest_id; kiểm tra trạng thái published, binding và quyền owner; không đưa tên vào URL hoặc metadata SEO. Token là bí mật bearer, chỉ share người được mời; xem thêm SECURITY.md.
- Đã chạy typecheck, Vitest 33/33, production build, compiled Worker, Workerd+D1 local và export demo; static mock JSDOM full flow PASS. Chrome preview kiểm tra ảnh 1200px, lightbox, nhập ba khách, xuất bản, link hiển thị đúng tên và RSVP 3 người, dashboard ghi nhận. Playwright full product suite chưa chạy, chưa staging cloud thật.
- Bản Sites là preview dữ liệu localStorage, cùng trình duyệt; không nhập thông tin thật. D1/R2 remote, Turnstile/WAF, quyền GitHub và kết nối staging chưa được xác minh.
