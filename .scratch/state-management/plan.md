# Implementation Plan: Hệ Thống Quản Lý Client State Với Zustand v5 (`state-management`)

- **Effort Slug**: `state-management`
- **Workflow**: [`.agents/workflows/epic-flow.md`](../../.agents/workflows/epic-flow.md)
- **Spec**: [`spec.md`](./spec.md)
- **ADR**: [`docs/adr/0007-client-state-management-architecture.md`](../../docs/adr/0007-client-state-management-architecture.md)

---

## 1. File Structure (Cấu trúc File Tạo mới & Chỉnh sửa)

### Tạo mới (`Create`)
- `src/store/registry.ts` — Sổ đăng ký hàm khôi phục phiên (`registerSessionReset`, `resetAllSessionStores`, `clearSessionResetRegistryForTests`).
- `src/store/createAppStore.ts` — Khuôn tạo Store trên RAM tích hợp `devtools` (chỉ bật ở `development`) + tự động đăng ký vào `registry.ts`.
- `src/store/createPersistedStore.ts` — Khuôn tạo Store lưu `localStorage` / `sessionStorage` tích hợp lazy SSR-safe storage, `skipHydration: true`, tiền tố `trendify:<name>`, bắt buộc `version: number`, và tự xóa cả RAM lẫn Web Storage khi Logout/`401`.
- `src/store/useStoreHydrated.ts` — Hook React 19 dựa trên `useSyncExternalStore` kích hoạt `rehydrate()` sau mount mà không vi phạm rule `react-hooks/set-state-in-effect`.
- `src/store/system.store.ts` — Store vỏ ứng dụng toàn cục (`useSystemStore`: `isSessionExpiredOpen`, `openSessionExpiredDialog`, `closeSessionExpiredDialog`).
- `src/store/index.ts` — Barrel công khai của `@/store` (kèm re-export `useShallow` từ `"zustand/react/shallow"`).
- `.agents/rules/state-management.md` — Quy chuẩn sử dụng Zustand v5 ngắn gọn cho đội ngũ và AI Agent.
- `tests/store/core-store.test.tsx` — Unit & SSR Hydration test cho `registry`, `createAppStore`, `createPersistedStore`, `useStoreHydrated`.
- `tests/store/system.store.test.ts` — Unit test cho `useSystemStore`.
- `tests/types/store-governance.test.ts` — Contract test khóa cấu hình ESLint Governance của Zustand.

### Chỉnh sửa (`Modify`)
- `package.json` & `yarn.lock` — Thêm dependency `zustand` (`^5.0.0`).
- `src/networking/adapters/browser.ts` — Xóa 2 `TODO`, nối `resetAllSessionStores()` vào `clearClientSessionState()` và `useSystemStore.getState().openSessionExpiredDialog()` vào `openSessionExpiredDialog()`.
- `tests/networking/adapters/browser.test.ts` — Bổ sung kiểm thử xác nhận `handleSessionExpired` vừa xóa React Query cache, vừa reset toàn bộ session stores, vừa mở `isSessionExpiredOpen` khi `expiredAction === "dialog"`.
- `eslint.config.mjs` — Thêm 3 quy tắc quản trị Zustand (khóa import `zustand` ngoài `src/store/**`, khóa gọi `use*Store()` 0 đối số, khóa import chéo `@<module>/stores/*` từ bên ngoài module đó).

---

## 2. Interfaces & Contracts

- **Task 01 Produces**:
  - `registerSessionReset(resetFn: () => void): () => void`
  - `resetAllSessionStores(): void`
  - `createAppStore<TStore extends object>(options: IAppStoreOptions, initializer): UseBoundStore<StoreApi<TStore>>`
  - `createPersistedStore<TStore extends object, TPersisted = Partial<TStore>>(options: IPersistedStoreOptions<TStore, TPersisted>, initializer)`
  - `useStoreHydrated(store: IPersistedStoreLike): boolean`
  - `useShallow` (re-export từ `"zustand/react/shallow"`)
- **Task 02 Consumes Task 01 & Produces**:
  - `ISystemStore` & `useSystemStore` (`src/store/system.store.ts`)
  - Hoàn thiện `clearClientSessionState()` và `openSessionExpiredDialog()` trong `src/networking/adapters/browser.ts`
- **Task 03 Consumes Task 01 + 02 & Produces**:
  - 3 ESLint Governance Rules trong `eslint.config.mjs` + `.agents/rules/state-management.md` + `tests/types/store-governance.test.ts`

---

## 3. Global Constraints

- **Tech Stack**: Next.js 16.3.8 + React 19.2.8 + TypeScript 5 Strict + Zustand v5 + Vitest 5 (`environment: "node"`).
- **Naming & Clean Code (`clean-code.md`)**:
  - Interfaces dùng tiền tố `I` (`IAppStoreOptions`, `IPersistedStoreOptions`, `ISystemStore`), Type Aliases dùng tiền tố `T` (`TStorageType`).
  - Mọi file `.ts` helper bắt buộc `≤ 150 dòng`; không dùng `any`; mọi khối `catch` fallback an toàn phải có comment giải thích rõ lý do.
- **Performance (`vercel-react-best-practices`)**:
  - Không thêm bất kỳ `<Provider>` nào vào Root Layout để giữ cây RSC tinh khiết.
  - Bắt buộc đọc state qua selector hoặc `useShallow`.

---

## 4. Review Focus (5 Failure Modes Ngầm Định Cần Kiểm Chứng)

