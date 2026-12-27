# Specification: Global Toast Notification System (`toast-notification`)

- **Feature Slug**: `toast-notification`
- **Workflow**: `feature-medium-flow.md`
- **Ngày tạo**: 2026-11-08
- **Phạm vi**: `src/components/common/toast/`, `src/locales/`, `src/config/query.ts`, `src/types/global.d.ts`, `src/app/[locale]/layout.tsx`, `eslint.config.mjs`

---

## 1. Problem Statement

Người dùng trên nền tảng Trendify (Social Media + Marketplace) cần nhận được phản hồi tức thì, trực quan và đúng ngôn ngữ (`vi`/`en`) khi thực hiện các thao tác tương tác (Đăng bài, Thả tim, Lưu cài đặt, Đặt hàng) hoặc khi xảy ra sự cố mạng/hệ thống. Hiện tại:
1. Thư mục `src/components/common/toast/` đang để trống, chưa có bộ hiển thị thông báo toàn cục.
2. Tầng `QueryCache.onError` và `MutationCache.onError` trong `src/config/query.ts` đã bắt được lỗi nhưng chưa hiển thị thông báo tới người dùng.
3. Các lỗi cục bộ không chạm tới Backend (`NETWORK_ERROR`, `TIMEOUT_ERROR`, `RATE_LIMIT`) chưa được ánh xạ sang câu thông báo đa ngôn ngữ thân thiện và chưa có cơ chế chống trùng lặp (Deduplication) khi nhiều request thất bại cùng lúc.

---

## 2. Solution

Xây dựng hệ thống **Global Toast Notification** dựa trên core engine **`sonner`**, được đóng gói hoàn toàn bên trong `src/components/common/toast/` và đồng bộ chặt chẽ với kiến trúc của dự án:
1. **UI Component `<Toaster />` (`src/components/common/toast/Toaster.tsx`)**:
   - Tự động đồng bộ Light / Dark mode theo `useTheme()` (`src/hooks/useTheme.ts`).
   - Phối màu theo bộ **Semantic Status Tokens OKLCH** (`--status-success`, `--status-danger`, `--status-warning`, `--status-info` và `--status-*-bg` trong `src/styles/semantic.css`), sử dụng font `--font-sans` (**Be Vietnam Pro**) và bộ icon `lucide-react`.
   - Hiển thị thông minh theo thiết bị: `bottom-right` trên Desktop và tự động chuyển sang `top-center` trên Mobile (`< 640px`) để không che thanh điều hướng đáy hoặc nút Mua hàng.
   - Tối đa 3 thẻ xếp chồng (`visibleToasts = 3`), tự đóng sau `4000ms` (`5000ms` đối với `error`).
2. **Imperative Helper `appToast` (`src/components/common/toast/helper.ts`)**:
   - Cung cấp các phương thức chuẩn (compact `18px` vector icons trên nền thẻ `bg-card/95 backdrop-blur-md` cao `48px–52px`): `success`, `error`, `warning`, `info`, `loading`, `promise`, `dismiss`, **`apiError`**, và **`social`**.
   - `appToast.apiError(error, options?)`: Tự động phân tích `AppApiError`, dịch các mã lỗi mạng/timeout/rate-limit sang ngôn ngữ hiện tại (`vi`/`en`), và tự gắn `id` chống trùng lặp (Deduplication).
   - `appToast.social(payload)`: Hiển thị Real-time Social Activity Toast (Avatar `32px` + Micro-badge `14px` cho `like` / `comment` / `follow` / `repost` + tên người dùng + nội dung + ảnh thumbnail bài viết `36x36px` hoặc nút hành động nhanh `Trả lời` / `Theo dõi lại`).
3. **Smart Global Error Toast (`src/config/query.ts` & `src/types/global.d.ts`)**:
   - Tự động gọi `appToast.apiError(error)` cho mọi lỗi ở `MutationCache.onError` (trừ lỗi `401` hoặc khi có `meta.skipGlobalError`).
   - Ở `QueryCache.onError`, chỉ tự động bắn `appToast.apiError(error)` khi lỗi xảy ra lúc **Background Refetch** (`query.state.data !== undefined`) hoặc khi query bật `meta: { showErrorToast: true }`.
4. **ESLint Governance (`eslint.config.mjs`)**:
   - Cấm import trực tiếp `"sonner"` bên ngoài `src/components/common/toast/**` để đảm bảo toàn bộ dự án luôn đi qua `<Toaster />` và `appToast`.

---

## 3. User Stories

