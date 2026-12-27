# Decision 02: Cấu Hình `defaultOptions` & Chống Nhân Bản Retry Với `httpClient`

- **Trạng thái**: ✅ Resolved
- **Ngày chốt**: 2026-11-03
- **Người chốt**: User

## 1. Quyết định
Chọn **Phương án A**:
- **`queries.retry: false` & `mutations.retry: false`**: Giao toàn quyền retry (Exponential Backoff + Jitter + `isRetryable` + tôn trọng `Retry-After`) cho tầng `httpClient` (`src/networking/http.ts`).
- **`queries.staleTime: 60 * 1000` (1 phút)**: Tránh gọi API kép (Double Fetching) ngay sau khi SSR Hydrate và tái sử dụng cache mượt mà khi chuyển trang trong vòng 1 phút.
- **`queries.gcTime: 5 * 60 * 1000` (5 phút)**: Giữ dữ liệu trong RAM 5 phút sau khi unmount để hỗ trợ nút Back tức thì.
- **`queries.refetchOnWindowFocus: false`**: Tránh bắn API hàng loạt mỗi khi người dùng Alt+Tab quay lại trình duyệt; chỉ bật cục bộ cho các query đặc thù (như thông báo `@activity`).

## 2. Lý do
- Triệt tiêu hoàn toàn hiện tượng "Bão Retry cấp số nhân" (`(1 + 2) * (1 + 3) = 12 requests` cho 1 lỗi `500`).
- Giữ đúng 1 nguồn sự thật duy nhất (Single Source of Truth) về retry cho cả Server Component lẫn Client Component.
