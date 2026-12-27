# ThiepCuoi — Hỷ Studio (tên làm việc)
SaaS thiệp cưới online và album ảnh cho thị trường Việt Nam, ưu tiên thiết bị di động. Mốc 01 là prototype dùng dữ liệu hư cấu, không phát hành cho khách thật.

## Chạy thử
Yêu cầu: Node.js 24 LTS (local pilot dùng node:sqlite), npm.
```bash
npm ci
npm run dev
```
Mở địa chỉ localhost mà Vite in ra (mặc định http://localhost:5173).
- `/`: trang chủ sản phẩm; `/templates`: kho mẫu có lọc và tìm kiếm; `/editor`: chỉnh thử có các tab, album minh hoạ, countdown và preview; `/guide`, `/pricing`: hướng dẫn và gói dự kiến.
- `/demo?template=do-son`: thiệp độc lập render phía server bằng fixture; cũng hỗ trợ trang-moc, ban-in, giay-hoa, vuon-hoa, dong-co. Ảnh/illustration demo AI, nhân vật hư cấu.
- Editor demo ở /editor chỉ lưu state trong phiên; link fixture **không** mang nội dung vừa chỉnh. Với /studio pilot có trạng thái và snapshot lưu trong DB.

## Pilot lifecycle thực trên localhost, không cần tài khoản Cloudflare
```bash
npm ci
npm run preview:pilot
```
Mở http://127.0.0.1:5173/studio và dùng mã truy cập ngẫu nhiên in ở terminal của bạn. Tạo thiệp, đổi nội dung, lưu nháp, xuất bản, mở link khách, gửi RSVP và tải phản hồi, thu hồi xuất bản. V5: quản lý album ảnh riêng, hồ sơ studio, gói & giới hạn, màn khách/chia sẻ riêng. Danh sách khách dự kiến riêng tư (thêm/đánh dấu đã mời/xoá), lọc RSVP, xuất CSV. Đây là Worker build thật chạy qua Node HTTP + SQLite **in-memory adapter**; dữ liệu mất khi dừng server. Chỉ dùng dữ liệu hư cấu. Không expose ra LAN/Internet.
### Local Workerd/D1 (khác với preview adapter)
```bash
npm run pilot:setup
npm run dev:pilot
```
Lệnh setup chỉ migration D1 local và tạo một creator; mã ở .pilot-owner.txt, secret .dev.vars.pilot đều gitignored. Mở localhost /studio. Chưa tạo tài nguyên cloud.
## Xem demo offline
`npm run export:demo` tạo `build/offline/ThiepCuoi-demo.html`; mở file trong trình duyệt, không cần server. Đây là bản frontend fixture, không chứng minh SSR/Workers hay tính năng lưu trữ.

## Kiểm tra
```bash
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run test:worker
npm run test:workerd
npm run test:e2e:pilot
```
Xem [DEPLOY.md](DEPLOY.md), [PRD](docs/PRD.md), [kiến trúc](docs/ARCHITECTURE.md), [handoff mốc 01](tasks/001-prototype.md), [mốc 02a — nền thiệp](tasks/002a-template-art.md). Tài liệu là nguồn chung giữa các session. [Lifecycle V3](docs/LIFECYCLE.md), [Security & quota](docs/SECURITY.md), [task 003](tasks/003-pilot-lifecycle.md). [Mốc 04](tasks/004-product-v4.md), [Mốc 05](tasks/005-workspace-media.md), [Mốc 06](tasks/006-editorial-modern.md). Đã có bản cloud review mô phỏng riêng tư; chưa deploy backend Cloudflare hoặc bật tài nguyên tính phí. Album R2/D1 đã kiểm tra local; bucket cloud chưa cấp, MEDIA_ENABLED mặc định tắt.

## V7
Thêm tranh album kể chuyện, nhập khách CSV/dán Excel, link cá nhân có tên khách và theo dõi RSVP theo từng khách; migration 0004. Xem [task V7](tasks/007-personal-guests-storybook.md).

## V8
Editor sáu bước, ưu tiên mobile, nhạc nền chọn từ 2 bản nguyên bản hoặc không nhạc, nghe thử và lưu trong snapshot. Xem [task V8](tasks/008-guided-editor-music.md).

## V9
Kiểm tra nội dung theo từng bước, xem trước toàn màn hình đúng draft, QR PNG thiệp chung/cá nhân và sao chép lời mời từng khách. Xem [task V9](tasks/009-preview-qr.md).

## V10
Google sign-in cho người thử nghiệm (allowlist), creator tách biệt, migration 0005, staging config ba pha không tự deploy. Xem [STAGING-V10](docs/STAGING-V10.md); backend cloud chưa được kết nối. Chạy `npm run test:staging` và sau build `npm run test:staging-oauth` để kiểm thử cấu hình và Workerd/D1 với Google/Turnstile stub cục bộ.

## V11
Ảnh bìa riêng, hộp mừng cưới tùy chọn với QR ảnh do chủ thiệp cung cấp, sổ lời chúc opt-in và duyệt, RSVP thống kê toàn bộ/phân trang và hiệu chỉnh. Xem [task V11](tasks/011-wishbook-media-gifts.md).

## V12
So sánh gói dịch vụ, dự toán giá giả định cho cặp đôi/studio và lưu nhu cầu nâng cấp trong pilot (migration 0007). Không tạo đơn hàng, thu tiền hay cấp quyền mới. Xem [task V12](tasks/012-plan-interest.md). URL Cloudflare demo do chủ repo bật vẫn giữ, backend mặc định khóa.

## V13
Phân quyền khách / user dùng thử / user cấp quyền nâng cao / admin. Navbar admin có Cấu hình, quản lý quyền gói, giá thử nghiệm và giới hạn; paid/privileged owner xuất RSVP toàn bộ. Migration 0008; chưa có thanh toán thật. [Chi tiết và cách thử hai tài khoản local](tasks/013-admin-roles.md).

## V14
Admin quản trị 9 mẫu: hiển thị, quyền nâng cao, nổi bật và thứ tự. Kiểm tra quyền tạo/đổi mẫu ở SQL; thiệp đã lưu hoặc công khai không bị ảnh hưởng. Migration 0009; [chi tiết](tasks/014-template-policy.md).

## V15
Hỷ Check kiểm tra nội dung, cảnh báo dữ liệu mẫu, thẻ chia sẻ SSR an toàn và bản xem trước. [Chi tiết](tasks/015-hy-check.md).

## V16
Bản thiệp dễ đọc cho khách lớn tuổi hoặc mạng yếu, mở trực tiếp qua `/demo?template=do-son&view=lite` hoặc nút "Xem thông tin tiệc" trên thiệp đã xuất bản. Thời gian, địa điểm, chỉ đường (nếu chủ thiệp bật), số liên hệ công khai tuỳ chọn và tải ảnh tóm tắt/bản chữ xem offline; không có album/nhạc/hiệu ứng mở thiệp, không yêu cầu đăng nhập. [Chi tiết](tasks/016-lite-invitation.md).

## V17
Ghép thiệp hai nhà và gửi link duyệt nội dung theo phiên bản. [Chi tiết](tasks/017-family-review.md).

## V18
Dự trù mâm cỗ, ghi RSVP trực tiếp, thông báo cập nhật lịch và nội dung nhắc khách. [Chi tiết](tasks/018-meal-planning-updates.md).

## V19
Trang kỷ niệm và album khách đóng góp, chủ thiệp duyệt. R2 và Turnstile là điều kiện bật tải ảnh. [Chi tiết](tasks/019-memory-album.md).
## V20
Quyền Studio nâng cao hoặc admin có Dự án khách hàng, tìm theo tên, lọc tiến độ, ghi chú riêng tư và công khai tên studio riêng trên thiệp đã xuất bản. Người dùng tự bàn giao; chưa có thanh toán hay quyền nhân viên. Migration 0013; [chi tiết](tasks/020-studio-portfolio.md).

## V21–V27 — Hoàn thiện độc lập cloud
- V21: phiên đăng nhập có thể thu hồi (thiết bị hiện tại/tất cả), 10 phiên/tài khoản, audit thay đổi quyền gói; migration 0014. [Chi tiết](tasks/021-revocable-sessions-audit.md).
- V22: xem trước, căn vị trí, tỷ lệ và crop ảnh cục bộ trước upload JPEG; mã QR có lựa chọn giữ nguyên. [Chi tiết](tasks/022-photo-crop-ux.md).
- V23: tạo/hủy yêu cầu gói, quản trị duyệt/từ chối mô phỏng, giá snapshot từ server. Không thu tiền, không tự cấp quyền; migration 0015. [Chi tiết](tasks/023-pilot-orders.md).
- V24: lưu trữ/khôi phục về bản nháp, xuất JSON nội dung riêng tư, yêu cầu/hủy xóa tài khoản, admin xem hàng đợi xác minh; migration 0016. Chưa tự xóa vĩnh viễn hoặc hết hạn theo thời gian. [Chi tiết](tasks/024-owner-data.md).
- V25: cộng tác viên đích, lời mời dùng một lần, thời hạn, quyền xem hoặc sửa đúng ba trường; owner giữ quyền publish, media, khách, billing. Lưu trữ tự thu hồi. Migration 0017 phụ thuộc 0016. [Chi tiết](tasks/025-studio-collaboration.md).
- V26: admin cấu hình tên, mô tả và nhóm mẫu; tìm không dấu, lọc; giữ nguyên renderer, ID và snapshot đã xuất bản. Migration 0018. [Chi tiết](tasks/026-template-metadata.md).
- V27: admin xem tổng hợp hạn mức nội bộ, không xem danh tính/thiệp riêng, chuẩn bị R2 staging opt-in; local/CI chạy toàn bộ migration theo thứ tự. [Chi tiết](tasks/027-operations-staging-media.md).

Dùng Node 24 và chạy `npm run verify:local` để kiểm tra chính trước triển khai; kiểm thêm browser `npx playwright install chromium` rồi `npm run test:e2e:pilot`. Checklist release: [RELEASE-CHECKLIST](docs/RELEASE-CHECKLIST.md). Tính năng đã test local không đồng nghĩa có backend cloud; vẫn giữ public demo khóa. Hiện có migrations 0001–0020.

## V28
Cho phép cặp đôi chọn 4 bảng màu nội dung ngoài bảng gốc: Hồng đất, Xanh ô-liu, Xanh khói, Vàng champagne. Preview tức thì, giữ nguyên ảnh bìa/bố cục và dữ liệu, draft/published snapshot độc lập. Không nhập code CSS hoặc URL tùy ý. [Chi tiết](tasks/028-paper-palette.md).

## V29–V31 — thiết kế thiệp đáng trả tiền
- [V29 chuyện tình](tasks/029-love-story.md): 5 mốc, biểu tượng nguyên bản, chỉnh/sắp xếp và ẩn.
- [V30 album](tasks/030-album-gallery-layout.md): 5 kiểu bố cục + mặc định, lightbox, không autoplay.
- [V31 3 mẫu mới & lời nhắn](tasks/031-collection-and-couple-notes.md): 12 mẫu tổng cộng, 3 lời nhắn optional, migration 0019; [audit thiết kế](docs/DESIGN-AUDIT-V31.md). Không làm thay đổi cấu hình cloud.

## V32 — Bìa mở và link cá nhân hóa
- [Bìa Lụa Ngà và Nhánh Ô-liu](tasks/032-opening-art.md): chọn riêng, hiển thị tên khách và ngày của phía nhà trai/nhà gái, xem thử tên khách không lưu.
- [Link đẹp theo tên cặp đôi](tasks/032-readable-links.md): đường dẫn tùy chọn, mã ngẫu nhiên đầy đủ, không đưa tên khách vào URL; link cũ vẫn hoạt động.

## V33 — Animation chữ
Chọn nhóm chữ theo từng phần thiệp, 6 hiệu ứng xuất hiện, tốc độ và độ trễ, xem thử trực tiếp, preset và tắt hiệu ứng. Khi cuộn tới chữ, hiệu ứng chạy một lần; hỗ trợ giảm chuyển động và bản lite không hiệu ứng. Không thay đổi schema hoặc cấu hình cloud. [Chi tiết](tasks/033-text-motion.md).

## V34 — Kho nhạc & bài hát yêu thích
6 bản nhạc nền nguyên bản, lọc phong cách/tìm không dấu, nghe thử. Thêm bài hát qua link trực tiếp của nền tảng chính thức, khách chủ động mở tab mới; không phát nhạc thương mại trong thiệp hay gọi API bên ngoài. [Chi tiết](tasks/034-music-library-links.md).

## V35 — Album kể chuyện
Ảnh và khung ảnh theo từng mốc, chú thích riêng, lựa chọn từ ảnh minh hoạ hoặc thư viện đã tải của chính thiệp. Lưu nháp/xuất bản độc lập; ảnh khi ẩn câu chuyện không được công khai, không tăng quota media. [Chi tiết](tasks/035-story-photo-frames.md).

## V36 — Review trực tuyến năm góc nhìn
Bản demo có /review-v36.html: khách xem dịch vụ, chủ thiệp dùng thử, chủ thiệp nâng cao, khách mời và admin. Các luồng tạo/lưu/xuất bản, link, RSVP, gói thử và cấu hình dùng dữ liệu giả lập trong trình duyệt; không đăng nhập, xuất bản hoặc thu tiền thật. Bản demo production vẫn khóa backend. [Chi tiết](tasks/036-role-review.md).

## V37
Nhạc nền phát khi mở thiệp: chọn thư viện Hỷ Studio hoặc URL tệp âm thanh có quyền sử dụng; bản review: /review-v37. [Chi tiết](tasks/037-direct-soundtrack.md).

## V38
Luồng chọn mẫu → chỉnh thử → lưu, điều hướng khách mời mobile, album vuốt, giữ RSVP bản dễ đọc, review lưu trữ và studio portfolio. [Review V38](https://thiepcuoi.caodat2210.workers.dev/review-v38) · [Chi tiết](tasks/038-guest-ux-review-completion.md).

## V39 — Thiệp dạng ảnh & hai gia đình
Ảnh PNG từ bản xuất bản, hai kiểu viền, lời xưng hô, QR chung ở pilot thật và dấu minh hoạ ở review; lọc khách theo trạng thái/tìm không dấu/cách xưng hô; review ghép hai thiệp và duyệt nội dung riêng. [Đối chiếu đối thủ & roadmap](tasks/039-competitive-feature-completion.md). Review /review-v39, backend vẫn khóa.

## V40 — Trình chiếu & hiệu ứng
/trinh-chieu và màn Trình chiếu LED trong từng thiệp: bốn phông nền nguyên bản, bốn tỷ lệ, cảnh chào/album/cảm ơn, chạy lặp/toàn màn hình. Thiệp mới và demo bật preset animation chữ, có phát lại, giảm chuyển động. [Chi tiết](tasks/040-led-and-visible-motion.md). Review /review-v40.

## V41 — Kho 30 mẫu cưới
18 thiết kế Atelier nguyên bản, 10 bố cục mới, 7 nhóm phong cách, hình nền/ảnh chia sẻ riêng. [Chi tiết](tasks/041-atelier-collection.md). Review /review-v41, migration 0020 chỉ local/CI; backend vẫn khóa.

## V42 — Hệ thống UI/UX
Tổ chức lại dashboard, sidebar quản lý và các thẻ thống kê, danh sách thiệp, bộ lọc kho mẫu theo URL; đồng nhất điều hướng, form và bố cục responsive. [Tiêu chí thiết kế và kiểm thử](tasks/042-visual-design-system.md). Review /review-v42; không thay đổi nội dung thiệp, migration hoặc cấu hình backend.
