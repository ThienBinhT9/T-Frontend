# Ticket 02: Tích hợp `useBreakpoint` vào `<Toaster />` & Kiểm thử Responsive Toast

- **Status**: Pending Approval
- **Blocked by**: Ticket 01 (`01-breakpoint-core-and-hook.md`)

---

## 1. Mục tiêu (Objective)
Cập nhật `<Toaster />` trong `src/components/common/toast/Toaster.tsx` để tự động chuyển đổi vị trí hiển thị giữa Mobile (`"top-center"`) và Tablet/Desktop (`"bottom-right"`) thông qua `useBreakpoint((s) => s.isMobile)`.

---

## 2. Phạm vi thay đổi (Vertical Slice)
1. **Cập nhật `src/components/common/toast/Toaster.tsx`**:
   - Sử dụng `const isMobile = useBreakpoint((state) => state.isMobile);`
   - Truyền `position={isMobile ? "top-center" : "bottom-right"}` vào `<SonnerToaster />`.
2. **Cập nhật Unit Tests `tests/components/ui/toast.test.tsx`**:
   - Kiểm chứng `<Toaster />` truyền `position: "bottom-right"` khi `isMobile = false` (Desktop/Tablet).
   - Kiểm chứng `<Toaster />` truyền `position: "top-center"` khi `isMobile = true` (Mobile `< 768px`).

---

## 3. Tiêu chí nghiệm thu (Acceptance Criteria)
- [ ] `<Toaster />` dùng selector `useBreakpoint((state) => state.isMobile)` để không bị re-render thừa khi thay đổi kích thước cửa sổ trên Desktop (`lg` $\leftrightarrow$ `xl` $\leftrightarrow$ `2xl`).
- [ ] Pass 100% `tsc --noEmit`, `eslint`, và toàn bộ test suite (`vitest run`).
