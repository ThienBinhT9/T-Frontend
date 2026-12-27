# Ticket 03: Chuẩn Hóa Query Key Factory, `authQueries` & Hook `useCurrentUser` (`src/modules/auth/`)

- **Trạng thái**: ⏳ Pending
- **Blocked by**: Ticket 01
- **Parallel with**: Ticket 02
- **Blocks**: Ticket 04
- **Effort**: Small-Medium

## 1. Mục tiêu
Thiết lập khuôn mẫu chuẩn về Query Key Factory (`AUTH_QUERY_KEYS`), `queryOptions()` (`authQueries`), và Client Hook (`useCurrentUser`) trong `src/modules/auth/` theo Decision #04.

## 2. Việc cần làm
1. **Cập nhật `src/modules/auth/constants/endpoints.ts`**:
   - Thêm `ME: "/auth/me"` vào `AUTH_ENDPOINTS`.
2. **Cập nhật `src/modules/auth/services/api.ts`**:
   - Thêm `getMe: () => httpClient.get<IUser>(AUTH_ENDPOINTS.ME)`.
3. **Tạo `src/modules/auth/services/queries.ts`**:
   - Định nghĩa `AUTH_QUERY_KEYS = { all: ["auth"] as const, me: () => [...AUTH_QUERY_KEYS.all, "me"] as const }`.
   - Định nghĩa `authQueries = { me: () => queryOptions({ queryKey: AUTH_QUERY_KEYS.me(), queryFn: async () => (await authApi.getMe()).data }) }`.
4. **Tạo `src/modules/auth/hooks/useCurrentUser.ts` (`"use client"`)**:
   - Định nghĩa `useCurrentUser(options?: { enabled?: boolean })` gọi `useQuery({ ...authQueries.me(), ...options })`.
5. **Cập nhật `src/modules/auth/index.ts`**:
   - Export `AUTH_QUERY_KEYS`, `authQueries` từ `./services/queries`.
6. **Unit Tests**:
   - Tạo `tests/modules/auth/queries.test.ts` kiểm chứng `AUTH_QUERY_KEYS`, `authQueries.me()`, và kiểu lỗi `AppApiError`.

## 3. Tiêu chí nghiệm thu
- [ ] `authQueries.me()` dùng được cho cả `queryClient.prefetchQuery`, `useQuery`, và `queryClient.getQueryData(authQueries.me().queryKey)` với kiểu trả về `IUser`.
- [ ] `tsc --noEmit` = 0 lỗi; unit tests pass.
