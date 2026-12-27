# Wayfinder Map: Kiến Trúc Định Danh `guest_id` + `Standard User` JWT, Hết Hạn Phiên & Vòng Đời State

- **Effort Slug:** `auth-identity-and-session`
- **Workflow:** `epic-flow.md`
- **Trạng thái Map:** ✅ Approved — Đã cập nhật theo hướng tối ưu `guest_id` Cookie + Standard JWT, đang chờ duyệt **Approval Gate 2**
- **Technical Spec:** [`../spec.md`](../spec.md)
- **ADR Chính thức:** [docs/adr/0008-identity-tiers-and-session-lifecycle.md](../../../docs/adr/0008-identity-tiers-and-session-lifecycle.md)

---

## 🗺️ Decision Roadmap (4/4 Resolved)

| ID | Chủ đề quyết định | Trạng thái | Kết quả chốt |
|---|---|---|---|
| **01** | [Định danh Anonymous bằng `guest_id` Cookie 0ms & Standard bằng JWT](./01-decision-identity-and-cookie-contract.md) | ✅ Resolved | `proxy.ts` tự cấp `guest_id` UUID (0ms, 0 dòng rác DB `users`); `serverAdapter` forward `x-guest-id`; chỉ `Standard User` mới có JWT |
| **02** | [Lưu trữ & đồng bộ thông tin `user` qua F5](./02-decision-user-state-and-me-hydration.md) | ✅ Resolved | **Gold Standard:** `GET /auth/me` (Redis) + Server Conditional Prefetch `<HydrateQueryProvider>` (`staleTime: Infinity, gcTime: Infinity`, 0 `localStorage`) + helper `getUserType` |
| **03** | [Quy tắc chọn Redirect `/login` vs Mở Login Modal](./03-decision-redirect-vs-modal-routing.md) | ✅ Resolved | `private` + `401` $\rightarrow$ Redirect; `public` + `401` hoặc `useRequireAuth()` $\rightarrow$ Mở Modal (có `expiredAction` override) |
| **04** | [Quản lý `useSystemStore` & Ma trận State trong Dialog](./04-decision-state-transition-and-dialog-ownership.md) | ✅ Resolved | `useSystemStore` chỉ giữ `isAuthDialogOpen: boolean`; toàn bộ phân nhánh giữ/xóa state đặt gọn trong `useAuthDialog()` dựa vào `getUserType(me)` |

---

## 🎫 Implementation Tickets & Blocking Graph (4 Tickets gọn nhẹ)

| Ticket | File | Blocked by | Mô tả |
|---|---|---|---|
| **01** | [05-ticket-01-identity-types-jwt-and-proxy.md](./05-ticket-01-identity-types-jwt-and-proxy.md) | — | Tự cấp `guest_id` 0ms tại `src/proxy.ts`, forward `x-guest-id` tại `serverAdapter` & gọn bỏ `endpoints.ts` |
| **02** | [06-ticket-02-system-store-and-browser-adapter.md](./06-ticket-02-system-store-and-browser-adapter.md) | 01 | `useSystemStore` (`isAuthDialogOpen: boolean`) + Route-Aware `401` + Deferred Clear + Flood Guard tại `browserAdapter` |
| **03** | [07-ticket-03-auth-me-anonymous-and-server-hydration.md](./07-ticket-03-auth-me-anonymous-and-server-hydration.md) | 01 | Helper `getUserType`, `authApi.getMe`, `authQueries.me` (`staleTime: Infinity`), `clearSessionCookiesAction` & RSC `<HydrateQueryProvider>` |
| **04** | [08-ticket-04-auth-hooks-dialog-and-anonymous-bootstrap.md](./08-ticket-04-auth-hooks-dialog-and-anonymous-bootstrap.md) | 02, 03 | Hooks `useCurrentUser`, `useRequireAuth`, `useAuthDialog` (chứa trọn vẹn Ma trận State) & E2E Integration Tests |
