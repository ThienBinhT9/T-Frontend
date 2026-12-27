# Đặc Tả Kỹ Thuật (Specification): Hệ Thống Quản Lý Client State Với Zustand v5 (`state-management`)

- **Effort Slug**: `state-management`
- **Workflow**: [`.agents/workflows/epic-flow.md`](../../.agents/workflows/epic-flow.md)
- **Decisions Reference**: [Wayfinder Map](./tasks/00-map.md) & [ADR 0007](../../docs/adr/0007-client-state-management-architecture.md)

---

## 1. Problem Statement (Vấn đề từ góc nhìn User & Developer)

Trong nền tảng lai **Social Media + Marketplace Buyer** như **Trendify** (~500,000 MAU), mặc dù ~85% dữ liệu từ Server đã được đảm nhiệm bởi **Server Components + TanStack React Query v5** ([ADR 0005](../../docs/adr/0005-react-query-architecture.md)) và phiên đăng nhập nằm trong **HttpOnly Cookies** ([ADR 0004](../../docs/adr/0004-auth-session-architecture.md)), hệ thống vẫn còn thiếu mảnh ghép quản lý **Client State xuyên tầng**:

1. **Tầng Mạng không thể bật UI hoặc dọn sạch dữ liệu phiên cũ**: Trong `src/networking/adapters/browser.ts` hiện đang bỏ ngỏ 2 `TODO` quan trọng tại `clearClientSessionState()` và `openSessionExpiredDialog()`. Khi phiên hết hạn (`401`), file `.ts` thuần bên ngoài cây React chưa có công tắc bật Popup thông báo hết phiên cũng như cơ chế quét sạch dữ liệu nháp của tài khoản cũ trên trình duyệt dùng chung.
2. **Mất trạng thái khi điều hướng giữa các trang**: Các trạng thái thuần trình duyệt như bật/tắt âm lượng video trên Feed, bài viết đang gõ dở kèm tiến trình upload, hay danh sách sản phẩm vừa tích chọn ở Giỏ hàng chuyển sang Thanh toán sẽ bị mất nếu chỉ dùng `useState` cục bộ.
3. **Rủi ro lỗi Hydration & Suy giảm hiệu năng khi dùng Zustand tự do trên Next.js 16**: Nếu lập trình viên tự gọi `zustand` trần ở từng nơi mà không có khuôn chuẩn, dự án rất dễ gặp lỗi đỏ màn hình **React 19 Hydration Mismatch** khi đọc `localStorage`, quên đánh `version` gây sập trang trên máy khách cũ, quên xóa state khi Logout, hoặc gọi `use*Store()` không truyền selector gây re-render dây chuyền.

---

## 2. Solution (Giải pháp kiến trúc)

Thiết lập kiến trúc **Client State Management** siêu gọn (~85 dòng code lõi) dựa trên **Zustand v5** (`zustand` ~1.1KB min+gzip) gồm 4 trụ cột:

1. **Khuôn Tạo Store Chuẩn Hóa tại Trạm Trung Tâm (`src/store/`)**:
   - `registry.ts`: Sổ đăng ký hàm dọn dẹp tự động (`resetAllSessionStores()`).
   - `createAppStore.ts`: Khuôn tạo Store trên RAM, tự động bật Redux DevTools ở môi trường `development` và tự động đăng ký xóa state khi Logout (`resetOnLogout: true` mặc định).
   - `createPersistedStore.ts` + `useStoreHydrated.ts`: Khuôn tạo Store lưu `localStorage` / `sessionStorage` an toàn với Next.js 16 SSR (`skipHydration: true` + `useSyncExternalStore` rehydrate sau mount), ép buộc khai báo `version: number` trên TypeScript và gắn tiền tố `trendify:<name>`.
2. **Quy hoạch 2 Tầng Đối Xứng & Chống Đẻ Thừa File**:
   - `src/store/system.store.ts`: Store toàn cục duy nhất của khung vỏ ứng dụng (`useSystemStore`), quản lý các công tắc hệ thống như `isSessionExpiredOpen`.
   - `src/modules/<module>/stores/<module>.store.ts`: Dành cho nghiệp vụ từng phân hệ trong tương lai (theo nguyên lý YAGNI, mặc định **1 file store / module**, chỉ tách file khi khác vòng đời lưu trữ/reset hoặc vượt 150 dòng).
