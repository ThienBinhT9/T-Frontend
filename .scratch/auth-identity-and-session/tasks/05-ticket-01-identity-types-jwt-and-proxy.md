# Ticket 01: `guest_id` Cookie 0ms tại `src/proxy.ts`, Forward Header `x-guest-id` & Gọn Hóa Endpoints

- **Blocked by:** None
- **Blocks:** Ticket 02, Ticket 03, Ticket 04
- **Spec:** [`../spec.md`](../spec.md)
- **User Stories:** US-01

---

## Vertical Slice Scope

1. **Cookie & Networking Constants:**
   - `src/constants/cookies.ts`: thêm `GUEST_ID: "guest_id"` vào `COOKIE_KEYS` và `GUEST: 60 * 60 * 24 * 365` vào `COOKIE_MAX_AGE`.
   - `src/networking/constants.ts`: thêm `GUEST_ID: "x-guest-id"` vào `NETWORK_HEADERS` và `AUTH_REFRESH_ENDPOINT = "/auth/refresh"`.
   - `src/networking/refresh.ts`: dùng `AUTH_REFRESH_ENDPOINT` (bỏ import `@/modules/auth`; giữ `clearTokens()` chỉ xóa 2 JWT cookies, không bao giờ xóa `guest_id`).
   - Xóa `src/modules/auth/constants/endpoints.ts` (gỡ khỏi `constants/index.ts`), viết thẳng endpoint trong `src/modules/auth/services/api.ts`.
2. **Provision `guest_id` tại `src/proxy.ts`:**
   - Nếu request chưa có cookie `guest_id` và không phải `<Link>` prefetch: tự sinh `crypto.randomUUID()`, gắn vào cả `request.cookies` (để RSC ở ngay lượt đầu đọc được luôn) lẫn `response.cookies` (`COOKIE_OPTIONS`, `maxAge: COOKIE_MAX_AGE.GUEST`).
3. **Forward định danh đúng thứ tự ưu tiên tại `src/networking/adapters/server.ts`:**
   - Frontend tuyệt đối không tự gửi `user_id` rời (`user_id` của Standard User đã nằm trong chữ ký JWT `access_token`).
   - Trong `buildHeaders`: nếu có `accessToken` thì đính kèm `Authorization: Bearer <accessToken>`; **chỉ khi không có `accessToken`** (và chưa có `NETWORK_HEADERS.GUEST_ID`) mới đọc `getServerCookie(COOKIE_KEYS.GUEST_ID)` gắn vào header `x-guest-id` sang Backend.
   - *(Ghi chú hợp đồng BE: Middleware trên BE luôn ưu tiên đọc `sub` từ `access_token` trước; chỉ đọc `guest_id` khi không có `access_token`).*
4. **Acceptance Tests:**
   - Tạo `tests/proxy/guest-id.test.ts` (tự sinh khi thiếu, giữ nguyên khi đã có, không xóa `guest_id` khi `?sessionExpired=true`, bỏ qua khi prefetch).
   - Cập nhật `tests/networking/adapters/server.test.ts` (verify có `accessToken` thì gửi `Bearer` và không gửi thừa `x-guest-id`; thiếu `accessToken` thì forward `x-guest-id`).

---

## Definition of Done
- [x] `npx vitest run tests/proxy/ tests/networking/` — 100% PASS
- [x] `npx tsc --noEmit` — 0 errors
- [x] `npm run lint` — 0 errors
