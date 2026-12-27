# State Management (Zustand v5)

Quy chuẩn quản lý Client State cho dự án Trendify (Next.js 16 + React 19 + TanStack React Query v5 + Zustand v5).
Chi tiết quyết định kiến trúc xem tại `docs/adr/0007-client-state-management-architecture.md`.

---

## 1. Phễu Lọc 4 Cổng (Khi Nào Dùng Zustand, Khi Nào KHÔNG)

Mặc định **KHÔNG** tạo Store mới cho tới khi dữ liệu đi qua 3 cổng đầu tiên:

1. **Local UI (`useState`)**: Đóng/mở modal cục bộ, dropdown, state form $\rightarrow$ **0 Store**.
2. **Server Data (`React Query` / Server Components)**: Danh sách bài viết, bình luận, sản phẩm, đơn hàng, thông tin người dùng $\rightarrow$ **CẤM lưu vào Zustand**.
3. **URL State (`Search Params`)**: Bộ lọc, sắp xếp, từ khóa tìm kiếm cần giữ khi F5 / share link $\rightarrow$ **0 Store**.
4. **Zustand v5 (`@/store`)**: Chỉ dùng cho trạng thái thuần Client cần **sống xuyên qua lúc chuyển trang** (nháp bài đăng, bật/tắt loa video toàn Feed, món hàng tích chọn thanh toán) hoặc **kích hoạt từ file `.ts` ngoài React** (như `browser.ts`).

**Các dữ liệu CẤM lưu vào Store / Web Storage:**
- **Auth Token & PII nhạy cảm** (mật khẩu, số điện thoại, địa chỉ nhà, thẻ thanh toán).
- **Derived State** (giá trị tính toán suy ra được từ trường khác như `selectedCount = selectedIds.length` — hãy tính trực tiếp trong selector).
- **Non-Serializable Objects** (`File`, `Blob`, `Map`, `Set`, `Date`) trong `createPersistedStore` (chỉ giữ ở RAM store nếu cần).

---

## 2. Quy Hoạch 2 Tầng & Chống Đẻ Thừa File

- **Tầng 1 — Trạm trung tâm toàn App (`src/store/`)**:
  - Gọn đúng 4 file: `createStore.ts` (`createAppStore`, `createPersistedStore`, `resetAllSessionStores`), `useStoreHydrated.ts`, `system.ts` (store duy nhất của vỏ ứng dụng), và `index.ts`.
  - **Cấm** đưa state nghiệp vụ (Feed, Marketplace, Messenger...) vào `src/store/`.
- **Tầng 2 — Store Nghiệp vụ từng Module (`src/modules/<module>/stores/`)**:
  - Áp dụng **YAGNI**: Chỉ tạo khi tính năng thực sự cần dùng.
  - **Mặc định 1 Module = 1 file `<module>.store.ts`**. Chỉ tách file thứ 2 khi **khác trách nhiệm vòng đời** (`RAM` vs `localStorage`, `resetOnLogout: true` vs `false`, hoặc vượt giới hạn 150 dòng).

---

## 3. Cách Tạo & Sử Dụng Store Chuẩn (`@/store`)

- **Store trên RAM** (`resetOnLogout` mặc định `true` — tự đăng ký theo `name` trong `Map` chống tích tụ closure khi HMR và tự quét sạch khi Logout / `401`):
  ```ts
  import { createAppStore } from "@/store";

  export const useFeedStore = createAppStore<IFeedStore>(
    { name: "feed", resetOnLogout: true },
    (set) => ({
      activeVideoId: null,
      setActiveVideoId: (activeVideoId) => set({ activeVideoId }, false, "feed/setActiveVideoId"),
    }),
  );
  ```
- **Store lưu `localStorage` / `sessionStorage`** (tự chống lỗi Hydration Next.js 16, tự dọn JSON hỏng, chống race condition với Logout & ép khai báo `version`):
  - Dùng `createPersistedStore({ name, version, storage, partialize, resetOnLogout }, initializer)`.
  - Trong Client Component, gọi `const hydrated = useStoreHydrated(useMyPersistedStore);` trước khi render nhánh phụ thuộc Storage.
- **Đọc state trong React Component**:
  - Luôn truyền **Atomic Selector**: `const isOpen = useSystemStore((s) => s.isAuthDialogOpen);`
  - Khi cần chọn nhiều trường cùng lúc, bắt buộc bọc **`useShallow`** import từ `@/store`.
- **Đọc/ghi ngoài React (Interceptor, WebSocket)**: Import trực tiếp file store để tránh kéo `"use client"` qua barrel (ví dụ `import { useSystemStore } from "@/store/system"`) rồi gọi `useSystemStore.getState().openAuthDialog()`.

---

## 4. Hàng Rào ESLint Tự Động (`eslint.config.mjs`)

1. **Cấm** import trực tiếp `zustand` / `zustand/*` bên ngoài `src/store/**`.
2. **Cấm** gọi `use*Store()` không truyền đối số (`arguments.length === 0`).
3. **Cấm** import thọc sâu `@<module>/stores/*` từ `src/app/**` hoặc từ module khác.
