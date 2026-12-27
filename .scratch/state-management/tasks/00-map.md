# Wayfinder Map: Client State Management Architecture (`state-management`)

- **Effort Slug**: `state-management`
- **Workflow**: [`.agents/workflows/epic-flow.md`](../../../.agents/workflows/epic-flow.md)
- **ADR**: [`docs/adr/0007-client-state-management-architecture.md`](../../../docs/adr/0007-client-state-management-architecture.md)
- **Trạng thái**: ✅ Phase 1 Completed (Đã tinh giản chống Over-engineering) — Chờ duyệt tại Approval Gate 1

---

## 1. Destination (Toàn Bộ Kiến Trúc Đích — Gọn Sạch & Thực Chiến)

Thiết lập kiến trúc **Client State Management** bằng **Zustand v5** cho **Trendify** (Next.js 16 + React 19 + TanStack Query v5):

### Trụ cột 1: Phân vai dữ liệu 4 ngăn rõ ràng (Không chồng chéo)
- **Local UI (`useState`)**: Đóng/mở modal, dropdown, form tại chỗ (~50% tính năng).
- **Server State (`React Query` + RSC)**: Mọi dữ liệu API như bài viết, sản phẩm, user (~35% tính năng — **cấm** nhét vào Zustand).
- **URL State (`Search Params`)**: Bộ lọc, tìm kiếm, tab cần giữ khi F5 / share link (~10% tính năng).
- **Zustand v5 (~1.1KB)**: Chỉ giữ **~5% trạng thái Client sống xuyên chuyển trang hoặc kích hoạt từ file `.ts` ngoài React** (như `browser.ts`). **Cấm** lưu Token hoặc thông tin cá nhân nhạy cảm (PII).

### Trụ cột 2: Cấu trúc 2 Tầng đối xứng & Quy tắc "Mặc định 1 File Store"
- **Tầng 1 — Trạm trung tâm toàn App (`src/store/`)**:
  - **Máy móc hạ tầng cố định**:
    - `registry.ts`: Sổ đăng ký tự động dọn sạch state khi Logout / hết phiên `401`.
    - `createAppStore.ts`: Khuôn tạo Store trên RAM (tự bật Redux DevTools ở môi trường Dev + tự đăng ký reset).
    - `createPersistedStore.ts`: Khuôn tạo Store lưu `localStorage`/`sessionStorage` chống lỗi đỏ Hydration của Next.js 16 + bắt buộc `version` (nếu chọn Mức 1; hoặc để dành khi cần nếu chọn Mức 2).
  - **Store Vỏ Ứng Dụng toàn cục**: Mặc định gom gọn trong **1 file `system.store.ts`** (chứa công tắc cấp hệ thống như `isSessionExpiredOpen` gọi từ `browser.ts`, hoặc trạng thái khung vỏ chung). Cấm đưa nghiệp vụ vào `src/store/`.
- **Tầng 2 — Store Nghiệp vụ từng Module (`src/modules/<module>/stores/`)**:
  - Áp dụng **YAGNI**: Chỉ tạo khi làm tới tính năng thực tế cần dùng (nhiều module như `@auth`, `@profile`, `@settings`, `@insights` có thể có **0 store**).
  - **Quy tắc chống đẻ thừa file**: Mỗi module **mặc định chỉ tạo 1 file `<module>.store.ts`**; chỉ tách sang file thứ 2 khi **khác trách nhiệm vòng đời** (`RAM` vs `localStorage`, `resetOnLogout: true` vs `false`, hoặc vượt 150 dòng).

### Trụ cột 3: Nối dây Tự động với Tầng Mạng (`browser.ts`)
- Khi bất kỳ store nào có `resetOnLogout: true` (mặc định) được tải lên, nó **tự động ghi tên vào `src/store/registry.ts`**.
- Hoàn thiện 2 điểm chờ trong `src/networking/adapters/browser.ts`:
  - `clearClientSessionState()` gọi `resetAllSessionStores()` $\rightarrow$ quét sạch mọi dữ liệu nháp của tài khoản cũ trong 1 dòng lệnh.
  - `openSessionExpiredDialog()` gọi `useSystemStore.getState().openSessionExpiredDialog()`.

### Trụ cột 4: 3 Hàng rào ESLint tự động (`eslint.config.mjs`)
1. Cấm `import ... from "zustand"` trực tiếp ngoài `src/store/**` (ép mọi store đi qua khuôn chuẩn `@/store`).
2. Cấm gọi `use*Store()` **không truyền selector** (`arguments.length === 0`) để chống lỗi re-render thừa làm tụt FPS.
3. Cấm Module A import thọc sâu vào `@moduleB/stores/*` của Module B.

---

## 2. Danh Sách Decision Tickets (4/4 Resolved)

| ID | Chủ đề quyết định | Quyết định đã chốt | File | Trạng thái |
| :--- | :--- | :--- | :--- | :--- |
| **01** | Lựa chọn thư viện lõi | Chọn **Zustand v5** (`~1.1KB` gzipped) bổ khuyết cho TanStack Query v5 | [01-decision-state-library-choice.md](./01-decision-state-library-choice.md) | ✅ Resolved |
| **02** | Topology & Quy tắc tách file | 2 Tầng (`src/store/` + `src/modules/<module>/stores/`) + Mặc định **1 file store/module**, chỉ tách khi khác vòng đời | [02-decision-store-topology-and-modular-boundaries.md](./02-decision-store-topology-and-modular-boundaries.md) | ✅ Resolved |
| **03** | Next.js 16 SSR & Hydration | Client Singleton (`createAppStore`) + `createPersistedStore` chống Hydration Mismatch (đã lược bỏ `createScopedStore` rườm rà) | [03-decision-nextjs-ssr-and-persistence-hydration.md](./03-decision-nextjs-ssr-and-persistence-hydration.md) | ✅ Resolved |
| **04** | Auto-Reset `browser.ts`, DevTools & ESLint | Tự động đăng ký `resetAllSessionStores()` + Dev-only `devtools` + 3 rule ESLint + Xây `system.store.ts` nối vào `browser.ts` | [04-decision-session-reset-devtools-and-guardrails.md](./04-decision-session-reset-devtools-and-guardrails.md) | ✅ Resolved |

---

## 3. Fog of War (Vùng Chưa Xác Định)

- ✅ **Fog Cleared (0 vùng mù).**
