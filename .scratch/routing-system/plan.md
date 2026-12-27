# Master Implementation Plan: Hệ Thống Routing Type-Safe, Navigation Governance & Proxy Matching

- **Trạng thái:** Ready for Implementation (Phase 4: `/writing-plans`)
- **Tài liệu tham chiếu:** [spec.md](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/spec.md), [00-map.md](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/00-map.md)
- **Phương thức thực thi khuyến nghị:** Subagent-driven / Step-by-step TDD (Mỗi task chạy độc lập trong fresh context)

---

## 1. File Structure Overview

### Files Tạo Mới / Viết Lại:
```text
src/
├── types/
│   └── routes.ts                       <-- (Sửa/Hoàn thiện) Types: TAppHref, TExtractParams, IRouteDefinition...
├── utils/
│   ├── routes.ts                       <-- (Sửa/Hoàn thiện) defineRoute, buildPath, parseSearchParams
│   ├── routes/
│   │   └── matcher.ts                  <-- (Tạo mới) Engine compiled matcher cho Proxy (Static Set O(1) + Regex)
│   └── navigation.ts                   <-- (Sửa/Hoàn thiện) Wrapper AppLink, ExternalLink, useAppRouter, redirect...
├── config/
│   └── routes.ts                       <-- (Sửa) APP_ROUTES aggregator & ROUTE_LIST
├── modules/
│   ├── auth/routes.ts                  <-- (Sửa) Khai báo auth routes (login, register...)
│   ├── feed/routes.ts                  <-- (Sửa) Khai báo feed routes
│   ├── marketplace/routes.ts           <-- (Sửa) Khai báo marketplace routes
│   ├── profile/routes.ts               <-- (Sửa) Khai báo profile routes (/@username)
│   └── settings/routes.ts              <-- (Sửa) Khai báo settings routes
└── app/[locale]/
    ├── (auth)/
    │   └── layout.tsx                  <-- (Tạo mới) Bọc AuthLayout
    └── (main)/
        ├── layout.tsx                  <-- (Tạo mới) Bọc AppLayout
        └── u/[username]/page.tsx       <-- (Tạo mới) Thin page cho User Profile

tests/
├── routes/
│   ├── define-route.test.ts            <-- (Tạo mới) Unit test buildPath (params, search, hash, encoding)
│   ├── search-params.test.ts           <-- (Tạo mới) Unit test parseSearchParams với Zod fallback an toàn
│   └── route-contracts.test.ts         <-- (Tạo mới) Integration test 2 chiều đối chiếu filesystem vs registry
├── components/
│   └── app-link.test.tsx               <-- (Tạo mới) Component test AppLink intent prefetch (120ms debounce, touchstart)
└── proxy/
    ├── matcher.test.ts                 <-- (Tạo mới) Unit test Proxy Matcher Engine
    └── proxy-rewrite.test.ts           <-- (Tạo mới) Unit test Proxy Rewrite /@username -> /u/username

eslint.config.mjs                       <-- (Sửa) Thêm rule no-restricted-imports chặn next/link
```

---

## 2. Dependency Graph & Execution Order

```mermaid
graph TD
    T01["[Task T01] Core Registry & buildPath<br/>(plan/t01-core-registry.md)"] --> T02["[Task T02] Navigation Governance & AppLink<br/>(plan/t02-navigation-governance.md)"]
    T01 --> T03["[Task T03] Rewrites & Proxy Matching<br/>(plan/t03-rewrites-proxy.md)"]
```

- **Task T01** độc lập, thực hiện trước tiên để tạo nền tảng types và descriptor cho toàn bộ hệ thống.
- **Task T02** và **Task T03** phụ thuộc vào T01, có thể thực hiện tuần tự hoặc song song (parallel subagents).

---

## 3. Chi Tiết Từng Task (TDD Cycle)

1. **[T01: Core Registry, Auto-Inference `buildPath` & Zod SearchParams Parser](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/plan/t01-core-registry.md)**
   - TDD Cycle: Viết test failing `define-route.test.ts` & `search-params.test.ts` -> Viết code `routes.ts` -> Verify PASS -> Cập nhật module routes -> `pnpm tsc --noEmit`.
2. **[T02: Navigation Governance, Component `<AppLink>` & ESLint Rules](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/plan/t02-navigation-governance.md)**
   - TDD Cycle: Viết test failing `app-link.test.tsx` -> Viết component `<AppLink>` với 120ms debounce -> Cấu hình ESLint `no-restricted-imports` -> Verify PASS.
3. **[T03: Edge Proxy Matching Engine, Rewrites `@username` & 2-Way CI Contract Test](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/plan/t03-rewrites-proxy.md)**
   - TDD Cycle: Viết test failing `matcher.test.ts` & `route-contracts.test.ts` -> Viết `matcher.ts` & cập nhật `proxy.ts` -> Verify PASS -> Dựng Route Groups `(auth)` / `(main)`.

---

## 4. Failure Modes & Edge Cases Phải Được Kiểm Thử
1. **Dynamic Segment đặc biệt:** Xử lý chuỗi có nhiều hơn 1 param: `/shop/[category]/[id]`.
2. **Ký tự đặc biệt trong Params:** Param chứa khoảng trắng, dấu tiếng Việt hoặc ký tự đặc biệt được `encodeURIComponent` chính xác.
3. **Query String dạng mảng:** URL chứa nhiều key trùng nhau `?tag=a&tag=b` được normalize thành array trước khi đưa qua Zod.
4. **Hủy Prefetch khi di chuột lướt qua:** Mouse rời khỏi `<AppLink>` trước 120ms không được kích hoạt prefetch.
5. **Drift giữa Filesystem và Registry:** Thêm page mới mà quên khai báo trong registry làm test CI đỏ ngay.