3. **Tích hợp Liền Mạch với `browserAdapter` (`src/networking/adapters/browser.ts`)**:
   - Hoàn thiện `clearClientSessionState()` gọi `resetAllSessionStores()` và `openSessionExpiredDialog()` gọi `useSystemStore.getState().openSessionExpiredDialog()`.
4. **3 Hàng Rào Quản Trị Tự Động bằng ESLint (`eslint.config.mjs`)**:
   - Cấm `import` trực tiếp `zustand` bên ngoài `src/store/**`.
   - Cấm gọi `use*Store()` rỗng `0` đối số (bắt buộc truyền Atomic Selector hoặc `useShallow`).
   - Cấm import thọc sâu chéo module vào `@*/stores/*`.

---

## 3. User Stories

- **US-01 (Session Privacy on Shared Devices)**: Là người dùng Trendify trên máy tính dùng chung, khi tôi đăng xuất hoặc hết hạn phiên (`401`), toàn bộ dữ liệu nháp tạm thời trên RAM và Web Storage của tôi phải tự động bị xóa sạch để người dùng kế tiếp không thể nhìn thấy.
- **US-02 (Seamless Session Expiry Prompt)**: Là người dùng đang gõ dở nội dung mà token hết hạn (chế độ `expiredAction: "dialog"`), hệ thống bật thông báo hết hạn phiên ngay trên màn hình thông qua `useSystemStore` thay vì văng lỗi ngầm.
- **US-03 (Zero-Boilerplate Store Creation)**: Là lập trình viên phát triển module `@feed` hoặc `@marketplace`, tôi chỉ cần gọi `createAppStore` hoặc `createPersistedStore` trong ~15 dòng code là tự động có sẵn Redux DevTools, chống lỗi Hydration Mismatch của Next.js 16 và tự động dọn phiên khi Logout mà không cần sửa `src/store/` hay `browser.ts`.
- **US-04 (Automated Performance Guardrails)**: Là Tech Lead, khi bất kỳ lập trình viên nào vô tình viết `useFeedStore()` thiếu selector hoặc import chéo store nội bộ của module khác, ESLint lập tức báo đỏ ngay trên trình soạn thảo.

---

## 4. Implementation Decisions

### 4.1. Module Dependency Map

```text
src/modules/<module>/stores/*.store.ts ──(tự đăng ký)──▶ src/store/ (registry, createAppStore, createPersistedStore, system.store)
                                                              ▲
src/networking/adapters/browser.ts ──────(gọi tĩnh)───────────┘
```

- `src/store/` chỉ phụ thuộc `zustand` và `react` — **không bao giờ** import ngược từ `src/modules/*` hay `src/networking/*`.
- `src/networking/adapters/browser.ts` chỉ import `resetAllSessionStores` và `useSystemStore` từ `@/store` (~1KB, 0 vòng lặp phụ thuộc, 0 kéo code của các module chưa mở).

### 4.2. Shared Types & Store Factory Contracts (`src/store/`)

