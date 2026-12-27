# Implementation Plan: Global Toast Notification System (`toast-notification`)

- **Feature Slug**: `toast-notification`
- **Spec**: [`spec.md`](./spec.md)
- **Ngày cập nhật**: 2026-11-08

---

## 1. Global Constraints & Unified Design

- **1 Interface Chung (`IAppToastOptions`) & 1 Component Thống Nhất (`<ToastCard />`)** phục vụ cả 4 kiểu dạng:
  1. **Dạng 1 (Compact Status)**: Icon vector mảnh `18px` + Nội dung.
  2. **Dạng 2 (Status + Action)**: Icon `18px` + Nội dung + Nút bấm pill bên phải.
  3. **Dạng 3 (Marketplace Media)**: Ảnh vuông bo góc `36x36px` (`shape: "rounded"`) kèm badge tùy chọn + Nội dung + Nút bấm pill / Ảnh phụ.
  4. **Dạng 4 (Social Activity)**: Avatar tròn `32x32px` (`shape: "circle"`) kèm micro-badge `14px` (`like`, `comment`, `follow`, `repost`, `order`) + Tên in đậm & Nội dung + Ảnh bài viết `36x36px` (`thumbnailUrl`) hoặc nút bấm pill.
- **Không xử lý Breakpoint tại `Toaster.tsx`** (sẽ tích hợp ở feature Breakpoint chung sau này).

---

## 2. File Structure

| Thao tác | Đường dẫn File | Mô tả |
| :--- | :--- | :--- |
| 📦 Cài đặt | `package.json` | Cài đặt gói `sonner`. |
| ✏️ Chỉnh sửa | `src/locales/trendify.vi.json` | Thêm bộ từ khóa dịch `"toast"` (Tiếng Việt). |
| ✏️ Chỉnh sửa | `src/locales/trendify.en.json` | Thêm bộ từ khóa dịch `"toast"` (Tiếng Anh). |
| ➕ Tạo mới | `src/types/toast.ts` | Định nghĩa `TToastType`, `TToastBadge`, `IToastLeadingMedia`, `IToastAction`, `IAppToastOptions`. |
| ➕ Tạo mới | `src/components/common/toast/Toaster.tsx` | Component `<ToastCard />` (render 3 vùng Trái - Giữa - Phải cho cả 4 dạng) & `<Toaster />`. |
| ➕ Tạo mới | `src/components/common/toast/helper.ts` | Đối tượng `appToast` (`success`, `error`, `warning`, `info`, `loading`, `promise`, `dismiss`, `apiError`). |
| ➕ Tạo mới | `src/components/common/toast/index.ts` | Barrel export `Toaster`, `ToastCard`, `appToast`. |
| ✏️ Chỉnh sửa | `src/components/common/index.ts` | Re-export `export * from "./toast"`. |
| ✏️ Chỉnh sửa | `src/app/[locale]/layout.tsx` | Đặt `<Toaster />` bên trong `<QueryProvider>`. |
| ✏️ Chỉnh sửa | `eslint.config.mjs` | Cấm import trực tiếp `"sonner"` ngoài `src/components/common/toast/**`. |
| ✏️ Chỉnh sửa | `src/types/global.d.ts` | Thêm `showErrorToast?: boolean` vào `IQueryMeta`. |
| ✏️ Chỉnh sửa | `src/config/query.ts` | Tích hợp `appToast.apiError(error)` vào `MutationCache.onError` và `QueryCache.onError`. |
| ➕ Tạo mới | `tests/components/ui/toast.test.tsx` | Unit & Component tests cho `appToast` (4 dạng) và `<Toaster />`. |
| ✏️ Chỉnh sửa | `tests/config/query.test.ts` | Integration tests cho Smart Global Error Toast. |