- **US-01 (Phản hồi thao tác)**: Là người dùng, khi tôi thực hiện một thao tác thành công hoặc thất bại (như cập nhật hồ sơ, đăng bài, thêm vào giỏ hàng), tôi muốn thấy thông báo Toast mượt mà có màu sắc và biểu tượng rõ ràng (Xanh Sage cho thành công, Đỏ cho lỗi, Vàng cho cảnh báo, Xanh dương cho thông tin).
- **US-02 (Trải nghiệm Mobile & Desktop)**: Là người dùng trên điện thoại, tôi muốn thông báo xuất hiện ở cạnh trên màn hình (`top-center`) để không che khuất thanh điều hướng dưới đáy và có thể vuốt nhẹ để tắt; còn trên máy tính thì xuất hiện gọn ở góc dưới bên phải (`bottom-right`).
- **US-03 (Chống Spam Toast & Đa ngôn ngữ khi mất mạng)**: Là người dùng, khi mạng bị ngắt hoặc quá tải (`429 Rate Limit`), tôi muốn chỉ nhìn thấy **1 thông báo lỗi duy nhất** bằng đúng ngôn ngữ tôi đang chọn (`Tiếng Việt` hoặc `English`) thay vì bị 3–4 thông báo lỗi tiếng Anh trùng lặp đè lên nhau.
- **US-04 (Tự động hóa cho Lập trình viên)**: Là lập trình viên trong dự án, khi dùng `useAppMutation` hoặc `useAppQuery`, tôi muốn các lỗi API được tự động hiển thị Toast thông minh mà không cần viết lặp lại `onError` ở từng component, đồng thời có thể tắt dễ dàng bằng `meta: { skipGlobalError: true }`.

---

## 4. Implementation Decisions

### 4.1. Cấu trúc File & Module (`src/components/common/toast/`)
- `src/types/toast.ts` (hoặc định nghĩa trực tiếp trong `src/components/common/toast/types.ts` và export ra ngoài):
  - `TToastVariant = "success" | "error" | "warning" | "info" | "loading"`
  - `IAppToastOptions`: mở rộng từ `ExternalToast` của `sonner` (`description`, `duration`, `id`, `action`, `cancel`).
- `src/components/common/toast/helper.ts`:
  - Chứa bộ từ điển fallback song ngữ (`vi`/`en`) cho các mã lỗi hạ tầng (`NETWORK_ERROR`, `TIMEOUT_ERROR`, `RATE_LIMIT`, `SERVER_ERROR`, `UNKNOWN_ERROR`) đồng bộ với `src/locales/trendify.vi.json` & `src/locales/trendify.en.json`.
  - Xuất đối tượng `appToast` (`success`, `error`, `warning`, `info`, `loading`, `promise`, `dismiss`, `apiError`).
- `src/components/common/toast/Toaster.tsx`:
  - Client Component kết nối `useTheme()` (`resolvedTheme`) và theo dõi breakpoint `< 640px` để chọn `position="top-center"` (Mobile) hoặc `"bottom-right"` (Desktop).
  - Áp dụng `toastOptions.classNames` sử dụng các biến CSS Semantic (`--status-success`, `--status-success-bg`, `--status-danger`, `--status-danger-bg`, `--status-warning`, `--status-warning-bg`, `--status-info`, `--status-info-bg`, `--surface-card`, `--border-default`).
- `src/components/common/toast/index.ts` & `src/components/common/index.ts`:
  - Re-export `Toaster`, `appToast` và các types liên quan.
- `src/app/[locale]/layout.tsx`:
  - Đặt `<Toaster />` bên trong `<NextIntlClientProvider>` / `<QueryProvider>`.
- `src/types/global.d.ts` & `src/config/query.ts`:
  - Bổ sung `showErrorToast?: boolean` vào `IQueryMeta`.
  - Tích hợp `appToast.apiError(error)` vào `QueryCache.onError` và `MutationCache.onError`.

---

## 5. Testing Decisions

- **Seam 1 — Unit Test cho `appToast` & `apiError` (`tests/components/ui/toast-helper.test.ts`)**:
  - Kiểm chứng `appToast.success`, `error`, `warning`, `info`, `loading`, `dismiss` gọi đúng hàm của `sonner` với thời lượng chuẩn (`4000ms` cho thường, `5000ms` cho lỗi).
  - Kiểm chứng `appToast.apiError`:
    - Dịch đúng thông báo theo ngôn ngữ `<html lang="vi">` và `<html lang="en">` cho `NETWORK_ERROR`, `TIMEOUT_ERROR`, `RATE_LIMIT` (kèm số giây chờ `retryAfterMs`).
    - Giữ nguyên `error.message` cụ thể từ Backend trả về.
    - Sinh đúng `id` chống trùng lặp (`Deduplication`).
- **Seam 2 — Component Render Test cho `<Toaster />` (`tests/components/ui/toaster.test.tsx`)**:
  - Kiểm chứng `<Toaster />` render an toàn trong SSR (`renderToString`).
- **Seam 3 — Integration Test với React Query (`tests/config/query.test.ts`)**:
  - Kiểm chứng `MutationCache.onError` tự động gọi `appToast.apiError` khi lỗi (và bỏ qua khi lỗi `401` hoặc `meta.skipGlobalError === true`).
  - Kiểm chứng `QueryCache.onError` không bắn Toast khi lần tải đầu thất bại (`data === undefined`), nhưng tự động bắn Toast khi Background Refetch thất bại (`data !== undefined`) hoặc khi `meta.showErrorToast === true`.
