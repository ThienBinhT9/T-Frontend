# Decision 02: Navigation Governance & Cơ Chế Kiểm Soát Link/Redirect

- **Trạng thái:** ✅ Resolved (2026-10-13)
- **Chủ đề:** Làm thế nào để đảm bảo 30 dev không dùng bừa bãi `next/link`, `useRouter`, `redirect` từ Next.js và bắt buộc 100% code phải đi qua hệ thống type-safe?

---

## 1. Bối Cảnh & Vấn Đề
- Tránh việc 30 dev tùy tiện gõ `import Link from "next/link"` và truyền chuỗi string trần vào ứng dụng.
- Đảm bảo tính nhất quán của i18n locale prefix (`next-intl`) và ép buộc 100% điều hướng phải sử dụng Branded Type `TAppHref`.

---

## 2. Quyết Định Được Thông Qua: Option B (Wrapper Tập Trung + ESLint Chặn Cứng)

1. **Single Entry Point (`src/utils/navigation.ts`):** 
   - Export bộ API chuẩn: `<AppLink>`, `<ExternalLink>`, `useAppRouter()`, `redirect()`, `permanentRedirect()`, `getPathname()`.
   - Tất cả các API điều hướng nội bộ đều bắt buộc nhận kiểu `TAppHref`.
2. **ESLint Rule `no-restricted-imports`:**
   - Cấm toàn bộ repo (ngoại trừ chính file wrapper `src/utils/navigation.ts`) import từ:
     - `next/link`
     - `next/navigation`
     - `next-intl/navigation`
   - IDE sẽ tự động hiển thị cảnh báo đỏ và hướng dẫn dev chuyển sang import từ `@/utils/navigation`.
3. **Escape Hatch:**
   - Cung cấp hàm `unsafeHref(rawString: string): TAppHref` dành riêng cho trường hợp bất khả kháng (URL động không cố định từ API bên thứ 3) với yêu cầu phải có comment giải trình.
