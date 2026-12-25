# Quy tắc dự án ThiepCuoi
- Đọc README.md, docs/PRD.md, docs/ARCHITECTURE.md và task đang thực hiện trước khi sửa.
- Tài liệu đã duyệt và revision Git là nguồn chung, không dựa vào lịch sử chat. Không ghi đè thay đổi của người khác; kiểm tra status, branch và commit.
- Mỗi task có tiêu chí nghiệm thu, scope nhỏ, test và handoff. Code/ảnh/mẫu nguyên bản hoặc có quyền dùng thương mại; không sao chép đối thủ.
- Mobile-first, tiếng Việt có dấu, accessibility, dữ liệu demo hư cấu. Tách dữ liệu đám cưới khỏi template; không tạo album thật trong demo công khai.
- Dùng React Router SSR + Vite + Cloudflare Workers. D1 và R2 mới bật sau khi cần lưu trữ thật. Không đẩy secrets, ảnh khách, token, .env hoặc dữ liệu riêng lên repo.
- Không tự mua dịch vụ, đổi DNS, deploy production, xóa dữ liệu hay thực hiện migration production khi chưa được xác nhận. Preview không tự động riêng tư; tài nguyên staging phải khác production.
- Chạy typecheck, build, test liên quan; ghi rõ mục nào chưa chạy/lỗi. Không tuyên bố test qua nếu không có kết quả.
- Handoff: task, approved spec/design, branch, exact SHA, test đã chạy/kết quả, blocker, một bước tiếp theo. Dùng .agents/skills/handoff/SKILL.md.
