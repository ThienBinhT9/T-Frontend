# Wayfinder Map: Kiến Trúc Auth Session & Token Handling (Trendify)

- **Effort Slug**: `auth-session-architecture`
- **Trạng thái Map**: ✅ Approved (Dual-Mode Backend Architecture) — Đang ở Approval Gate 2 (Review Spec & Tickets)
- **ADR Tham chiếu**: [docs/adr/0004-auth-session-architecture.md](../../../docs/adr/0004-auth-session-architecture.md)
- **Technical Spec**: [spec.md](../spec.md)

## Destination

Web Trendify (Next.js 16) nhận token từ BE (`login` / `register` / `refresh`), lưu vào `HttpOnly` Cookie, gọi API mượt ở cả Server Component lẫn Client Component mà **không cần viết Route Handler BFF (`route.ts`)**.
Backend hỗ trợ **Dual-Mode Auth Guard** (chấp nhận cả `Authorization: Bearer` cho Server Component / Mobile App và `Cookie: access_token` cho Client Component qua `next.config.ts` `rewrites()`).
Toàn bộ luồng làm mới token và dọn dẹp cookie khi hết phiên được xử lý tập trung tại `src/proxy.ts` + `src/networking/refresh.ts`. Quy mô ~300k–500k users; access token 3 giờ (cookie 2h55m), refresh token 30 ngày.

---

## 🗺️ Decision Tickets (Phase 1 — Approved)

| ID | Decision | Trạng thái | Kết quả |
| :--- | :--- | :--- | :--- |
| **01** | [Nguồn cấp, nơi lưu token & Dual-Mode BE](./01-decision-token-issuance-and-storage.md) | ✅ Resolved | BE trả token trong body; Next server lưu vào `HttpOnly` Cookie; BE Auth Guard đọc cả `Bearer` và `Cookie: access_token` |
| **02** | [Mô hình `httpClient`](./02-decision-http-client-model.md) | ✅ Resolved | 1 `httpClient` công khai, lõi chung (`http.ts`) + 2 adapter (`server.ts`, `browser.ts`) |
| **03** | [Đường đi request & Same-Origin Rewrite](./03-decision-request-topology.md) | ✅ Resolved | Option A: `next.config.ts` `rewrites()` (`/api/v1/:path*` → `${API_URL}/:path*`) tự gửi `Cookie`; RSC gọi thẳng BE kèm `Bearer`; bỏ hoàn toàn `route.ts` |
| **04** | [Chiến lược refresh](./04-decision-refresh-strategy.md) | ✅ Resolved | Option A: 1 cổng refresh duy nhất tại `proxy.ts` (cho cả Page và Conditional Matcher `/api/v1/*` khi `missing: access_token` + `has: refresh_token`); skip `<Link>` prefetch; single-flight `refreshSession()` + BE ân hạn 30s + structured audit log |
| **05** | [Xử lý hết phiên & chống lặp redirect](./05-decision-session-expiry.md) | ✅ Resolved | Option A: `serverAdapter` & `browserAdapter` redirect về `/login?sessionExpired=1`; `proxy.ts` đón cờ `sessionExpired=1` xóa sạch 2 cookie và mở trang `/login` (chống `ERR_TOO_MANY_REDIRECTS`) |
| **06** | [Login / Register / Logout & effects](./06-decision-auth-actions-and-effects.md) | ✅ Resolved | Server Actions trong `modules/auth/actions/` + hooks trong `modules/auth/hooks/` |
| **07** | [Hợp đồng đa thiết bị & Dual-Mode với BE](./07-questionnaire-backend.md) | ✅ Resolved | Envelope `{ data, meta }` / `{ error }`; Dual-Mode Guard (`Bearer` + `Cookie`); JWT chứa `sid` + Redis revocation O(1); ân hạn xoay vòng 30s; upload qua Presigned URL; region Singapore |
| **08** | [Chuyển đổi & cấu trúc file](./08-decision-migration-and-file-structure.md) | ✅ Resolved | Tạm gỡ React Query; hoàn thiện `src/networking/`, `next.config.ts` `rewrites()`, `src/proxy.ts`, và `src/modules/auth/` |

---

## 🎫 Implementation Tickets & Blocking Graph (Phase 3)

| Ticket | Trạng thái | Blocked by | Mô tả |
| :--- | :---: | :--- | :--- |
| [01 — Prototype chọn adapter](./09-ticket-01-prototype-adapter-selection.md) | ✅ Done | — | Đã kiểm chứng chọn adapter Server / Browser an toàn với client bundle |
| [02 — Gỡ React Query & cấu hình nền](./10-ticket-02-remove-react-query-and-config.md) | ✅ Done | — | Đã gỡ React Query, cập nhật `COOKIE_MAX_AGE` (2h55m / 30d) và `API_URL` |
| [03 — Nền tảng networking & `refresh.ts`](./11-ticket-03-networking-foundation-and-credentials.md) | ✅ Done | 02 | Đã hoàn thành `constants.ts`, `types.ts`, `response.ts`, `refresh.ts`, `AUTH_ENDPOINTS` |
| [04 — `httpClient` lõi + 2 adapter](./12-ticket-04-http-client-core-and-adapters.md) | ✅ Done | 01, 03 | Đã hoàn thành `http.ts`, `adapters/server.ts`, `adapters/browser.ts` (pass 91/91 tests) |
| [05 — `next.config.ts` `rewrites()`, Audit Log & `sessionExpired=1`](./13-ticket-05-api-route-handler.md) | ⏳ Pending | 03, 04 | Thêm `rewrites()` `/api/v1/:path*`, structured log trong `refresh.ts`, cờ `sessionExpired=1` trong adapters |
| [06 — Nâng cấp `src/proxy.ts`](./14-ticket-06-proxy-refresh.md) | ⏳ Pending | 05 | Refresh cho Page & Conditional Matcher `/api/v1/*`, skip prefetch, xóa cookie khi `sessionExpired=1` |
| [07 — Module Auth (`types`, `api`, `actions`, `hooks`)](./15-ticket-07-auth-module.md) | ⏳ Pending | 04 | Xây dựng `authApi`, `loginAction`, `registerAction`, `logoutAction` và hooks |
| [08 — Integration Test, Tài liệu & Bàn giao](./16-ticket-08-integration-docs-handoff.md) | ⏳ Pending | 05, 06, 07 | Test tích hợp đầu-cuối, đồng bộ docs, tạo `verification-checklist.md` |
