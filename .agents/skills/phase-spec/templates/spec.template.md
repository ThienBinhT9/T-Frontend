# Technical Specification — `<effort-slug>`

- **Trạng thái:** `Draft | Red-Team Verified | Gate 2 Approved`
- **Tài liệu nguồn:** `` `./recon.md` `` (và `` `./tasks/00-map.md` `` nếu thuộc Epic)
- **Bounded Context:** `[Social Media | Marketplace Buyer]` (Xác nhận loại trừ 100% Seller Center)

---

## 1. Problem Statement & Non-Goals

### 1.1. Problem Statement
`<Mô tả nỗi đau/nhu cầu nghiệp vụ cần giải quyết và tác động tới người dùng Trendify (~500,000 MAU)>`

### 1.2. Non-Goals (Ngoài Phạm Vi)
- `<Không bao gồm nghiệp vụ quản trị Seller Center>`
- `<Các hạng mục chủ đích không làm trong đợt này>`

---

## 2. Solution Overview

`<Mô tả giải pháp tổng thể, luồng trải nghiệm người dùng đầu-cuối và sơ đồ Mermaid nếu cần>`

---

## 3. User Stories & Edge-Case Matrix

- **`US-01`:** Là `<Anonymous User (guest_id) | Standard User>`, tôi muốn `<hành động>` để `<kết quả>`, với tiêu chí:
  - *Happy Path:* `<Luồng chuẩn>`
  - *Identity / Auth Edge:* `<Hành vi khi chưa đăng nhập trên route public (useRequireAuth -> Auth Dialog) hoặc hết hạn phiên 401>`
  - *Error / Rate-Limit / Empty:* `<Xử lý HTTP 429, lỗi mạng qua appToast, Skeleton loading & Empty state>`

---

## 4. Implementation Decisions (Trendify Architecture Blueprint)

### 4.1. Module Structure & Cross-Module Contracts
- **Module chủ quản:** `src/modules/<module>/`
- **Thin Routing Shell:** `src/app/[locale]/...`
- **Public Surface (`index.ts`):** `<Danh sách types/constants/routes xuất công khai — không lộ "use client" internals>`

### 4.2. Next.js 16 RSC vs Leaf `"use client"` & Hydration Safety
- **Server Components (0KB JS):** `<Pages, Layouts, danh sách tĩnh, Text>`
- **Leaf Client Islands (`"use client"`):** `<Các nút/form tương tác nhỏ nhất>`
- **Streaming & Hydration Guardrails:** `<Promise.all + Suspense; dùng CSS responsive hoặc ViewportGate; useStoreHydrated cho persisted store>`

### 4.3. Networking, Zod v4 & Identity (`guest_id` / HttpOnly JWT)
- **`services/schema.ts`:** `<Zod v4 schemas & DTOs>`
- **`services/api.ts`:** `<Endpoints gọi qua httpClient kèm AbortSignal>`
- **`services/actions.ts`:** `<"use server" actions validate Zod v4 + runServerAction>`
- **`services/query.ts`:** `<QUERY_KEYS, MUTATION_KEYS, queryOptions, mutationOptions + unwrapServerAction>`

### 4.4. State Management (4-Gate Justification)
- **Gate 1 (`useState`):** `<State UI cục bộ>`
- **Gate 2 (`React Query`):** `<Server cache — cấm chép sang Zustand>`
- **Gate 3 (`URL searchParams`):** `<Filter / Sort / Tab cần giữ khi F5>`
- **Gate 4 (`Zustand v5`):** `<Không cần store mới | createAppStore / createPersistedStore kèm version & resetOnLogout>`

### 4.5. Routing Registry & i18n Parity (`vi` / `en`)
- **Route Descriptor (`<MODULE>_ROUTES`):** `path: "<...>"`, `access: "<public | guest | private>"` (đăng ký vào `APP_ROUTES` & `src/proxy.ts`)
- **Navigation:** `<AppLink>` / `<ExternalLink>` / `useAppRouter`
- **Từ điển `next-intl`:** `<Đồng bộ tuyệt đối key trong .vi.json và .en.json>`

### 4.6. Design System (2-Tier OKLCH & `<Text />`)
- **Semantic Tokens:** `<bg-card, text-foreground, bg-primary, border-border... — 0 mã hex>`
- **Typography:** `<Các biến thể của component Text; dùng font="mono" tabular cho giá tiền/con số>`

---

## 5. Testing Decisions (`tests/` Mirror)

| Ưu tiên Seam | File Test tại `tests/` | Nội dung kiểm chứng cốt lõi | Chiến lược biên Mock |
|---|---|---|---|
| `1 — Schema` | `tests/modules/<module>/services/schema.test.ts` | `<Hợp lệ / Lỗi biên Zod v4>` | `0 Mock (Real Zod)` |
| `2/3 — Service / Hook` | `tests/modules/<module>/...` | `<Luồng thành công, lỗi 401/429>` | `Mock tại biên httpClient` |
| `4/5 — UI / Contract` | `tests/modules/<module>/...` | `<Nhánh render quan trọng / Route parity>` | `Real components + providers` |

- **Không viết unit test cho:** `<Thin page wrappers tại src/app/**, layout CSS thuần>`

---

## 6. Red-Team Pre-Mortem Audit Log (`spec-critic`)

| # | Trục kiểm toán | Lỗ hổng phát hiện ở bản nháp | Mức độ | Giải pháp đã tự vá vào Spec |
|---|---|---|---|---|
| 1 | `<RSC / Auth / Hydration / UX / Test>` | `<Mô tả rủi ro>` | `BLOCKER / MAJOR / MINOR` | `<Đã cập nhật tại mục 4.X>` |
