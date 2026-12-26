# V33 — Hiệu ứng chữ theo phần thiệp
Mục tiêu: tạo trải nghiệm biên tập animation tương tự PowerPoint nhưng tối giản cho người dùng mobile. Tham chiếu thiệp online do chủ dự án cung cấp; không sao chép code, ảnh hoặc nhạc bên ngoài.

- Tuỳ chọn → Hiệu ứng chữ (Animation). Chọn một trong 14 phần (phong bì, bìa chính, lời mời, lời nhắn, lịch, chuyện tình, địa điểm, album, lịch trình, trang phục, RSVP, sổ lời chúc, mừng cưới, cảm ơn); cấu hình tiêu đề và nội dung riêng, trừ RSVP chỉ tiêu đề. 6 hiệu ứng vào, 0,3–1,4s, trễ 0–0,6s, theo bước 0,1s. Mẫu nhẹ nhàng toàn thiệp, tắt toàn bộ hoặc tắt từng nhóm.
- Xem thử nhóm chữ ngay tại bảng; mở xem trước toàn màn hình để cuộn xem hiệu ứng thực. Cài đặt theo nhóm nội dung có sẵn, không phải canvas tự do đặt animation từng ký tự hay path.
- Một lần khi chữ vào viewport, không tự cuộn/nhạc/loop, không ẩn chữ chờ JS. Không animate form, nút, QR, số tài khoản, số đếm, nội dung động của khách. Tắt chuyển động trên thiệp và tuân thủ prefers-reduced-motion; bản lite, SSR và no-JS giữ khả năng đọc.
- Model JSON bounded 27 nhóm, 6 effect enum, số nguyên có giới hạn. Không code/CSS tùy ý, không dependency hay request mới, không migration. Optional; snapshot cũ giữ chữ tĩnh. Lưu nháp và xuất bản theo lifecycle sẵn có.
- Nghiệm thu: typecheck/build; parser rejects malformed or oversized timing; UI độc lập nhóm; 390px không overflow; browser thật phát animation, cuộn lại không lặp, giảm chuyển động, tắt, lite, snapshot save/publish; full verify local và CI. Không thay đổi cấu hình Cloudflare/production.
