# V28 — Tùy chỉnh màu nội dung
- Trong bước Tuỳ chọn, chọn màu gốc hoặc Hồng đất, Xanh ô-liu, Xanh khói, Vàng champagne. Control radio có tên, swatch không dùng riêng màu để truyền đạt ý nghĩa; mobile, Times New Roman.
- Ảnh bìa và bố cục sẵn có không đổi; chỉ giấy, màu chữ và điểm nhấn nội dung. Không phải template builder tự do. Lưu ID allowlist trong JSON (không migration), parseDraft từ chối ID khác, không nhận HTML/CSS/URL. Draft không thay đổi published snapshot đến lúc xuất bản lại. Mẫu cũ không có ID dùng màu gốc.
- Kiểm thử unit/DOM, SSR publish path, E2E mobile CSS và snapshot. Không phát sinh cloud setup hay request riêng.
