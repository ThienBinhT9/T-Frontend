# Verification Checklist — Breakpoint System (`breakpoint-system`)

## Phần A — ✅ Đã Test Tự Động (Agent đã verify)

| Check | Command | Result |
| :--- | :--- | :--- |
| TypeScript Strict Check | `./node_modules/.bin/tsc --noEmit` | ✅ **PASS** (`0 errors`) |
| ESLint Governance Check | `./node_modules/.bin/eslint` | ✅ **PASS** (`0 errors`) |
| Unit & Integration Test Suite | `./node_modules/.bin/vitest run` | ✅ **PASS** (`35/35 test files`, `131/131 tests`) |

### Chi tiết 4 Hàng Rào Kiến Trúc đã verify:
- [x] **Hàng rào 1 — CSS `@theme` ↔ TS `BREAKPOINTS` Contract (`tests/types/breakpoint-tokens.test.ts` — 1/1 pass)**:
  - Xác nhận `--breakpoint-*: initial` và toàn bộ `--breakpoint-<name>: <px>` trong `src/app/globals.css` đồng bộ 100% với `BREAKPOINTS` trong `src/constants/breakpoints.ts`.
  - `BREAKPOINT_ORDER_DESC`, `BREAKPOINT_THRESHOLDS` và `BREAKPOINT_STATE_MAP` tự động tính từ `BREAKPOINTS` (mở rộng mốc mới không cần sửa logic).
- [x] **Hàng rào 2 — Mobile-First Cascading Lookup (`tests/utils/breakpoints.test.ts` — 5/5 pass & `tests/hooks/use-breakpoint.test.tsx` — 2/2 pass)**:
  - Xác nhận `resolveResponsiveValue` và `useResponsiveValue` kế thừa chính xác từ mốc nhỏ lên mốc lớn (kể cả khi giá trị là `0` hoặc `false`).
- [x] **Hàng rào 3 — `<ViewportGate />` Declarative Boundary (`tests/components/ui/viewport-gate.test.tsx` — 2/2 pass)**:
  - Có `"use client"` an toàn khi nhúng trực tiếp trong Server Component.
  - Kiểm chứng đầy đủ 4 chế độ (`only`, `up`, `down`, `between`) và prop `fallback`.
- [x] **Hàng rào 4 — ESLint Enforcement (`eslint.config.mjs`)**:
  - Chặn `window.addEventListener("resize")`, `window.innerWidth`, `window.outerWidth`, và `window.matchMedia` bên ngoài 4 file lõi (`src/utils/breakpoints.ts`, `src/hooks/useBreakpoints.ts`, `src/utils/theme.ts`, `src/hooks/useTheme.ts`) và `tests/**`.
- [x] **Tích hợp `<Toaster />` (`tests/components/ui/toast.test.tsx` — 10/10 pass)**:
  - Tự động hiển thị `"top-center"` trên Mobile (`< 768px`) và `"bottom-right"` trên Tablet/Desktop (`>= 768px`).

---

## Phần B — 🧪 Cần Test Thủ Công (User cần verify)

### UI & Responsive Interaction
- [ ] **Desktop (`>= 768px`)**: Mở trình duyệt trên máy tính, bắn thử `appToast.success(...)` $\rightarrow$ Toast xuất hiện ở góc dưới phải (`bottom-right`).
- [ ] **Mobile (`< 768px`)**: Thu hẹp trình duyệt xuống dưới `768px` (hoặc bật chế độ iPhone trên Chrome DevTools) $\rightarrow$ Toast tự động nhảy lên đỉnh giữa màn hình (`top-center`).
- [ ] **Thử ESLint**: Gõ thử `window.innerWidth` ở một file trang bất kỳ (ví dụ `page.tsx`) $\rightarrow$ IDE hiện gạch đỏ cảnh báo ngay lập tức.
