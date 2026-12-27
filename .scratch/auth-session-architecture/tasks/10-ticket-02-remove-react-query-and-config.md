# Ticket 02: Gỡ React Query & Cập Nhật Cấu Hình Nền

- **Blocked by**: None
- **Parallel with**: Ticket 01
- **Blocks**: Ticket 03
- **Effort**: Small

## 1. Mục tiêu
Thu gọn phạm vi: tạm gỡ React Query; cập nhật thời hạn cookie và biến môi trường URL của BE chỉ dùng ở server.

## 2. Việc cần làm
1. **Gỡ React Query**
   - Xóa `src/providers/QueryProvider.tsx`, `src/hooks/useAppQuery.ts`, `src/hooks/useAppMutation.ts`, `src/hooks/useAppInfinite.ts`.
   - Xóa `tests/hooks/useAppQuery.test.tsx`, `tests/hooks/useAppMutation.test.tsx`.
   - Bỏ `<QueryProvider>` trong `src/app/[locale]/layout.tsx`.
   - Gỡ `@tanstack/react-query` khỏi `package.json` (cập nhật lockfile).
2. **Cookie** (`src/constants/cookies.ts`): `COOKIE_MAX_AGE.ACCESS = 2h55m`, `COOKIE_MAX_AGE.REFRESH = 30 ngày`. Cập nhật `tests/constants/constants.test.ts` nếu có kiểm tra giá trị.
3. **Env** (`src/config/env.ts`, `src/config/app.ts`): thêm `API_URL` (chỉ server dùng). Giữ `NEXT_PUBLIC_API_URL` đến Ticket 05 để không gãy luồng hiện tại.

## 3. Tiêu chí nghiệm thu
- [ ] Không còn import `@tanstack/react-query` trong `src/` và `tests/`.
- [ ] `tsc --noEmit` = 0 lỗi; `vitest run` pass.
