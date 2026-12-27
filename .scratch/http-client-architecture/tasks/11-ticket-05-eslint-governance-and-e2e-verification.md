# Ticket 05: ESLint Architecture Governance Cho 30 Devs & End-to-End Integration Testing

- **Ticket ID**: `11-ticket-05-eslint-governance-and-e2e-verification`
- **Blocked by**: `09-ticket-03-query-provider-and-app-hooks`, `10-ticket-04-domain-services-reference-impl`
- **Blocks**: None (Ticket khóa sổ)
- **Effort**: Medium (1 Context Window)

---

## 1. Mục tiêu (Objective)
Khóa chặt kỷ luật kiến trúc cho 30 lập trình viên bằng bộ 3 quy tắc tự động trong `eslint.config.mjs`, tạo các Domain Hooks kết nối hoàn chỉnh (`useAuthSession`, `useFeedPosts`) và viết bộ Integration Test kiểm chứng toàn bộ luồng từ React Component/Hook → `useAppQuery`/`useAppMutation` → `moduleApi` → `httpClient` → Zod ACL & Single-Flight Refresh.

## 2. Các Layer Cắt Dọc (Vertical Slice Layers)
1. **ESLint Governance Layer (`eslint.config.mjs`)**:
   - **Rule 1**: Cấm gọi `fetch(...)` trực tiếp (`CallExpression[callee.name='fetch']`) ở mọi file ngoài `src/networking/**` và `tests/**`.
   - **Rule 2**: Cấm import trực tiếp `@tanstack/react-query` ở mọi file ngoài `src/hooks/**`, `src/providers/**` và `tests/**` (kèm thông báo tiếng Việt hướng dẫn dùng `useAppQuery`, `useAppMutation`, `useAppInfinite`).
   - **Rule 3**: Cấm các file giao diện Component (`src/components/**/*.tsx`, `src/modules/**/components/**/*.tsx`) import trực tiếp `@/networking` (kèm thông báo tiếng Việt hướng dẫn gọi qua Domain Hooks `@<module>/hooks/*` hoặc `services/api.ts`).
2. **Domain Hooks Layer (`src/modules/{auth,feed}/hooks/`)**:
   - Tạo `src/modules/auth/hooks/useAuth.ts` (sử dụng `useAppQuery` + `useAppMutation` kết nối với `authApi` và `authKeys`).
   - Tạo `src/modules/feed/hooks/useFeedPosts.ts` (sử dụng `useAppInfinite` kết nối với `feedApi` và `feedKeys`).
3. **End-to-End Integration Test Layer (`tests/networking/integration.test.tsx`)**:
   - Kiểm chứng luồng tích hợp đầu-cuối: Component/Hook gọi `useFeedPosts` & `useAuth` → đi qua `httpClient` → parse & transform bằng Zod schema → tự động vượt qua lỗi `401` bằng Single-Flight Refresh → chuẩn hóa lỗi `429` / `400 fieldErrors` thành `AppApiError`.
   - Chạy `npm run lint`, `npx tsc --noEmit`, và `npx vitest run` toàn dự án.

## 3. Tiêu chí nghiệm thu (Acceptance Criteria)
- [ ] `npm run lint` đạt 0 errors, 0 warnings trên toàn bộ codebase; kiểm tra thực nghiệm các rule ESLint chặn đúng khi cố tình gọi `fetch()` hoặc `useQuery()` sai chỗ.
- [ ] `npx tsc --noEmit` đạt 0 errors.
- [ ] `npx vitest run` pass 100% toàn bộ các test suites (`tests/networking/`, `tests/hooks/`, `tests/modules/`).
