# Wayfinder Map: Kiến Trúc Routing System Trendify (Scale 30 Devs / 500k MAU)

- **Trạng thái:** ✅ **Implementation Completed (100%)**
- **Mục tiêu:** Xây dựng hệ thống routing chuẩn mực, modular, loại bỏ hoàn toàn string URL hardcoded, kiểm soát prefetch, chuẩn hóa cấu trúc thư mục `src/app` và URL Username/Profile.
- **Quy mô:** ~30 dev, ~500k MAU, chuẩn bị cho ~300+ routes.

---

## 1. Destination (Đích đến)

Một hệ thống định tuyến enterprise hoàn chỉnh bao gồm 6 trụ cột thực chiến:
1. **Single Source of Truth (Route Registry):** Khai báo theo module, tự động suy luận params từ pattern URL `[param]`, trả về Branded Type `TAppHref`.
2. **Navigation Governance:** Wrapper bọc toàn bộ navigation (`<AppLink>`, `useAppRouter()`, `redirect`), dùng ESLint `no-restricted-imports` cấm tiệt 100% import trực tiếp từ `next/link` và `next/navigation`.
3. **Controlled Prefetching:** Cơ chế prefetch thông minh (`intent` on-hover 120ms debounce & touchstart trên mobile), bảo vệ CDN và backend khỏi DDoS ở quy mô 500k MAU.
4. **Search Params Validation:** Zod Schema + Safe Fallback Parser chống lỗi 500 khi gặp URL bẩn.
5. **High-Performance Edge Proxy Matching:** Matching O(1) Set + Regex biên dịch sẵn cho auth guards tại Edge.
6. **Cấu trúc thư mục `src/app` & Username Rewrite:** Route Groups phân tách Layout `(auth)` / `(main)`, Thin Page Pattern, và Public URL `/@username` ngụy trang âm thầm (Rewrite) sang `u/[username]/page.tsx`.

---

## 2. Decision Log (Fog of War Cleared 100% ✅)

| Ticket | Tiêu đề quyết định | Trạng thái |
|---|---|---|
| `01` | [01-decision-route-registry-and-buildpath.md](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/01-decision-route-registry-and-buildpath.md) | ✅ **Resolved** (Option C: Registry + Auto-inferred `buildPath`) |
| `02` | [02-decision-navigation-governance.md](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/02-decision-navigation-governance.md) | ✅ **Resolved** (Option B: `<AppLink>` + ESLint Hard Restriction) |
| `03` | [03-decision-prefetch-strategy.md](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/03-decision-prefetch-strategy.md) | ✅ **Resolved** (Option C: Intent-based Prefetching 120ms / Touchstart) |
| `04` | [04-decision-search-params-validation.md](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/04-decision-search-params-validation.md) | ✅ **Resolved** (Option C: Zod Contract + Safe Fallback Parser) |
| `05` | [05-decision-proxy-matcher-engine.md](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/05-decision-proxy-matcher-engine.md) | ✅ **Resolved** (Option B: Pre-compiled Matchers O(1) Set + Regex) |
| `06` | [06-decision-sitemap-seo-integration.md](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/06-decision-sitemap-seo-integration.md) | ⏸️ **Deferred** (Tách thành Epic SEO riêng khi mở rộng content) |
| `07` | [07-decision-app-directory-structure.md](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/07-decision-app-directory-structure.md) | ✅ **Resolved** (Option B: Route Groups + Thin Page Pattern) |
| `08` | [08-decision-profile-username-url.md](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/08-decision-profile-username-url.md) | ✅ **Resolved** (Option B: Public `/@username` + Proxy Rewrite sang `u/[username]`) |

---

## 3. Implementation Tickets & Blocking Graph

Tài liệu đặc tả: [spec.md](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/spec.md)

```mermaid
graph TD
    T01["[T01] Core Registry & buildPath<br/>(t01-core-registry.md)"] --> T02["[T02] Navigation Governance & AppLink<br/>(t02-navigation-governance.md)"]
    T01 --> T03["[T03] Rewrites & Proxy Matching<br/>(t03-rewrites-proxy-matching.md)"]
```

1. **[T01: Core Registry, Auto-Inference `buildPath` & Zod SearchParams Parser](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/t01-core-registry.md)** (Blocked by: None)
2. **[T02: Navigation Governance, Component `<AppLink>` & ESLint Rules](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/t02-navigation-governance.md)** (Blocked by: `T01`)
3. **[T03: Edge Proxy Matching Engine, Rewrites `@username` & 2-Way CI Contract Test](file:///Users/dophong/Documents/Coding/trendify/.scratch/routing-system/tasks/t03-rewrites-proxy-matching.md)** (Blocked by: `T01`)
