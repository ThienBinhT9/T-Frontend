# Task T02: Navigation Governance, Component `<AppLink>` & ESLint Rules

- **Tệp kế hoạch chi tiết:** T02
- **Phụ thuộc:** `T01`
- **Tài liệu tham chiếu:** [t02-navigation-governance.md (Ticket)](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/t02-navigation-governance.md)

---

## 1. Files & Interfaces

### Files Thay Đổi / Tạo Mới:
- `src/utils/navigation.ts`: Export `<AppLink>`, `<ExternalLink>`, `useAppRouter()`, `redirect()`, `permanentRedirect()`, `unsafeHref()`.
- `eslint.config.mjs`: Thêm rule `no-restricted-imports`.
- `tests/components/app-link.test.tsx`: Component test cho `<AppLink>` với Vitest + React Testing Library.

### Exact Interfaces:
```typescript
export interface AppLinkProps extends Omit<React.ComponentProps<"a">, "href"> {
  href: TAppHref;
  prefetch?: "intent" | "viewport" | "none";
  activeMatch?: "exact" | "prefix";
}

export function AppLink(props: AppLinkProps): React.JSX.Element;
export function ExternalLink(props: React.ComponentProps<"a">): React.JSX.Element;
export function useAppRouter(): {
  push: (href: TAppHref, options?: NavigateOptions) => void;
  replace: (href: TAppHref, options?: NavigateOptions) => void;
  back: () => void;
  forward: () => void;
  refresh: () => void;
  prefetch: (href: TAppHref) => void;
};
```

---

## 2. Chu Trình TDD Từng Bước (Bite-sized Steps)

### Step 1: Write Failing Tests
- Tạo `tests/components/app-link.test.tsx`:
  - Test render thẻ `<a>` với href đúng.
  - Test Intent Prefetch: Hover chuột sau 120ms gọi `router.prefetch()`.
  - Test Cancel Prefetch: Hover chuột rồi rời chuột (`onMouseLeave`) trước 120ms -> `router.prefetch()` KHÔNG được gọi.
  - Test Mobile Touch: Sự kiện `onTouchStart` gọi ngay `router.prefetch()`.
  - Test ExternalLink: Tự động có `rel="noopener noreferrer"` và `target="_blank"`.

### Step 2: Run Tests → Verify FAIL
```bash
npx vitest run tests/components/app-link.test.tsx
```
- Xác nhận test fail vì component chưa hỗ trợ logic intent debounce.

### Step 3: Implement Minimal Code
- Cập nhật [src/utils/navigation.ts](file:///Users/dophong/Documents/Coding/trendify/src/utils/navigation.ts):
  - Triển khai hook `useRef` cho timer debounce 120ms.
  - Triển khai `<AppLink>` bọc `next-intl` Link.
  - Triển khai `useAppRouter()` và `redirect()`.
- Cập nhật `eslint.config.mjs`:
  - Thêm cấu hình rule `no-restricted-imports` chặn `next/link`, `next/navigation`, `next-intl/navigation`.

### Step 4: Run Tests → Verify PASS
```bash
npx vitest run tests/components/app-link.test.tsx
npm run lint
pnpm tsc --noEmit
```
- Đảm bảo toàn bộ component test pass và ESLint hoạt động chính xác.

### Step 5: Commit Work
```bash
git add src/utils/navigation.ts eslint.config.mjs tests/components/app-link.test.tsx
git commit -m "feat(navigation): implement AppLink with intent prefetching and eslint restrictions"
```
