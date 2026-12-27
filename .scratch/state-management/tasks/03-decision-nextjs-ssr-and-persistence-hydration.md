# Decision 03: Cơ chế An toàn SSR trên Next.js 16 & Chiến lược Lưu nháp `persist` Không Lỗi Hydration

- **Status**: ✅ Resolved
- **Effort**: `state-management`
- **Date**: 2026-11-15
- **Chosen Option**: **Option A — Client Singleton Store mặc định (`createAppStore`) + `createPersistedStore` tích hợp Hydration Guard, bắt buộc `version` & tiền tố `trendify:`**

---

## 1. Bối cảnh & Vấn đề cần chốt
Cần giải quyết triệt để 2 cạm bẫy lớn nhất của Zustand trên Next.js 16 App Router:
1. Tránh bọc `<Context.Provider>` dư thừa cho các UI Store thuần Client (vì Server Data đã do TanStack Query đảm nhiệm theo ADR 0005), giữ nguyên khả năng gọi `.getState()` ngoài React tại `browser.ts`.
2. Ngăn chặn lỗi React 19 Hydration Mismatch khi đọc `localStorage` / `sessionStorage` ở lần render đầu tiên và ngăn crash ứng dụng khi nâng cấp cấu trúc dữ liệu nháp trên máy khách cũ.

---

## 2. Các Phương Án Đã Xét
- **Option A (`Chosen`)**:
  - **99% Store dùng `createAppStore` (Client Singleton)**: Khởi tạo từ hằng số tĩnh `initialState`, không nạp dữ liệu SSR theo từng user, 0 `<Provider>`. (Chỉ dùng Vanilla `createStore` + Context cho 1% trường hợp Multi-instance song song trên cùng màn hình).
  - **Store lưu trữ trình duyệt dùng `createPersistedStore`**: Tự động cấu hình SSR-safe storage + `skipHydration` / rehydrate an toàn sau mount (kèm hook hỗ trợ kiểm tra trạng thái hydrated), ép buộc khai báo `version: number` trên TypeScript, gắn tiền tố `trendify:<name>`, và cấm tuyệt đối lưu Token / PII.
- **Option B: Bắt buộc 100% Store bọc qua `createStore` + `<Context.Provider>`** — Bị loại do gây "Provider Hell" và mất khả năng gọi `.getState()` từ `browser.ts`.
- **Option C: Gọi `persist()` gốc tự do ở từng module** — Bị loại do rủi ro cao gây lỗi Hydration Mismatch và crash dữ liệu cũ trên tập 500k MAU.

---

## 3. Quyết định Chốt
Chọn **Option A**: Chuẩn hóa bộ đôi `createAppStore` và `createPersistedStore` (cùng tùy chọn `createScopedStore` khi cần Multi-instance) tại `src/store/`.
