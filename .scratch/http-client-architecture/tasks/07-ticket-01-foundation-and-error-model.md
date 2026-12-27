# Ticket 01: Foundation Setup, Core Types & Unified Error Model (`AppApiError`)

- **Ticket ID**: `07-ticket-01-foundation-and-error-model`
- **Blocked by**: None
- **Blocks**: `08-ticket-02`, `09-ticket-03`, `10-ticket-04`, `11-ticket-05`
- **Effort**: Small-Medium (1 Context Window)

---

## 1. Mục tiêu (Objective)
Thiết lập nền tảng dependencies (`zod`, `@tanstack/react-query`), đồng bộ cấu hình đường dẫn (`tsconfig.json`, `next.config.ts` rewrites), và xây dựng tầng Core Types + Unified Error Model (`AppApiError`) cùng tiện ích `createQueryKeys` tại `src/networking/`.

## 2. Các Layer Cắt Dọc (Vertical Slice Layers)
1. **Config & Dependencies Layer**:
   - Cài đặt `zod` và `@tanstack/react-query` vào `package.json`.
   - Cập nhật `tsconfig.json`: bổ sung path aliases `@feed/*` (`./src/modules/feed/*`) và `@insights/*` (`./src/modules/insights/*`).
   - Cập nhật `next.config.ts`: cấu hình `rewrites()` ánh xạ `/api/v1/:path*` sang `${NEXT_PUBLIC_API_URL}/:path*` khi biến môi trường có mặt.
2. **Core Networking Types & Constants Layer**:
   - Tạo `src/networking/constants.ts`: định nghĩa `API_CODE`, `DEFAULT_TIMEOUT_MS` (`15_000`), `DEFAULT_RETRY_COUNT` (`2`), `RETRYABLE_STATUS_CODES` (`[408, 500, 502, 503, 504]`), `IDEMPOTENT_METHODS` (`["GET", "HEAD", "OPTIONS"]`).
   - Tạo `src/networking/types.ts`: định nghĩa `TApiCode`, `IApiErrorPayload`, `IRequestOptions<TSchema>`, `IPaginationMeta`, `IPaginatedResponse<TItem>`, và helper `createQueryKeys`.
3. **Unified Error Model Layer**:
   - Tạo `src/networking/error.ts`: định nghĩa class `AppApiError`, các type-guards (`isAppApiError`, `isRateLimitError`, `isStepUpRequiredError`, `isUnauthorizedError`), và hàm `normalizeError()` (chuẩn hóa lỗi HTTP, Timeout/Abort, Network error, `Retry-After` header của `429`, và `ZodError`).
4. **Test Layer (Bắt buộc)**:
   - Tạo `tests/networking/error.test.ts`: kiểm thử toàn diện `AppApiError`, `normalizeError()` với mọi kịch bản lỗi (400 fieldErrors, 401, 429 kèm `Retry-After` giây/ngày tháng, 500, network failure, ZodError) và `createQueryKeys`.

## 3. Tiêu chí nghiệm thu (Acceptance Criteria)
- [ ] `package.json` có `zod` và `@tanstack/react-query`.
- [ ] `npx tsc --noEmit` đạt 0 lỗi với đầy đủ 6 domain aliases.
- [ ] Mọi file trong `src/networking/` đều ≤ 150 dòng theo `.agents/rules/clean-code.md`.
- [ ] `npx vitest run tests/networking/error.test.ts` pass 100%.
