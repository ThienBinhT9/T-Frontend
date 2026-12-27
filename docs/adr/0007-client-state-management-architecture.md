# ADR 0007: Kiến Trúc Quản Lý Client State Với Zustand v5 (Next.js 16 + React 19)

- **Trạng thái**: Accepted
- **Ngày**: 2026-11-15
- **Liên quan**: [ADR 0004](./0004-auth-session-architecture.md), [ADR 0005](./0005-react-query-architecture.md)
- **Wayfinder Map**: [`.scratch/state-management/tasks/00-map.md`](../../.scratch/state-management/tasks/00-map.md)

---

## 1. Bối cảnh (Context)

Dự án **Trendify** (~500,000 MAU, nền tảng lai Social Media + Marketplace Buyer) sử dụng Next.js 16 App Router, React 19, Cookie-First Auth (`src/proxy.ts`) và TanStack React Query v5 cho toàn bộ Server State (~85% dữ liệu ứng dụng).

Hệ thống cần một kiến trúc **Client State Management** tinh gọn, dễ hiểu, không over-engineering và an toàn với SSR/RSC để xử lý phần trạng thái thuần Client sống xuyên chuyển trang hoặc kích hoạt từ ngoài cây React (`browserAdapter`).

---

## 2. Các Quyết Định Kiến Trúc (Decisions)

### 2.1. Lựa chọn Thư viện Lõi & Phễu Lọc 4 Tầng (Decision #01)
- Chọn **`zustand` v5** (~1.1KB min+gzip) làm thư viện quản lý Client State tiêu chuẩn duy nhất của dự án.
- **Phễu lọc bắt buộc trước khi tạo Store**:
  1. Trạng thái đóng/mở cục bộ trong 1 Component/Modal $\rightarrow$ dùng `useState` (0 Store).
  2. Dữ liệu từ API Backend $\rightarrow$ dùng Server Components / TanStack React Query v5 (0 Store — **cấm** lưu API cache vào Zustand).
  3. Bộ lọc / tìm kiếm cần giữ trên link $\rightarrow$ dùng URL Search Params (0 Store).
  4. Chỉ khi trạng thái là thuần Client và cần sống xuyên chuyển trang hoặc gọi từ file `.ts` ngoài React $\rightarrow$ mới dùng Zustand (**cấm** lưu Auth Token & PII).

### 2.2. Quy hoạch 2 Tầng Đối Xứng & Quy tắc "Mặc định 1 File Store" (Decision #02)
- **Tầng 1 — Trạm trung tâm toàn App (`src/store/`)**:
  - Chứa máy móc hạ tầng cố định (`registry.ts`, `createAppStore.ts`, `createPersistedStore.ts`, `index.ts`).
  - Chứa Store cấp hệ thống / khung vỏ ứng dụng toàn cục: mặc định gom trong **1 file `system.store.ts`** (phục vụ cảnh báo hết hạn phiên từ `browser.ts`, Step-Up Auth, trạng thái khung vỏ chung). Cấm đưa state nghiệp vụ vào `src/store/`.
- **Tầng 2 — Nghiệp vụ Phân hệ (`src/modules/<module>/stores/`)**:
  - Áp dụng YAGNI: chỉ tạo khi triển khai tính năng thực tế cần dùng.
  - **Quy tắc chống tách vụn file**: Mỗi module mặc định chỉ có **1 file `<module>.store.ts`**. Chỉ tách sang file thứ 2 khi **khác trách nhiệm vòng đời** (ví dụ: `RAM` vs `localStorage`, `resetOnLogout: true` vs `false`, hoặc file vượt quá 150 dòng).

### 2.3. An toàn SSR trên Next.js 16 & Chống Lỗi Hydration Mismatch (Decision #03)
- Sử dụng Client Singleton Store (`createAppStore`) khởi tạo từ hằng số tĩnh `initialState` (0 `<Provider>`, 0 rò rỉ SSR, hỗ trợ `.getState()` ngoài React; lược bỏ hoàn toàn các lớp bọc Context/Scoped Store chưa có nhu cầu thực tế).
- Với dữ liệu nháp/tùy chọn cần lưu qua F5 (`createPersistedStore`): tự động bọc SSR-safe JSON storage + cơ chế Hydration-Safe (`skipHydration: true` + auto-rehydrate sau mount), ép buộc `version: number` và tiền tố `trendify:<name>`.

### 2.4. Tự động Dọn Phiên (`resetAllSessionStores`), DevTools & 3 Rào chắn ESLint (Decision #04)
- **Self-Registering Session Reset**: Mặc định `resetOnLogout = true` tự động đăng ký hàm khôi phục `initialState` (và xóa Web Storage nếu có) vào `src/store/registry.ts`. Tích hợp trực tiếp `resetAllSessionStores()` và `useSystemStore.getState().openSessionExpiredDialog()` vào `src/networking/adapters/browser.ts`.
- **DevTools tự động**: Chỉ bật middleware `devtools` khi `process.env.NODE_ENV === "development"`.
- **3 Hàng rào ESLint (`eslint.config.mjs`)**:
  1. Cấm `import ... from "zustand"` trực tiếp ngoài `src/store/**`.
  2. Cấm gọi `use*Store()` không đối số (`arguments.length === 0`) để bắt buộc dùng Atomic Selector hoặc `useShallow`.
  3. Cấm import thọc sâu chéo module vào `@*/stores/*`.

---

## 3. Hệ quả (Consequences)
- **Tích cực**: Kiến trúc siêu mỏng (< 90 dòng code lõi), dễ đọc hiểu trong 2 phút, không đẻ thừa file, không rò rỉ dữ liệu giữa 2 tài khoản khi Logout/`401`, không lỗi Hydration Mismatch trên Next.js 16, và tự động chặn lỗi re-render bằng ESLint.
- **Ràng buộc**: Mọi store mới phải tạo qua khuôn mẫu tại `@/store` và luôn đọc qua selector trong React Component.
