# Ticket 04: Khuôn Mẫu Domain Services (`keys.ts`, `schema.ts`, `api.ts`) Cho Module `@auth` & `@feed`

- **Ticket ID**: `10-ticket-04-domain-services-reference-impl`
- **Blocked by**: `08-ticket-02-isomorphic-http-client-and-refresh`
- **Parallel with**: `09-ticket-03-query-provider-and-app-hooks`
- **Blocks**: `11-ticket-05-eslint-governance-and-e2e-verification`
- **Effort**: Medium (1 Context Window)

---

## 1. Mục tiêu (Objective)
Xây dựng bộ **Reference Implementation (Khuôn mẫu chuẩn cho 30 Devs)** gồm đúng 3 file (`keys.ts`, `schema.ts`, `api.ts`) trong `src/modules/auth/services/` và `src/modules/feed/services/`, chứng minh cách dùng Zod `.transform()` làm Lớp Chắn Đổi Backend (Anti-Corruption Layer) và cách gọi `httpClient` đồng nhất ở cả Server lẫn Client.

## 2. Các Layer Cắt Dọc (Vertical Slice Layers)
1. **Schema & Anti-Corruption Layer (`services/schema.ts`)**:
   - Tạo `src/modules/auth/services/schema.ts`: khai báo `loginRequestSchema`, `userDtoSchema` (chuyển đổi các trường snake_case từ Backend như `avatar_url`, `created_at` sang Domain Model `IUser` gồm `avatarUrl`, `createdAt` qua `.transform()`).
   - Tạo `src/modules/feed/services/schema.ts`: khai báo `postDtoSchema` và `postListResponseSchema` (chuyển đổi dữ liệu bài viết và phân trang từ Backend sang `IPaginatablePost`).
2. **Query Keys Layer (`services/keys.ts`)**:
   - Tạo `src/modules/auth/services/keys.ts` (`authKeys`) và `src/modules/feed/services/keys.ts` (`feedKeys`) sử dụng helper `createQueryKeys` từ `@/networking`.
3. **Isomorphic Service API Layer (`services/api.ts`)**:
   - Tạo `src/modules/auth/services/api.ts` (`authApi.getMe`, `authApi.login`, `authApi.logout`, `authApi.refreshSession`).
   - Tạo `src/modules/feed/services/api.ts` (`feedApi.getPosts`, `feedApi.createPost`) dùng được ở cả Server Component (kèm `next: { tags }`) và Client Hooks.
4. **Test Layer (Bắt buộc)**:
   - Tạo `tests/modules/auth/services/schema.test.ts` và `tests/modules/feed/services/schema.test.ts`: kiểm tra việc validate dữ liệu hợp lệ/không hợp lệ, chứng minh `.transform()` đổi tên trường thành công và `authApi`/`feedApi` truyền đúng tham số xuống `httpClient`.

## 3. Tiêu chí nghiệm thu (Acceptance Criteria)
- [ ] Cả 2 module `@auth` và `@feed` có bộ 3 file chuẩn `keys.ts`, `schema.ts`, `api.ts` tuân thủ giới hạn dòng code.
- [ ] `npx tsc --noEmit` đạt 0 lỗi.
- [ ] `npx vitest run tests/modules/` pass 100%.
