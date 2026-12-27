# ADR 0008: Kiến Trúc Định Danh `guest_id` + `Standard User` JWT, Hết Hạn Phiên & Vòng Đời Auth Dialog

- **Trạng thái:** Accepted
- **Ngày:** 2026-11-22
- **Mở rộng / Cập nhật:** [ADR 0004](./0004-auth-session-architecture.md), [ADR 0005](./0005-react-query-architecture.md), [ADR 0007](./0007-client-state-management-architecture.md)
- **Wayfinder Map:** [`.scratch/auth-identity-and-session/tasks/00-map.md`](../../.scratch/auth-identity-and-session/tasks/00-map.md)

---

## 1. Bối Cảnh (Context)

Hệ thống Trendify (~500,000 MAU, Social Media + Marketplace Buyer) cần:
1. Định danh được cả **Anonymous User** (khách chưa đăng nhập lướt xem bài, tìm kiếm, bỏ giỏ hàng tạm) để ghi Audit Log / chống spam / gợi ý nội dung **mà không làm phình to bảng `users` trong Postgres**.
2. Quản lý phiên bảo mật cho **Standard User** (người dùng đã đăng ký/đăng nhập), giữ thông tin `user` qua F5 mà không lệch với HttpOnly Cookie.
3. Xử lý thống nhất lúc hết hạn phiên (`401`) hoặc bấm tính năng cần đăng nhập giữa **Redirect sang `/login`** và **Mở Auth Dialog**, bảo toàn dữ liệu đang gõ nhưng tuyệt đối chống rò rỉ chéo tài khoản và chống kẹt Ghost Cookie.

---

## 2. Các Quyết Định Kiến Trúc (Decisions)

### 2.1. Định Danh `Anonymous User` Bằng `guest_id` Cookie 0ms & Chỉ `Standard User` Mới Có JWT (Decision #01)
- **Anonymous User (`me === null`):** Ngay tại `src/proxy.ts`, nếu request chưa có cookie `guest_id` (và không phải `<Link>` prefetch), hệ thống tự sinh `crypto.randomUUID()` gắn vào HttpOnly Cookie `guest_id` (sống 365 ngày) trong **0.01ms — không gọi API, không ghi dòng rác vào bảng `users`**.
  - Trên Browser (`/api/v1/*`): trình duyệt tự đính kèm Cookie cùng miền; Frontend **tuyệt đối không tự gửi `user_id` rời** trên header/body (chống giả mạo định danh).
  - Trên Server (`serverAdapter`): nếu có `access_token` thì gửi `Authorization: Bearer <accessToken>`; chỉ khi **không có `access_token`** mới đính kèm `x-guest-id` sang Backend.
  - Trên Backend Middleware (thứ tự ưu tiên bắt buộc): (1) Kiểm tra `access_token` trước — nếu hợp lệ thì lấy `userId = payload.sub` (`actorType = "standard"`), bỏ qua `guest_id`; (2) Chỉ khi không có `access_token` mới đọc `guest_id` (`actorType = "anonymous"`). Khi Login/Register thì gộp `cart:guest:{guestId}` sang `user.id`. `clearTokens()` khi Logout/`401` chỉ xóa `access_token` & `refresh_token`, luôn giữ nguyên `guest_id`.
- **Standard User (`me !== null`):** Chỉ người dùng đã đăng ký/đăng nhập mới có cặp JWT (`access_token`, `refresh_token`) và bản ghi trong bảng `users`. Nhờ đó `src/proxy.ts` giữ nguyên logic kiểm tra đơn giản, không cần giải mã JWT hay thêm mã lỗi `403` phụ.

