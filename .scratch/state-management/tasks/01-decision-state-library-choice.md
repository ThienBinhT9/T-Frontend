# Decision 01: Lựa chọn Thư viện Lõi Quản lý Client State (Zustand v5 vs Redux Toolkit v2 vs Pure React)

- **Status**: ✅ Resolved
- **Effort**: `state-management`
- **Date**: 2026-11-14
- **Chosen Option**: **Option A — Zustand v5 (`zustand`)**

---

## 1. Bối cảnh & Vấn đề cần chốt
Dự án **Trendify** đã có:
- **Server Components + TanStack React Query v5** (`@tanstack/react-query`) gánh ~85% dữ liệu từ Server (Feed, Listings, Orders, Caching, Infinite Scroll, Optimistic Updates).
- **HttpOnly Cookies + `src/proxy.ts`** gánh Auth Token Lifecycle.
- **`useSyncExternalStore` thủ công** cho 2 biến môi trường nhỏ (`useTheme`, `useBreakpoints`).

Phần việc còn lại (~15%) là **Client/UI State xuyên suốt nhiều nhánh UI và ngoài cây React**:
1. Tương tác đồng bộ từ tầng Networking ngoài React (`clearClientSessionState()` và `openSessionExpiredDialog()` tại `src/networking/adapters/browser.ts`).
2. Điều phối Media trên Feed tốc độ cao (`isFeedMuted`, `activeVideoPostId`).
3. Post Composer & Upload ngầm xuyên chuyển trang.
4. Marketplace Buyer Checkout Draft & Messenger UI state.

---

## 2. Các Phương Án Đã Xét
- **Option A (`Chosen`): Zustand v5 (`zustand` ~1.1KB gzipped)** — Micro-store dựa trực tiếp trên `React.useSyncExternalStore` của React 19, hỗ trợ `.getState()` ngoài React, tự động code-split theo route/module, không ép bọc Root `<Provider>`, tích hợp sẵn middleware `devtools` & `persist`.
- **Option B: Redux Toolkit v2 (`@reduxjs/toolkit` + `react-redux` ~14–16KB gzipped)** — Bị loại do chồng chéo vai trò với TanStack Query v5, tốn chi phí bundle khởi đầu và phá vỡ tính lười tải (lazy code-splitting) giữa các module khi gom vào 1 `configureStore` đơn khối.
- **Option C: Tự viết Pure React (`Context` + `useSyncExternalStore`)** — Bị loại do phát sinh boilerplate lặp lại, dễ dẫn tới "Provider Hell" và thiếu hệ sinh thái middleware chuẩn (`persist`, `devtools`).

---

## 3. Quyết định Chốt
Chọn **Option A: Zustand v5 (`zustand`)** làm thư viện quản lý Client State duy nhất cho toàn dự án Trendify.
