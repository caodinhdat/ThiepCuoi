# V18 — Trợ lý chốt mâm cỗ và thông báo cập nhật lịch

## Spec và tiêu chí nghiệm thu
- Phạm vi một thiệp (mỗi thiệp nhà trai/nhà gái có thống kê riêng nếu được tách ở V17). Trong màn Quản lý khách mời, lấy tổng RSVP đã lưu (không chỉ trang đang xem); phân biệt người xác nhận, lượt từ chối, nhóm đã mời chưa trả lời và nhóm chưa mời; chưa nhận diện được tuổi thì hiển thị chưa rõ, không coi là toàn bộ người lớn.
- Tuỳ số ghế, mâm dự phòng, giá/mâm và giả định số người mỗi nhóm chưa trả lời, xem 3 kịch bản tỷ lệ đến. Tất cả tỷ lệ công khai cho người lập kế hoạch chỉnh, không phải mô hình dự báo. Tính mọi người một ghế; theo dõi trẻ em nhưng không tự giảm suất. Cảnh báo RSVP không gắn danh sách (link chung hoặc khách đã xoá), tránh tự ghép theo tên. Tải/sao chép tổng hợp không chứa PII, không tạo đơn đặt cỗ.
- Khách xác nhận qua điện thoại/trực tiếp: chủ thiệp chọn người trong danh sách, ghi nhận có/không + số người và trẻ em tùy chọn; phải xác nhận đã hỏi khách. Chỉ chèn một lần trên mỗi guest ID (chung index với RSVP online); nếu đã phản hồi, dùng hiệu chỉnh có revision như V11. Chính chủ, kể cả trước xuất bản, không gửi lời chúc hay tự liên hệ. Tổng 500 phản hồi/thiệp và 200 khách dự kiến không thay đổi.
- Khi xuất bản mà ngày/giờ/nơi tổ chức/địa chỉ thực sự đổi, lưu lịch ngay trước đó và mốc thời gian cùng một câu UPDATE theo revision; không lưu ảnh, lời chúc, toàn bộ bản cũ hoặc thông tin thanh toán. Chỉ chủ thiệp thấy thông tin cũ. Khách thấy thông báo chung trên link giữ nguyên; bản nháp chưa xuất bản không ảnh hưởng thiệp. Lưu lần thay đổi lịch gần nhất, không lưu lịch sử mọi phiên bản; thu hồi thiệp xoá thông báo. Tên cặp đôi, ảnh hoặc lời mời đổi không tạo thông báo lịch.
- Chủ thiệp xem trước các mục thay đổi, sao chép thông báo chung hoặc theo khách đã đánh dấu mời/đã trả lời, tự rà soát người ngoài danh sách. Không gửi ZNS, không tuyên bố đã đọc/đã gửi. Mở link không tạo RSVP. Khi tích hợp V17 chỉ dùng lịch phù hợp bên của khách; khi tích hợp V16 thông báo cần hiện cả chế độ nhẹ.
- Mobile-first, nút dễ thao tác, font Việt hiện có. Không thêm dịch vụ tính phí.

## Kỹ thuật / migration
- `0011_meal_planning_updates.sql` thêm 2 cột response (source, children) và 2 cột invitation (previous_schedule_json, schedule_changed_at). Dữ liệu cũ source=online, children=NULL. D1 INSERT RETURNING tránh nhầm meta.changes bao gồm trigger.
- API mới POST `/api/studio/:slug/meal-plan`, `/api/studio/:slug/guest-phone-rsvp`: dùng cùng `sameOrigin`, kiểm tra body, global/IP/owner limit, auth + active owner trước đọc/ghi; SQL giữ active creator/tenant, giới hạn hợp lệ. Dữ liệu tổng hợp truy vấn duy nhất (các subquery theo slug có index), không polling. Không sửa default locked deployment.
- UI: ở trang Khách mời & RSVP thao tác Ghi nhận qua điện thoại, bấm Tính số mâm; ở Xuất bản & chia sẻ xem cập nhật ngày giờ/địa điểm; guest notice không có tên khách/địa chỉ cũ. Số mâm và giả định tạm thời trong trình duyệt, xuất tệp .txt để lưu/in (không in nguyên dashboard chứa PII).
- `tests/v18-pilot.spec.ts` bao phủ owner + anonymous guest ở viewport 360; config pilot include file. Kiểm thử API SQLite và Workerd native trong suite hiện có.
- Chỉ dùng dữ liệu hư cấu / local. Chưa migrate/deploy cloud; cần tích hợp theo thứ tự V15–V20, chạy Chromium CI thực, và kiểm tra stage khi user yêu cầu cấu hình.

## Handoff
Branch `feature/v18`, code trên bản V14 `f23432744a55e2c6ea97d2e4cf0e7d9d4e89f24a`. SHA HEAD xác minh khi merge. Không push trực tiếp, không đổi Cloudflare, không chạm secret. Tiếp theo: root cherry-pick vào main sau V17, hợp nhất test migrations và filter thông báo lịch V17.

## Kiểm thử trên bản V14 + V18 độc lập
- `XDG_CONFIG_HOME=/tmp npm run typecheck`: PASS.
- `XDG_CONFIG_HOME=/tmp npm run build`: PASS.
- `npm test`: PASS 81/81 (19 tệp), kể cả atomic phone cap, quyền tenant, 429 trước truy vấn, độ tuổi, thay đổi lịch và key ordering.
- `npm run test:workerd`: PASS, D1 native xác nhận trực tiếp, thống kê và SSR thông báo lịch không lộ lịch cũ/tên khách.
- `npm run test:worker`: PASS; `npm run test:staging-oauth`: PASS.
- Chromium cục bộ chưa chạy: /usr/bin/chromium có wrapper nhưng binary /usr/lib/chromium/chromium không tồn tại; cần CI xác nhận suite browser khi tích hợp.
