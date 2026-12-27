# Ticket 02: Isomorphic `httpClient`, Environment Adapter & Single-Flight `401` Refresh Mutex

- **Ticket ID**: `08-ticket-02-isomorphic-http-client-and-refresh`
- **Blocked by**: `07-ticket-01-foundation-and-error-model`
- **Blocks**: `09-ticket-03`, `10-ticket-04`, `11-ticket-05`
- **Effort**: Medium (1 Context Window)

---

## 1. Mục tiêu (Objective)
Xây dựng lõi thực thi **Isomorphic `httpClient`** chạy trên cả Server và Browser, tự động đồng bộ Cookie/Locale theo môi trường (`env-adapter.ts`), tự động gom các request gặp lỗi `401` bằng khóa **Single-Flight Refresh Mutex (`refresh-mutex.ts`)**, hỗ trợ Smart Retry (Exponential Backoff + Jitter cho GET) và kiểm tra hợp đồng dữ liệu bằng Zod theo môi trường (`Strict` ở Dev/Test, `Soft-Warn` ở Production).

## 2. Các Layer Cắt Dọc (Vertical Slice Layers)
1. **Environment Adapter Layer (`src/networking/env-adapter.ts`)**:
   - Phát hiện môi trường thực thi (`typeof window === "undefined"`).
   - **Browser**: Ghép đường dẫn qua prefix `/api/v1`, đặt `credentials: "include"`, lấy ngôn ngữ từ `<html lang>` hoặc pathname, sinh `X-Request-ID`.
   - **Server**: Gọi thẳng `NEXT_PUBLIC_API_URL`, dynamic import `next/headers` để forward `Cookie` và `Accept-Language` của request hiện hành (hoàn toàn stateless giữa các users).
2. **Single-Flight Refresh Mutex Layer (`src/networking/refresh-mutex.ts`)**:
   - Quản lý `refreshPromise` ở Client để khi có N requests đồng thời gặp `401`, chỉ gọi `POST /api/v1/auth/refresh` **đúng 1 lần duy nhất**.
   - Nếu refresh thành công (`200 OK`): giải phóng hàng đợi để `httpClient` tự động gọi lại (replay) cả N requests.
   - Nếu refresh thất bại: dọn trạng thái và chuyển hướng an toàn về `/${locale}/login?callbackUrl=...`.
3. **Core HTTP Client Layer (`src/networking/http-client.ts` & `src/networking/index.ts`)**:
   - Cung cấp `httpClient.get`, `httpClient.post`, `httpClient.put`, `httpClient.patch`, `httpClient.delete`, `httpClient.request`.
   - Hỗ trợ serialize `params` (bỏ qua `undefined`/`null`), `AbortSignal.timeout`, Smart Retry (chỉ retry `GET/HEAD/OPTIONS` khi lỗi mạng hoặc `502/503/504`, tuyệt đối không retry `429`), và Zod Schema validation kèm Redacted Telemetry logger.
4. **Test Layer (Bắt buộc)**:
   - Tạo `tests/networking/http-client.test.ts`: kiểm tra ghép URL/params, header `X-Request-ID`, Smart Retry (GET retry 2 lần, POST không retry, 429 không retry), và Zod validation (`Strict` vs `Soft-Warn`).
   - Tạo `tests/networking/refresh-mutex.test.ts`: giả lập 5 requests song song gặp `401` → chứng minh `/auth/refresh` chỉ được gọi đúng 1 lần và cả 5 requests đều trả về dữ liệu thành công sau khi replay.

## 3. Tiêu chí nghiệm thu (Acceptance Criteria)
- [ ] Mỗi file trong `src/networking/` (`env-adapter.ts`, `refresh-mutex.ts`, `http-client.ts`, `index.ts`) đều ≤ 150 dòng.
- [ ] `npx tsc --noEmit` đạt 0 lỗi.
- [ ] `npx vitest run tests/networking/` pass 100% tất cả các kịch bản đơn lẻ và đồng thời (concurrency).
