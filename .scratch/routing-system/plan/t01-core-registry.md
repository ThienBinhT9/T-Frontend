# Task T01: Core Registry, Auto-Inference `buildPath` & Zod SearchParams Parser

- **Tệp kế hoạch chi tiết:** T01
- **Phụ thuộc:** Không (Bắt đầu ngay)
- **Tài liệu tham chiếu:** [t01-core-registry.md (Ticket)](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/t01-core-registry.md)

---

## 1. Files & Interfaces

### Files Thay Đổi / Tạo Mới:
- `src/types/routes.ts`: Bổ sung `TAppHref`, `TRouteAccess`, `TExtractParams`, `THasParams`, `TPrettify`, `IRouteDefinition`.
- `src/utils/routes.ts`: `defineRoute()`, method `buildPath()`, method `parseSearchParams()`.
- `src/modules/*/routes.ts`: Khai báo routes cho `auth`, `feed`, `marketplace`, `profile`, `settings`.
- `src/config/routes.ts`: Gom lại thành `APP_ROUTES` và `ROUTE_LIST`.
- `tests/routes/define-route.test.ts`: Test `buildPath`.
- `tests/routes/search-params.test.ts`: Test `parseSearchParams`.

### Exact Interfaces:
```typescript
export type TAppHref = string & { readonly __brand: unique symbol };
export type TRouteAccess = "public" | "guest" | "private";
export type TPrettify<T> = { [K in keyof T]: T[K] } & {};
export type TExtractParams<T extends string> = T extends `${string}[${infer Param}]${infer Rest}`
  ? { [K in Param]: string | number } & TExtractParams<Rest>
  : {};
export type THasParams<T extends string> = T extends `${string}[${string}]${string}` ? true : false;

export interface IRouteDefinition<TPath extends string, TSearchSchema extends z.ZodTypeAny | undefined> {
  path: TPath;
  access: TRouteAccess;
  searchParams?: TSearchSchema;
}
```

---

## 2. Chu Trình TDD Từng Bước (Bite-sized Steps)

### Step 1: Write Failing Tests
- Tạo file `tests/routes/define-route.test.ts`:
  - Test static route: `route.buildPath()` -> `/login`.
  - Test dynamic route: `route.buildPath({ params: { id: "123" } })` -> `/marketplace/123`.
  - Test multiple dynamic params: `/shop/[category]/[id]` -> `/shop/tech/456`.
  - Test encoding: `/u/[username]` với username `"dỗ phong"` -> `/u/d%E1%BB%97%20phong`.
  - Test searchParams & hash: `/shop?sort=asc#top`.
- Tạo file `tests/routes/search-params.test.ts`:
  - Test parse valid object.
  - Test fallback khi input bẩn (chữ vào number field, chuỗi không thuộc enum) -> fallback an toàn, không throw.
  - Test normalize array params (`string | string[]`).

### Step 2: Run Tests → Verify FAIL
```bash
npx vitest run tests/routes/define-route.test.ts tests/routes/search-params.test.ts
```
- Xác nhận test fail vì thiếu method `parseSearchParams` hoặc chưa hoàn thiện.

### Step 3: Implement Minimal Code
- Cập nhật [src/types/routes.ts](file:///Users/dophong/Documents/Coding/trendify/src/types/routes.ts).
- Cập nhật [src/utils/routes.ts](file:///Users/dophong/Documents/Coding/trendify/src/utils/routes.ts) với `buildPath` và `parseSearchParams`.
- Cập nhật `src/modules/*/routes.ts` với các descriptor chuẩn.
- Cập nhật `src/config/routes.ts` xuất `APP_ROUTES` và `ROUTE_LIST`.

### Step 4: Run Tests → Verify PASS
```bash
npx vitest run tests/routes/define-route.test.ts tests/routes/search-params.test.ts
pnpm tsc --noEmit
```
- Đảm bảo 100% tests pass và TypeScript sạch 0 error.

### Step 5: Commit Work
```bash
git add src/types/routes.ts src/utils/routes.ts src/config/routes.ts src/modules/*/routes.ts tests/routes/
git commit -m "feat(routing): implement core route descriptor registry and zod searchParams parser"
```
