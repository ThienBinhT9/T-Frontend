# Technical Spec: Chuẩn Hóa Cấu Trúc Module `@auth`, Zod Schemas, Server Actions (`login`/`register`/`logout`) & `mutationOptions`

- **Effort Slug:** `auth-actions-and-hooks`
- **Workflow:** `feature-medium-flow.md` (Phase 2 — `/to-spec`)
- **Decisions Reference:** [ADR 0004](../../docs/adr/0004-auth-session-architecture.md), [ADR 0005](../../docs/adr/0005-react-query-architecture.md), [ADR 0008](../../docs/adr/0008-identity-tiers-and-session-lifecycle.md)

---

## 1. Problem Statement

Hiện tại module `@auth` mới hoàn thiện luồng đọc phiên (`GET /auth/me` + `guest_id` + `useAuthDialog`), còn thiếu nền tảng thực thi cho 3 hành động cốt lõi **`login`, `register`, `logout`** để sẵn sàng ghép UI. Đồng thời:
1. Next.js Production tự động xóa sạch `status`, `code`, `fieldErrors` và thay thế `message` nếu một hàm `"use server"` trực tiếp `throw AppApiError`.
2. Một số file trong `src/modules/auth/` đang lệch tên hoặc sai trách nhiệm (`constants/auth.ts` trùng tên module, `constants/storage.ts` là tàn dư `localStorage` cũ, `utils.ts` nằm lẻ ngoài root, `hooks/useAuthSession.ts` đặt tên như 1 hook nhưng chứa 3 hooks), và cần một chuẩn cấu trúc thống nhất để nhân bản sang 5 module còn lại (`feed`, `marketplace`, `profile`, `settings`, `insights`).

---

## 2. Solution

1. **Cầu nối Server Action không mất lỗi tại `src/networking/response.ts`:**
   - Bổ sung `runServerAction` (trên Server bắt lỗi trả plain object `{ ...appError, message: appError.message }` kiểu `IApiError`, thành công trả `IApiSuccess<TData>`) và `unwrapServerAction` (dưới Client kiểm tra `"code" in result` để khôi phục `throw new AppApiError(result)`), giữ nguyên 100% cấu trúc response chuẩn của dự án mà không đẻ thêm wrapper lạ.
2. **Tương thích `mutationOptions()` cho `useAppMutation` & Chuẩn hóa Module Blueprint:**
   - Cập nhật Type của `src/hooks/useAppMutation.ts` tương thích 100% với `mutationOptions()` của `@tanstack/react-query` v5.104 (đồng bộ với `useAppQuery.ts`).
   - Dọn sạch cấu trúc `src/modules/auth/`:
     - `constants/validation.ts` (đổi từ `constants/auth.ts`), xóa `constants/storage.ts` thừa.
     - `utils/index.ts` (`getUserType` + `resolveSafeCallbackUrl` chống Open Redirect).
     - `services/schema.ts` (Zod v4 `loginSchema`, `registerSchema` tận dụng `AUTH_LIMITS`, `PROFILE_LIMITS`, `RESERVED_USERNAMES` + khóa i18n song ngữ `auth.{vi,en}.json`).
     - `services/actions.ts` (`"use server"`: `loginAction`, `registerAction`, `logoutAction`, `clearSessionCookiesAction` — validate Zod ngay trên Server, đóng/xóa `HttpOnly` Cookie, **cắt bỏ `accessToken`/`refreshToken`** chỉ trả `IApiSuccess<IUser>` về trình duyệt).
     - `services/mutations.ts` (`AUTH_MUTATION_KEYS` + `authMutations.login()`, `register()`, `logout()` dùng `mutationOptions()`).
     - `hooks/session.ts` (gom 3 hooks liên kết chặt với nhau qua `pendingAuthAction`: `useCurrentUser`, `useRequireAuth`, `useAuthDialog` + hỗ trợ tự động xử lý cả Modal lẫn Page `callbackUrl` và Logout thông minh theo route).

---

## 3. User Stories

- **US-01 (Login / Register an toàn không lộ Token & giữ nguyên lỗi trên Production):** Khi người dùng gửi form Đăng nhập hoặc Đăng ký, dữ liệu được kiểm tra qua Zod schema ở cả Client và Server; nếu sai mật khẩu hoặc trùng username, UI nhận nguyên vẹn `message` tiếng Việt và `fieldErrors` từng ô input (kể cả bản build Production); nếu thành công, Server đóng 2 `HttpOnly` Cookie và chỉ trả `IUser` (0 lộ JWT ra Browser JS).
- **US-02 (Tự động điều hướng thông minh cho cả Page `/login` và `<AuthDialog />`):** Khi `<LoginForm />` hoặc `<RegisterForm />` thành công, nếu đang mở `<AuthDialog />` thì tự đóng Modal, cập nhật `me` (hoặc xóa sạch dữ liệu nếu đổi tài khoản `A -> B`) và chạy tiếp `pendingAuthAction`; nếu đang ở trang `/login` hoặc `/register` thì tự kiểm tra an toàn `?callbackUrl` (chặn Open Redirect `//evil.com`) rồi chuyển trang mượt mà.
- **US-03 (Logout chuẩn UX Social + Marketplace):** Khi bấm nút Đăng xuất, Server thu hồi `refreshToken` trên Backend và xóa sạch 2 JWT cookies (giữ nguyên `guest_id` 365 ngày), Client dọn sạch React Query + Zustand stores; nếu đang xem trang `public` (`/`) thì ở lại trang như khách vãng lai, nếu đang ở trang `private` (`/following`, `/settings`) thì tự đưa về `/login`.
- **US-04 (Chuẩn hóa Module Blueprint để làm UI chỉ việc gọi 1 dòng):** Cấu trúc `@auth` sạch gọn, đúng tên, đúng trách nhiệm làm khuôn mẫu chuẩn cho toàn bộ các module tiếp theo của dự án.