```ts
import type { StateCreator, StoreApi, UseBoundStore } from "zustand";

export interface IAppStoreOptions {
  /** Tên định danh hiển thị trên Redux DevTools (ví dụ: "system", "feed") */
  name: string;
  /** Tự động khôi phục về initialState khi Logout / 401 (mặc định: true) */
  resetOnLogout?: boolean;
}

export interface IPersistedStoreOptions<TStore extends object, TPersisted = Partial<TStore>>
  extends IAppStoreOptions {
  /** Bắt buộc đánh số phiên bản để tự động làm sạch / migrate khi đổi cấu trúc dữ liệu */
  version: number;
  /** Nơi lưu trữ trên trình duyệt (mặc định: "local" -> localStorage, "session" -> sessionStorage) */
  storage?: "local" | "session";
  /** Chọn lọc đúng các trường dữ liệu cần lưu (loại bỏ hàm actions hoặc biến tạm) */
  partialize?: (state: TStore) => TPersisted;
  /** Hàm chuyển đổi dữ liệu cũ khi tăng version (tùy chọn) */
  migrate?: (persistedState: unknown, version: number) => TPersisted | Promise<TPersisted>;
}

export interface ISystemStore {
  isSessionExpiredOpen: boolean;
  openSessionExpiredDialog: () => void;
  closeSessionExpiredDialog: () => void;
}

export function registerSessionReset(resetFn: () => void): () => void;
export function resetAllSessionStores(): void;

export function createAppStore<TStore extends object>(
  options: IAppStoreOptions,
  initializer: StateCreator<TStore, [["zustand/devtools", never]], []>,
): UseBoundStore<StoreApi<TStore>>;

export function createPersistedStore<TStore extends object, TPersisted = Partial<TStore>>(
  options: IPersistedStoreOptions<TStore, TPersisted>,
  initializer: StateCreator<
    TStore,
    [["zustand/devtools", never], ["zustand/persist", unknown]],
    []
  >,
): UseBoundStore<StoreApi<TStore>> & {
  persist: {
    rehydrate: () => Promise<void> | void;
    hasHydrated: () => boolean;
    onFinishHydration: (fn: (state: TStore) => void) => () => void;
    clearStorage: () => void;
  };
};

export function useStoreHydrated(store: {
  persist: {
    rehydrate: () => Promise<void> | void;
    hasHydrated: () => boolean;
    onFinishHydration: (fn: () => void) => () => void;
  };
}): boolean;
```

*(Ngoài ra `src/store/index.ts` re-export trực tiếp `useShallow` từ `"zustand/react/shallow"` để các Component lấy nhiều trường cùng lúc một cách an toàn).*

### 4.3. API Contract Changes
- Không có thay đổi API Backend. Chỉ hoàn thiện điểm tích hợp phía Client tại `src/networking/adapters/browser.ts` khi xử lý phản hồi `401 Unauthorized`.

### 4.4. Migration & Governance Plan
1. Cài đặt dependency `zustand` (`^5.0.0`) vào `package.json`.
2. Xây dựng bộ khung `src/store/` (`registry.ts`, `createAppStore.ts`, `createPersistedStore.ts`, `useStoreHydrated.ts`, `system.store.ts`, `index.ts`).
3. Cập nhật `src/networking/adapters/browser.ts` (`clearClientSessionState` & `openSessionExpiredDialog`).
4. Bổ sung 3 quy tắc ESLint vào `eslint.config.mjs` và tài liệu quy chuẩn ngắn gọn tại `.agents/rules/state-management.md`.

---

## 5. Testing Decisions

1. **Core Store Engine & Persistence Seam (`tests/store/core-store.test.tsx`)**:
   - Kiểm tra `createAppStore`: đọc/ghi qua selector & `.getState()`, xác nhận `resetAllSessionStores()` khôi phục về `initialState` cho store có `resetOnLogout: true` (mặc định) nhưng **giữ nguyên** giá trị của store có `resetOnLogout: false`, đồng thời bảo toàn các hàm action sau khi reset.
   - Kiểm tra `createPersistedStore` & `useStoreHydrated`: xác nhận tiền tố khóa `trendify:<name>`, `skipHydration` trả về `false` trên SSR (`renderToString`) không gây lỗi lệch DOM, tự động làm sạch/migrate khi đổi `version`, và xóa sạch khóa trong storage khi gọi `resetAllSessionStores()`.
2. **Cross-Layer Networking <-> System Store Seam (`tests/store/system-store.test.ts` & `tests/networking/adapters/browser.test.ts`)**:
   - Kiểm tra khi `browserAdapter.onUnauthorized` nhận lỗi `401` với `expiredAction: "dialog"`: đồng thời xóa cache `QueryClient`, gọi `resetAllSessionStores()`, và bật `useSystemStore.getState().isSessionExpiredOpen === true` mà không chuyển trang.
3. **Governance Contract Test (`tests/types/store-governance.test.ts`)**:
   - Đọc `eslint.config.mjs` xác nhận đủ 3 quy tắc bảo vệ kiến trúc Zustand (khóa import `zustand`, khóa gọi `use*Store()` 0 đối số, khóa import chéo `@*/stores/*`).
