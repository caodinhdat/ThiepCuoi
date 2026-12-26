# V29 — Hành trình yêu trên thiệp
Yêu cầu 26/12: thiệp phải đẹp và đủ giá trị để cặp đôi muốn dùng, có thể kể câu chuyện của mình. Thêm dòng thời gian chuyện tình trong bước Cặp đôi, tách khỏi lịch trình ngày cưới. Cảm hứng xu hướng editorial của các thiệp hiện đại; line-art, bố cục, thành phần và code nguyên bản.

- Tối đa 5 mốc, mỗi mốc có ngày/năm/mốc chữ tự do tối đa 30 ký tự (VD Mùa thu · 2020), tiêu đề 60, mô tả 160 ký tự, 5 biểu tượng vẽ nét có sẵn. Không nhận URL ảnh/mã SVG/CSS, không có yêu cầu cloud hoặc ảnh cá nhân. Chủ thiệp thêm, sửa, xóa, sắp thứ tự; ngày là nhãn người dùng nhập, không tự sắp xếp.
- Mốc mẫu hư cấu ở demo, Hỷ Check nhắc thay mốc minh họa trước xuất bản. Bản nháp cũ vẫn đọc được (field optional) và không tự thêm mốc; lưu JSON như trước, không migration. Story hiện có được giữ nguyên.
- Preview kể chuyện trên timeline dọc và các dấu tròn, card giấy; desktop rộng có bố cục so le, mobile một cột, không bắt buộc animation, chữ tiếng Việt theo font app. Ảnh cưới vẫn quản lý riêng trong Album.
- Khi tắt Câu chuyện tình yêu, cả đoạn dẫn nhập và mốc không render và không được gửi trong guest loader; chủ thiệp giữ nội dung để bật lại. Public snapshot chỉ thay đổi khi xuất bản. Bản lite/kỷ niệm không nhận mốc chuyện tình. Không có mã nhúng hoặc tham chiếu media mới.
- Test: round-trip, backward compatibility, bounds/invalid symbol, loại dữ liệu lạ, hidden guest projection, thao tác editor và timeline; browser pilot mobile lưu/xuất bản/ẩn và kiểm tra SSR.
