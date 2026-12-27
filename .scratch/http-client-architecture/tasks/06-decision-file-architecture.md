# Decision 06: Kiến Trúc File & Thư Mục Chi Tiết (`src/networking/` & `src/modules/<domain>/services/`)

- **Trạng thái**: ✅ Resolved
- **Ngày chốt**: 2026-10-14

## 1. Bối cảnh & Vấn đề
Theo quy chuẩn trong `.agents/rules/clean-code.md`, mỗi file utility/helper không vượt quá 150 dòng và mỗi file service không vượt quá 250 dòng. Với 30 lập trình viên cùng làm việc trên 6+ domain modules và kiến trúc **1 Isomorphic `httpClient` hợp nhất**, cần quy định chính xác tên file, trách nhiệm từng file trong `src/networking/`, `src/providers/`, `src/hooks/` và khuôn mẫu chuẩn trong `src/modules/<domain>/services/` để tránh viết file quá dài hoặc mỗi module đặt tên một kiểu.

## 2. Các phương án đã cân nhắc
- **Option A (Selected)**: Cấu trúc Modular Tinh Gọn — 7 file đơn nhiệm (< 120 dòng/file) tại `src/networking/` + `QueryProvider.tsx` tại `src/providers/` + Bộ 3 file chuẩn (`keys.ts`, `schema.ts`, `api.ts`) tại `src/modules/<domain>/services/` (và đặt React Query hooks của module tại `src/modules/<domain>/hooks/`).
- **Option B**: Gom toàn bộ `src/networking/` vào 2 file lớn và tách 5 file nhỏ trong mỗi module `services/`.
- **Option C**: Đặt cả React Query hooks vào bên trong thư mục `services/`.

## 3. Quyết định đã chọn
Chọn **Option A**:
1. **Tầng Core Infrastructure (`src/networking/`) — Đúng 5 files chuẩn mực**:
   - `constants.ts`: Khai báo toàn bộ hằng số (`API_CODE`, `DEFAULT_TIMEOUT_MS`, `RETRYABLE_STATUS_CODES`, `IDEMPOTENT_METHODS`, `SENSITIVE_KEYS`, `NETWORK_HEADERS`).
   - `types.ts`: Tập trung toàn bộ `interface` và `type` của `src/networking/` về một nơi duy nhất (không khai báo rải rác ở các file khác).
   - `utils.ts`: Chứa `AppApiError`, các hàm kiểm tra lỗi (`isAppApiError`...), `normalizeError()`, `createQueryKeys()` và các hàm hỗ trợ nội bộ cho `http-client.ts`.
   - `http-client.ts`: Lõi thực thi `httpClient` và `createHttpClient` (đóng gói kín Single-Flight `401` Refresh, Smart Retry, và Zod Schema Validation).
   - `index.ts`: Chỉ export tối giản các API công khai cần thiết cho bên ngoài (`httpClient`, `createQueryKeys`, `API_CODE`, `AppApiError`, error type-guards, và public types `IRequestOptions`, `IPaginatedResponse`, `IPaginationMeta`, `TApiCode`).
2. **Tầng Providers & Shared Hooks (`src/providers/` & `src/hooks/`)**:
   - `src/providers/QueryProvider.tsx`: Khởi tạo `QueryClientProvider` an toàn cho SSR/Hydration của Next.js 16.
   - `src/hooks/useAppQuery.ts`, `useAppMutation.ts`, `useAppInfinite.ts`: Bộ 3 wrapper hooks chuẩn hóa kiểu lỗi `AppApiError`, Auto-Toast và Step-Up Auth.
3. **Tầng Domain Services (`src/modules/<domain>/services/`) — Bộ 3 file chuẩn cho 30 Devs**:
   - `keys.ts`: Khai báo Query Key Factory của module (ví dụ: `feedKeys`).
   - `schema.ts`: Khai báo Zod Schemas + `.transform()` đóng vai trò Anti-Corruption Layer.
   - `api.ts`: Khai báo các phương thức gọi `httpClient` (dùng được ở cả Server Component và Client Hook).
   - Các hooks giao diện của module đặt tại `src/modules/<domain>/hooks/` (tách biệt hoàn toàn code React Client khỏi tầng `services/` thuần TypeScript).
