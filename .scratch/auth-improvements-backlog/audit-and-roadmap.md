# Đánh Giá Toàn Diện Kiến Trúc Authentication, Networking & Error Handling — Trendify

- **Effort Slug:** `auth-improvements-backlog`
- **Ngày thực hiện Audit:** `2026-11-24`
- **Triage Status:** `ready-for-agent` (đã phân loại P0 -> P3 kèm giải pháp kỹ thuật sẵn sàng thực thi khi mở lại)
- **Phạm vi rà soát:** Toàn bộ 7 tầng từ Edge Proxy, Cookie Engine, HTTP Client, Adapters, Response Normalizer, Server Actions, TanStack Query Cache cho tới Module `@auth` & Zustand Session Store.
- **Độ phủ kiểm thử tại thời điểm cất:** `47/47` test suites (`206/206` unit & integration tests PASS), `0` lỗi TypeScript, `0` lỗi ESLint.

---

## 1. Trạng Thái Hoàn Thiện Tổng Quan

- **Tầng Lõi & Hạ Tầng (Core Auth & Session Engine): ĐÃ HOÀN THÀNH 100%.**
- **Phần chờ triển khai sau:** Giao diện UI (`@auth/pages` & `@auth/components`), các bản vá tinh chỉnh P0–P2 ở bảng dưới, và các luồng nghiệp vụ giai đoạn 2 (Forgot Password, OTP/Email Verification, Social OAuth, Step-Up Modal).

| Nhóm hạng mục | Trạng thái | Chi tiết cụ thể |
| :--- | :---: | :--- |
| **1. Định danh 2 tầng (`guest_id` + JWT `HttpOnly`)** | ✅ **100%** | Cấp `guest_id` 0ms tại Edge, ưu tiên header `Bearer` > `x-guest-id`, giữ `guest_id` xuyên suốt sau Logout. |
| **2. Silent Token Refresh & Chống Loop `401`** | ✅ **100%** | Conditional Matcher cho `/api/v1/*`, single-flight `inflightRefreshes`, tự gỡ Ghost Cookie qua `?sessionExpired=true`. |
| **3. Networking, Response & Server Action Bridge** | ✅ **95%** | Chuẩn hóa `IApiSuccess` / `AppApiError`, cầu nối `runServerAction` / `unwrapServerAction` giữ nguyên lỗi trên Production. |
| **4. `@auth` Schema, Actions, Query & Session Hooks** | ✅ **95%** | Đủ `loginAction`, `registerAction`, `logoutAction`, Zod v4 song ngữ, `authQueries` / `authMutations`, điều hướng thông minh Page vs Dialog & Public vs Private. |
| **5. Giao diện UI (`@auth/pages` & `@auth/components`)** | ❌ **0%** | Chưa tạo `<LoginPage />`, `<RegisterPage />`, `<AuthDialog />` gắn vào `AppLayout`, và `<LogoutButton />`. |
| **6. Nghiệp vụ Auth mở rộng (Phase 2 Product)** | ⏳ **Backlog** | Quên/Đặt lại mật khẩu, Xác thực Email/OTP, Social Login (`Google/Apple`), xử lý UI cho `STEP_UP_REQUIRED` và Đồng bộ Đa Tab (`BroadcastChannel`). |

---

## 2. Bảng Chấm Điểm Kiến Trúc (`9.0 / 10`)

| Tầng kiến trúc | Điểm | Nhận xét cốt lõi |
| :--- | :---: | :--- |
| **Tầng 1 — Edge Gatekeeper & Refresh** (`src/proxy.ts`, `src/networking/refresh.ts`) | **9.5 / 10** | Conditional Matcher và khử trùng lặp refresh (`inflightRefreshes`) cực kỳ sắc sảo. |
| **Tầng 2 — Server & Browser Adapters** (`src/networking/adapters/server.ts`, `browser.ts`) | **8.8 / 10** | Phân tách Immediate Clear vs Deferred Clear + Flood Guard chuẩn; thiếu `callbackUrl` ở `server.ts` và cần lưu ý hợp đồng Cookie với Backend. |
| **Tầng 3 — HTTP Engine & Retry/Cancel** (`src/networking/http.ts`) | **8.2 / 10** | Jitter backoff tốt, chỉ retry `GET/HEAD/OPTIONS`; đang có 2 edge case về `AbortSignal` với React Query. |
| **Tầng 4 — Response & Error Normalizer** (`src/networking/response.ts`) | **8.5 / 10** | `runServerAction` giữ nguyên lỗi trên Next.js Production; `extractErrorPayload` cần bóc thêm envelope lồng `{ error: { ... } }`. |
| **Tầng 5 — `@auth` Services & Validation** (`actions.ts`, `query.ts`, `schema.ts`) | **9.5 / 10** | Cấu trúc 4 file (`api`, `query`, `schema`, `actions`) gọn chuẩn, cắt 100% raw token trước khi về trình duyệt. |
| **Tầng 6 — Global Cache Error Catching** (`src/config/query.ts`, `src/hooks/useAppMutation.ts`) | **8.8 / 10** | Chặn bão retry x12, lọc bỏ `401` khỏi Toast; cần tinh chỉnh nhẹ cho lỗi `422` có `fieldErrors` và i18n fallback message. |
| **Tầng 7 — Session Hooks & Store** (`src/modules/auth/hooks/`, `src/store/system.ts`) | **8.8 / 10** | Bao phủ kín `A -> A`, `A -> B`, Open Redirect; còn khoản refactor nhỏ (`pendingAuthAction`, `getQueryData`, đồng bộ đa tab). |

