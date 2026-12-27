# Ticket 02: Chuẩn Hóa Cấu Trúc `@auth` (`constants`, `utils`, `locales`) & Zod Validation (`services/schema.ts`)

- **Blocked by:** None
- **Parallel with:** Ticket 01
- **Blocks:** Ticket 03
- **Spec:** [`../spec.md`](../spec.md)
- **User Stories:** US-01, US-02, US-04

---

## Vertical Slice Scope

1. **Dọn dẹp `constants/` & `utils/` trong `src/modules/auth/`:**
   - Đổi `src/modules/auth/constants/auth.ts` thành `src/modules/auth/constants/validation.ts`, xóa `src/modules/auth/constants/storage.ts` cũ, cập nhật `src/modules/auth/constants/index.ts`.
   - Chuyển `src/modules/auth/utils.ts` vào `src/modules/auth/utils/index.ts`, bổ sung hàm `resolveSafeCallbackUrl(callbackUrl?: string | null): string` (chống Open Redirect: chặn `http://`, `https://`, `//evil.com`, `javascript:`, và không trỏ ngược về `/login`, `/register`; mặc định trả về `"/"`).
2. **Song ngữ & Zod Validation (`locales/` & `src/modules/auth/services/schema.ts`):**
   - Bổ sung khóa validation song ngữ vào `src/modules/auth/locales/auth.vi.json` & `auth.en.json`.
   - Tạo `src/modules/auth/services/schema.ts` (Zod v4):
     - `loginSchema` (`email`, `password` tối thiểu `AUTH_LIMITS.MIN_PASSWORD_LENGTH`) + `LoginInput`.
     - `registerSchema` (`email`, `username` khớp regex chữ thường/số/gạch dưới, tối đa `PROFILE_LIMITS.MAX_USERNAME_LENGTH` và không nằm trong `RESERVED_USERNAMES`; `fullName` tối đa `PROFILE_LIMITS.MAX_FULLNAME_LENGTH`; `password` tối thiểu `AUTH_LIMITS.MIN_PASSWORD_LENGTH`) + `RegisterInput`.
3. **Acceptance Tests:**
   - Chuyển & mở rộng `tests/modules/auth/utils/index.test.ts`: kiểm tra `getUserType` và mọi edge case bảo mật của `resolveSafeCallbackUrl`.
   - Tạo `tests/modules/auth/services/schema.test.ts`: kiểm tra dữ liệu hợp lệ/không hợp lệ, chặn `RESERVED_USERNAMES` (`admin`, `login`, `me`...), giới hạn độ dài cho cả `loginSchema` và `registerSchema`.

---

## Definition of Done
- [x] `npx vitest run tests/modules/auth/utils/ tests/modules/auth/services/schema.test.ts` — 100% PASS
- [x] `npx tsc --noEmit` — 0 errors
- [x] `npm run lint` — 0 errors
