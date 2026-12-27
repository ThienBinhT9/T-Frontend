# Ticket T02: Navigation Governance, Component `<AppLink>` & ESLint Rules

- **Mã ticket:** `T02`
- **Trạng thái:** ✅ Completed (2026-10-13)
- **Mục tiêu:** Xây dựng hệ thống Navigation theo Mô hình A (Tách biệt UI Component, Client Hook, và Isomorphic Navigation Core), ngăn chặn hoàn toàn rủi ro runtime do vi phạm ranh giới Server/Client.
- **Blocked by:** `T01`

---

## 1. Kiến Trúc Mô Hình A (Vertical Slice)

- **UI Components (`src/components/common/link/`):**
  - `<AppLink href={TAppHref} prefetch?: "intent" | "viewport" | "none">`: Component `"use client"` với intent-based prefetching (debounce 120ms desktop hover, touchstart mobile, onFocus), type-safety `TAppHref`.
  - `<ExternalLink href={string}>`: Thẻ `<a>` tự gắn `target="_blank"` và `rel="noopener noreferrer"`.
  - Re-exported tập trung tại `@/components/common` (đồng bộ cùng `<Heading>`, `<Button>`, `<Card>`).
- **Client Hook (`src/hooks/useAppRouter.ts`):**
  - `useAppRouter()`: Hook `"use client"` wrap `useRouter()` từ `@/utils/navigation`.
  - Các hàm `push`, `replace`, `prefetch` chỉ nhận `TAppHref`, có guard SSR `typeof window === "undefined"`.
- **Isomorphic Navigation Core (`src/utils/navigation.ts`):**
  - KHÔNG có `"use client"` -> an toàn 100% cho Server Components, Server Actions, Route Handlers và Edge Runtime.
  - Re-export các APIs từ `createNavigation(routing)`: `Link`, `redirect`, `permanentRedirect`, `useRouter`, `usePathname`, `getPathname`.
  - `matchesRoute(pathname, routes)`: Khớp route cho proxy matching.
- **ESLint Rule (`eslint.config.mjs`):**
  - Cấu hình `no-restricted-imports` chặn:
    - `next/link` (yêu cầu dùng `<AppLink>` hoặc `<ExternalLink>` từ `@/components/common`)
    - `next-intl/navigation` (chỉ cho phép import trong `src/utils/navigation.ts`)
- **Tests Đã Hoàn Thành (17 files, 60/60 passed):**
  - `tests/components/app-link.test.tsx`: Test `<AppLink>`, `<ExternalLink>`, `matchesRoute`.
  - `tests/hooks/use-app-router.test.tsx`: Test `useAppRouter` với SSR safety.

---

## 2. Acceptance Criteria (Tiêu Chí Nghiệm Thu)
- [x] Gõ `import Link from "next/link"` ở file bất kỳ -> ESLint báo lỗi gạch đỏ ngay lập tức.
- [x] Truyền chuỗi string trần vào `<AppLink href="/marketplace">` -> TypeScript báo lỗi biên dịch ngay (`Type 'string' is not assignable to type 'TAppHref'`).
- [x] `<AppLink>` kích hoạt prefetch đúng theo user intent (hover ≥ 120ms hoặc touchstart).
- [x] Server Components/Actions gọi `redirect` từ `@/utils/navigation` hoàn toàn hợp lệ, không bị dính `"use client"`.
- [x] 100% tests pass xanh (60/60 tests), `next build` hoàn tất không có lỗi.
