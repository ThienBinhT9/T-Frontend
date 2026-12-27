# Implementation Plan: Kiến Trúc Isomorphic HTTP Client & Data Fetching (Trendify)

- **Effort Slug**: `http-client-architecture`
- **Spec Tham chiếu**: [spec.md](./spec.md)
- **ADR Tham chiếu**: [ADR 0003](../../docs/adr/0003-http-client-architecture.md)
- **Ngày tạo**: 2026-10-14

---

## 1. Global Constraints (Ràng Buộc Toàn Cục)

1. **Tech Stack**: Next.js `16.3.8`, React `19.2.8`, TypeScript `5` (`strict: true`), `zod`, `@tanstack/react-query`, Vitest `^5.0.3`.
2. **File Size Limits** (theo `.agents/rules/clean-code.md`):
   - Utility / Helper (`.ts` trong `src/networking/`, `src/hooks/`): **≤ 150 dòng/file**.
   - React Component (`.tsx` trong `src/providers/`): **≤ 200 dòng/file**.
   - Service file (`api.ts`, `schema.ts`, `keys.ts`): **≤ 250 dòng/file**.
3. **Naming Conventions**:
   - Interface bắt đầu bằng `I` (`IRequestOptions`, `IApiErrorPayload`, `IPaginatedResponse`).
   - Type Alias bắt đầu bằng `T` (`TApiCode`, `THttpMethod`).
   - Constant exported dùng `UPPER_SNAKE_CASE` (`API_CODE`, `DEFAULT_TIMEOUT_MS`).
4. **Security & Zero-Token-Leak**:
   - Tuyệt đối không đọc/ghi JWT vào `localStorage`, `sessionStorage`, hay `document.cookie`.
   - Mọi log lỗi trong `src/networking/` phải che (redact) các trường nhạy cảm (`password`, `token`, `accessToken`, `refreshToken`, `cookie`, `otp`).

---

## 2. File Structure (Danh Mục File Tạo Mới & Chỉnh Sửa)

### 2.1. Files Chỉnh Sửa (Modified Files)
- `package.json` — Thêm dependencies `zod` và `@tanstack/react-query`.
- `tsconfig.json` — Bổ sung path aliases `@feed/*` và `@insights/*`.
- `vitest.config.mts` — Đồng bộ path aliases `@auth`, `@feed`, `@insights`, `@marketplace`, `@profile`, `@settings`.
- `next.config.ts` — Thêm `rewrites()` ánh xạ `/api/v1/:path*` sang `${NEXT_PUBLIC_API_URL}/:path*`.
- `src/app/[locale]/layout.tsx` — Bọc `<QueryProvider>` quanh ứng dụng.
- `src/hooks/useAppQuery.ts` — Triển khai wrapper cho `useQuery`.
- `src/hooks/useAppMutation.ts` — Triển khai wrapper cho `useMutation` (kèm Auto-Toast, `429`, `Step-Up Auth`).
- `src/hooks/useAppInfinite.ts` — Triển khai wrapper cho `useInfiniteQuery`.
- `eslint.config.mjs` — Bổ sung 3 quy tắc ESLint Governance khóa kiến trúc HTTP Client.

### 2.2. Files Tạo Mới (New Files)
- **Core Networking (`src/networking/`)**:
  - `src/networking/constants.ts`
  - `src/networking/types.ts`
  - `src/networking/error.ts`
  - `src/networking/env-adapter.ts`
  - `src/networking/refresh-mutex.ts`
  - `src/networking/http-client.ts`
  - `src/networking/index.ts`
- **Providers (`src/providers/`)**:
  - `src/providers/QueryProvider.tsx`
- **Domain Reference Implementation (`src/modules/{auth,feed}/`)**:
  - `src/modules/auth/services/keys.ts`
  - `src/modules/auth/services/schema.ts`
  - `src/modules/auth/services/api.ts`
  - `src/modules/auth/hooks/useAuth.ts`
  - `src/modules/feed/services/keys.ts`
  - `src/modules/feed/services/schema.ts`
  - `src/modules/feed/services/api.ts`
  - `src/modules/feed/hooks/useFeedPosts.ts`
