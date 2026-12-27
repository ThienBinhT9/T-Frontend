# Ticket 05: Same-Origin `rewrites()`, Audit Log cho `refreshSession()` & Cờ `sessionExpired=1`

- **Trạng thái**: ⏳ Pending (Sẵn sàng implement)
- **Blocked by**: Ticket 03 (✅ Done), Ticket 04 (✅ Done)
- **Parallel with**: Ticket 07
- **Blocks**: Ticket 06, Ticket 08
- **Effort**: Small

## 1. Mục tiêu
Hoàn thiện cấu hình chuyển tiếp Same-Origin `/api/v1/*` trong `next.config.ts` (thay thế hoàn toàn cho `route.ts`), bổ sung structured audit log cho `refreshSession()`, và đính cờ `sessionExpired=1` khi `serverAdapter` / `browserAdapter` điều hướng về `/login` do lỗi `401`.

## 2. Việc cần làm
1. **`next.config.ts`**:
   - Khai báo `async rewrites()` chuyển tiếp `/api/v1/:path*` → `${appConfig.serverApiUrl}/:path*`.
2. **`src/constants/query-params.ts`**:
   - Thêm hằng số `SESSION_EXPIRED: "sessionExpired"`.
3. **`src/networking/adapters/server.ts` & `src/networking/adapters/browser.ts`**:
   - Khi redirect về `ROUTER_REDIRECTS.unauthenticated` (`/login`) do lỗi `401`, đính kèm query `[QUERY_PARAMS_KEYS.SESSION_EXPIRED]: "1"` để `proxy.ts` nhận diện và xóa sạch `HttpOnly` cookie.
4. **`src/networking/refresh.ts`**:
   - Trong `refreshSession()`, bổ sung ghi log cấu trúc (`tokenHint` đã che chỉ giữ 4 ký tự cuối, `durationMs`, và kết quả `success` / `unauthorized` / `transient_error`) để điều tra khi có báo cáo logout bất thường.
5. **Unit Tests**:
   - Cập nhật `tests/networking/adapters/server.test.ts`, `tests/networking/adapters/browser.test.ts`, và `tests/networking/refresh.test.ts`.

## 3. Tiêu chí nghiệm thu
- [ ] Không tạo file `src/app/api/v1/[...path]/route.ts`; `next.config.ts` có `rewrites()` đúng sang `appConfig.serverApiUrl`.
- [ ] `serverAdapter` và `browserAdapter` đều đính kèm `sessionExpired=1` khi điều hướng về `/login` do `401`.
- [ ] `refreshSession()` ghi log kết quả có che token (không lộ raw token trong log).
- [ ] `tsc --noEmit` = 0 lỗi; toàn bộ unit tests pass.
