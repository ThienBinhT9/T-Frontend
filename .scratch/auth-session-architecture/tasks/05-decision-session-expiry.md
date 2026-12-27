# Decision 05: Xử Lý Hết Phiên & Chống Vòng Lặp Redirect (`ERR_TOO_MANY_REDIRECTS`)

- **Trạng thái**: ✅ Resolved (Cập nhật 2026-10-31 — Option A)
- **Ngày chốt**: 2026-10-31
- **Người chốt**: User

## 1. Định nghĩa
Hết phiên = không còn refresh token hoặc BE xác nhận token/session không hợp lệ (`TOKEN_INVALID`, `SESSION_REVOKED`, `REFRESH_TOKEN_INVALID`).

## 2. Quyết định (Option A — Cờ `sessionExpired=1` + `proxy.ts` dọn sạch Cookie)

| Nơi phát hiện `401` | Hành động xóa Cookie & Điều hướng |
|---|---|
| **`src/proxy.ts`** (khi refresh thất bại do `401`) | Gọi `clearTokens(response.cookies)` xóa 2 cookie ngay lập tức. Nếu là trang Private → redirect `/${locale}/login?callbackUrl=...`. Nếu là `/api/v1/*` → trả `401` JSON kèm `Set-Cookie` xóa 2 cookie. |
| **Server Action** (`"use server"`) gặp `401` qua `serverAdapter` | `await clearTokens()` trong `serverAdapter.onUnauthorized` xóa 2 cookie ngay lập tức → redirect `/${locale}/login?sessionExpired=1`. |
| **Server Component (`page.tsx`)** gặp `401` qua `serverAdapter` | Không xóa được cookie trong lúc stream HTML (`clearTokens()` rơi vào `catch`) → redirect `/${locale}/login?sessionExpired=1`. Ngay khi trình duyệt tải `/login?sessionExpired=1`, **`proxy.ts` bắt cờ `sessionExpired=1`, gọi `clearTokens(response.cookies)` xóa sạch 2 cookie và mở trang `/login`** (triệt tiêu hoàn toàn vòng lặp redirect). |
| **Client Component** gặp `401` qua `browserAdapter` | Gọi `handleSessionExpired()`: xóa client state/cache (`clearClientSessionState()`), sau đó chuyển hướng `/${locale}/login?sessionExpired=1&callbackUrl=...` (hoặc mở dialog). Khi vào `/login?sessionExpired=1`, **`proxy.ts` xóa sạch 2 `HttpOnly` cookie**. |
| **Logout chủ động** (`useLogout` + `logoutAction`) | `logoutAction` gọi BE hủy session + `await clearTokens()` xóa 2 cookie; phía client gọi `clearClientSessionState()` và điều hướng. |
