# Ticket 07: Module Auth — Types, Service (`api.ts`), Server Actions & Hooks

- **Trạng thái**: ⏳ Pending
- **Blocked by**: Ticket 04 (✅ Done)
- **Parallel with**: Ticket 05, Ticket 06
- **Blocks**: Ticket 08
- **Effort**: Medium

## 1. Mục tiêu
Xây dựng hoàn chỉnh `src/modules/auth/` (types, service gọi BE, Server Actions `login`/`register`/`logout`, và hooks `useLogin`/`useRegister`/`useLogout`) theo Decision #06.

## 2. Việc cần làm
1. **`src/modules/auth/types/index.ts`**:
   - Định nghĩa `IUser`, `ILoginRequest`, `IRegisterRequest`, `ILogoutRequest`, `IAuthResponse`, `IAuthActionState`.
2. **`src/modules/auth/services/api.ts`**:
   - Định nghĩa `authApi.login`, `authApi.register`, `authApi.logout` sử dụng `httpClient` (`skipAuthRefresh: true`).
3. **`src/modules/auth/actions/`** (`"use server"`):
   - `login.ts` (`loginAction`) & `register.ts` (`registerAction`): chuyển tiếp `X-Forwarded-For` / `User-Agent` từ `headers()` của Next.js, gọi `authApi.login` / `authApi.register`, lưu 2 `HttpOnly` cookie qua `setTokens()`, và chỉ trả `{ user }` về client (tuyệt đối không trả token). Nếu lỗi trả `{ error, fieldErrors }`.
   - `logout.ts` (`logoutAction`): đọc `refreshToken` qua `getTokens()`, gọi `authApi.logout` (bỏ qua lỗi nếu BE mạng chậm), và luôn gọi `clearTokens()` xóa sạch 2 cookie.
4. **`src/modules/auth/hooks/`**:
   - `useLogin.ts`, `useRegister.ts`: bọc `useActionState` + xử lý điều hướng sau khi đăng nhập thành công.
   - `useLogout.ts`: dùng `useTransition` gọi `logoutAction()` rồi gọi `handleSessionExpired("redirect")`.
5. **Unit Tests**:
   - Tạo `tests/modules/auth/actions.test.ts` kiểm chứng `loginAction`, `registerAction`, `logoutAction`.

## 3. Tiêu chí nghiệm thu
- [ ] `loginAction` / `registerAction` lưu đủ 2 cookie `HttpOnly` và không trả `accessToken` / `refreshToken` về client.
- [ ] `logoutAction` luôn gọi `clearTokens()` kể cả khi `authApi.logout` báo lỗi.
- [ ] `tsc --noEmit` = 0 lỗi; unit tests pass.
