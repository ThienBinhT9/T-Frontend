# Ticket 03: `authQueries.me` (`staleTime: Infinity`), `clearSessionCookiesAction` & RSC Hydration

- **Blocked by:** Ticket 01
- **Parallel with:** Ticket 02
- **Blocks:** Ticket 04
- **Spec:** [`../spec.md`](../spec.md)
- **User Stories:** US-02, US-04

---

## Vertical Slice Scope

1. **Auth Helper, API & Queries (`src/modules/auth/`):**
   - Tạo `src/modules/auth/utils.ts` (~12 dòng): `getUserType(user)` trả `"anonymous" | "standard"`, export qua `src/modules/auth/index.ts`.
   - `src/modules/auth/services/api.ts`: thêm `getMe: (options?: { signal?: AbortSignal }) => httpClient.get<IUser>("/auth/me", { ...options, skipAuthRefresh: true })`.
   - `src/modules/auth/services/queries.ts`: giữ `AUTH_QUERY_KEYS = { all: ["auth"], me: () => SESSION_USER_QUERY_KEY }`, hoàn thiện `authQueries.me()` với **`staleTime: Infinity, gcTime: Infinity`**, bắt `isUnauthorizedError` trả `null`.
2. **Server Action dọn Ghost Cookie (`src/modules/auth/services/actions.ts`):**
   - `"use server"` + `clearSessionCookiesAction()` gọi `clearTokens()`.
3. **Gold Standard Conditional Prefetch (`src/app/[locale]/(main)/layout.tsx`):**
   - Kiểm tra `const { accessToken } = await getTokens();`:
     - Không có `accessToken`: `getQueryClient().setQueryData(SESSION_USER_QUERY_KEY, null)` (**0 gọi API**).
     - Có `accessToken`: `await getQueryClient().prefetchQuery(authQueries.me())`.
   - Bọc `<AppLayout>` trong `<HydrateQueryProvider>`.
4. **Acceptance Tests:**
   - Tạo `tests/modules/auth/utils.test.ts`, `tests/modules/auth/services/queries.test.ts`, `tests/modules/auth/services/actions.test.ts`.

---

## Definition of Done
- [x] `npx vitest run tests/modules/auth/` — 100% PASS
- [x] `npx tsc --noEmit` — 0 errors
- [x] `npm run lint` — 0 errors
