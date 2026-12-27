# Networking, Server Actions & TanStack React Query v5

Quy chuẩn giao tiếp mạng qua `httpClient`, khai báo `"use server"` Actions, quản lý Server State và chuẩn hóa lỗi `AppApiError` cho dự án Trendify.
Tham chiếu: `docs/adr/0003-http-client-architecture.md`, `docs/adr/0005-react-query-architecture.md`, `eslint.config.mjs` và [security-and-auth.md](./security-and-auth.md).

---

## 1. Cấm Gọi `fetch()` Trần Ở Tầng Tính Năng (ESLint Enforced)

- **CẤM** gọi `fetch()`, `window.fetch()` hay `globalThis.fetch()` trực tiếp trong `src/app/**` và `src/modules/**`.
- Mọi lời gọi HTTP bắt buộc đi qua `httpClient` từ `@/networking`:
  - **Trên Server (RSC / Server Actions / Route Handlers):** `serverAdapter` tự động đính kèm `Authorization: Bearer <accessToken>` (hoặc `x-guest-id`) và làm mới token ngầm.
  - **Trên Browser:** `browserAdapter` tự động gửi HttpOnly cookies qua BFF `/api/*` và xử lý vòng đời `401` / `429` theo quy chuẩn tại [security-and-auth.md](./security-and-auth.md).

---

## 2. Cấu Trúc 4 Files Chuẩn Trong `src/modules/<module>/services/`

1. **`schema.ts` (Zod v4 Contracts):** Định nghĩa schema kiểm tra đầu vào và DTO phản hồi.
2. **`api.ts` (HTTP Transport):** Khai báo `<MODULE>_ENDPOINTS` và đối tượng `<module>Api` gọi `httpClient.get<T>(...)` / `httpClient.post<T>(...)` (luôn truyền `signal` cho truy vấn đọc để tự động hủy khi unmount).
3. **`actions.ts` (Nguồn Sự Thật Duy Nhất Cho `"use server"` Mutations):**
   - Luôn mở đầu bằng `"use server"` (chỉ dùng cho các mutation cần đọc/ghi HttpOnly Cookie hoặc bí mật Server).
   - Validate đầu vào độc lập bằng Zod v4 `safeParse` (`z.flattenError(parsed.error).fieldErrors` → ném `AppApiError` với `API_ERROR_CODE.VALIDATION_ERROR`) và bọc trọn trong `runServerAction(async () => { ... })`.
4. **`query.ts` (Query & Mutation Factories):**
   - Khai báo `<MODULE>_QUERY_KEYS` và `<MODULE>_MUTATION_KEYS` dạng tuple `as const`.
   - Đóng gói `queryOptions({...})` trong `<module>Queries` và `mutationOptions({...})` trong `<module>Mutations` (khi gọi Server Action trên Client thì bọc qua `unwrapServerAction(myAction(payload))`).

---

## 3. Tiêu Thụ Trên Server (SSR Prefetch) & Client Hooks

- **Trên Server Layout / Page (RSC):**
  - Chỉ prefetch có điều kiện khi hợp lệ (ví dụ kiểm tra `tokens.accessToken` trước khi prefetch `authQueries.me()`, tránh gọi thừa cho `Anonymous User`).
  - Dùng `getQueryClient()` từ `@/config/query` và bọc cây con bằng `<HydrateQueryProvider>` từ `@/providers`.
- **Trên Client Component:**
  - Sử dụng các wrapper hooks chuẩn từ `@/hooks/`: `useAppQuery`, `useAppMutation`, `useAppInfinite`.
  - **CẤM** sao chép dữ liệu của React Query sang lưu lặp lại trong Zustand hoặc `useState`.

---

## 4. Chuẩn Hóa Xử Lý Lỗi (`isAppApiError`)

- Luôn dùng type-guard từ `@/networking` trước khi đọc thuộc tính lỗi (`isAppApiError`, `isUnauthorizedError`, `isRateLimitError`, `isStepUpRequiredError`):
  ```typescript
  catch (error) {
    if (isAppApiError(error)) {
      // Đọc an toàn error.code, error.status, error.fieldErrors
    }
  }
  ```
- Hiển thị thông báo UI qua `appToast` từ `@/components/common` theo [ui-and-design-system.md](./ui-and-design-system.md).
