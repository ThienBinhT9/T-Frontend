# Ticket 01: Cài Đặt `sonner`, Xây Dựng `appToast` Helper & Đa Ngôn Ngữ (`i18n`)

- **Status**: Pending
- **Blocked by**: None
- **Output Location**: `src/components/common/toast/`, `src/locales/`, `tests/components/ui/toast-helper.test.ts`

---

## 1. Mục Tiêu (Vertical Slice)
Cài đặt gói `sonner`, bổ sung khóa dịch `toast` vào `src/locales/trendify.vi.json` & `src/locales/trendify.en.json`, và xây dựng `src/components/common/toast/helper.ts` (`appToast` kèm `appToast.apiError` tự động dịch lỗi mạng & chống trùng lặp).

## 2. Phạm Vi Thay Đổi
1. **Dependencies (`package.json`)**: Cài đặt `sonner`.
2. **Locales (`src/locales/trendify.vi.json`, `src/locales/trendify.en.json`)**:
   - Thêm namespace `"toast"` chứa các thông báo mặc định cho `networkError`, `timeoutError`, `rateLimitError`, `defaultError`.
3. **Helper & Types (`src/components/common/toast/helper.ts`)**:
   - Định nghĩa `IAppToastOptions` và hằng số thời lượng `TOAST_DURATION` (`DEFAULT: 4000`, `ERROR: 5000`).
   - Triển khai `appToast.success`, `appToast.error`, `appToast.warning`, `appToast.info`, `appToast.loading`, `appToast.promise`, `appToast.dismiss`.
   - Triển khai `appToast.apiError(error, options?)`: nhận diện `AppApiError`, xử lý đa ngôn ngữ (`vi`/`en`) cho lỗi mạng/timeout/rate-limit và gắn `id` chống trùng lặp.
4. **Unit Test (`tests/components/ui/toast-helper.test.ts`)**:
   - Kiểm thử toàn bộ các phương thức của `appToast` và logic đa ngôn ngữ + deduplication của `appToast.apiError`.
