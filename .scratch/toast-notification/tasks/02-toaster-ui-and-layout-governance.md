# Ticket 02: Xây Dựng `<Toaster />` UI Component, Tích Hợp Root Layout & ESLint Governance

- **Status**: Pending
- **Blocked by**: Ticket 01
- **Output Location**: `src/components/common/toast/Toaster.tsx`, `src/components/common/toast/index.ts`, `src/components/common/index.ts`, `src/app/[locale]/layout.tsx`, `eslint.config.mjs`, `tests/components/ui/toaster.test.tsx`

---

## 1. Mục Tiêu (Vertical Slice)
Xây dựng component `<Toaster />` theo chuẩn **Trendify Semantic Status Tokens OKLCH** (`--status-*`), tự động thích ứng Light/Dark mode và vị trí Desktop (`bottom-right`) / Mobile (`top-center`), tích hợp vào Root Layout và khóa ESLint cấm import trực tiếp `"sonner"`.

## 2. Phạm Vi Thay Đổi
1. **UI Component (`src/components/common/toast/Toaster.tsx`)**:
   - Kết nối `useTheme()` (`resolvedTheme`) để đồng bộ Light/Dark mode.
   - Theo dõi kích thước màn hình (`< 640px`) để chuyển đổi vị trí `top-center` (Mobile) và `bottom-right` (Desktop).
   - Cấu hình `visibleToasts={3}`, `closeButton`, bộ icon `lucide-react` (`CheckCircle2`, `AlertCircle`, `AlertTriangle`, `Info`, `Loader2`), và style bằng biến CSS `--status-success`, `--status-danger`, `--status-warning`, `--status-info` cùng `--font-sans`.
2. **Barrel Exports (`src/components/common/toast/index.ts`, `src/components/common/index.ts`)**:
   - Export `Toaster`, `appToast`, `IAppToastOptions`.
3. **Root Layout (`src/app/[locale]/layout.tsx`)**:
   - Đặt `<Toaster />` bên trong `<QueryProvider>`.
4. **ESLint Governance (`eslint.config.mjs`)**:
   - Cấm import trực tiếp `"sonner"` ngoài `src/components/common/toast/**`.
5. **Component Test (`tests/components/ui/toaster.test.tsx`)**:
   - Kiểm thử `<Toaster />` render SSR an toàn và tuân thủ rule ESLint.