### 2.2. Lưu Trữ & Đồng Bộ Thông Tin `user` Qua F5 Theo Chuẩn Gold Standard (Decision #02)
- Không lưu thông tin `user` xuống `localStorage` hay Zustand.
- Sử dụng endpoint **`GET /auth/me`** bọc Redis trên Backend (`user:me:{userId}`).
- Trên Next.js Server Layout: kiểm tra nhanh `access_token` — nếu không có Cookie thì set `me = null` ngay (**0 gọi API**); nếu có Cookie thì prefetch `GET /auth/me` Server-to-Server qua `<HydrateQueryProvider>`.
- Trên Client: cấu hình `staleTime: Infinity, gcTime: Infinity` cho query `me` (chuyển trang 0 gọi lại `/auth/me`; lúc Login/Register xong ghi thẳng `res.user` vào `setQueryData`).
- Tập trung nhận diện danh tính qua helper gọn `getUserType(user)` trả về `"anonymous" | "standard"`.

### 2.3. Tự Động Chọn Redirect `/login` vs Mở Auth Dialog (Decision #03)
- **Redirect sang `/${locale}/login`:** khi truy cập trang `private` mà chưa đăng nhập, hoặc khi đang đứng trên trang `private` (hay route chưa khai báo — fail-closed) gặp `401` (xóa sạch state tức thì + khóa chống bão `401` đồng thời).
- **Mở Auth Dialog tại chỗ:** khi đang đứng trên trang `public` gặp `401`, hoặc khi `Anonymous User` bấm nút cần đăng nhập qua `useRequireAuth()` (0ms mạng).
  - **Quy ước UX Sidebar / Navigation cho `Anonymous User`:**
    - *Nhóm Tính năng chính* (*Following, Tạo bài, Tin nhắn, Thông báo, Đơn hàng*): **Vẫn hiển thị** để kích thích khám phá; khi bấm vào dùng `useRequireAuth(() => router.push(href))` để **mở Auth Dialog ngay tại chỗ (0ms)** (không điều hướng mù sang `proxy.ts` làm mất trang đang xem), đăng nhập xong tự điều hướng tới đích.
    - *Nhóm Quản trị tài khoản nội bộ* (*Settings, Insights cá nhân, Đăng xuất*): **Ẩn đi** khi `!isAuthenticated`.
    - `src/proxy.ts` đóng vai trò chốt chặn bảo vệ cuối khi người dùng gõ thẳng URL `private` trên thanh địa chỉ.
- Giữ tùy chọn `expiredAction?: "redirect" | "dialog"` cho các ngoại lệ theo từng request.

### 2.4. `useSystemStore` 1 Boolean & Ma Trận Chuyển Đổi State Trong `useAuthDialog()` (Decision #04)
- `src/store/system.ts` lưu trạng thái điều phối Auth Modal toàn cục: **`isAuthDialogOpen: boolean`** và **`pendingAuthAction: (() => void) | null`** (`openAuthDialog(pendingAction?)`, `closeAuthDialog()`, tự động reset khi `resetAllSessionStores()` chạy).
- Toàn bộ phân nhánh đặt gọn bên trong `useAuthDialog()` dựa trên `getUserType(me)`:
  - `getUserType(me) === "standard"` (**Hết hạn phiên `401`**): đăng nhập lại cùng `A` $\rightarrow$ giữ nháp + làm mới query; đổi sang `B` $\rightarrow$ xóa sạch cache & nháp của `A` trước khi lưu `B`; bấm Đóng $\rightarrow$ xóa sạch Client State + gọi Server Action `clearSessionCookiesAction()` xóa Ghost JWT Cookie + `router.refresh()`.
  - `getUserType(me) === "anonymous"` (**Khách bấm tính năng cần đăng nhập**): đăng nhập thành công $\rightarrow$ giữ nháp + cập nhật `me` + `invalidateQueries()` lấy giỏ hàng BE vừa merge từ `guest_id`; bấm Đóng $\rightarrow$ **chỉ tắt Dialog**, giữ nguyên mọi state và `guest_id`.

---

## 3. Hệ Quả (Consequences)
- **Tích cực:** Bảng `users` trên DB sạch tuyệt đối 100%; Audit phủ từ giây số 0 không trễ mạng; giảm ~50% lượng code so với hướng cấp JWT cho Anonymous; bảo mật 0 `localStorage`, chống lộ chéo tài khoản và chống Ghost Cookie triệt để.
