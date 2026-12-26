# V32 — Bìa thiệp dành riêng cho người nhận

Quan sát hai link được chủ dự án cung cấp trên thieponline.app: bìa sáng như vải lụa trên nền xanh ô-liu, và bìa trắng ngà trên nền hồng ấm; tên khách được nhấn riêng; cùng một cặp đôi nhưng hai thiệp có ngày khác nhau. Hai link đã mở ở màn bìa, không dùng ảnh, nhạc, tên riêng, URL khách hay nội dung cá nhân từ tham chiếu trong sản phẩm.

- Hai thiết kế nguyên bản độc lập với 12 renderer nội dung: Lụa Ngà (nền mềm tông ngà/hồng đất), Nhánh Ô-liu (giấy mỹ thuật và nét lá vẽ SVG). CSS/HTML riêng, không tải ảnh nền từ bên ngoài. Chọn trong Tùy chọn > Thiết kế bìa mở thiệp.
- Optional `openingArt` enum; server canonicalize và giữ tương thích draft/published cũ. Nếu chọn bìa mới và mở theo mẫu, cả mẫu legacy cũng có bìa; mở trực tiếp vẫn bỏ qua bìa. Không thay đổi số mẫu nội dung, không migration.
- Bìa mới phân biệt nhà trai/nhà gái, dùng ngày từ thông tin lễ đã công bố của bên tương ứng, tên khách từ link cá nhân server-authorized; tên dài xuống dòng. Mở thiệp im lặng là nút chính; âm nhạc gốc của dự án chỉ phát khi khách bấm tùy chọn. Reduced motion, vùng chạm đủ lớn, Times New Roman + fallback.
- Tên khách xem thử nhập ở preview chỉ lưu React state; không vào draft hoặc URL; preview toàn màn hình cũng sử dụng tên giả này. Nội dung RSVP không đổi.
- Nghiệm thu: parse allowlist, video/audio không autoplay, bìa cũ/direct mode, hai ngày khác nhau, preview-only guest, publish snapshot và sửa đổi chỉ hiển thị sau republish; test mobile. Không dùng quyền Cloudflare, không triển khai hay cấu hình ngoài repo.
