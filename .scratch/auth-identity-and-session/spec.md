# Technical Spec: Kiến Trúc `guest_id` Anonymous + `Standard User` JWT, Hết Hạn Phiên & Vòng Đời State

- **Effort Slug:** `auth-identity-and-session`
- **Workflow:** `epic-flow.md` (Phase 2 — `/to-spec`)
- **Wayfinder Map:** [`tasks/00-map.md`](./tasks/00-map.md)
- **Decisions Reference:** [ADR 0004](../../docs/adr/0004-auth-session-architecture.md), [ADR 0005](../../docs/adr/0005-react-query-architecture.md), [ADR 0007](../../docs/adr/0007-client-state-management-architecture.md), [ADR 0008](../../docs/adr/0008-identity-tiers-and-session-lifecycle.md)

---

## 1. Problem Statement

Trendify (~500,000 MAU, Social Media + Marketplace Buyer) cần:
1. Có mã định danh cho cả **Anonymous User** ngay từ lượt truy cập đầu tiên để Backend ghi Audit Log, chống spam, gợi ý nội dung và lưu giỏ hàng tạm **mà không làm phình bảng `users` trong Postgres**.
2. Giữ thông tin **Standard User** qua F5 mượt mà (0 chớp nháy, 0 lưu `localStorage`, luôn đồng bộ với HttpOnly Cookie).
3. Phân biệt tự động khi nào **Redirect sang `/login`** (trang `private`) và khi nào **Mở Auth Dialog tại chỗ** (trang `public`).
4. Khi mở Auth Dialog: không xóa trắng màn hình nền hay làm mất bản nháp đang gõ; khi đăng nhập đổi sang tài khoản khác hoặc bấm Đóng lúc hết hạn phiên (`401`) thì phải xóa sạch dữ liệu cũ và Ghost Cookie; còn khi Anonymous User bấm Đóng thì không xóa gì cả.

---

## 2. Solution

1. **Lightweight `guest_id` HttpOnly Cookie tại `src/proxy.ts` (0ms, 0 DB bloat) & Thứ tự ưu tiên định danh:**
   - Tự cấp `guest_id = crypto.randomUUID()` (365 ngày) ngay request đầu tiên nếu chưa có. `clearTokens()` không bao giờ xóa `guest_id`.
   - **Bảo mật định danh:** Frontend tuyệt đối không gửi `user_id` trần ở header/body (`user_id` của `Standard User` chỉ lấy từ chữ ký JWT `access_token`). `serverAdapter` chỉ đính kèm `x-guest-id` khi **không có** `access_token`; Backend Middleware luôn ưu tiên đọc `sub` từ `access_token` trước, chỉ fallback sang `guest_id` khi không có `access_token`.
2. **Gold Standard Hydration cho `Standard User` (`GET /auth/me` + `<HydrateQueryProvider>`):**
   - Server Layout kiểm tra `access_token`: không có $\rightarrow$ set sẵn `me = null` (0 gọi API); có $\rightarrow$ prefetch `GET /auth/me` (cache Redis trên BE) bơm vào HTML. Client đặt `staleTime: Infinity, gcTime: Infinity`.
   - Helper tập trung `getUserType(user)` trả về `"anonymous" | "standard"` (`!user?.id` $\rightarrow$ `"anonymous"`, ngược lại `"standard"` — dễ mở rộng khi thêm `status`, `role`...).
3. **Route-Aware Browser Adapter + Deferred Clear + Flood Guard:**
   - Route `private` / unknown gặp `401` $\rightarrow$ xóa state ngay lập tức + khóa chống bão `401` + redirect sang `/${locale}/login?callbackUrl=...&sessionExpired=true`.
   - Route `public` gặp `401` (hoặc gọi `useRequireAuth()` khi `me === null`) $\rightarrow$ gọi 1 dòng `useSystemStore.getState().openAuthDialog()`, giữ nguyên state nền.
   - Route `guest` (`/login`, `/register`) gặp `401` $\rightarrow$ xóa client state, không mở modal, không redirect lặp.
