# Implementation Plan: Hệ Thống Breakpoint & Responsive Viewport (`breakpoint-system`)

## 1. File Structure & Responsibilities

| File | Action | Responsibility |
| :--- | :--- | :--- |
| `src/constants/breakpoints.ts` | Create | Định nghĩa hằng số `BREAKPOINTS`, `BREAKPOINT_THRESHOLDS`, `DEFAULT_SERVER_BREAKPOINT` và kiểu `TBreakpoint`, `TBreakpointThreshold`. |
| `src/utils/breakpoints.ts` | Create | Định nghĩa `IBreakpointState`, pre-computed cache `BREAKPOINT_STATE_MAP` đảm bảo referential stability cho `useSyncExternalStore`, và hàm `resolveActiveBreakpoint()`. |
| `src/hooks/useBreakpoint.ts` | Create | Client Hook (`"use client"`) sử dụng Singleton `window.matchMedia` listener pool + `useSyncExternalStore`, hỗ trợ gọi trực tiếp hoặc truyền `selector`. |
| `src/components/common/toast/Toaster.tsx` | Modify | Tích hợp `useBreakpoint((s) => s.isMobile)` để tự động đổi `position` giữa `"top-center"` (Mobile) và `"bottom-right"` (Tablet/Desktop). |
| `tests/utils/breakpoints.test.ts` | Create | Unit test cho constants và pure utilities (`getBreakpointState`, `isUp`, `isDown`, `isBetween`, `resolveActiveBreakpoint`). |
| `tests/hooks/use-breakpoint.test.tsx` | Create | Unit test cho `useBreakpoint` (SSR snapshot, client `matchMedia` transitions, singleton listener deduplication, selector). |
| `tests/components/ui/toast.test.tsx` | Modify | Bổ sung test kiểm chứng `<Toaster />` đổi `position` theo `isMobile`. |

---

## 2. Global Constraints
- **Zero Resize Listener**: Tuyệt đối không dùng `window.addEventListener("resize")`; chỉ dùng `window.matchMedia("(min-width: ...px)")`.
- **Referential Stability**: `getSnapshot` và `getServerSnapshot` của `useSyncExternalStore` bắt buộc trả về object đã được cache sẵn trong `BREAKPOINT_STATE_MAP` để không gây infinite render loop trong React 19.
- **No Raw Hex / Strict TypeScript**: `tsc --noEmit` = 0 errors, `eslint` = 0 errors.

---

## 3. Review Focus (5 Failure Modes cần kiểm soát)
1. **Infinite Loop trong `useSyncExternalStore`**: Nếu `getSnapshot()` tạo object mới `{ breakpoint, isMobile }` mỗi lần gọi, React 19 sẽ lặp vô tận $\rightarrow$ Đã khóa bằng `BREAKPOINT_STATE_MAP` tĩnh.
2. **Memory Leak khi nhiều Component Mount/Unmount**: Nếu mỗi component tự tạo `matchMedia.addEventListener` riêng hoặc không gỡ khi unmount hết $\rightarrow$ Đã giải quyết bằng Singleton Listener Pool tự động gắn khi có subscriber đầu tiên và tự động tháo khi subscriber cuối cùng rời đi.
3. **Lệch 1px tại ranh giới (`768px`, `1024px`)**: `isDown("md")` phải là `< 768px` (khớp với `min-width: 768px` của `isUp("md")`), không được dùng `<= 768px`.
4. **Môi trường SSR / Vitest Node không có `window.matchMedia`**: Phải kiểm tra `typeof window === "undefined" || typeof window.matchMedia !== "function"` an toàn.
5. **Re-render thừa ở `<Toaster />`**: Dùng selector `useBreakpoint((s) => s.isMobile)` để `<Toaster />` chỉ nhận `boolean`, không re-render khi chuyển giữa `lg`, `xl`, `2xl`.

---

## 4. Execution Steps (Task-by-Task)

### Task 01: Breakpoint Constants, Pure Utilities & `useBreakpoint` Hook
- [ ] **Step 1**: Tạo `src/constants/breakpoints.ts`
- [ ] **Step 2**: Tạo `src/utils/breakpoints.ts`
- [ ] **Step 3**: Tạo `src/hooks/useBreakpoint.ts`
- [ ] **Step 4**: Viết unit tests tại `tests/utils/breakpoints.test.ts` & `tests/hooks/use-breakpoint.test.tsx`

### Task 02: Tích hợp `useBreakpoint` vào `<Toaster />`
- [ ] **Step 1**: Cập nhật `src/components/common/toast/Toaster.tsx` dùng `useBreakpoint((s) => s.isMobile)`
- [ ] **Step 2**: Cập nhật `tests/components/ui/toast.test.tsx` và chạy full verification suite (`tsc`, `eslint`, `vitest run`)