1. **Mất hàm Action sau khi Reset**: Nếu gọi `setState(dataOnly, true)` (`replace = true`) với object thiếu hàm action, các hàm trong store sẽ bị xóa sạch. Giải pháp: dùng `store.setState(store.getInitialState(), true)` bản địa của Zustand v5 để khôi phục 100% dữ liệu gốc mà vẫn giữ nguyên toàn bộ hàm action.
2. **Đánh giá `window` quá sớm trong `createPersistedStore`**: `createJSONStorage` gọi hàm lấy storage ngay lúc nạp module. Trong Next.js SSR hoặc Vitest (`environment: "node"`), `window` chưa tồn tại ở thời điểm import. Giải pháp: viết `createSafeWebStorage` tra cứu `window.localStorage` / `window.sessionStorage` động ở từng lệnh đọc/ghi kèm `try/catch` chống tràn bộ nhớ (`QuotaExceededError` / Safari Private Mode).
3. **Thứ tự chạy trong `handleSessionExpired("dialog")`**: `clearClientSessionState()` chạy trước để reset tất cả store về mặc định, ngay sau đó `openSessionExpiredDialog()` mới bật `isSessionExpiredOpen = true` — đảm bảo cờ mở dialog không bị chính lệnh reset đè tắt mất.
4. **Lỗi ESLint React 19 `react-hooks/set-state-in-effect`**: Không dùng `useState` + `setHydrated(true)` đồng bộ trong `useEffect`. Thay bằng `useSyncExternalStore` với `getServerSnapshot = () => false`.
5. **Chặn nhầm alias nội bộ cùng Module**: Rule ESLint chặn `@<module>/stores/*` phải được cấu hình thông minh theo từng phân hệ để các file bên trong `src/modules/feed/**` vẫn import được `@feed/stores/*`, chỉ chặn khi `src/app/**` hoặc module khác (`@marketplace/**`) chọc sang `@feed/stores/*`.

---

## 5. Step-by-Step Tasks (TDD Cycle)

### Task 01: Cài đặt Zustand v5 & Xây dựng Core Store Engine (`Ticket 01`)

- [ ] **Step 1**: Cài đặt `zustand` (`yarn add zustand`) và viết failing test tại `tests/store/core-store.test.tsx` kiểm tra `createAppStore`, `resetAllSessionStores` (`resetOnLogout: true` vs `false` + giữ nguyên action sau reset), `createPersistedStore` (`trendify:` prefix, `version`, xóa storage khi reset), và `useStoreHydrated` (`renderToString` trả về `false`).
- [ ] **Step 2**: Chạy `./node_modules/.bin/vitest run tests/store/core-store.test.tsx` $\rightarrow$ xác nhận **FAIL** (chưa có các file trong `src/store/`).
- [ ] **Step 3**: Triển khai tối giản và sạch sẽ:
  - `src/store/registry.ts`
  - `src/store/createAppStore.ts`
  - `src/store/createPersistedStore.ts`
  - `src/store/useStoreHydrated.ts`
  - `src/store/index.ts`
- [ ] **Step 4**: Chạy `./node_modules/.bin/vitest run tests/store/core-store.test.tsx` & `./node_modules/.bin/tsc --noEmit` $\rightarrow$ xác nhận **PASS**.

---

### Task 02: Xây dựng `system.store.ts` & Kết nối `browser.ts` (`Ticket 02`)

- [ ] **Step 1**: Viết failing test tại `tests/store/system.store.test.ts` và bổ sung test case vào `tests/networking/adapters/browser.test.ts` kiểm tra khi gọi `handleSessionExpired("dialog")`: xóa sạch một session store mẫu, xóa `QueryClient` cache, và bật `useSystemStore.getState().isSessionExpiredOpen === true`.
- [ ] **Step 2**: Chạy `./node_modules/.bin/vitest run tests/store/system.store.test.ts tests/networking/adapters/browser.test.ts` $\rightarrow$ xác nhận **FAIL**.
- [ ] **Step 3**: Triển khai:
  - Tạo `src/store/system.store.ts` và export từ `src/store/index.ts`.
  - Cập nhật `src/networking/adapters/browser.ts` (`clearClientSessionState` & `openSessionExpiredDialog`).
- [ ] **Step 4**: Chạy lại test & `./node_modules/.bin/tsc --noEmit` $\rightarrow$ xác nhận **PASS**.

---

### Task 03: Kích hoạt 3 Hàng rào ESLint Governance & Tài liệu Quy chuẩn (`Ticket 03`)

- [ ] **Step 1**: Viết failing contract test tại `tests/types/store-governance.test.ts` kiểm tra sự hiện diện của 3 rule bảo vệ Zustand trong `eslint.config.mjs` và file `.agents/rules/state-management.md`.
- [ ] **Step 2**: Chạy `./node_modules/.bin/vitest run tests/types/store-governance.test.ts` $\rightarrow$ xác nhận **FAIL**.
- [ ] **Step 3**: Triển khai:
  - Cập nhật `eslint.config.mjs` (3 hàng rào ESLint Zustand + mở khóa `no-restricted-imports` cho `src/store/**`).
  - Tạo `.agents/rules/state-management.md`.
- [ ] **Step 4**: Chạy toàn bộ `./node_modules/.bin/tsc --noEmit`, `./node_modules/.bin/eslint`, kiểm thử giả lập ESLint `--stdin`, và `./node_modules/.bin/vitest run` $\rightarrow$ xác nhận **PASS 100%**.
