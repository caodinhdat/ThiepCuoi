---
name: handoff
description: Bàn giao task giữa session Codex trên cùng repo, pin revision và trạng thái test.
---
1. Kiểm tra branch, git status và exact commit đã có trên remote; nếu chưa push thì ghi rõ.
2. Ghi task và đường dẫn spec/design đã duyệt (export/revision nếu có), thay đổi vừa làm.
3. Ghi từng lệnh test với kết quả; phân biệt chưa chạy, chạy thất bại, chạy pass.
4. Nêu blocker và bước tiếp theo duy nhất; không chứa secret.
5. Session mới đọc checkpoint, xác minh revision, nhắc lại tiêu chí nghiệm thu trước khi sửa. Không dựa vào chat cũ hoặc tự giả định quyền Figma.
