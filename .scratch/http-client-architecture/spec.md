# Technical Specification: Kiến Trúc Isomorphic HTTP Client & Data Fetching (Trendify)

- **Effort Slug**: `http-client-architecture`
- **Trạng thái**: Ready for Review (Approval Gate 2)
- **Ngày tạo**: 2026-10-14
- **ADR Tham chiếu**: [ADR 0003: Kiến Trúc Isomorphic HTTP Client & Data Fetching](../../docs/adr/0003-http-client-architecture.md)
- **Wayfinder Map**: [00-map.md](./tasks/00-map.md)

---

## 1. Problem Statement (Vấn Đề Cần Giải Quyết)

Trendify là nền tảng kết hợp Social Media và Marketplace Buyer với mục tiêu phục vụ **~500.000 MAU** và quy mô đội ngũ **~30 lập trình viên** làm việc song song trên 6+ domain modules (`auth`, `feed`, `insights`, `marketplace`, `profile`, `settings`).

Hiện tại trong codebase:
1. **Chưa có tầng HTTP Client thực thi**: Thư mục `src/networking/`, `src/modules/*/services/`, và 3 file `src/hooks/useAppQuery.ts`, `useAppMutation.ts`, `useAppInfinite.ts` đều đang trống (0 byte). `package.json` chưa cài đặt `zod` và `@tanstack/react-query`.
2. **Nguy cơ phân mảnh giữa 30 lập trình viên**: Nếu không có một cổng giao tiếp mạng hợp nhất, mỗi dev sẽ tự gọi `fetch()`, tự xử lý lỗi (`catch`), và tự quản lý trạng thái loading/cache khác nhau giữa Server Components và Client Components.
3. **Rủi ro lệch Cookie trên `localhost:3000` và lỗi `401` Race Condition**: Hệ thống dùng HTTP-only Cookie (`access_token` 15 phút, `refresh_token` 7 ngày) và kiểm tra tại `src/proxy.ts`. Nếu trình duyệt gọi khác tên miền sẽ làm `proxy.ts` không đọc được Cookie; nếu nhiều request gặp `401` cùng lúc mà không có khóa Single-Flight sẽ gây xung đột Refresh Token Rotation.
4. **Rủi ro vỡ giao diện khi đổi Backend**: Nếu UI phụ thuộc trực tiếp vào kiểu dữ liệu thô của Backend mà không có lớp chắn (Anti-Corruption Layer), việc thay đổi Backend hoặc đổi tên trường sẽ làm hỏng hàng loạt màn hình.

---

## 2. Solution (Giải Pháp Tổng Thể)

Xây dựng kiến trúc **Unified Isomorphic HTTP Client (`httpClient`)** kết hợp **Zod Anti-Corruption Layer** và **TanStack Query Wrappers (`useAppQuery`, `useAppMutation`, `useAppInfinite`)**, được bảo vệ bởi **ESLint Architecture Governance**:

1. **Một `httpClient` hợp nhất cho cả Server & Client**:
   - Xây dựng trên nền Web `fetch` chuẩn của Next.js 16 (0 KB thư viện HTTP bên thứ ba).
   - Tự động thích ứng môi trường (`env-adapter.ts`): Ở Browser gọi qua `/api/v1/*` (Next.js Rewrite) kèm `credentials: "include"`; ở Server tự động forward `Cookie` và `Accept-Language` từ `next/headers` sang `NEXT_PUBLIC_API_URL`.
2. **Single-Flight Silent Token Refresh (`refresh-mutex.ts`)**:
   - Giữ `src/proxy.ts` ở mức **0ms latency**.
   - Khi gặp lỗi `401`, `httpClient` tự động gom các request đang chờ vào một `refreshPromise` duy nhất, gọi `/auth/refresh` đúng 1 lần rồi tự động replay toàn bộ các request bị lỗi.
3. **Zod Schema Validation & Lớp chắn đổi Backend (`services/schema.ts`)**:
   - Mỗi module định nghĩa Zod Schema + `.transform()` để chuyển đổi DTO của Backend sang Domain Model của Frontend.
   - Thực thi **Strict Fail-Fast** ở `development`/`test` (ném lỗi ngay khi lệch schema) và **Soft-Warn + Graceful Fallback** ở `production` (ghi log cảnh báo kèm `traceId` nhưng giữ UI hoạt động).
4. **Chuẩn hóa Error Model (`AppApiError`) & Smart Retry**:
   - Mọi lỗi đều quy về `AppApiError` (`status`, `code`, `message`, `fieldErrors`, `traceId`, `retryAfterMs`, `isRetryable`).
   - Tự động retry tối đa 2 lần (Exponential Backoff + Jitter) chỉ cho `GET/HEAD/OPTIONS` khi gặp lỗi mạng hoặc `502/503/504` (bỏ qua `429`).
