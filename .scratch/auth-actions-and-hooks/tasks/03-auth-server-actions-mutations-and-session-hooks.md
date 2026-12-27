# Ticket 03: Server Actions (`login`/`register`/`logout`), `services/mutations.ts` & Chuẩn Hóa `hooks/session.ts`

- **Blocked by:** Ticket 01, Ticket 02
- **Blocks:** None
- **Spec:** [`../spec.md`](../spec.md)
- **User Stories:** US-01, US-02, US-03, US-04

---

## Vertical Slice Scope

1. **Server Actions (`src/modules/auth/services/actions.ts` — `"use server"`):**
   - `loginAction(payload: ILoginRequest)`: validate qua `loginSchema`, gọi `authApi.login`, lưu 2 `HttpOnly` cookies qua `setTokens()`, cắt bỏ token chỉ trả `IApiSuccess<IUser>` qua `runServerAction`.
   - `registerAction(payload: IRegisterRequest)`: validate qua `registerSchema`, gọi `authApi.register`, lưu 2 `HttpOnly` cookies qua `setTokens()`, cắt bỏ token chỉ trả `IApiSuccess<IUser>` qua `runServerAction`.
   - `logoutAction()`: đọc `refreshToken` qua `getTokens()`; nếu có thì gọi `authApi.logout({ refreshToken })` (bỏ qua lỗi nếu phiên trên BE đã hết hạn sẵn), luôn gọi `clearTokens()` xóa 2 JWT cookies (giữ nguyên `guest_id`), trả `IApiSuccess<null>` qua `runServerAction`.
   - Giữ nguyên `clearSessionCookiesAction()`.
2. **Mutation Factory (`src/modules/auth/services/mutations.ts`):**
   - Khai báo `AUTH_MUTATION_KEYS` (`login`, `register`, `logout`) và `authMutations` (`login()`, `register()`, `logout()`) dùng `mutationOptions()` kết hợp `unwrapServerAction`.
3. **Session & Auth Lifecycle Hooks (`src/modules/auth/hooks/session.ts` & `hooks/index.ts`):**
   - Đổi tên `useAuthSession.ts` sang `session.ts` (vì cả 3 hooks liên kết chặt chẽ qua `useCurrentUser` và biến đóng kín `pendingAuthAction`).
   - Cập nhật `handleLoginSuccess(response: IApiSuccess<IUser>)` nhận thẳng `IApiSuccess<IUser>` (vì `loginAction`/`registerAction` đã cắt token ở Server) và hỗ trợ trọn gói cho cả 2 chế độ:
     - Nếu `isAuthDialogOpen === true`: chạy luồng Dialog (kiểm tra đổi tài khoản `A -> B`, đóng Modal, cập nhật `me`, `invalidateQueries`, `router.refresh()`, thực thi `pendingAuthAction`).
     - Nếu `isAuthDialogOpen === false` (trang `/login`, `/register`): cập nhật `me`, đọc `?callbackUrl` qua `resolveSafeCallbackUrl` rồi `router.replace(targetUrl)` + `router.refresh()`.
   - Bổ sung `handleLogoutSuccess()` (xóa sạch React Query + Zustand stores; nếu đang ở route `private` thì `router.replace("/login")` + `router.refresh()`, nếu ở route `public` thì giữ nguyên trang + `router.refresh()`).
4. **Acceptance & Integration Tests:**
   - Mở rộng `tests/modules/auth/services/actions.test.ts`: verify `loginAction`, `registerAction` (validate lỗi Zod trên Server, đóng JWT cookies, 0 lộ token ra output), `logoutAction` (luôn xóa JWT cookies giữ nguyên `guest_id` kể cả khi BE trả lỗi mạng).
   - Cập nhật & mở rộng `tests/modules/auth/hooks/session.test.tsx` + `tests/integration/identity-and-session-lifecycle.test.tsx`: verify trọn luồng `authMutations` + `handleLoginSuccess` (cả Modal lẫn Page `?callbackUrl`) + `handleLogoutSuccess` (trên trang `public` vs `private`).

---

## Definition of Done
- [x] `npx vitest run tests/modules/auth/ tests/integration/identity-and-session-lifecycle.test.tsx` — 100% PASS
- [x] `npx vitest run` — toàn bộ test suite PASS (0 regressions)
- [x] `npx tsc --noEmit` — 0 errors
- [x] `npm run lint` — 0 errors
