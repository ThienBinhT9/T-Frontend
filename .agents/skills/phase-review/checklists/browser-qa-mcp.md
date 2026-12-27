# Kịch Bản Live Browser QA Tự Động Qua Chrome DevTools MCP

Tài liệu chuẩn cho subagent `browser-verifier` thực hiện kiểm thử động trên trình duyệt thật thông qua bộ 5 skills của `chrome-devtools-plugin`. Chỉ kết luận `PASS` khi có bằng chứng thực tế từ DOM snapshot, Console, Network, Cookie Jar, Accessibility Tree và Performance Trace.

---

## Điều Kiện Tiên Quyết Trước Khi Chạy (Pre-Flight & Auth Bootstrap)

1. **Main Orchestrator kiểm tra & bật sẵn `http://localhost:3000` (`IsDaemon: true`)**:
   - Vì `browser-verifier` bị khóa `STRICT READ-ONLY`, **Main Orchestrator** phải kiểm tra cổng `http://localhost:3000` trước. Nếu chưa chạy, khởi động `npm run dev` với `IsDaemon: true` và chờ phản hồi HTTP sẵn sàng rồi mới bàn giao URL cho `browser-verifier`.
2. **Giao thức 3 Tầng khi cần test tính năng Đã Đăng Nhập (`Auth Bootstrap`)**:
   - **Tầng 1 — Tái sử dụng Persistent Profile (`~/.cache/chrome-devtools-mcp/chrome-profile`)**: `chrome-devtools-mcp` giữ nguyên Cookie Jar giữa các phiên. Kiểm tra trước xem `access_token` / `refresh_token` còn hiệu lực không; nếu còn thì vào thẳng trang `"private"` test ngay mà không cần đăng nhập lại.
   - **Tầng 2 — Đăng nhập tự động bằng Tài khoản Dev Test có sẵn (`.env.local`)**: Nếu chưa có phiên nhưng đã cấu hình sẵn biến môi trường test cục bộ (`E2E_TEST_EMAIL` / `E2E_TEST_PASSWORD` trong `.env.local` đã được `.gitignore`) và màn hình `/login` đã hoạt động → dùng `fill` + `click` đăng nhập tự động lấy `HttpOnly` cookie thật.
   - **Tầng 3 — Dừng hỏi Tài khoản Test Dev (`Ask Dev Test Account` / `BLOCKED_AUTH_SESSION`)**:
     - Khi chưa có phiên ở cả Tầng 1 & Tầng 2 (và màn hình `/login` đã có): **DỪNG LẠI hỏi User**:
       1. *Cách 1 (Khuyên dùng cho môi trường Dev):* Mời User gửi thẳng `email / password` của **tài khoản test dev** vào chat (nhắc ngắn gọn không gửi mật khẩu cá nhân thật) → Agent tự điền đăng nhập trên Chrome, đồng thời hỏi User có muốn lưu luôn vào `.env.local` để các lần test sau tự động 100% không cần hỏi lại không.
       2. *Cách 2 (Dành cho Google OAuth / 2FA / OTP / Tài khoản thật):* Mở sẵn cửa sổ Chrome tại `/vi/login?callbackUrl=<route-cần-test>` để User tự bấm đăng nhập trực tiếp trên trình duyệt rồi nhắn `"xong"`.
     - Nếu màn hình `/login` hoặc Backend Auth chưa được dựng: Ghi nhận trung thực trạng thái `BLOCKED_AUTH_SESSION` cho phần E2E cần phiên thật (phần logic bảo vệ route vẫn khóa chặt bằng Vitest mock cookie trong `tests/`). **CẤM TUYỆT ĐỐI sửa tạm `src/proxy.ts` tắt kiểm tra đăng nhập để lách cổng!**
3. Kích hoạt skill `chrome-devtools` (và `troubleshooting` nếu kết nối trang gặp sự cố) để điều hướng tới đúng route thuộc phạm vi thay đổi (kiểm tra cả hai locale `/vi/...` và `/en/...` nếu chạm tới routing/i18n).

---

## Kịch Bản 1: DOM, Luồng Tương Tác & Hydration (`chrome-devtools`)

- [ ] **Zero Console & Hydration Errors**: Tải trang mới (hard reload) và đọc toàn bộ Console messages — xác nhận `0` uncaught exceptions và `0` cảnh báo React Hydration Mismatch (đặc biệt khi chuyển đổi Light/Dark mode hoặc resize qua ngưỡng Mobile `375px` ↔ Desktop `1440px`).
- [ ] **Kiểm chứng UI States & Tương tác**: Dùng DOM snapshot + click/fill thực tế để kiểm tra đủ các trạng thái: *Initial SSR/Skeleton → Loaded Data → Empty State / Validation Error (Zod) → Optimistic/Mutation Toast (`appToast`)*.
- [ ] **Kiểm tra Network Requests**: Xác nhận các request `/api/*` hoặc Server Actions trả mã HTTP đúng kỳ vọng, không bị gọi lặp vô hạn (infinite re-fetch loop) và không gây RSC/Client waterfall tuần tự bất thường.

