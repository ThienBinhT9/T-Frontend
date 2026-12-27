# Ticket 04: `httpClient` Lõi Chung + 2 Adapter

- **Blocked by**: Ticket 01, Ticket 03
- **Parallel with**: Ticket 06
- **Blocks**: Ticket 05, Ticket 07
- **Effort**: Medium

## 1. Mục tiêu
Tách `http.ts` thành lõi chung và 2 adapter theo cách đã chọn ở Ticket 01. Bỏ toàn bộ `if (isServer)` rải rác và `session.ts`.

## 2. Việc cần làm
1. `src/networking/http.ts`: chỉ giữ lõi (URL, query, body, timeout, retry GET, normalize) + chọn adapter. Không còn logic cookie / refresh.
2. `src/networking/adapters/server.ts`: base `API_URL`; gắn `Authorization: Bearer` từ `getAuthTokens()`; chuyển tiếp `Accept-Language`; `401` → `redirect` tới login kèm `callbackUrl`.
3. `src/networking/adapters/browser.ts`: base `/api/v1`; `Accept-Language` từ `<html lang>`; `401` → `handleAuthExpired(options.expiredAction ?? "redirect")`. Export `handleAuthExpired` (TODO xóa cache, TODO reset store, redirect / TODO dialog).
4. Xóa `src/networking/session.ts`; cập nhật `src/networking/index.ts` (export `httpClient`, `handleAuthExpired`, error helpers, types).
5. Tests: cập nhật `tests/networking/http.test.ts`; tạo `tests/networking/adapters/server.test.ts`, `tests/networking/adapters/browser.test.ts`.

## 3. Tiêu chí nghiệm thu
- [ ] Bearer chỉ được gắn ở server adapter; browser không bao giờ gửi `Authorization`.
- [ ] `next build` thành công; bundle browser không chứa `next/headers`.
- [ ] Mỗi file ≤ 150 dòng; `tsc --noEmit` = 0 lỗi; test pass.