- **Test Suite (`tests/`)**:
  - `tests/networking/error.test.ts`
  - `tests/networking/http-client.test.ts`
  - `tests/networking/refresh-mutex.test.ts`
  - `tests/hooks/useAppQuery.test.tsx`
  - `tests/hooks/useAppMutation.test.tsx`
  - `tests/modules/auth/services/schema.test.ts`
  - `tests/modules/feed/services/schema.test.ts`
  - `tests/networking/integration.test.tsx`

---

## 3. Interfaces Between Tasks (Hợp Đồng Giữa Các Tasks)

| Task | Consumes (Đầu vào) | Produces (Đầu ra chính xác) |
| :--- | :--- | :--- |
| **Task 1 (Ticket 01)** | `package.json`, `tsconfig.json`, `next.config.ts` | `API_CODE`, `AppApiError`, `isAppApiError()`, `isRateLimitError()`, `isStepUpRequiredError()`, `normalizeError()`, `createQueryKeys()`, `IRequestOptions<TSchema>`, `IPaginatedResponse<TItem>` |
| **Task 2 (Ticket 02)** | Output của Task 1 (`error.ts`, `types.ts`, `constants.ts`) | `resolveRequestEnvironment()`, `executeSingleFlightRefresh()`, `httpClient` (`.get`, `.post`, `.put`, `.patch`, `.delete`, `.request`) |
| **Task 3 (Ticket 03)** | Output của Task 1 & 2 (`AppApiError`, `API_CODE`) | `<QueryProvider>`, `getQueryClient()`, `useAppQuery()`, `useAppMutation()`, `useAppInfinite()`, `configureMutationFeedback()` |
| **Task 4 (Ticket 04)** | Output của Task 1 & 2 (`httpClient`, `createQueryKeys`, `zod`) | `authKeys`, `authApi`, `userDtoSchema`, `feedKeys`, `feedApi`, `postListResponseSchema` |
| **Task 5 (Ticket 05)** | Output của Task 3 & 4 + `eslint.config.mjs` | `useCurrentUserQuery()`, `useLoginMutation()`, `useFeedPostsInfinite()`, 3 ESLint Rules trong `eslint.config.mjs`, E2E test suite |

---

## 4. Review Focus: 5 Failure Modes Ngầm Định Cần Kiểm Chứng

1. **Failure Mode 1 — Refresh Loop Vô Tận (`401` trên chính `/auth/refresh` hoặc `/auth/login`)**:
   - *Rủi ro*: Khi bản thân request `/auth/refresh` hoặc `/auth/login` trả về `401`, nếu `httpClient` lại kích hoạt `executeSingleFlightRefresh()` thì sẽ treo vô tận.
   - *Cách phòng vệ & Test*: Cờ `skipAuthRefresh: true` hoặc kiểm tra đường dẫn kết thúc bằng `/auth/refresh` / `/auth/login` thì tuyệt đối không kích hoạt mutex mà ném lỗi/redirect ngay.
2. **Failure Mode 2 — Rò rỉ `QueryClient` giữa 2 Users trên Server Component**:
   - *Rủi ro*: Nếu khởi tạo `const queryClient = new QueryClient()` ở biến toàn cục trên Node.js Server, dữ liệu prefetch của User A sẽ bị User B đọc được.
   - *Cách phòng vệ & Test*: Trong `QueryProvider.tsx`, khi `typeof window === "undefined"` luôn tạo `new QueryClient()` mới cho mỗi request; chỉ giữ singleton `browserQueryClient` khi chạy trên Browser.
3. **Failure Mode 3 — Retry Nhầm Lệnh Ghi (`POST /orders`) hoặc Retry Khi Đang `429 Rate Limit`**:
   - *Rủi ro*: Tự động retry lệnh `POST` khi mạng lag làm khách hàng bị đặt trùng 2 đơn hàng; hoặc retry ngay lập tức khi gặp `429` làm sập Backend.
   - *Cách phòng vệ & Test*: Hàm `shouldRetryRequest(method, status)` kiểm tra nghiêm ngặt `IDEMPOTENT_METHODS.includes(method)` và loại trừ `429`.
