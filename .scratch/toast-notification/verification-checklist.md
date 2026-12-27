# Verification Checklist — Toast Notification (`toast-notification`)

## 1. Automated Verification Summary

| Check | Command | Result |
| :--- | :--- | :--- |
| TypeScript Strict Check | `./node_modules/.bin/tsc --noEmit` | ✅ **PASS** (`0 errors`) |
| ESLint Governance Check | `./node_modules/.bin/eslint` | ✅ **PASS** (`0 errors`) |
| Unit & Integration Test Suite | `./node_modules/.bin/vitest run` | ✅ **PASS** (`31/31 test files`, `121/121 tests`) |

---

## 2. Architecture & Design System Governance

- [x] **Wrapper Isolation (`sonner`)**:
  - `sonner` chỉ được import duy nhất trong `src/components/common/toast/Toaster.tsx` và `src/components/common/toast/helper.ts`.
  - ESLint rule `no-restricted-imports` trong `eslint.config.mjs` chặn mọi import trực tiếp `"sonner"` bên ngoài `src/components/common/toast/**`.
- [x] **Unified 3-Slot `<ToastCard />` & 1 Shared Interface (`IAppToastOptions`)**:
  - Hỗ trợ cả 4 biến thể Toast (Compact Status, Status + Action, Marketplace Rich Media với ảnh vuông bo góc `36x36px`, Social Activity với avatar tròn `32x32px` + micro-badge `14px`).
  - Không dùng bất kỳ mã màu hex cứng nào trong `className` — tuân thủ 100% Semantic Tokens (`bg-card/95`, `border-border`, `text-[var(--status-success)]`, `text-[var(--status-danger)]`, `text-[var(--status-warning)]`, `text-[var(--status-info)]`).
- [x] **i18n (`next-intl`)**:
  - Sử dụng `useTranslations("common.toast")` trực tiếp bên trong `<ToastCard />`, đọc từ `src/locales/trendify.vi.json` và `src/locales/trendify.en.json`.
  - Đã tinh giản `rateLimitError` thành thông báo cố định `"Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút."` (không phụ thuộc `retryAfterSeconds`).
- [x] **Smart Global Error Toast (`QueryCache` & `MutationCache`)**:
  - `MutationCache.onError`: Tự động bắn `appToast.apiError(error)` trừ khi `isUnauthorizedError(error)` hoặc `mutation.meta?.skipGlobalError === true`.
  - `QueryCache.onError`: Chỉ bắn `appToast.apiError(error)` khi lỗi Background Refetch (`query.state.data !== undefined`) hoặc khi `query.meta?.showErrorToast === true`.
