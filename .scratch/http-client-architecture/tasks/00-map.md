# Wayfinder Map: Kiến Trúc HTTP Client Chuẩn Hóa (Trendify)

- **Effort Slug**: `http-client-architecture`
- **Trạng thái Map**: ✅ **All 6/6 Decisions Resolved — Fog Cleared (Sẵn sàng duyệt Gate 1)**
- **ADR Tham chiếu**: [docs/adr/0003-http-client-architecture.md](../../../docs/adr/0003-http-client-architecture.md)
- **Destination**: Xây dựng kiến trúc Isomorphic HTTP Client (`httpClient`) thống nhất cho cả Server Components / Server Actions và Client Components (TanStack Query), đảm bảo 30 devs làm việc song song không lệch chuẩn, type-safe đầu-cuối với Zod, bảo mật tuyệt đối với HTTP-only Cookie, dễ test/mock và dễ đổi Backend.

---

## 🗺️ Danh Sách Decision Tickets (6/6 Resolved)

| ID | Decision Ticket | Trạng thái | Quyết định đã chốt |
| :--- | :--- | :--- | :--- |
| **01** | [01-decision-core-transport.md](./01-decision-core-transport.md) — Core Isomorphic HTTP Transport & Contract Engine | ✅ **Resolved** | **Option A**: Unified Native `fetch` Engine (`httpClient` duy nhất cho cả Server & Client) + Zod Schema Contract + TanStack Query (0 KB thư viện HTTP thừa). |
| **02** | [02-decision-auth-cookie-topology.md](./02-decision-auth-cookie-topology.md) — Mô hình Đồng bộ Cookie & Cơ chế Silent Token Refresh (`401`) | ✅ **Resolved** | **Option A**: Next.js Rewrite (`/api/v1/*`) đồng bộ Cookie trên mọi môi trường (kể cả `localhost:3000`) + Single-Flight Silent Refresh & Auto-Replay trong `httpClient` (giữ `proxy.ts` 0ms). |
| **03** | [03-decision-validation-and-acl.md](./03-decision-validation-and-acl.md) — Chiến lược Runtime Zod Validation & Lớp chắn đổi Backend (Anti-Corruption Layer) | ✅ **Resolved** | **Option A**: Zod Schema + `.transform()` làm Lớp Chắn tại `services/schema.ts`; Strict Fail-Fast ở Dev/Test, Soft-Warn + Graceful Fallback ở Production. |
| **04** | [04-decision-rsc-hydration-cache.md](./04-decision-rsc-hydration-cache.md) — Chiến lược Phối hợp RSC Fetching, Next.js Cache Tags & TanStack Query Hydration | ✅ **Resolved** | **Option A**: Server-First + TanStack Query Hydration (`useAppQuery`, `useAppMutation`, `useAppInfinite`) + Query Key Factory (`services/keys.ts`). |
| **05** | [05-decision-error-governance-observability.md](./05-decision-error-governance-observability.md) — Chuẩn hóa Error Model (`AppApiError`), Rate-Limit (`429`), Step-Up Auth & ESLint Governance cho 30 Devs | ✅ **Resolved** | **Option A**: Chuẩn hóa `AppApiError` + Smart Retry (chỉ GET, bỏ qua 429) + Auto-Toast / Step-Up Auth tại `useAppMutation` + Khóa cứng 3 luật ESLint trong `eslint.config.mjs`. |
| **06** | [06-decision-file-architecture.md](./06-decision-file-architecture.md) — Kiến trúc File & Thư mục Chi tiết (`src/networking/` & `src/modules/<domain>/services/`) | ✅ **Resolved** | **Option A**: 7 file đơn nhiệm (< 120 dòng/file) tại `src/networking/` + `QueryProvider.tsx` + Bộ 3 file chuẩn (`keys.ts`, `schema.ts`, `api.ts`) tại mỗi `modules/<domain>/services/`. |

---

## 🌤️ Fog of War
- **Fog cleared 100% ✅** — Toàn bộ 6/6 quyết định từ công nghệ lõi, cơ chế Cookie/Refresh, lớp chắn đổi Backend, phân vai Server/Client, xử lý lỗi/ESLint đến cấu trúc từng file đã hoàn tất. Sẵn sàng chuyển sang Phase 2 (`/to-spec`) và Phase 3 (`/to-tickets`) sau khi User duyệt Gate 1.
