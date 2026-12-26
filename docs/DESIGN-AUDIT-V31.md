# V29–V31 — ưu tiên thiệp đáng trả tiền

## Khảo sát tham chiếu (26/12/2026)
Khảo sát nội dung công khai do các nhà cung cấp mô tả về mẫu và chức năng; điều này không chứng minh số lượt mua, chất lượng trên thiết bị thực hoặc quyền dùng lại thiết kế. Hỷ Studio dùng ý tưởng ở mức bố cục, tạo bộ riêng bằng HTML/CSS và ảnh minh hoạ gốc đã có.

| Nguồn | Chi tiết đáng học | Hướng triển khai khác biệt |
|---|---|---|
| [Chung Đôi – Minimalism Nâu](https://chungdoi.com/vi/mau-thiep/minimalism-nau), [Song Hỷ V2](https://chungdoi.com/vi/mau-thiep/song-hy-v2-do), [Tơ Duyên Hồng](https://chungdoi.com/vi/mau-thiep/to-duyen-hong) | Kết nối phong bì, ảnh lớn, khung giấy, đường nét trang trí và lịch cưới bằng cùng ngôn ngữ thiết kế. | Giữ typography rõ ràng, thay vì gắn ảnh nền đồng nhất cho mọi mẫu; chọn layout album độc lập. |
| [Ngày Chung Đôi – Hành Trình Chúng Mình](https://ngaychungdoi.com/mau-thiep/chi-tiet/canvas/c0eh43j7jfip), [Khung Polaroid Đỏ Gạch](https://ngaychungdoi.com/mau-thiep/chi-tiet/canvas/epu65igk0jou) | Dòng thời gian tình yêu nhiều mốc, ảnh xếp lớp và thiết kế cá nhân hoá. | Timeline 5 mốc có biểu tượng nguyên bản, khung ảnh lưu niệm, chỉnh thứ tự và xem trước trực tiếp. |
| [Remember – Thiệp 34](https://remember.vn/mau-thiep/KHUNG_DO_01) | Câu chuyện xen ảnh, nhiều khung và phần giới thiệu hai người. | Lời nhắn riêng của cô dâu/chú rể, lời cảm ơn cuối thiệp; khung album tạp chí/vòm/ghép ảnh. |
| [LoveTold – The Wedding Cover](https://lovetold.vn/templates/the-wedding-cover), [Sen Hồng Se Duyên](https://lovetold.vn/templates/sen-hong-se-duyen) | Art direction dạng tạp chí, nhật ký chuyện tình, hình ảnh làm tâm điểm. | Báo Hỷ là một bản tin in giấy có masthead, ảnh đen trắng và ngày vui. |
| [KatWedding – Bông Lúa](https://katwedding.com/mau-thiep/thiep-cuoi-toi-gian-tong-be-bong-lua), [iWedding](https://biihappy.com/iwedding) | Nền sáng, ảnh dẫn câu chuyện, điều hướng album và RSVP. | Bưu Thiếp với dấu bưu điện/ảnh in, mẫu Chuyện Mình với bìa truyện nguyên bản; giữ các nút nhảy nhanh và bản dễ đọc. |
| [PudWedding – Kho mẫu](https://www.thiepcuoionline.com.vn/mau-thiep-cuoi-online), [Story Memories](https://storymemories.io.vn/) | Kho phong cách đa dạng, câu chuyện riêng, xem thử trước khi xuất bản. | Thể hiện khác biệt thực trong cover renderer và hình thu nhỏ; thử mọi mẫu trước khi quyết định gói. |

## Nguyên tắc thiết kế
- Ba hướng mới có cấu trúc riêng: Báo Hỷ như tờ báo; Bưu Thiếp như thư gửi người thương với ảnh giấy in; Chuyện Mình như bìa truyện có minh hoạ. Không phải chỉ đổi màu.
- Hình ảnh khách sử dụng thay thế ảnh demo, không dùng ảnh/họa tiết/nhạc đối thủ. Ảnh demo là tài sản hư cấu của dự án, không phải người dùng thật.
- Mẫu mới mặc định có bố cục album phù hợp; 5 preset độc lập giúp sửa phong cách mà không mất nội dung. Không ép hiệu ứng chuyển động hoặc nhạc. Times New Roman + Liberation Serif VN fallback.
- Timeline, lời nhắn của mỗi người và lời cảm ơn là dữ liệu cấu trúc, không HTML/CSS tùy ý. Lời nhắn là tùy chọn và chỉ hiện khi có nội dung; bản đã xuất bản không đổi khi sửa nháp.
- Không thêm yêu cầu quyền, dịch vụ trả phí, cấu hình remote hoặc tải ảnh thật cho phiên này.

## Giai đoạn tiếp theo (đề xuất, chưa triển khai)
1. Xem bộ mẫu trên điện thoại thật và nhờ 3–5 cặp đôi/studio chọn 2 mẫu sẵn lòng trả tiền, hỏi lý do cụ thể. So sánh A/B với ảnh do đối tác cho phép.
2. Thêm các bộ thiết kế chủ đề thật sự khác nhau (Á Đông hoa sen/bảo sắc đỏ, cưới vườn hoa, tối giản trắng/champagne, phòng tranh ảnh đen trắng); tạo artwork nguyên bản có chỗ thay ảnh. Chọn số lượng theo phản hồi, không đánh đồng 12 renderer với hàng trăm mẫu.
3. Khung ảnh bìa nhiều kiểu, trang giới thiệu cô dâu/chú rể dùng ảnh riêng có kiểm soát, lời nhắn và ảnh theo mốc chuyện tình. Cần rà soát media quota và quyền hiển thị trước.
4. Bộ công cụ layout có giới hạn (kéo sắp xếp phần, kích cỡ ảnh, khung và màu), song ngữ, typography, thiệp in/PDF nếu khách cần. Tránh trình thiết kế tự do phức tạp làm chậm hoặc gây lỗi di động.
5. Không chốt giá dựa theo tính năng nhiều; chốt sau khi khách xem và sẵn lòng trả, thử gói studio theo tháng.