---

## 4. Implementation Decisions

### 4.1. Danh sách file thay đổi / tạo mới

| File | Hành động | Trách nhiệm |
|---|---|---|
| `src/networking/response.ts` & `index.ts` | Modify | Thêm `runServerAction` & `unwrapServerAction` dùng chuẩn `IApiSuccess<TData> \| IApiError`. |
| `src/hooks/useAppMutation.ts` | Modify | Mở rộng `TAppMutation` kế thừa `UseMutationOptions` để tương thích 100% với `mutationOptions()`. |
| `src/modules/auth/constants/auth.ts` & `storage.ts` | Delete | Đổi `auth.ts` sang `constants/validation.ts`, xóa `storage.ts` cũ không dùng. |
| `src/modules/auth/constants/validation.ts` & `index.ts` | Create / Modify | Chứa `AUTH_LIMITS` (`MIN_PASSWORD_LENGTH`, `VERIFY_CODE_LENGTH`). |
| `src/modules/auth/utils.ts` $\rightarrow$ `utils/index.ts` | Move / Modify | Chứa `getUserType(user)` và `resolveSafeCallbackUrl(rawCallbackUrl)` chống Open Redirect. |
| `src/modules/auth/locales/auth.vi.json` & `auth.en.json` | Modify | Khóa thông báo lỗi validation song ngữ VI / EN cho Login & Register. |
| `src/modules/auth/services/schema.ts` | Create | Zod v4 `loginSchema`, `registerSchema` (áp dụng `AUTH_LIMITS`, `PROFILE_LIMITS`, `RESERVED_USERNAMES`) + inferred types `LoginInput`, `RegisterInput`. |
| `src/modules/auth/services/actions.ts` | Modify | `"use server"`: `loginAction`, `registerAction`, `logoutAction`, `clearSessionCookiesAction`. |
| `src/modules/auth/services/mutations.ts` | Create | `AUTH_MUTATION_KEYS` & `authMutations` (`login`, `register`, `logout`) dùng `mutationOptions()`. |
| `src/modules/auth/hooks/useAuthSession.ts` $\rightarrow$ `hooks/session.ts` | Rename / Modify | `useCurrentUser`, `useRequireAuth`, `useAuthDialog` + xử lý trọn gói sau Login/Register (Page vs Dialog) & Logout (`useAuthActions` / handlers). |

### 4.2. Cross-Module & Security Contracts
- `@auth` chỉ tái sử dụng hằng số công khai `PROFILE_LIMITS` và `RESERVED_USERNAMES` qua cổng `@/modules/profile` (`src/modules/profile/index.ts` — tuân thủ 100% ESLint boundary).
- Server Actions `loginAction` và `registerAction` validate đầu vào bằng `loginSchema.safeParse` / `registerSchema.safeParse` trước khi gọi `authApi`, chuyển lỗi Zod thành `AppApiError` (`VALIDATION_ERROR` + `fieldErrors`) trả qua `runServerAction`.
- `resolveSafeCallbackUrl(url)`: chỉ chấp nhận chuỗi bắt đầu bằng `/` đơn (`/^\/(?!\/)/`), không chứa ký tự điều khiển, và không trỏ ngược về các route `guest` (`/login`, `/register`) tránh vòng lặp.

---

## 5. Testing Decisions

| Seam | Test Files | Nội dung kiểm thử |
|---|---|---|
| **1. Networking Action Bridge & `useAppMutation`** | `tests/networking/response.test.ts`, `tests/hooks/use-app-query.test.tsx` | `runServerAction` trả plain object giữ nguyên `message` + `fieldErrors`; `unwrapServerAction` throw lại `AppApiError`; `useAppMutation` chạy mượt với `mutationOptions()`. |
| **2. Auth Utils & Zod Schemas** | `tests/modules/auth/utils/index.test.ts`, `tests/modules/auth/services/schema.test.ts` | `getUserType`, `resolveSafeCallbackUrl` (chặn `https://evil.com`, `//evil.com`, `javascript:alert(1)`, `/login`); `loginSchema` & `registerSchema` (email, độ dài mật khẩu, ký tự username, chặn `RESERVED_USERNAMES`). |
| **3. Server Actions, `authMutations` & Session Hooks** | `tests/modules/auth/services/actions.test.ts`, `tests/modules/auth/hooks/session.test.tsx` | `loginAction`/`registerAction` đóng 2 JWT cookies & cắt bỏ token khỏi kết quả trả về; `logoutAction` thu hồi token trên BE (kể cả khi BE lỗi mạng vẫn xóa sạch JWT cookies và giữ nguyên `guest_id`); điều hướng tự động cho cả Page (`callbackUrl`) & Dialog + Logout trên route `public` vs `private`. |
