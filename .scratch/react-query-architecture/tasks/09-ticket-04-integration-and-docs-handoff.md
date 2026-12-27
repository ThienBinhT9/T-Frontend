# Ticket 04: End-to-End Integration Test, Tài Liệu `docs/learn/` & Verification Checklist

- **Trạng thái**: ⏳ Pending
- **Blocked by**: Ticket 01, Ticket 02, Ticket 03
- **Blocks**: None (Ticket khóa sổ)
- **Effort**: Small-Medium

## 1. Mục tiêu
Kiểm chứng toàn bộ luồng Server Prefetch → Hydration → Client Cache → Session Expired Cleanup bằng Integration Test, lưu tài liệu học tập vào `docs/learn/`, và tạo `verification-checklist.md`.

## 2. Việc cần làm
1. **Tạo `tests/integration/react-query-hydration.test.tsx`**:
   - Kiểm chứng luồng đầu-cuối:
     1. Server gọi `await serverQueryClient.prefetchQuery(authQueries.me())`.
     2. Dehydrate state sang `browserQueryClient` (mô phỏng `<HydrateClient>`).
     3. Client đọc `authQueries.me()` nhận ngay `IUser` từ cache mà **không gọi lại `fetch`** (nhờ `staleTime: 60s`).
     4. Khi một lệnh gọi API sau đó gặp `401` kích hoạt `handleSessionExpired()`, `browserQueryClient` tự động bị xóa sạch (`getQueryData(authQueries.me().queryKey) === undefined`).
2. **Tạo `docs/learn/05-react-query-architecture-deep-dive.md`**:
   - Ghi lại toàn bộ kiến thức và ví dụ thực tế của 5 Quyết định trong kiến trúc React Query v5 để tra cứu lâu dài.
3. **Chạy Quality Gate & Tạo `.scratch/react-query-architecture/verification-checklist.md`**:
   - Chạy `tsc --noEmit`, `eslint`, `vitest run` đảm bảo pass 100%.

## 3. Tiêu chí nghiệm thu
- [ ] `tsc --noEmit` = 0 lỗi, `eslint` = 0 lỗi, toàn bộ test suite (`vitest run`) pass 100%.
- [ ] Có đầy đủ `docs/learn/05-react-query-architecture-deep-dive.md` và `.scratch/react-query-architecture/verification-checklist.md`.