5. **Khuôn mẫu 3 file chuẩn cho mỗi Module & Khóa ESLint**:
   - Mỗi `src/modules/<domain>/services/` gồm đúng 3 file: `keys.ts`, `schema.ts`, `api.ts`.
   - Khóa cứng 3 quy tắc trong `eslint.config.mjs` để 30 devs không thể gọi `fetch()` thô, không import trực tiếp `useQuery` gốc, và không gọi thẳng `httpClient` trong file `.tsx`.

---

## 3. User Stories

### Từ góc nhìn Người dùng cuối (Buyer & Social User — ~500k MAU)
- **US-01 (Seamless Session)**: Là người dùng đang lướt Feed hoặc mua hàng quá 15 phút, tôi muốn phiên đăng nhập được gia hạn ngầm tự động mà không bị văng ra trang Login hay mất dữ liệu đang nhập.
- **US-02 (Fast Initial Load & Smooth Interaction)**: Là người dùng truy cập trang Feed hoặc Marketplace, tôi muốn thấy nội dung ngay lập tức từ lần tải đầu tiên (SSR) và cuộn trang / bấm tương tác mượt mà không bị tải trùng dữ liệu.
- **US-03 (Resilient Experience)**: Là người dùng trên mạng di động chập chờn hoặc khi Backend có thay đổi nhỏ ở trường phụ, tôi muốn ứng dụng tự động thử lại các lệnh đọc dữ liệu và không bị sập trắng trang.
- **US-04 (Clear Error & Rate-Limit Feedback)**: Là người dùng khi thao tác quá nhanh (`429`) hoặc thực hiện giao dịch nhạy cảm (`Step-Up Auth`), tôi muốn nhận được thông báo rõ ràng hoặc hộp thoại xác thực bước 2 thay vì lỗi hệ thống mơ hồ.

### Từ góc nhìn Lập trình viên (30 Frontend Devs)
- **US-05 (Unified API Call)**: Là lập trình viên, tôi chỉ cần khai báo API một lần trong `<module>/services/api.ts` bằng `httpClient` và gọi được ở cả Server Component (`page.tsx`) lẫn Client Hook (`useAppQuery`).
- **US-06 (End-to-End Type Safety & Easy Backend Swap)**: Là lập trình viên, khi truyền `schema` vào `httpClient`, tôi muốn TypeScript tự suy diễn kiểu dữ liệu đầu ra và mọi thay đổi tên trường từ Backend được cô lập hoàn toàn trong `services/schema.ts`.
- **US-07 (Automated Guardrails)**: Là lập trình viên mới onboard, tôi muốn ESLint cảnh báo ngay trên IDE nếu tôi vô tình gọi `fetch()` trực tiếp hoặc dùng sai tầng kiến trúc.

---

## 4. Implementation Decisions

### 4.1. Module Dependency Map

```mermaid
flowchart TD
    UI["UI Layer: app/[locale]/**/page.tsx & modules/*/components/*.tsx"]
    ModHooks["Module Hooks: src/modules/*/hooks/use*.ts"]
    AppHooks["Shared Hooks: src/hooks/{useAppQuery,useAppMutation,useAppInfinite}.ts"]
    Provider["Provider: src/providers/QueryProvider.tsx"]
    ModServices["Module Services: src/modules/*/services/{keys,schema,api}.ts"]
    CoreNet["Core Networking: src/networking/{http-client,env-adapter,refresh-mutex,error,constants,types}.ts"]

    UI --> ModHooks
    UI -->|RSC chỉ gọi đọc dữ liệu| ModServices
    ModHooks --> AppHooks
    ModHooks --> ModServices
    AppHooks --> Provider
    AppHooks --> CoreNet
    ModServices --> CoreNet
```

**Quy tắc phụ thuộc một chiều (Strict Unidirectional Dependency)**:
- `src/networking/` **KHÔNG** phụ thuộc vào bất kỳ `src/modules/*` hay React hooks nào.
- `src/modules/<domain>/services/` chỉ phụ thuộc vào `src/networking/` và `zod` (thuần TypeScript 100%, chạy được cả trên Server lẫn Client).
- `src/modules/<domain>/hooks/` phụ thuộc vào `src/hooks/` và `src/modules/<domain>/services/`.
- File giao diện `.tsx` trong `components/` chỉ gọi qua `hooks/` của module; file `page.tsx` (RSC) gọi trực tiếp `services/api.ts`.

### 4.2. Shared Types & Core Interfaces (`src/networking/types.ts` & `src/networking/error.ts`)