---

## 3. Lộ Trình Cải Tiến Đã Đóng Gói (Backlog Tasks: P0 -> P3)

| Ưu tiên | Label | Hạng mục cải tiến | File tác động | Giải pháp tóm tắt |
| :---: | :---: | :--- | :--- | :--- |
| **P0** | `ready-for-agent` | **1. Hỗ trợ cả Envelope lỗi lồng `{ error: { ... } }` và phẳng trong `extractErrorPayload`** | `src/networking/response.ts` | Bóc `outer.error` nếu là plain object trước khi đọc `code`, `message`, `fieldErrors`. |
| **P0** | `ready-for-human` | **2. Đồng bộ hợp đồng với Backend đọc song song cả `Header` lẫn `Cookie` (`access_token`, `guest_id`)** | Backend Auth Middleware | Do Browser `/api/v1/*` đi qua Next.js `rewrites()` truyền `HttpOnly` Cookie thay vì `Authorization` header. |
| **P1** | `ready-for-agent` | **3. Gộp `AbortSignal.any` và không retry khi caller chủ động `abort()`** | `src/networking/http.ts`, `response.ts` | Kết hợp `[options.signal, AbortSignal.timeout(...)]` và chặn retry khi `options.signal?.aborted === true`. |
| **P1** | `ready-for-agent` | **4. Bổ sung `callbackUrl` khi hết phiên trên Server (`handleSessionExpired`)** | `src/networking/adapters/server.ts` | Đọc đường dẫn hiện tại để giữ `callbackUrl` giống `browser.ts`. |
| **P1** | `ready-for-agent` | **5. Xây dựng bộ UI xác thực (`<LoginPage />`, `<RegisterPage />`, `<AuthDialog />`, `<LogoutButton />`) + Refactor nhẹ `hooks/`** | `src/modules/auth/pages/`, `components/`, `hooks/`, `src/store/system.ts` | Trả `system.ts` về 1 boolean, đưa `pendingAuthAction` ra biến `let` ngoài React, đọc `queryClient.getQueryData` (0 observer thừa), bỏ `handleLoginSuccess` lặp ở `useAuthDialog`. |
| **P2** | `ready-for-agent` | **6. Chống Double Error Feedback cho lỗi `422` có `fieldErrors` & Đa ngôn ngữ câu lỗi mặc định** | `src/config/query.ts`, `src/networking/constants.ts` | Bỏ qua `appToast.apiError` khi mutation đã có `Object.keys(error.fieldErrors).length > 0` (trừ khi ép bật). |
| **P2** | `ready-for-agent` | **7. Đồng bộ Phiên Đa Tab bằng `BroadcastChannel("trendify:auth")`** | `src/modules/auth/hooks/useAuthSession.ts` | Khi Tab 1 Logout hoặc đổi tài khoản, bắn tín hiệu để các tab đang mở tự `clearSessionState()` + `router.refresh()`. |
| **P3** | `needs-triage` | **8. Các luồng Auth giai đoạn 2 (Forgot/Reset Password, Verify Email/OTP, OAuth, Step-Up Modal)** | `src/modules/auth/` | Mở rộng theo roadmap sản phẩm. |

---

## 4. Code Mẫu Sẵn Sàng Thực Thi Khi Mở Lại

### A. Bóc linh hoạt cả `{ error: { ... } }` và `{ code, message }` trong `src/networking/response.ts`
```ts
function extractErrorPayload(payload: unknown) {
  if (!payload || typeof payload !== "object") return {};

  const outer = payload as Record<string, unknown>;
  const raw =
    outer.error && typeof outer.error === "object" && !Array.isArray(outer.error)
      ? (outer.error as Record<string, unknown>)
      : outer;

  return {
    code: typeof raw.code === "string" ? raw.code : undefined,
    message: typeof raw.message === "string" ? raw.message : undefined,
    fieldErrors:
      raw.fieldErrors && typeof raw.fieldErrors === "object"
        ? (raw.fieldErrors as Record<string, string[]>)
        : undefined,
  };
}
```

### B. Kết hợp `AbortSignal.any` + Chặn Retry nhầm khi React Query hủy request trong `src/networking/http.ts`
```ts
const timeoutSignal = AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
const signal = options.signal
  ? AbortSignal.any([options.signal, timeoutSignal])
  : timeoutSignal;
// ...
} catch (error) {
  const isCallerAborted = options.signal?.aborted === true;
  const appError = normalizeError({ rawError: error, requestId: id });

  if (!isCallerAborted && appError.isRetryable && attempt < maxRetries) {
    await new Promise((resolve) =>
      setTimeout(resolve, getRetryDelay(attempt + 1, config.retryDelayMs)),
    );
    continue;
  }

  throw appError;
}
```
