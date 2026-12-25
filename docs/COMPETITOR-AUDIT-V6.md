# V6 — Khảo sát thực tế và hướng thiết kế nguyên bản
Ngày 25/12/2026. Chủ dự án chọn tham chiếu [ChungĐôi Minimalism Đỏ Đậm](https://chungdoi.com/vi/mau-thiep/minimalism-do-dam/demo) vì dễ nhìn, hiện đại. Rà công khai ba website, không đăng nhập, không gửi RSVP, không sao chép ảnh/nhạc/code/tài nguyên.

| Website, bằng chứng | Trải nghiệm đã quan sát | Học hỏi / cải tiến của Hỷ Studio |
|---|---|---|
| [ChungĐôi — mẫu được chọn](https://chungdoi.com/vi/mau-thiep/minimalism-do-dam/demo), [trang chủ](https://chungdoi.com/vi) | Mở bằng thiệp trên nền đỏ trầm, một CTA; nền giấy xuyên suốt, ảnh nhiều lớp, typography cỡ lớn, card lễ cưới accent tương phản; carousel album 7 ảnh, ngày giờ, lịch tháng, countdown, nút lưu lịch, maps, dress code, timeline, RSVP, sổ lưu bút, hộp quà. Trang chủ công bố link riêng khách, import/bulk, grouping, cập nhật mẫu không mất dữ liệu. | Lụa Son có khung ảnh tách biệt, bố cục editorial lệch trục, nền giấy gọn; mở bằng card monogram nguyên bản; không nhạc tự phát, không iframe map, nút chuyển nhanh nội dung, giữ chữ tiếng Việt. |
| [Ngày Chung Đôi — catalogue](https://ngaychungdoi.com/mau-thiep), [mẫu truyền thống](https://ngaychungdoi.com/mau-thiep/template/7c4e8f1a-2b3d-4e5f-9a6b-c8d9e0f1a2b3), [hướng dẫn form](https://ngaychungdoi.com/huong-dan/tao-thiep-bang-form), [hiệu ứng](https://ngaychungdoi.com/huong-dan/hieu-ung-mo-thiep) | Dùng phone-width dọc, typography ngày, timeline, photo, lịch tháng, venue, lời chúc, hộp quà, RSVP hỏi thêm nếu tham dự. Hướng dẫn: quick form theo accordion và canvas tự do, reorder block, bật/tắt, cover đứng đầu, live preview, crop ảnh, link theo tên/CSV, quản lý khách và gói. | Hỷ Studio giữ editor từng tab + xuất bản snapshot; bật/tắt và di chuyển block, tăng readable contrast, không tự cuộn/auto-play hoặc che text bằng animation; mỗi venue và ICS đọc cùng dữ liệu gốc. |
| [PudWedding — catalog](https://www.thiepcuoionline.com.vn/mau-thiep-online), [Botanical Minimal](https://www.thiepcuoionline.com.vn/template/tpl-1789890388216), [6 bước tạo thiệp](https://www.thiepcuoionline.com.vn/tao-thiep-cuoi-online), [tính năng](https://www.thiepcuoionline.com.vn/thiep-cuoi-dien-tu) | Catalog nhiều style lọc; guest live có mở thiệp, portrait, 2 gia đình, lễ/tiệc, countdown, lịch tháng, maps, timeline, gallery lightbox 1/8, prev/next/close, RSVP số người, hộp quà, cảm ơn. Guide nhấn mạnh kiểm tra trước publish. Trang công bố tùy chỉnh font/crop, link riêng, trial/gói/gia hạn, LED và canvas. | Phân loại 9 mẫu, 3 layout mới khác biệt. Gallery lightbox có keyboard/Escape, định vị phần nội dung, checklist xuất bản, giới hạn render/truy cập; giữ kho ảnh và khách V5. |

## Ma trận chức năng
| Chức năng | V6 | Tiếp theo |
|---|---|---|
| Kho mẫu, chọn/đổi mẫu không mất nội dung | 9 mẫu, lọc style, preview | tăng số bộ mẫu độc lập |
| Mở thiệp/modern hero | 3 bố cục nguyên bản, tùy card/direct/template, ảnh thật khi attach album, preview chế độ mở | tách các layer cho mọi mẫu cũ |
| Cặp đôi/gia đình, hai địa điểm, lời mời | V5 + V6 typography/section | thứ bậc/honorific, âm lịch nhập/chuyển đổi có kiểm chứng, nhiều sự kiện >2 |
| Ngày, giờ, lưu lịch | lịch tháng nổi bật, ICS đúng múi giờ VN, countdown | reminder khi được phép |
| Timeline, dress code | tối đa 6 mốc có chỉnh; palette whitelist, ghi chú và toggle | layout template riêng |
| Album | V5 upload/R2 local, 8 ảnh public, V6 lightbox trước/sau/đóng và keyboard | crop ảnh, TTL/backup sau quyết định |
| RSVP, lời chúc | V5 phản hồi riêng, thống kê/CSV | link riêng từng khách, CSV import, đối soát/sửa RSVP, moderation |
| Editor | mở đầu, hiện/ẩn, reorder section; template switch giữ nội dung | visual canvas, text style controls, undo/redo |
| Hộp mừng cưới | chưa làm, không số tài khoản giả/QR thanh toán demo | verify người nhận, show opt-in, không xử lý thanh toán |
| Nhạc, AI voice, slideshow/LED | không tự phát, không dùng lại nhạc đối thủ | chỉ nhạc original/được phép; LED độc lập |
| SaaS | V5 private pilot profile/guest/album/share/usage | đăng ký, roles, admin, pricing/payment chính thức, staging WAF/Access |

## Hướng thẩm mỹ và quota
Lụa Son (đỏ rượu/lụa kem, portrait editorial lệch trục), Sương Mai (sage ngà, vòm portrait & tên đối xứng), Dạ Tiệc (navy đồng, magazine ngang). Cùng portrait hư cấu mới tạo bằng ImageGen để so sánh layout, không dùng ảnh đối thủ; ảnh riêng thay portrait qua ảnh đầu album đã chọn và bật album; 6 bìa V2 nguyên vẹn. Botanical SVG tạo từ đường nét nguyên bản. Font Times New Roman và fallback tiếng Việt; heading không âm khoảng chữ, section tương phản.

Module mới UI + JSON whitelist: section order 7 keys không trùng, timeline tối đa 6 x 70 ký tự, dress palette 6 màu max4, opening enum; không server fetch ngoài, không nhạc/AI/SDK maps, ICS tạo cục bộ. Giữ parser, body limit, auth, snapshot, R2 owner/ref, CSP, rate gates. Portrait riêng có thể thêm 1 invocation R2/Worker nếu browser không reuse; đo trên staging. App 429 vẫn tiêu quota, không bật tài nguyên tính phí.