4. **Failure Mode 4 — Phá Vỡ Next.js `fetch` Cache Khi Truyền `undefined` Hoặc Clone `Request`**:
   - *Rủi ro*: Truyền trực tiếp `globalThis.fetch(url, init)` với các thuộc tính chuẩn để Next.js 16 giữ nguyên `next: { revalidate, tags }` và Request Memoization.
5. **Failure Mode 5 — Lộ Mật Khẩu / Token Trong Log Khi Gặp Lỗi 500 Hoặc Lệch Zod Schema**:
   - *Rủi ro*: Khi request `POST /auth/login` gặp lỗi, logger in nguyên `body` chứa `password` ra console.
   - *Cách phòng vệ & Test*: Hàm `redactSensitiveData()` tự động thay thế mọi key nhạy cảm (`password`, `token`, `cookie`, `otp`, `secret`) bằng `"[REDACTED]"`.

---

## 5. Chi Tiết Từng Task Theo Chu Trình TDD (Step-by-Step)

---

### Task 1 (Ticket 01): Foundation Setup, Core Types & Unified Error Model (`AppApiError`)

- [x] **Step 1: Cài đặt `zod` & `@tanstack/react-query`, cập nhật `tsconfig.json`, `vitest.config.mts`, `next.config.ts` và viết Failing Test `tests/networking/error.test.ts`**
  ```typescript
  // tests/networking/error.test.ts
  import { describe, expect, it } from "vitest";
  import { z } from "zod";
  import { API_CODE } from "@/networking/constants";
  import {
    AppApiError,
    isAppApiError,
    isRateLimitError,
    isStepUpRequiredError,
    normalizeError,
     parseRetryAfterMs,
  } from "@/networking/error";
  import { createQueryKeys } from "@/networking/types";

  describe("Networking / Error Model & Query Keys", () => {
    it("should normalize HTTP 422 response with fieldErrors into AppApiError", () => {
      const error = normalizeError({
        status: 422,
        payload: {
          code: API_CODE.VALIDATION_ERROR,
          message: "Dữ liệu không hợp lệ",
          fieldErrors: { email: ["Email đã tồn tại"] },
          traceId: "req-123",
        },
      });

      expect(isAppApiError(error)).toBe(true);
      expect(error.status).toBe(422);
      expect(error.code).toBe(API_CODE.VALIDATION_ERROR);
      expect(error.fieldErrors).toEqual({ email: ["Email đã tồn tại"] });
      expect(error.traceId).toBe("req-123");
      expect(error.isRetryable).toBe(false);
    });

    it("should parse Retry-After header on HTTP 429 and mark as rate limit error", () => {
      const error = normalizeError({
        status: 429,
        retryAfterHeader: "30",
        payload: { message: "Too many requests" },
      });

      expect(isRateLimitError(error)).toBe(true);
      expect(error.retryAfterMs).toBe(30_000);
      expect(error.isRetryable).toBe(false);
    });

    it("should detect STEP_UP_REQUIRED error", () => {
      const error = normalizeError({
        status: 403,
        payload: { code: API_CODE.STEP_UP_REQUIRED, message: "Cần xác thực bước 2" },
      });

      expect(isStepUpRequiredError(error)).toBe(true);
    });

    it("should normalize ZodError into SCHEMA_VALIDATION_ERROR", () => {
      const schema = z.object({ id: z.number() });
      const parsed = schema.safeParse({ id: "not-a-number" });
      if (parsed.success) throw new Error("Expected failure");

      const error = normalizeError({ zodError: parsed.error, traceId: "trace-zod" });
      expect(error.code).toBe(API_CODE.SCHEMA_VALIDATION_ERROR);
      expect(error.traceId).toBe("trace-zod");
    });

    it("should build deterministic query keys via createQueryKeys", () => {
      const keys = createQueryKeys("feed");
      expect(keys.all).toEqual(["feed"]);
      expect(keys.list({ page: 1 })).toEqual(["feed", "list", { page: 1 }]);
      expect(keys.detail("post-1")).toEqual(["feed", "detail", "post-1"]);
    });
  });
  ```
