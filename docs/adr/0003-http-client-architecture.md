# ADR 0003: Kiến Trúc Isomorphic HTTP Client & Data Fetching Cho Trendify

- **Trạng thái:** Accepted
- **Ngày:** 2026-10-14
- **Tác giả:** Senior Next.js Architect & Engineering Team
- **Phạm vi:** Toàn bộ tầng giao tiếp mạng (`src/networking/`, `src/hooks/`, `src/providers/`, `src/modules/*/services/`, `eslint.config.mjs`)

---

## 1. Bối Cảnh (Context)

Trendify phát triển với quy mô ~30 lập trình viên làm việc song song trên 6+ domain modules (`auth`, `feed`, `marketplace`, `profile`, `settings`, `insights`) và hướng tới ~500.000 MAU trên nền tảng Next.js 16 + React 19. Hệ thống yêu cầu:
- Một chuẩn gọi API thống nhất, dễ học, không phân mảnh giữa Server và Client.
- Bảo mật tuyệt đối bằng HTTP-only Cookie (loại bỏ hoàn toàn việc lưu trữ hoặc truy xuất JWT token bằng JavaScript ở phía trình duyệt).
- Type-safety đầu-cuối (End-to-End) và có lớp chắn (Anti-Corruption Layer) để dễ dàng thay đổi Backend mà không làm gãy tầng giao diện.
- Hỗ trợ đầy đủ cơ chế Cache, Revalidation và Request Deduplication của Next.js 16.
- Có cơ chế kiểm soát tự động bằng công cụ (ESLint Governance) để 30 lập trình viên không viết lệch chuẩn.

---

## 2. Các Quyết Định Kiến Trúc (Decisions)

### 2.1. Core Isomorphic HTTP Transport (Decision #01)
- Sử dụng **Unified Native `fetch` Engine** thông qua một cổng giao tiếp hợp nhất duy nhất là `httpClient` tại `src/networking/`.
- Không cài đặt các thư viện HTTP bên thứ ba (`axios`, `ky`, `ofetch`), giữ kích thước bundle HTTP transport tăng thêm ở mức **0 KB** (chỉ bổ sung `zod` và `@tanstack/react-query`).
- `httpClient` hoạt động đa môi trường (Isomorphic):
  - **Trên trình duyệt (Browser)**: Tự động truyền `credentials: "include"` để trình duyệt đính kèm HTTP-only Cookie ở tầng mạng.
  - **Trên máy chủ (Node.js / Edge RSC)**: Tự động đọc `Cookie` và `Accept-Language` từ request hiện hành qua dynamic import `next/headers` để chuyển tiếp sang Backend API, đảm bảo tính phi trạng thái (stateless) tuyệt đối giữa các người dùng.

### 2.2. Đồng Bộ Cookie & Cơ Chế Silent Token Refresh (Decision #02)
- **Đồng bộ Cookie qua Next.js Rewrite (`/api/v1/*`)**:
  - Trên Browser, `httpClient` gửi request qua đường dẫn cùng tên miền `/api/v1/*` (được Next.js `rewrites` ánh xạ sang `NEXT_PUBLIC_API_URL`). Đảm bảo HTTP-only Cookie luôn gắn đúng vào tên miền của ứng dụng Next.js trên cả `localhost:3000` lẫn Production, giúp `src/proxy.ts` và Server Components luôn đọc được Cookie mà không vướng rào cản lệch domain hay CORS.
  - Trên Server, `httpClient` gọi trực tiếp `NEXT_PUBLIC_API_URL` để tối ưu độ trễ (0 hop trung gian).
- **Single-Flight Silent Refresh & Auto-Replay**:
  - Giữ `src/proxy.ts` ở mức **0ms latency** (không gọi mạng refresh token trong Middleware).
  - Khi gặp lỗi `401 Unauthorized` (do `access_token` 15 phút hết hạn), `httpClient` sử dụng khóa **Single-Flight Mutex (`refreshPromise`)** để gom toàn bộ các request đồng thời đang gặp `401`, chỉ gọi `/auth/refresh` đúng **1 lần duy nhất**, sau đó tự động gọi lại (replay) các request ban đầu. Nếu `refresh_token` (7 ngày) cũng hết hạn, tự động chuyển hướng về `/${locale}/login?callbackUrl=...`.

### 2.3. Runtime Zod Validation & Anti-Corruption Layer (Decision #03)
- **Anti-Corruption Layer tại `src/modules/<domain>/services/schema.ts`**:
  - Mỗi module sở hữu `schema.ts` dùng Zod vừa để xác thực hợp đồng dữ liệu vừa dùng `.transform()` chuyển đổi DTO của Backend sang Domain Model của Frontend. Khi thay đổi Backend, chỉ cần cập nhật `endpoints.ts` và `schema.ts` mà không ảnh hưởng đến tầng UI Components.
- **Chiến lược kiểm tra theo môi trường (`Environment-Aware Validation`)**:
  - Ở `development` và `test`: Thực thi **Strict Fail-Fast** — ném lỗi `AppApiError` (`SCHEMA_VALIDATION_ERROR`) ngay khi dữ liệu lệch schema để lập trình viên phát hiện tức thì.
  - Ở `production`: Thực thi **Soft-Warn & Graceful Fallback** — dùng `safeParse`, ghi log cảnh báo kèm `traceId` và danh sách field lệch về hệ thống Telemetry nhưng vẫn trả về dữ liệu khả dụng để không làm sập giao diện của người dùng (trừ các request gắn cờ `strictSchema: true` như thanh toán/xác thực).