4. **`useSystemStore` 1 Boolean (`isAuthDialogOpen`) + Gom trọn Ma trận State trong `useAuthDialog()`:**
   - `getUserType(me) === "standard"` (**Hết hạn phiên `401`**):
     - Login lại cùng `A` (`prev.id === next.id`): giữ nháp Zustand, cập nhật `me`, `invalidateQueries()`, `router.refresh()`.
     - Login sang `B` khác (`prev.id !== next.id`): xóa sạch 100% cache & nháp của `A` trước, đặt `me = B`, `router.refresh()`.
     - Bấm Đóng (X): xóa sạch Client State (`me = null`) + gọi Server Action `clearSessionCookiesAction()` xóa Ghost JWT Cookie + `router.refresh()`.
   - `getUserType(me) === "anonymous"` (**Khách bấm tính năng cần đăng nhập**):
     - Login thành công: giữ nháp đang gõ, đặt `me = nextUser`, `invalidateQueries()` (tải giỏ hàng BE vừa merge từ `guest_id`), `router.refresh()`.
     - Bấm Đóng (X): **chỉ `closeAuthDialog()`**, giữ nguyên mọi state và `guest_id`.

---

## 3. User Stories

- **US-01 (`guest_id` tự động từ giây 0):** Là Anonymous User mới mở web, trình duyệt nhận ngay HttpOnly Cookie `guest_id` mà không chờ API; mọi request SSR và Client đều gửi `guest_id` lên Backend để audit & lưu giỏ tạm.
- **US-02 (Bấm F5 giữ nguyên `Standard User` 0 `localStorage`):** Khi có Cookie đăng nhập và bấm F5, giao diện có sẵn `IUser` ngay từ HTML Server qua `<HydrateQueryProvider>`, không lưu gì dưới `localStorage` và không gọi lại `/auth/me` khi chuyển trang.
- **US-03 (`Standard User` hết phiên trên trang `private`):** Đang ở `/following` gặp `401` $\rightarrow$ xóa sạch cache & nháp ngay lập tức và redirect đúng 1 lần về `/login?callbackUrl=%2Ffollowing&sessionExpired=true` (`guest_id` vẫn giữ nguyên).
- **US-04 (`Standard User` hết phiên trên trang `public`):** Đang viết dở bình luận trên `/` gặp `401` $\rightarrow$ mở Modal *"Phiên đăng nhập đã hết hạn"*; login lại cùng `A` giữ nguyên nháp, login sang `B` xóa sạch `A`, bấm Đóng xóa sạch state & Ghost JWT Cookie.
- **US-05 (`Anonymous User` bấm nút hoặc mục Sidebar cần đăng nhập):**
  - Các mục tính năng chính trên Sidebar (*Following, Tạo bài, Tin nhắn, Đơn hàng*) vẫn hiển thị cho `Anonymous User` và bọc `useRequireAuth(() => router.push(href))` $\rightarrow$ bấm vào **mở Modal ngay tại chỗ trong 0ms** (không làm mất trang đang xem; đăng nhập xong tự chạy callback chuyển sang trang vừa bấm); bấm Đóng chỉ tắt Modal. Các mục quản trị riêng (*Settings, Insights, Logout*) ẩn đi khi `!isAuthenticated`.

---

## 4. Implementation Decisions

### 4.1. Danh Sách File Thay Đổi (Siêu gọn)

