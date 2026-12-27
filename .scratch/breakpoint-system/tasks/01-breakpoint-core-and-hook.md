# Ticket 01: Breakpoint Constants, Pure Utilities & `useBreakpoint` Hook

- **Status**: Pending Approval
- **Blocked by**: None

---

## 1. Mục tiêu (Objective)
Xây dựng tầng hằng số `BREAKPOINTS`, các hàm tính toán thuần túy (`createBreakpointState`, `resolveActiveBreakpoint`), và hook `useBreakpoint` sử dụng Singleton `window.matchMedia` store kết hợp `useSyncExternalStore` của React 19.

---

## 2. Phạm vi thay đổi (Vertical Slice)
1. **Tạo mới `src/constants/breakpoints.ts`**:
   - Khai báo `BREAKPOINTS` (`xs: 0`, `sm: 640`, `md: 768`, `lg: 1024`, `xl: 1280`, `"2xl": 1536`).
   - Khai báo `BREAKPOINT_ORDER = ["2xl", "xl", "lg", "md", "sm", "xs"] as const`.
   - Khai báo `DEFAULT_SERVER_BREAKPOINT = "lg"`.
2. **Tạo mới `src/utils/breakpoints.ts`**:
   - Định nghĩa `TBreakpoint`, `TBreakpointThreshold`, `IBreakpointState`, `TBreakpointSelector`.
   - Cài đặt `createBreakpointState(active: TBreakpoint): IBreakpointState` (pre-compute hoặc cache theo 6 key cố định để trả về cùng 1 object reference cho mỗi vùng breakpoint, giúp `useSyncExternalStore` không bao giờ bị loop re-render!).
   - Cài đặt `resolveActiveBreakpoint(): TBreakpoint` đọc từ `window.matchMedia`.
3. **Tạo mới `src/hooks/useBreakpoint.ts`**:
   - Cài đặt Singleton `matchMedia` listener store (`subscribeBreakpoint`, `getBreakpointSnapshot`, `getBreakpointServerSnapshot`).
   - Hỗ trợ 2 chữ ký (Overloads):
     - `useBreakpoint(): IBreakpointState`
     - `useBreakpoint<TSelected>(selector: (state: IBreakpointState) => TSelected): TSelected`
4. **Tạo mới Unit Tests**:
   - `tests/utils/breakpoints.test.ts`
   - `tests/hooks/use-breakpoint.test.tsx`

---

## 3. Tiêu chí nghiệm thu (Acceptance Criteria)
- [ ] `createBreakpointState` trả về object bất biến (referentially stable) cho từng mốc `xs` $\rightarrow$ `2xl`.
- [ ] `isMobile` đúng khi ở `xs`, `sm` (`< 768px`); `isTablet` đúng khi ở `md` (`768px–1023px`); `isDesktop` đúng khi ở `lg`, `xl`, `2xl` (`>= 1024px`).
- [ ] `useBreakpoint()` và `useBreakpoint((s) => s.isMobile)` hoạt động chính xác cả khi SSR và khi `matchMedia` thay đổi trên Client.
- [ ] Pass 100% `tsc --noEmit`, `eslint`, và `vitest run`.
