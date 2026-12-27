# Ticket 02: `<QueryProvider>`, `<HydrateClient>` & Tích Hợp Root Layout

- **Trạng thái**: ⏳ Pending
- **Blocked by**: Ticket 01
- **Parallel with**: Ticket 03
- **Blocks**: Ticket 04
- **Effort**: Small

## 1. Mục tiêu
Xây dựng `<QueryProvider>` (Client Component) và `<HydrateClient>` (Server Component helper) trong `src/providers/`, sau đó tích hợp `<QueryProvider>` vào Root Layout (`src/app/[locale]/layout.tsx`).

## 2. Việc cần làm
1. **Tạo `src/providers/QueryProvider.tsx` (`"use client"`)**:
   - Lấy `const queryClient = getQueryClient()` và render `<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>`.
2. **Tạo `src/providers/HydrateClient.tsx`**:
   - Lấy `const queryClient = getQueryClient()` và render `<HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>`.
3. **Tạo `src/providers/index.ts`**:
   - Export `QueryProvider` và `HydrateClient`.
4. **Cập nhật `src/app/[locale]/layout.tsx`**:
   - Bọc `<QueryProvider>{children}</QueryProvider>` bên trong `<NextIntlClientProvider>`.
5. **Unit Tests**:
   - Tạo `tests/providers/query-provider.test.tsx` kiểm chứng `<QueryProvider>` và `<HydrateClient>`.

## 3. Tiêu chí nghiệm thu
- [ ] `<QueryProvider>` cung cấp `QueryClient` cho cây component con mà không tạo lại instance khi re-render.
- [ ] `<HydrateClient>` truyền dữ liệu đã prefetch trên Server xuống `<HydrationBoundary>`.
- [ ] `tsc --noEmit` = 0 lỗi; unit tests pass.
