# Verification Checklist: Chuẩn Hóa Module `@auth`, Zod Schemas, Server Actions & `mutationOptions`

- **Effort Slug:** `auth-actions-and-hooks`
- **Workflow:** `feature-medium-flow.md` (Phase 7 — Verification & Handover)
- **ADRs:** [`ADR 0004`](../../docs/adr/0004-auth-session-architecture.md), [`ADR 0005`](../../docs/adr/0005-react-query-architecture.md), [`ADR 0008`](../../docs/adr/0008-identity-tiers-and-session-lifecycle.md)

---

## ✅ Phần A — Đã Test Tự Động (Agent đã verify 100%)

- [x] `tsc --noEmit` — **0 errors**
- [x] `eslint` — **0 errors** (tuân thủ 100% ranh giới module, Zustand atomic selector, naming & file-size limits)
- [x] `vitest run` — **47/47 test files PASS (`205/205` tests PASS, 0 regressions)**
- [x] **Task 01 (`runServerAction` / `unwrapServerAction` & `useAppMutation`):**
  - `tests/networking/response.test.ts` (`9/9` PASS): `runServerAction` trả plain object (`!(res instanceof Error)`) giữ đủ `status`, `code`, `message`, `fieldErrors`; `unwrapServerAction` ném lại đúng `AppApiError`.
  - `tests/hooks/use-app-query.test.tsx` (`3/3` PASS): `useAppMutation` tương thích trực tiếp với `mutationOptions()`.
- [x] **Task 02 (`constants/validation.ts`, `utils/index.ts`, `locales/` & Zod v4 `services/schema.ts`):**
  - `tests/modules/auth/utils/index.test.ts` (`6/6` PASS): `getUserType` & `resolveSafeCallbackUrl` chặn Open Redirect (`https://`, `//`, `/\`, `javascript:`, `/login`, `/register`).
  - `tests/modules/auth/services/schema.test.ts` (`5/5` PASS): `loginSchema` & `registerSchema` (email, password min, username regex/length, chặn `RESERVED_USERNAMES`).
- [x] **Task 03 (`services/actions.ts`, `services/mutations.ts` & `hooks/use*.ts`):**
  - `tests/modules/auth/services/actions.test.ts` (`5/5` PASS): validate Zod ngay đầu Server Action, đóng `HttpOnly` JWT cookies, **cắt bỏ 100% raw token** khỏi dữ liệu trả về, `logoutAction` luôn xóa JWT cookies giữ nguyên `guest_id` kể cả khi Backend trả lỗi `500`.
  - `tests/modules/auth/hooks/useAuthSession.test.tsx` (`6/6` PASS): tách chuẩn `1 hook = 1 file use*.ts` (`useCurrentUser.ts`, `useRequireAuth.ts`, `useAuthSession.ts`, `useAuthDialog.ts`), quản lý `pendingAuthAction` trong `useSystemStore`, kiểm tra cả Page Mode (`?callbackUrl`) lẫn Dialog Mode (`A -> A`, `A -> B`, `pendingAuthAction`) và Logout thông minh theo route (`public` vs `private`).
  - `tests/integration/identity-and-session-lifecycle.test.tsx` (`3/3` PASS).
- [x] **Code Review Standards:**
  - **0 lần gọi `normalizeSuccess`** bên ngoài `src/networking/`.
  - Toàn bộ file trong `src/modules/auth/` ≤ 150 dòng, cấu trúc thư mục chuẩn mực sẵn sàng nhân bản sang 5 module còn lại.

---

## 🧪 Phần B — Cần Test Thủ Công (Khi ráp UI `<LoginPage />`, `<RegisterPage />`, `<AuthDialog />`, `<LogoutButton />`)

### 1. Luồng Đăng nhập / Đăng ký trên Trang riêng (`/login`, `/register`)
- [ ] Nhập sai định dạng email hoặc mật khẩu `< 6` ký tự $\rightarrow$ hiển thị lỗi Zod song ngữ VI / EN.
- [ ] Nhập sai mật khẩu trên bản build Production (`yarn build && yarn start`) $\rightarrow$ Toast vẫn hiển thị đúng câu thông báo lỗi của Backend (không bị biến thành câu mặc định của Next.js).
- [ ] Mở `/login?callbackUrl=%2Ffollowing`, đăng nhập thành công $\rightarrow$ tự chuyển sang `/following` và hiển thị Avatar ngay lập tức.
- [ ] Mở `/login?callbackUrl=https://evil.com`, đăng nhập thành công $\rightarrow$ tự chặn và đưa an toàn về `/`.

### 2. Luồng `<AuthDialog />` & Đăng xuất (`Logout`)
- [ ] Đứng ở trang chủ `/` bấm nút cần đăng nhập $\rightarrow$ mở `<AuthDialog />`, đăng nhập xong tự đóng Modal đứng nguyên tại trang và chạy tiếp thao tác vừa bấm.
- [ ] Đứng ở `/` (`public`) bấm Đăng xuất $\rightarrow$ ở lại trang `/` dưới dạng khách vãng lai (`Anonymous`), `guest_id` vẫn giữ nguyên.
- [ ] Đứng ở `/following` (`private`) bấm Đăng xuất $\rightarrow$ tự động đưa về `/login`.
