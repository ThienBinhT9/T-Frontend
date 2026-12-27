# Technical Specification: Hệ Thống Routing Type-Safe, Navigation Governance & Proxy Matching (Trendify)

- **Trạng thái:** Pending Approval (Phase 2 & 3: `/to-spec` & `/to-tickets`)
- **Quy mô:** 30 Developers, ~500k MAU, chuẩn bị scale 300+ routes
- **Tham chiếu kiến trúc:** [ADR 0002](file:///Users/dophong/Documents/Coding/trendify/docs/adr/0002-route-descriptor-registry.md), [Wayfinder Map](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/00-map.md)
- **Danh sách Decision đã chốt:**
  - [Decision 01: Route Descriptor Registry & `buildPath`](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/01-decision-route-registry-and-buildpath.md)
  - [Decision 02: Navigation Governance & ESLint Rules](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/02-decision-navigation-governance.md)
  - [Decision 03: Controlled Intent Prefetching](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/03-decision-prefetch-strategy.md)
  - [Decision 04: SearchParams Validation qua Zod Safe Fallback](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/04-decision-search-params-validation.md)
  - [Decision 05: Proxy Pre-compiled Matchers](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/05-decision-proxy-matcher-engine.md)
  - [Decision 07: Cấu trúc `src/app` Route Groups & Thin Page Pattern](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/07-decision-app-directory-structure.md)
  - [Decision 08: Public URL `/@username` & Proxy Rewrite](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/08-decision-profile-username-url.md)

---

## 1. Problem Statement (Vấn Đề)

1. **URL Hardcoding & Link Vỡ:** Codebase hiện tại dùng string phẳng (`ROUTES`), nối chuỗi tự do `"/products/" + id`. Khi refactor, compiler không bắt được lỗi, gây ra lỗi 404 âm thầm trên production.
2. **Thiếu Type Safety Cho Dynamic Segments & Query:** Không có sự liên kết chặt chẽ giữa URL pattern `[param]` và đối số truyền vào khi điều hướng. Search params thiếu validation dẫn tới nguy cơ crash lỗi 500 khi gặp URL bẩn.
3. **Prefetch Bừa Bãi Gây Quá Tải Hạ Tầng:** Next.js mặc định prefetch toàn bộ link lọt vào viewport. Với 500k MAU lướt Feed/Marketplace, hàng triệu request RSC payload được bắn song song, gây self-DDoS Origin server và ngốn băng thông CDN.
4. **Lỗ Hổng Bảo Mật Tại Edge Proxy:** `src/proxy.ts` dùng `matchesRoute` kiểu `startsWith`, hoàn toàn thất bại khi so khớp các route động (`/marketplace/[id]/edit`), dẫn đến nguy cơ lọt quyền truy cập trang private.
5. **Cấu Trúc Thư Mục Phân Mảnh:** Thiếu Route Groups chuẩn mực để phân chia Layouts và thiếu quy tắc Thin Page Pattern kết nối với kiến trúc Modular `src/modules/*`.

---

## 2. Solution (Giải Pháp Tổng Thể)

Xây dựng hệ thống Routing chuẩn mực bao gồm 4 khối kiến trúc cốt lõi:
1. **Route Descriptor Registry (`defineRoute`):** Tự động suy luận kiểu `params` từ pattern `[param]` bằng TypeScript Template Literal Types, tích hợp Zod schema cho `searchParams`, trả về Branded Type `TAppHref`. Module nào giữ route của module đó.
2. **Navigation Governance (`<AppLink>`, ESLint):** Cung cấp Single Entry Point tại `src/utils/navigation.ts` ép buộc nhận `TAppHref`. ESLint rule `no-restricted-imports` chặn đứng 100% việc import tự do `next/link` và `next/navigation`.
3. **Intent-based Prefetching:** `<AppLink>` tự động đổi cơ chế prefetch sang **Intent** (hover debounce 120ms trên desktop và `touchstart` trên mobile), chỉ bật viewport cho các navigation link quan trọng.
4. **High-Performance Edge Proxy Engine:** Biên dịch `ROUTE_LIST` 1 lần lúc Edge khởi động thành Static Set $O(1)$ và Sorted Dynamic Regex. Hỗ trợ ngầm rewrite `/@username` -> `/u/[username]`.

---

## 3. User Stories

- **US1 (Developer):** Là một dev trong team 30 người, tôi muốn định nghĩa route trong `src/modules/<module>/routes.ts` với 1 dòng code, có type-safe autocomplete 100% cho params và searchParams, không bị merge conflict khi nhiều team cùng làm việc.
- **US2 (Developer):** Khi tôi dùng `<AppLink>` hoặc `redirect()`, compiler TypeScript sẽ lập tức báo lỗi nếu tôi gõ string trần hoặc truyền thiếu dynamic param bắt buộc.
- **US3 (User / Scale):** Là người dùng lướt web trên điện thoại, việc cuộn qua danh sách 100 sản phẩm không làm máy tôi bị giật lag, và khi tôi bấm vào sản phẩm thì trang mở tức thì nhờ `touchstart` prefetch.
- **US4 (Hạ Tầng / DevOps):** Hệ thống backend và CDN không bị quá tải bởi hàng triệu request prefetch vô nghĩa khi người dùng chỉ vô tình cuộn chuột lướt qua.
- **US5 (Bảo Mật):** Bất kỳ route private nào (kể cả có dynamic param) đều được Edge Proxy nhận diện tự động và chặn đứng người dùng chưa xác thực trước khi request kịp chạm vào server.
- **US6 (Người Dùng / Creator):** Khi tôi chia sẻ link profile `https://trendify.com/@elonmusk`, đường dẫn hiển thị ngắn gọn đẹp mắt, trang web tải nhanh và không xung đột với các route tính năng của hệ thống.

---

## 4. Implementation Decisions

### 4.1. Module Dependency Map
```mermaid
graph TD
    A["src/types/routes.ts<br/>(TAppHref, TExtractParams)"] --> B["src/utils/routes.ts<br/>(defineRoute, buildPath)"]
    B --> C["src/modules/*/routes.ts<br/>(Auth, Feed, Market, Profile...)"]
    C --> D["src/config/routes.ts<br/>(APP_ROUTES, ROUTE_LIST)"]
    D --> E["src/utils/navigation.ts<br/>(AppLink, useAppRouter, redirect)"]
    D --> F["src/proxy.ts<br/>(Matcher Engine, Rewrite @username)"]
    D --> G["src/app/[locale]/**/page.tsx<br/>(Thin Pages)"]
    H["eslint.config.mjs<br/>(no-restricted-imports)"] -.-> E
```

### 4.2. Shared Types (`src/types/routes.ts`)
- `TAppHref`: `string & { readonly __brand: unique symbol }`
- `TRouteAccess`: `"public" | "guest" | "private"`
- `TPrettify<T>`: Ép phẳng object tooltip trong VS Code.
- `TExtractParams<T>`: Template literal parser bóc tách `[param]`.
- `THasParams<T>`: Boolean kiểm tra path có chứa dynamic segment hay không.
- `IRouteDefinition<TPath, TSearchParams>`: Interface khai báo route descriptor.

### 4.3. API & Contract Changes
- **Xóa bỏ:** Các hằng số `ROUTES` và `ROUTER_ACCESS` phẳng cũ trong `src/config/routes.ts`.
- **Thay thế bằng:** `APP_ROUTES` (tổ chức theo module) và `ROUTE_LIST` (mảng phẳng tất cả descriptors).
- **Navigation Wrapper:** `src/utils/navigation.ts` bọc `createNavigation(routing)` của `next-intl`, chỉ nhận `TAppHref`.
- **ESLint Rule:** `no-restricted-imports` chặn `next/link`, `next/navigation`, `next-intl/navigation`.

### 4.4. Route Groups & Thin Page Structure
```text
src/app/[locale]/
├── (auth)/layout.tsx            <-- AuthLayout
│   ├── login/page.tsx           <-- Thin page render <LoginPage />
│   └── register/page.tsx        <-- Thin page render <RegisterPage />
└── (main)/layout.tsx            <-- AppLayout
    ├── feed/page.tsx            <-- Thin page render <FeedPage />
    ├── marketplace/page.tsx     <-- Thin page render <MarketplacePage />
    └── u/[username]/page.tsx    <-- Thin page render <ProfilePage username={...} />
```

---

## 5. Testing Decisions & Quality Seams

| Layer / Seam | Strategy | Files |
|---|---|---|
| **Core Registry** | Unit Tests: verify `buildPath` với static route, dynamic params, query params, hash, URI encoding. | `tests/routes/define-route.test.ts` |
| **SearchParams Validation** | Unit Tests: verify Zod `.catch()` fallback khi input bẩn, số âm, array, missing values. | `tests/routes/search-params.test.ts` |
| **Navigation Governance** | Component Tests: `<AppLink>` render đúng thẻ `<a>`, kích hoạt prefetch trên hover 120ms và touchstart. | `tests/components/app-link.test.tsx` |
| **Proxy Matching Engine** | Unit Tests: Static Set O(1), dynamic regex matcher, access checking, rewrite `/@username` -> `/u/username`. | `tests/proxy/matcher.test.ts` |
| **CI Contract Test** | Integration Test 2 chiều: Quét filesystem `src/app/[locale]/**/page.tsx` đối chiếu với `ROUTE_LIST` (0 drift). | `tests/routes/route-contracts.test.ts` |
