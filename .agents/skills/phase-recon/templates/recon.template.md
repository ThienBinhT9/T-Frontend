# Reconnaissance Snapshot — `<effort-slug>`

- **Ngày quét:** `YYYY-MM-DD`
- **Luồng điều phối:** `<flow-epic | flow-feature-large | flow-feature-medium>`
- **Người thực hiện:** Main Agent + `` `codebase-scout` ``

---

## 1. System Boundary & Ubiquitous Language Check

- **Bounded Context:** `[Social Media | Marketplace Buyer | Cả hai]`
- **Kiểm tra loại trừ Seller Center:** `[PASS — Không chứa nghiệp vụ quản trị Shop/Kho/Payout của Seller Center | BLOCKED — Vi phạm ranh giới]`
- **Thuật ngữ chuẩn từ `docs/CONTEXT.md`:**
  - `<Thuật ngữ 1>`: `<Định nghĩa áp dụng trong phạm vi tính năng>`
- **ADRs & Docs liên quan:**
  - `docs/adr/000X-...`: `<Ràng buộc kiến trúc rút ra>`

---

## 2. Blast-Radius Matrix (Phạm Vi Ảnh Hưởng)

| Phân lớp | Module / Đường dẫn thật | Trạng thái hiện tại | Mức độ tác động dự kiến |
|---|---|---|---|
| **Primary Module** | `src/modules/<module>/` | `<Đã có / Tạo mới>` | `<Sửa schema, api, UI...>` |
| **Thin Routing Shell** | `src/app/[locale]/...` | `<Đã có / Tạo mới>` | `<RSC Prefetch + Route Registry>` |
| **Cross-Module Barrel** | `src/modules/<other>/index.ts` | `<Đang export gì>` | `<Không đổi / Mở rộng contract>` |
| **Shared Infrastructure** | `src/config/routes.ts`, `src/proxy.ts`, `src/config/i18n.ts` | `<Hiện trạng>` | `<Đăng ký route access / i18n namespace>` |

---

## 3. Reusable Trendify Assets & Primitives (Tái Sử Dụng Bắt Buộc)

- **UI & Typography:** `<Text />`, `<AppLink />`, `appToast`, `<ViewportGate />`, `<danh sách components có sẵn tại src/components/...>`
- **Networking & Query:** `httpClient`, `runServerAction`, `unwrapServerAction`, `useAppQuery`, `useAppMutation`, `<module>Queries`
- **State & Session:** `<Không cần Zustand store / Tái sử dụng store nào / useRequireAuth() / useStoreHydrated()>`
- **Existing Test Seams:** `tests/modules/<module>/...`

---

## 4. Ràng Buộc Kiến Trúc & ESLint Guardrails Cần Lưu Ý

- **RSC vs Leaf Client Boundary:** `<Vùng nào giữ 0KB JS trên Server, vùng lá nào gắn "use client">`
- **Identity & Access Tier:** `<Route thuộc public / guest / private; hành vi cho Anonymous guest_id vs Standard User JWT>`
- **Hydration & Design Guardrails:** `<Chống window.innerWidth, localStorage trần, thẻ h1-h6/p trần, mã màu hex>`
- **i18n Parity:** `<Namespace vi/en sẽ cập nhật>`

---

## 5. Open Unknowns (Đầu Vào Cho `phase-wayfinder` / `phase-grill`)

1. **[Unknown #1 — Mức độ Cao]:** `<Điểm chưa rõ cần chốt với User>`
2. **[Unknown #2 — Mức độ Trung bình]:** `<Điểm đánh đổi sản phẩm / UX edge-case>`