---

## Kịch Bản 2: Phiên Đăng Nhập, Cookie Jar & Route Guard (`cookie-debugging`)

*(Bắt buộc chạy khi thay đổi liên quan đến Auth, Session, Guest Cart/Identity, `src/proxy.ts`, hoặc API có xác thực)*

- [ ] **Thuộc tính bảo mật Cookie**: Kiểm tra Cookie Jar cho `access_token`, `refresh_token` và `guest_id` — xác nhận cờ `HttpOnly = true`, `SameSite = Lax` (hoặc `Strict`), `Path = /` đúng thiết kế tại `src/constants/cookies.ts`.
- [ ] **Chống rò rỉ Token phía Client**: Đánh giá nhanh trên trình duyệt để xác nhận `window.localStorage`, `window.sessionStorage` và `document.cookie` hoàn toàn **không chứa** chuỗi JWT `access_token` hay `refresh_token`.
- [ ] **Kiểm thử `src/proxy.ts` & Safe Redirect**: Truy cập route `private` khi chưa có phiên → xác nhận redirect về trang đăng nhập kèm `callbackUrl` hợp lệ; thử truyền `callbackUrl=//evil.example` → xác nhận bị chặn và đưa về trang mặc định an toàn.

---

## Kịch Bản 3: Khả Năng Tiếp Cận, Bàn Phím & Độ Tương Phản OKLCH (`a11y-debugging`)

*(Bắt buộc chạy cho mọi màn hình mới, form, modal/dialog, navigation hoặc thay đổi màu sắc/typography)*

- [ ] **Cấu trúc ngữ nghĩa & `<Text />`**: Kiểm tra Accessibility Tree đảm bảo thứ tự heading (`h1` → `h2` → `h3`) mạch lạc, các nút chỉ có icon đều có `aria-label` đa ngôn ngữ rõ nghĩa.
- [ ] **Điều hướng bàn phím & Focus Ring**: Dùng phím `Tab` / `Shift+Tab` / `Enter` / `Escape` kiểm tra thứ tự focus hợp lý, focus trap hoạt động chuẩn trong Dialog/Drawer và `ring-ring` hiển thị rõ ràng.
- [ ] **Tap Targets & Độ tương phản Light/Dark**: Xác nhận vùng chạm trên viewport Mobile (`≥ 44x44px`) và tỷ lệ tương phản màu semantic OKLCH đạt chuẩn WCAG AA ở cả **Light Mode** lẫn **Dark Mode**.

---

## Kịch Bản 4: Core Web Vitals, LCP & Chống Chớp Giao Diện (`debug-optimize-lcp`)

*(Bắt buộc chạy khi sửa Layout gốc, Feed, trang khám phá Listing/Storefront, Font hoặc hình ảnh lớn)*

- [ ] **Đo lường LCP & CLS**: Thu thập trace hiệu năng tải trang — mục tiêu **LCP `< 2.5s`** trên môi trường dev chuẩn và **CLS `< 0.1`** (tabular numbers cho giá tiền, khung giữ chỗ ảnh cố định tỷ lệ, không giật layout khi hydrate).
- [ ] **Ưu tiên tài nguyên LCP & Zero FOUC**: Xác nhận ảnh đầu trang (hero/first post media) không bị gắn nhầm `loading="lazy"`, có kích thước rõ ràng, và `<ThemeScript />` giữ nền Dark/Light ổn định từ frame đầu tiên.

---

## Kịch Bản 5: Kiểm Tra Rò Rỉ Bộ Nhớ Khi Chuyển Trang & Cuộn Dài (`memory-leak-debugging`)

*(Bắt buộc chạy khi làm việc với Infinite Scroll Feed/Marketplace, Realtime Messenger, Zustand Store, Event Listeners hoặc Timers)*

- [ ] **So sánh Heap Snapshot 3 bước ( Baseline → Action → Return )**:
  1. Chụp Heap Snapshot 1 tại trang gốc (VD: Feed).
  2. Điều hướng sang trang tính năng mới, mở/đóng modal hoặc cuộn danh sách nhiều lần, sau đó quay lại trang gốc và ép Garbage Collection.
  3. Chụp Heap Snapshot 2 — xác nhận không phình tăng bất thường lượng `Detached HTMLDivElement`, listener bị rò rỉ hoặc subscription không `cleanup` khi component unmount.

---

## Mẫu Kết Luận Của `browser-verifier`

```text
[LIVE BROWSER QA VERDICT]: PASS | FAIL | SKIPPED (Non-UI Pure Internal Change)
- Skills MCP đã kích hoạt: [chrome-devtools, cookie-debugging, a11y-debugging, debug-optimize-lcp, memory-leak-debugging]
- Viewports & Themes đã kiểm: [Desktop 1440px / Mobile 375px] × [Light / Dark]
- Console / Hydration / Network: [0 errors | chi tiết lỗi]
- Cookie / A11y / LCP / Memory: [tóm tắt số đo & bằng chứng]
```
