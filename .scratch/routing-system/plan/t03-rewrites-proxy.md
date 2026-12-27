# Task T03: Edge Proxy Matching Engine, Rewrites `@username` & 2-Way CI Contract Test

- **Tệp kế hoạch chi tiết:** T03
- **Phụ thuộc:** `T01`
- **Tài liệu tham chiếu:** [t03-rewrites-proxy-matching.md (Ticket)](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/t03-rewrites-proxy-matching.md)

---

## 1. Files & Interfaces

### Files Thay Đổi / Tạo Mới:
- `src/utils/routes/matcher.ts`: `compileRouteMatchers()`, `findMatchingRoute()`.
- `src/proxy.ts`: Tích hợp compile matcher và rewrite `/@username` -> `/u/[username]`.
- `src/app/[locale]/(auth)/layout.tsx`: Bọc `<AuthLayout />`.
- `src/app/[locale]/(main)/layout.tsx`: Bọc `<AppLayout />`.
- `src/app/[locale]/(main)/u/[username]/page.tsx`: Thin Page render `<ProfilePage />`.
- `tests/proxy/matcher.test.ts`: Test matcher engine.
- `tests/proxy/proxy-rewrite.test.ts`: Test rewrite logic trong proxy.
- `tests/routes/route-contracts.test.ts`: CI contract test 2 chiều.

### Exact Interfaces:
```typescript
export interface ICompiledRoute {
  path: string;
  access: TRouteAccess;
  regex?: RegExp;
}

export function compileRouteMatchers(routes: readonly { path: string; access: TRouteAccess }[]): {
  matchStaticRoute: (path: string) => { path: string; access: TRouteAccess } | undefined;
  matchDynamicRoute: (path: string) => { path: string; access: TRouteAccess } | undefined;
};
```

---

## 2. Chu Trình TDD Từng Bước (Bite-sized Steps)

### Step 1: Write Failing Tests
- Tạo `tests/proxy/matcher.test.ts`:
  - Test static route lookup $O(1)$ (< 0.005 micro-giây).
  - Test dynamic route regex: `/marketplace/[id]` match `/marketplace/123`.
  - Test specificity: Route tĩnh `/marketplace/create` được match TRƯỚC route động `/marketplace/[id]`.
- Tạo `tests/proxy/proxy-rewrite.test.ts`:
  - Test URL `/@elonmusk` được rewrite thành `/u/elonmusk`.
  - Test URL `/[locale]/@elonmusk` được rewrite thành `/[locale]/u/elonmusk`.
- Tạo `tests/routes/route-contracts.test.ts`:
  - Quét `src/app/[locale]/**/page.tsx` đối chiếu với `ROUTE_LIST`.

### Step 2: Run Tests → Verify FAIL
```bash
npx vitest run tests/proxy/matcher.test.ts tests/proxy/proxy-rewrite.test.ts tests/routes/route-contracts.test.ts
```
- Xác nhận các test fail.

### Step 3: Implement Minimal Code
- Tạo `src/utils/routes/matcher.ts`:
  - Triển khai `compileRouteMatchers`:
    - `Map`/`Set` cho static routes.
    - Chuyển `[param]` thành Regex `([^/]+)` cho dynamic routes, sort theo độ dài path giảm dần để ưu tiên route chi tiết hơn.
- Cập nhật [src/proxy.ts](file:///Users/dophong/Documents/Coding/trendify/src/proxy.ts):
  - Tích hợp matcher engine và logic rewrite `/@` sang `/u/`.
- Tạo cấu trúc Route Groups:
  - `src/app/[locale]/(auth)/layout.tsx`
  - `src/app/[locale]/(main)/layout.tsx`
  - `src/app/[locale]/(main)/u/[username]/page.tsx`

### Step 4: Run Tests → Verify PASS
```bash
npx vitest run tests/proxy/matcher.test.ts tests/proxy/proxy-rewrite.test.ts tests/routes/route-contracts.test.ts
pnpm tsc --noEmit
```
- Đảm bảo 100% test suites pass xanh.

### Step 5: Commit Work
```bash
git add src/utils/routes/matcher.ts src/proxy.ts src/app/[locale]/ tests/proxy/ tests/routes/
git commit -m "feat(proxy): implement high-performance matcher engine, username rewrites and contract tests"
```
