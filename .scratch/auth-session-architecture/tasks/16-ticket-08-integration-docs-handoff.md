# Ticket 08: Integration Test, Đồng Bộ Tài Liệu & Verification Checklist

- **Trạng thái**: ⏳ Pending
- **Blocked by**: Ticket 05, Ticket 06, Ticket 07
- **Blocks**: None (ticket khóa sổ)
- **Effort**: Small-Medium

## 1. Mục tiêu
Kiểm chứng toàn bộ luồng Auth Session đầu-cuối (Integration Tests) và bàn giao checklist nghiệm thu.

## 2. Việc cần làm
1. **`tests/integration/auth-session.test.ts`**:
   - Kiểm chứng luồng đầu-cuối:
     1. Login qua `loginAction` → lưu 2 cookie `access_token` (2h55m) và `refresh_token` (30d).
     2. Server Component gọi API qua `httpClient` → tự đính `Authorization: Bearer <accessToken>`.
     3. Hết 2h55m (`access_token` mất, còn `refresh_token`) → `proxy.ts` tự động gọi `refreshSession()` cho cả Page và `/api/v1/*`, cấp lại cookie mới.
     4. Phiên bị thu hồi (`401 SESSION_REVOKED`) → adapter điều hướng về `/login?sessionExpired=1` → `proxy.ts` xóa sạch 2 cookie, không lặp redirect.
2. **Đồng bộ Tài liệu**:
   - Cập nhật `.agents/rules/security.md` và `docs/adr/0003-http-client-architecture.md` để trỏ sang [ADR 0004](../../../docs/adr/0004-auth-session-architecture.md).
3. **Quality Gate & Verification Checklist**:
   - Chạy `tsc --noEmit`, `npm run lint`, `vitest run`.
   - Tạo `.scratch/auth-session-architecture/verification-checklist.md` (gồm cả checklist cho BE Dual-Mode Guard + Grace Period 30s).

## 3. Tiêu chí nghiệm thu
- [ ] `tsc --noEmit` = 0 lỗi, `npm run lint` = 0 lỗi, toàn bộ test suite (`vitest run`) pass 100%.
- [ ] Tài liệu và `verification-checklist.md` đầy đủ, đồng nhất với kiến trúc Dual-Mode.
