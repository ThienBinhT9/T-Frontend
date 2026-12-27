# Ticket 02: Boolean `useSystemStore` (`isAuthDialogOpen`) & Route-Aware Browser Adapter

- **Blocked by:** Ticket 01
- **Parallel with:** Ticket 03
- **Blocks:** Ticket 04
- **Spec:** [`../spec.md`](../spec.md)
- **User Stories:** US-03, US-04, US-05

---

## Vertical Slice Scope

1. **Shared Key & System Store (`src/constants/query-client.ts`, `src/store/system.ts`):**
   - Thêm `SESSION_USER_QUERY_KEY = ["auth", "me"] as const` vào `src/constants/query-client.ts`.
   - Cập nhật `src/store/system.ts`: `isAuthDialogOpen: boolean`, `openAuthDialog()`, `closeAuthDialog()` (idempotent); đồng bộ ví dụ selector trong `eslint.config.mjs` & `.agents/rules/state-management.md`.
2. **Route-Aware Browser Adapter (`src/networking/adapters/browser.ts` & `index.ts`):**
   - Dùng `compileRouteMatchers(getAllRoutes())` xác định `access` của route hiện tại (vẫn hỗ trợ override `expiredAction`):
     - `guest` (`/login`, `/register`): `clearClientSessionState()`, không mở modal, không redirect lặp.
     - `public`: **Deferred Clear** (không xóa cache hay nháp Zustand) + gọi `useSystemStore.getState().openAuthDialog()`.
     - `private` / unknown route (fail-closed): khóa chống bão `isRedirectingToLogin` + `clearClientSessionState()` + redirect `/${locale}/login?callbackUrl=...&sessionExpired=true`.
   - Export `resetSessionExpirationGuard()` phục vụ unit tests.
3. **Acceptance Tests:**
   - Cập nhật `tests/store/system.test.ts` (`isAuthDialogOpen`, idempotency, `resetAllSessionStores`).
   - Cập nhật `tests/networking/adapters/browser.test.ts` & `tests/integration/react-query-hydration.test.tsx` (verify `private`, `public` Deferred Clear, `guest`, override `expiredAction`, bão 3 lỗi `401` đồng thời).

---

## Definition of Done
- [x] `npx vitest run tests/store/system.test.ts tests/networking/adapters/browser.test.ts tests/integration/react-query-hydration.test.tsx` — 100% PASS
- [x] `npx tsc --noEmit` — 0 errors
- [x] `npm run lint` — 0 errors
