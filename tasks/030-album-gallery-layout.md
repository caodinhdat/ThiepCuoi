# V30 — Khung ảnh và bố cục album

Mục tiêu: tăng giá trị cảm xúc của phần album. Không cần cấu hình cloud, không thêm DB, không sao chép ảnh/bố cục cụ thể của đối thủ. Khách xem ảnh trên điện thoại, có thể phóng to, điều hướng ảnh, chọn ảnh thủ công; không lướt ảnh tự động.

## Phạm vi
- Sáu lựa chọn: giữ thiết kế của mẫu; tạp chí có ảnh chủ đạo; ảnh lưu niệm dạng giấy in; khung vòm kép; điện ảnh một ảnh lớn có nút trước/sau, chỉ báo và chọn ảnh; ghép ảnh theo cột lớn/nhỏ. Mỗi kiểu tự thích ứng với giấy, chữ và điểm nhấn của thiệp. Không mất ảnh hoặc ghi đè ảnh khi đổi layout.
- Editor có card preview bố cục bằng CSS (không thêm ảnh mạng). Chọn bằng radio chuẩn, có mô tả, bàn phím, vùng chạm đủ lớn.
- Tái sử dụng lightbox và URL /m của album, alt, thông báo ảnh không khả dụng; không nhúng URL/CSS do chủ thiệp nhập. Chỉ whitelist ID. Giữ thứ tự DOM/nguyên ảnh, tránh tự chạy, hỗ trợ một ảnh/không ảnh.
- Hợp đồng tích hợp: `WeddingDetails.albumLayout?: GalleryLayout`, import validator `isGalleryLayout` từ `app/lib/gallery-layout.ts`; `galleryLayout` trả `template` nếu không có field. Truyền `<Album layout={details.albumLayout} ... />` và `<GalleryLayoutPicker value={details.albumLayout} onChange={layout=>detail("albumLayout",layout)}/>` vào tab Album. Field là dữ liệu nháp, snapshot published giữ kiểu cũ đến lần xuất bản sau. Không thay đổi giới hạn ảnh hay quyền media.
- Các preset chỉ là cách trình bày album, không phải mẫu thiệp hoàn toàn mới, không lưu ảnh gốc/không thêm R2.

## Nghiệm thu
- `tests/gallery-layout.test.tsx`: whitelist, default cũ, từng layout giữ nguồn ảnh và alt, film navigation thủ công, lightbox/Escape & focus, trống/1 ảnh, mạng lỗi, picker.
- `tests/v30-pilot.spec.ts` yêu cầu nhánh tích hợp WeddingDetails/validator/editor: mobile 360px, chuyển layout/tùy chọn, lightbox, xuất bản rồi thay đổi nháp; SSR snapshot trước/sau republish.
- Không deploy công khai hoặc chạy migration; không tắt bảo mật staging. Kết quả test và SHA được báo trong bàn giao.
