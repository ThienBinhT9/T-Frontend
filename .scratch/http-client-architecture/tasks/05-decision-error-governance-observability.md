# Decision 05: Chuẩn Hóa Error Model (`AppApiError`), Smart Retry, Step-Up Auth & ESLint Governance Cho 30 Devs

- **Trạng thái**: ✅ Resolved
- **Ngày chốt**: 2026-10-14

## 1. Bối cảnh & Vấn đề
Khi 30 lập trình viên cùng phát triển trên 6+ domain modules phục vụ ~500k MAU, việc thiếu chuẩn mực xử lý lỗi thống nhất và thiếu công cụ kiểm soát tự động sẽ dẫn đến:
- Mỗi màn hình tự bắt lỗi (`catch`) một kiểu, bỏ sót lỗi mạng, lỗi giới hạn tốc độ (`429 Rate Limit`), hoặc xử lý lặp lại thông báo lỗi (Toast).
- Các thao tác nhạy cảm yêu cầu xác thực bước 2 (`Step-Up Auth` theo `docs/CONTEXT.md`) phải viết lại logic ở từng tính năng.
- Lập trình viên mới vô tình gọi `fetch()` trực tiếp trong UI Component hoặc dùng trực tiếp `useQuery` gốc thay vì hệ thống wrapper chuẩn của dự án.

## 2. Các phương án đã cân nhắc
- **Option A (Selected)**: Chuẩn hóa class `AppApiError` duy nhất + Smart Retry (chỉ cho Idempotent `GET/HEAD/OPTIONS`, không retry `429`) + Auto-Toast / Step-Up Auth hook trong `useAppMutation` + Khóa cứng 3 luật ESLint trong `eslint.config.mjs`.
- **Option B**: Chỉ cung cấp `AppApiError`, để dev tự xử lý Toast và không ép buộc bằng ESLint.

## 3. Quyết định đã chọn
Chọn **Option A**:
1. **Unified Error Model (`AppApiError`)**:
   - Mọi lỗi phát sinh trong `httpClient` (Network offline, Timeout, HTTP `4xx/5xx`, Backend Error Envelope, hay Zod Validation Error) đều được chuẩn hóa về một class duy nhất `AppApiError` chứa đầy đủ: `status`, `code` (`TApiCode`), `message`, `fieldErrors` (tương thích trực tiếp với Form), `traceId` (`X-Request-ID`), `retryAfterMs` (khi gặp `429`), và `isRetryable`.
2. **Smart Retry, Rate-Limit (`429`) & Step-Up Auth**:
   - **Smart Retry**: Tự động retry tối đa 2 lần với Exponential Backoff + Full Jitter **chỉ cho các phương thức đọc dữ liệu an toàn (`GET`, `HEAD`, `OPTIONS`)** khi gặp lỗi mạng hoặc `502/503/504`. Tuyệt đối không tự động retry `POST/PUT/PATCH/DELETE` (tránh lặp giao dịch) và không tự retry `429`.
   - **Auto-Toast & Step-Up Auth tại `useAppMutation`**: Tự động hiển thị thông báo lỗi (có thể tắt qua `meta: { suppressErrorToast: true }` khi form tự hiển thị `fieldErrors`), tự động cảnh báo thời gian chờ khi gặp `429`, và kích hoạt luồng `Step-Up Auth` khi gặp mã `API_CODE.STEP_UP_REQUIRED`.
3. **Observability (`traceId` & Redacted Telemetry)**:
   - Mỗi request tự đính kèm header `X-Request-ID` và `Accept-Language`. Mọi log lỗi đều che (redact) tuyệt đối các trường nhạy cảm (`password`, `token`, `cookie`, `otp`).
4. **ESLint Architecture Governance (`eslint.config.mjs`)**:
   - Cấm gọi `fetch()` trực tiếp bên ngoài `src/networking/**`.
   - Cấm import `useQuery`, `useMutation`, `useInfiniteQuery` từ `@tanstack/react-query` bên ngoài `src/hooks/**` và `src/providers/**`.
   - Cấm các file giao diện (`.tsx`) import trực tiếp `httpClient` từ `@/networking` (bắt buộc đi qua Domain Hooks hoặc Domain Services).
