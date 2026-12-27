# Ticket 03: Nền Tảng Networking — Types, Constants, Response, Credentials

- **Blocked by**: Ticket 02
- **Parallel with**: Ticket 01
- **Blocks**: Ticket 04, 05, 06
- **Effort**: Medium

## 1. Mục tiêu
Chuẩn bị toàn bộ khối dùng chung cho auth: mã lỗi, envelope response mới, endpoint auth, và `credentials.ts` (đọc / lưu / xóa cookie + refresh).

## 2. Việc cần làm
1. `src/modules/auth/constants/endpoints.ts`: `AUTH_ENDPOINTS { LOGIN, REGISTER, LOGOUT, REFRESH }`; export qua `constants/index.ts`.
2. `src/networking/constants.ts`: thêm mã lỗi `TOKEN_EXPIRED`, `TOKEN_INVALID`, `SESSION_REVOKED`, `REFRESH_TOKEN_INVALID`; header `AUTHORIZATION`, `X_FORWARDED_FOR`, `USER_AGENT`; `REFRESH_TIMEOUT_MS = 3_000`.
3. `src/networking/types.ts`: `IAuthTokens`, `IHttpAdapter`, kết quả refresh (`ok` / `expired` / `unavailable`).
4. `src/networking/response.ts`: đọc envelope `{ data, meta }` / `{ error: { code, message, fieldErrors, requestId } }`; nhận diện 4 mã lỗi auth.
5. `src/networking/credentials.ts` (chỉ server, theo spec 4.5):
   - `getAuthTokens`, `saveAuthTokens`, `clearAuthTokens` (dùng `COOKIE_KEYS`, `COOKIE_OPTIONS`, `COOKIE_MAX_AGE`; `maxAge` access = `expiresIn - 300` nếu có).
   - `refreshAuthTokens(refreshToken, forwardHeaders)`: gọi `API_URL + AUTH_ENDPOINTS.REFRESH`, timeout 3 giây, gộp refresh trùng bằng `Map`, trả 3 kết quả.
   - Chỉ import `@auth/constants/endpoints` từ module auth.
6. Tests: cập nhật `tests/networking/response.test.ts`; tạo `tests/networking/credentials.test.ts`.

## 3. Tiêu chí nghiệm thu
- [ ] Refresh: BE 200 → `ok`; BE 401 `REFRESH_TOKEN_INVALID` → `expired`; timeout / 5xx / lỗi mạng → `unavailable`.
- [ ] 5 lời gọi refresh đồng thời với cùng token → BE chỉ nhận 1 request.
- [ ] Mỗi file ≤ 150 dòng; `tsc --noEmit` = 0 lỗi; test pass.