| File | Hành động | Trách nhiệm |
|---|---|---|
| `src/constants/cookies.ts` | Modify | Thêm `GUEST_ID: "guest_id"` vào `COOKIE_KEYS` và `GUEST: 60 * 60 * 24 * 365` vào `COOKIE_MAX_AGE` |
| `src/constants/query-client.ts` | Modify | Thêm `SESSION_USER_QUERY_KEY = ["auth", "me"] as const` |
| `src/networking/constants.ts` | Modify | Thêm `GUEST_ID: "x-guest-id"` vào `NETWORK_HEADERS` và `AUTH_REFRESH_ENDPOINT = "/auth/refresh"` |
| `src/networking/refresh.ts` | Modify | Dùng `AUTH_REFRESH_ENDPOINT` (bỏ import `@/modules/auth`; `clearTokens()` chỉ xóa 2 JWT cookies, không đụng `guest_id`) |
| `src/modules/auth/constants/endpoints.ts` | **Delete** | Gọn bỏ (gỡ khỏi `constants/index.ts`); viết thẳng endpoint trong `src/modules/auth/services/api.ts` |
| `src/proxy.ts` | Modify | Tự cấp `guest_id` UUID (nếu chưa có và không phải prefetch) vào cả `request.cookies` & `response.cookies` |
| `src/networking/adapters/server.ts` | Modify | Đọc `guest_id` cookie và đính kèm header `x-guest-id` sang Backend |
| `src/store/system.ts` | Modify | 1 boolean `isAuthDialogOpen`, `openAuthDialog()`, `closeAuthDialog()` (idempotent) |
| `src/networking/adapters/browser.ts` & `index.ts` | Modify | Route-Aware `401`, Deferred Clear cho `"dialog"`, Flood Guard `isRedirectingToLogin` cho `"redirect"` |
| `src/modules/auth/utils.ts` & `index.ts` | **Create** / Modify | Helper `getUserType(user): "anonymous" \| "standard"` (~12 dòng, server-safe) |
| `src/modules/auth/services/api.ts` | Modify | Viết trực tiếp `/auth/login`, `/auth/register`, `/auth/logout`, `/auth/me` (`getMe` với `skipAuthRefresh: true`) |
| `src/modules/auth/services/queries.ts` | Modify | `AUTH_QUERY_KEYS.me()` + `authQueries.me()` (`staleTime: Infinity, gcTime: Infinity`, bắt `401` trả `null`) |
| `src/modules/auth/services/actions.ts` | Modify | `"use server"` + `clearSessionCookiesAction()` gọi `clearTokens()` |
| `src/app/[locale]/(main)/layout.tsx` | Modify | Conditional Server Prefetch `authQueries.me()` + bọc `<HydrateQueryProvider>` |
| `src/modules/auth/hooks/useAuthSession.ts` & `index.ts` | **Create** | `"use client"`: `useCurrentUser()`, `useRequireAuth()`, `useAuthDialog()` (chứa trọn vẹn Ma trận State) |

---

## 5. Testing Decisions

| Seam | Test Files | Nội dung kiểm thử |
|---|---|---|
| **1. `guest_id` Proxy & Server Adapter** | `tests/proxy/guest-id.test.ts`, `tests/networking/adapters/server.test.ts` | Tự sinh `guest_id` khi thiếu, giữ nguyên `guest_id` cũ khi đã có, giữ nguyên `guest_id` khi `?sessionExpired=true` xóa JWT, forward `x-guest-id` ở `serverAdapter`. |
| **2. System Store & Browser Adapter** | `tests/store/system.test.ts`, `tests/networking/adapters/browser.test.ts` | `isAuthDialogOpen` idempotent; `private` + `401` wipe & redirect 1 lần khi bão `401`; `public` + `401` giữ nguyên cache & nháp (Deferred Clear) + mở dialog; `guest` + `401` no-loop. |
| **3. Auth Queries & Cookie Action** | `tests/modules/auth/services/queries.test.ts`, `actions.test.ts` | `staleTime: Infinity, gcTime: Infinity`, 200 $\rightarrow$ `IUser`, 401 $\rightarrow$ `null`, 500 $\rightarrow$ throw; `clearSessionCookiesAction` gọi `clearTokens()`. |
| **4. Hooks & End-to-End Integration** | `tests/modules/auth/utils.test.ts`, `tests/integration/identity-and-session-lifecycle.test.tsx` | Kiểm thử xuyên tầng đủ 5 User Stories (`A -> A`, `A -> B`, `Anonymous -> A`, Đóng Modal cho `Standard` vs `Anonymous`, `useRequireAuth` 0ms). |
