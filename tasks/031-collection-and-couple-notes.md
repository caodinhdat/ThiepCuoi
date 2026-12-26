# V31 — 3 mẫu thiệp và lời nhắn cá nhân

Yêu cầu: nâng tầm thiệp trên mobile và tạo lý do trả tiền. Tham chiếu [audit](../docs/DESIGN-AUDIT-V31.md).

- Thêm 3 renderer hoàn toàn khác với 9 mẫu cũ, hình thumbnail cùng bố cục, OG 1200×630 dùng ảnh minh hoạ gốc riêng của dự án. Báo Hỷ, Bưu Thiếp, Chuyện Mình giữ dữ liệu cặp đôi khi chuyển mẫu. Các màu làm từ CSS và ảnh đã có; không thêm phụ thuộc runtime, nhạc hoặc ảnh ngoài.
- D1 migration 0019 mở rộng allowlist renderer, giữ nguyên chính sách cũ/metadata/revision. Chỉ áp dụng local/CI. Giá/gói không đổi, 3 mẫu mới mặc định được xem thử và chưa khoá trả phí. Admin có thể cấu hình các mẫu mới như cũ. Bắt buộc migrate 0019 vào staging khi chủ dự án tiếp tục; không thay đổi cloud từ phiên này.
- Lời nhắn của chú rể, cô dâu, lời cảm ơn optional (220 ký tự mỗi trường, plain text render qua React), đặt ở bước Cặp đôi. Không dữ liệu riêng nếu chưa xuất bản; bản nháp/công khai tách biệt. Bản cũ thiếu trường phải render như trước. 
- Tích hợp V30 albumLayout whitelist vào parseDraft, editor, public renderer; kiểu mặc định của 3 mẫu mới được lựa theo chủ đề, album cũ không bị đổi. V29 story có 5 mốc và 5 biểu tượng gốc; hiển thị mục chuyện tình trong điều hướng nhanh; ẩn chuyện tình không gửi nội dung tới guest loader.
- Sửa memory-page dùng đúng font fallback tiếng Việt.
- Nghiệm thu: typecheck, Vitest, migration upgrade, build/offline export, native D1/Worker, Playwright thật tại 320/390/1024px; kiểm tra tên Việt dài, album, xem trước, xuất bản snapshot, link OG. Cloudflare, Google OAuth, Access và R2 tiếp tục tạm dừng.
