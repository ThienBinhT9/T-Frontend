# Verification Checklist: Identity (`guest_id` + JWT), Session Expiration & Client State Lifecycle

- **Effort Slug:** `auth-identity-and-session`
- **Workflow:** `epic-flow.md` (Phase 7 — Verification & Handover)
- **ADR:** [`docs/adr/0008-identity-tiers-and-session-lifecycle.md`](../../docs/adr/0008-identity-tiers-and-session-lifecycle.md)

---

## ✅ Phần A — Đã Test Tự Động (Agent đã verify 100%)

- [x] `tsc --noEmit` — **0 errors**
- [x] `eslint` — **0 errors** (tuân thủ đầy đủ Zustand atomic selector, modular boundary, typography & token rules)
- [x] `vitest run` — **46/46 test files PASS (`189/189` tests PASS, 0 regressions)**
- [x] **Task 01 (`guest_id` & `serverAdapter`):**
  - `tests/proxy/guest-id.test.ts` (`4/4` PASS): tự sinh `guest_id` UUID (0ms), bỏ qua prefetch, giữ nguyên `guest_id` khi `?sessionExpired=true` xóa JWT.
  - `tests/networking/adapters/server.test.ts` (`4/4` PASS): ưu tiên `Authorization: Bearer <accessToken>`; chỉ gửi `x-guest-id` khi không có `accessToken`.
- [x] **Task 02 (`useSystemStore` & Route-Aware `browserAdapter`):**
  - `tests/store/system.test.ts` (`4/4` PASS): `isAuthDialogOpen` idempotent + `resetAllSessionStores()`.
  - `tests/networking/adapters/browser.test.ts` (`7/7` PASS): `private` / unknown (fail-closed) xóa state & redirect 1 lần khi bão `401`; `public` giữ nguyên state (Deferred Clear) & mở dialog; `guest` không lặp redirect.
- [x] **Task 03 (`getUserType`, `authQueries.me`, `clearSessionCookiesAction` & `MainLayout`):**
  - `tests/modules/auth/utils.test.ts` (`3/3` PASS), `tests/modules/auth/services/queries.test.ts` (`4/4` PASS), `tests/modules/auth/services/actions.test.ts` (`1/1` PASS), `tests/app/main-layout.test.tsx` (`3/3` PASS).
- [x] **Task 04 (`useCurrentUser`, `useRequireAuth`, `useAuthDialog` & E2E Integration):**
  - `tests/modules/auth/hooks/useAuthSession.test.tsx` (`5/5` PASS) & `tests/integration/identity-and-session-lifecycle.test.tsx` (`3/3` PASS covering US-01 $\rightarrow$ US-05).
- [x] **Code Review Standards:**
  - 0 lần gọi `normalizeSuccess` bên ngoài `src/networking/`.
  - Toàn bộ file `.ts` ≤ 150 dòng, `.tsx` ≤ 200 dòng.
  - `src/modules/auth/index.ts` giữ nguyên server-safe (không kéo `"use client"` hooks vào Server bundle).

---

## 🧪 Phần B — Cần Test Thủ Công (Khi ghép UI `<AuthDialog />` & `<LoginForm />` ở feature kế tiếp)

### 1. Cookie & Định Danh (`guest_id` vs `access_token`)
- [ ] Mở tab Ẩn danh mới truy cập `/` $\rightarrow$ kiểm tra DevTools Application > Cookies thấy có ngay `guest_id` (`HttpOnly`, `Max-Age` 365 ngày) và tab Network **không** có bất kỳ request `/api/v1/auth/me` nào bị `401`.
- [ ] Đăng nhập thành công $\rightarrow$ F5 lại trang `/` $\rightarrow$ Avatar/Tên hiển thị ngay từ frame đầu tiên (0 chớp nháy UI, 0 request `/api/v1/auth/me` lặp ở trình duyệt).

### 2. Hết Hạn Phiên Trên Trang `private` vs `public`
- [ ] Đứng ở `/following` (`private`), xóa/làm hỏng token khiến API trả `401` $\rightarrow$ tự chuyển hướng đúng 1 lần sang `/login?callbackUrl=%2Ffollowing&sessionExpired=true`, cookie JWT được dọn sạch nhưng `guest_id` vẫn giữ nguyên.
- [ ] Đứng ở `/` (`public`), đang gõ dở nội dung trong Zustand store và gặp `401` $\rightarrow$ bật `<AuthDialog />` chế độ `isSessionExpired = true`:
  - [ ] Đăng nhập lại đúng tài khoản cũ $\rightarrow$ giữ nguyên nội dung đang gõ dở.
  - [ ] Đăng nhập sang tài khoản khác $\rightarrow$ xóa sạch nội dung nháp & cache của tài khoản cũ.
  - [ ] Bấm nút Đóng (`X`) $\rightarrow$ xóa sạch state client, xóa Ghost JWT Cookie qua `clearSessionCookiesAction()`, chuyển về trạng thái khách vãng lai.

### 3. Điều Hướng Sidebar Cho `Anonymous User`
- [ ] Khi chưa đăng nhập, bấm mục Sidebar chính (*Following / Tạo bài / Tin nhắn*) bọc `useRequireAuth(() => router.push(href))` $\rightarrow$ mở `<AuthDialog />` ngay lập tức (0ms, không rời trang hiện tại); sau khi đăng nhập xong tự động chuyển sang trang vừa bấm; nếu bấm Đóng thì ở lại trang cũ và hủy callback chờ.