- [x] **Step 2: Chạy test → xác nhận FAIL**
  ```bash
  npx vitest run tests/networking/error.test.ts
  ```
- [x] **Step 3: Viết implementation tối thiểu tại `src/networking/constants.ts`, `src/networking/types.ts`, và `src/networking/error.ts`**
  ```typescript
  // src/networking/constants.ts
  export const API_CODE = {
    UNKNOWN_ERROR: "UNKNOWN_ERROR",
    NETWORK_ERROR: "NETWORK_ERROR",
    TIMEOUT_ERROR: "TIMEOUT_ERROR",
    UNAUTHORIZED: "UNAUTHORIZED",
    FORBIDDEN: "FORBIDDEN",
    NOT_FOUND: "NOT_FOUND",
    VALIDATION_ERROR: "VALIDATION_ERROR",
    RATE_LIMIT: "RATE_LIMIT",
    STEP_UP_REQUIRED: "STEP_UP_REQUIRED",
    SERVER_ERROR: "SERVER_ERROR",
    SCHEMA_VALIDATION_ERROR: "SCHEMA_VALIDATION_ERROR",
  } as const;

  export const DEFAULT_TIMEOUT_MS = 15_000;
  export const DEFAULT_RETRY_COUNT = 2;
  export const BASE_RETRY_DELAY_MS = 300;
  export const RETRYABLE_STATUS_CODES = [408, 500, 502, 503, 504] as const;
  export const IDEMPOTENT_METHODS = ["GET", "HEAD", "OPTIONS"] as const;
  export const SENSITIVE_KEYS = ["password", "token", "accessToken", "refreshToken", "cookie", "otp", "secret"] as const;
  ```
- [x] **Step 4: Chạy test & kiểm tra kiểu → xác nhận PASS**
  ```bash
  npx vitest run tests/networking/error.test.ts && npx tsc --noEmit
  ```
- [x] **Step 5: Commit (hoặc hoàn tất mốc Task 1)**

---

### Task 2 (Ticket 02): Isomorphic `httpClient`, Environment Adapter & Single-Flight `401` Refresh Mutex

- [x] **Step 1: Viết Failing Tests tại `tests/networking/refresh-mutex.test.ts` và `tests/networking/http-client.test.ts`**
  ```typescript
  // tests/networking/refresh-mutex.test.ts
  import { describe, expect, it, vi, beforeEach } from "vitest";
  import { executeSingleFlightRefresh, resetRefreshMutexForTest } from "@/networking/refresh-mutex";

  describe("Networking / Single-Flight 401 Refresh Mutex", () => {
    beforeEach(() => {
      resetRefreshMutexForTest();
    });

    it("should deduplicate 5 concurrent 401 refresh calls into a single network request", async () => {
      let callCount = 0;
      const mockFetcher = vi.fn().mockImplementation(async () => {
        callCount += 1;
        await new Promise((r) => setTimeout(r, 20));
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      });

      const results = await Promise.all([
        executeSingleFlightRefresh(mockFetcher),
        executeSingleFlightRefresh(mockFetcher),
        executeSingleFlightRefresh(mockFetcher),
        executeSingleFlightRefresh(mockFetcher),
        executeSingleFlightRefresh(mockFetcher),
      ]);

      expect(callCount).toBe(1);
      expect(results).toEqual([true, true, true, true, true]);
    });
  });
  ```
- [x] **Step 2: Chạy test → xác nhận FAIL**
  ```bash
  npx vitest run tests/networking/refresh-mutex.test.ts tests/networking/http-client.test.ts
  ```
- [x] **Step 3: Viết implementation tại `src/networking/env-adapter.ts`, `src/networking/refresh-mutex.ts`, `src/networking/http-client.ts`, và `src/networking/index.ts`**
  - `env-adapter.ts`: Xử lý Browser (`/api/v1` prefix + `credentials: "include"`) vs Server (`NEXT_PUBLIC_API_URL` + dynamic import `next/headers` forward `Cookie` & `Accept-Language`), redact dữ liệu nhạy cảm.
  - `refresh-mutex.ts`: Khóa `refreshPromise` đảm bảo chỉ 1 request gọi `/api/v1/auth/refresh` tại một thời điểm.
  - `http-client.ts`: Ghép URL & query params, Smart Retry cho `GET/HEAD/OPTIONS` (không retry `POST` hay `429`), tự động gọi `executeSingleFlightRefresh` khi gặp `401` (trừ khi `skipAuthRefresh: true` hoặc endpoint là `/auth/refresh` / `/auth/login`), và kiểm tra Zod Schema (`Strict` ở Dev/Test, `Soft-Warn` ở Production).