```typescript
import type { z } from "zod";
import type { API_CODE } from "./constants";

export type TApiCode = (typeof API_CODE)[keyof typeof API_CODE];

export interface IApiErrorPayload {
  code?: string;
  message?: string;
  fieldErrors?: Record<string, string[]>;
  traceId?: string;
}

export interface IRequestOptions<TSchema extends z.ZodTypeAny = z.ZodTypeAny>
  extends Omit<RequestInit, "body" | "method"> {
  params?: Record<string, string | number | boolean | undefined | null | Array<string | number>>;
  body?: unknown;
  schema?: TSchema;
  strictSchema?: boolean;
  timeoutMs?: number;
  retries?: number;
  skipAuthRefresh?: boolean;
  next?: NextFetchRequestConfig;
}

export interface IPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  nextCursor?: string | null;
}

export interface IPaginatedResponse<TItem> {
  items: TItem[];
  meta: IPaginationMeta;
}
```

### 4.3. API Contract & Next.js Rewrite Configuration
- **Next.js Rewrite (`next.config.ts`)**:
  - Ánh xạ `/api/v1/:path*` sang `${process.env.NEXT_PUBLIC_API_URL}/:path*` (khi `NEXT_PUBLIC_API_URL` được cấu hình) để đảm bảo mọi request từ Browser luôn cùng tên miền với ứng dụng Next.js.
- **Path Aliases (`tsconfig.json`)**:
  - Bổ sung đầy đủ alias cho cả 6 modules: `@auth/*`, `@feed/*`, `@insights/*`, `@marketplace/*`, `@profile/*`, `@settings/*`.

### 4.4. Migration & Rollout Plan
1. Cài đặt `zod` và `@tanstack/react-query` vào `package.json`.
2. Cập nhật `tsconfig.json` (thêm `@feed/*`, `@insights/*`) và `next.config.ts` (thêm rewrite `/api/v1/:path*`).
3. Triển khai 7 files tại `src/networking/`.
4. Triển khai `src/providers/QueryProvider.tsx` và 3 hooks tại `src/hooks/`.
5. Triển khai mẫu chuẩn (Reference Implementation) gồm `keys.ts`, `schema.ts`, `api.ts` cho module `@auth` (và `@feed`) để 30 devs làm khuôn mẫu.
6. Kích hoạt 3 quy tắc ESLint Governance trong `eslint.config.mjs`.

### 4.5. Decisions Reference
- [ADR 0003: Kiến Trúc Isomorphic HTTP Client & Data Fetching](../../docs/adr/0003-http-client-architecture.md)
- [01-decision-core-transport.md](./tasks/01-decision-core-transport.md)
- [02-decision-auth-cookie-topology.md](./tasks/02-decision-auth-cookie-topology.md)
- [03-decision-validation-and-acl.md](./tasks/03-decision-validation-and-acl.md)
- [04-decision-rsc-hydration-cache.md](./tasks/04-decision-rsc-hydration-cache.md)
- [05-decision-error-governance-observability.md](./tasks/05-decision-error-governance-observability.md)
- [06-decision-file-architecture.md](./tasks/06-decision-file-architecture.md)

---

## 5. Testing Decisions

Tuân thủ nghiêm ngặt `.agents/rules/testing.md` (mirror cấu trúc `src/` trong thư mục `tests/`):

| Seam | File Test | Nội dung kiểm thử bắt buộc |
| :--- | :--- | :--- |
| **Seam 1: Error & Constants** | `tests/networking/error.test.ts` | Kiểm tra `normalizeError()` chuyển đổi đúng HTTP 4xx/5xx, lỗi mất mạng, timeout, `429 Retry-After` và ZodError về `AppApiError`. |
| **Seam 2: Isomorphic Transport & Retry** | `tests/networking/http-client.test.ts` | Kiểm tra ghép URL/query params, tự động đính kèm `credentials: "include"` ở Browser, forward `Cookie` ở Server, Smart Retry cho `GET` (không retry `POST` và `429`), và chế độ Zod Validation (`Strict` ở Dev/Test vs `Soft-Warn` ở Prod). |
| **Seam 3: Single-Flight 401 Mutex** | `tests/networking/refresh-mutex.test.ts` | Giả lập 5 requests gặp `401` đồng thời → xác nhận endpoint `/auth/refresh` chỉ được gọi **đúng 1 lần**, cả 5 requests đều được replay thành công; khi refresh thất bại thì gọi điều hướng về `/login`. |
| **Seam 4: Shared Query Hooks** | `tests/hooks/useAppQuery.test.tsx`<br/>`tests/hooks/useAppMutation.test.tsx` | Kiểm tra `useAppQuery`, `useAppMutation` (tự động xử lý lỗi `AppApiError`, cờ `suppressErrorToast`, kích hoạt `Step-Up Auth` callback) và `useAppInfinite`. |
| **Seam 5: Domain Service & Schema ACL** | `tests/modules/auth/services/schema.test.ts` | Kiểm tra Zod schema transform dữ liệu thô của Backend sang Domain Model của Frontend và Query Key Factory. |