### 2.4. Phối Hợp RSC Fetching & TanStack Query Hydration (Decision #04)
- **Trang tĩnh / Chỉ đọc & Cần SEO**: Gọi trực tiếp `<module>Api` trong Server Component (`page.tsx`) với tùy chọn `next: { revalidate, tags }` (0 KB Client JS).
- **Trang kết hợp SSR/SEO và Tương tác động (Feed, Danh sách Listing)**: Prefetch trang đầu trên Server và truyền xuống Client qua `<HydrationBoundary>` / `initialData` kết hợp `useAppQuery` / `useAppInfinite` để hiển thị ngay lập tức mà không gọi trùng API trang 1.
- **Tương tác thuần Client (Modal, Search Autocomplete, Mutation)**: Sử dụng `useAppQuery` và `useAppMutation` kết hợp bộ Query Key Factory tập trung tại `src/modules/<domain>/services/keys.ts`.

### 2.5. Error Model (`AppApiError`), Smart Retry, Step-Up Auth & ESLint Governance (Decision #05)
- **Unified Error Model (`AppApiError`)**: Chuẩn hóa mọi lỗi về một class duy nhất chứa `status`, `code`, `message`, `fieldErrors`, `traceId`, `retryAfterMs`, và `isRetryable`.
- **Smart Retry**: Chỉ retry tối đa 2 lần (Exponential Backoff + Jitter) cho các request đọc dữ liệu (`GET`, `HEAD`, `OPTIONS`) gặp lỗi mạng hoặc `502/503/504`. Không tự động retry `POST/PUT/PATCH/DELETE` và không retry `429 Rate Limit`.
- **Hooks & Step-Up Auth**: `useAppMutation` tự động xử lý thông báo lỗi (cho phép opt-out qua `meta.suppressErrorToast`) và kích hoạt luồng `Step-Up Auth` khi gặp mã `STEP_UP_REQUIRED`.
- **ESLint Governance (`eslint.config.mjs`)**:
  1. Cấm gọi `fetch()` trực tiếp ngoài `src/networking/**`.
  2. Cấm import `useQuery`, `useMutation`, `useInfiniteQuery` từ `@tanstack/react-query` ngoài `src/hooks/**` và `src/providers/**`.
  3. Cấm file `.tsx` import trực tiếp `httpClient` từ `@/networking`.

### 2.6. Kiến Trúc File & Thư Mục Chi Tiết (Decision #06)
- **Tầng Core (`src/networking/`)**: Tổ chức thành đúng 5 file rõ ràng, không phân tán types hay export các hàm nội bộ không cần thiết ra ngoài:
  - `constants.ts`: Toàn bộ hằng số (`API_CODE`, timeout, retry status, headers, sensitive keys).
  - `types.ts`: Toàn bộ các `interface` và `type` của tầng networking ở một nơi duy nhất.
  - `utils.ts`: Class `AppApiError`, các hàm kiểm tra lỗi (`isAppApiError`, `isRateLimitError`...), `normalizeError`, `createQueryKeys` và các hàm tiện ích nội bộ cho `http-client.ts`.
  - `http-client.ts`: Lõi thực thi `httpClient` & `createHttpClient` (đóng gói kín Single-Flight `401` Refresh, Smart Retry và Zod Validation).
  - `index.ts`: Chỉ export tối giản những API công khai mà các modules bên ngoài thực sự sử dụng (`httpClient`, `createQueryKeys`, `API_CODE`, `AppApiError`, error guards và các public types `IRequestOptions`, `IPaginatedResponse`, `IPaginationMeta`, `TApiCode`).
- **Tầng Providers & Shared Hooks**: `src/providers/QueryProvider.tsx` và bộ 3 hooks `src/hooks/useAppQuery.ts`, `useAppMutation.ts`, `useAppInfinite.ts`.
- **Tầng Domain Services (`src/modules/<domain>/services/`)**: Thống nhất bộ 3 file chuẩn `keys.ts` (Query Keys), `schema.ts` (Zod Contracts & Transform), và `api.ts` (Isomorphic API methods). Các React Query hooks của từng tính năng đặt tại `src/modules/<domain>/hooks/` để giữ `services/` hoàn toàn độc lập với React Client runtime.

---

## 3. Hệ Quả & Đánh Đổi (Consequences)

- **Tích cực**:
  - **Đồng nhất tuyệt đối cho 30 Devs**: Chỉ có 1 cách viết API duy nhất (`httpClient`), bộ 3 file `keys.ts` - `schema.ts` - `api.ts` giống hệt nhau ở mọi module, và được bảo vệ tự động bởi ESLint.
  - **Bảo mật & Hiệu năng tối đa**: 0 KB thư viện HTTP thừa, tận dụng trọn vẹn Next.js 16 RSC Cache, HTTP-only Cookie hoạt động mượt mà trên cả `localhost:3000` lẫn Production.
  - **Dễ đổi Backend & Dễ Test**: Lớp `schema.ts` cô lập hoàn toàn cấu trúc dữ liệu của Backend khỏi UI; các file nhỏ đơn nhiệm dễ dàng viết unit test 100% với Vitest.
- **Đánh đổi**:
  - Mỗi endpoint mới cần khai báo Zod schema tại `services/schema.ts` và Query Key tại `services/keys.ts` (đổi lại an toàn kiểu dữ liệu tuyệt đối và chống lỗi runtime).