- [x] **Step 4: Chạy test & kiểm tra kiểu → xác nhận PASS**
  ```bash
  npx vitest run tests/networking/ && npx tsc --noEmit
  ```
- [x] **Step 5: Commit (hoặc hoàn tất mốc Task 2)**

---

### Task 3 (Ticket 03): SSR-Safe `QueryProvider` & Bộ 3 Shared Hooks (`useAppQuery`, `useAppMutation`, `useAppInfinite`)

- [x] **Step 1: Viết Failing Tests tại `tests/hooks/useAppQuery.test.tsx` và `tests/hooks/useAppMutation.test.tsx`**
- [x] **Step 2: Chạy test → xác nhận FAIL**
  ```bash
  npx vitest run tests/hooks/
  ```
- [x] **Step 3: Viết implementation tại `src/providers/QueryProvider.tsx`, `src/hooks/useAppQuery.ts`, `src/hooks/useAppMutation.ts`, `src/hooks/useAppInfinite.ts` và tích hợp vào `src/app/[locale]/layout.tsx`**
- [x] **Step 4: Chạy test & kiểm tra kiểu → xác nhận PASS**
  ```bash
  npx vitest run tests/hooks/ && npx tsc --noEmit
  ```
- [x] **Step 5: Commit (hoặc hoàn tất mốc Task 3)**

---

### Task 4 (Ticket 04): Khuôn Mẫu Domain Services (`keys.ts`, `schema.ts`, `api.ts`) Cho `@auth` & `@feed`

- [ ] **Step 1: Viết Failing Tests tại `tests/modules/auth/services/schema.test.ts` và `tests/modules/feed/services/schema.test.ts`**
- [ ] **Step 2: Chạy test → xác nhận FAIL**
  ```bash
  npx vitest run tests/modules/
  ```
- [ ] **Step 3: Viết implementation bộ 3 file chuẩn (`keys.ts`, `schema.ts`, `api.ts`) trong `src/modules/auth/services/` và `src/modules/feed/services/`**
- [ ] **Step 4: Chạy test & kiểm tra kiểu → xác nhận PASS**
  ```bash
  npx vitest run tests/modules/ && npx tsc --noEmit
  ```
- [ ] **Step 5: Commit (hoặc hoàn tất mốc Task 4)**

---

### Task 5 (Ticket 05): ESLint Architecture Governance Cho 30 Devs & End-to-End Integration Testing

- [ ] **Step 1: Viết Failing E2E Integration Test tại `tests/networking/integration.test.tsx`**
- [ ] **Step 2: Chạy test → xác nhận FAIL**
  ```bash
  npx vitest run tests/networking/integration.test.tsx
  ```
- [ ] **Step 3: Viết implementation cho `src/modules/auth/hooks/useAuth.ts`, `src/modules/feed/hooks/useFeedPosts.ts` và bổ sung 3 quy tắc ESLint Governance vào `eslint.config.mjs`**
  ```javascript
  // Các quy tắc bổ sung vào eslint.config.mjs:
  // 1. Cấm gọi fetch() trực tiếp ngoài src/networking/**
  // 2. Cấm import @tanstack/react-query trực tiếp ngoài src/hooks/** và src/providers/**
  // 3. Cấm UI components (.tsx) import trực tiếp @/networking
  ```
- [ ] **Step 4: Chạy toàn bộ Test Suite, TypeScript & ESLint → xác nhận PASS 100%**
  ```bash
  npx tsc --noEmit && npm run lint && npx vitest run
  ```
- [ ] **Step 5: Tạo `.scratch/http-client-architecture/verification-checklist.md` và bàn giao**
