# Decision 08: Định Dạng URL Cho Username/Profile Cá Nhân

- **Trạng thái:** ✅ Resolved (2026-10-13)
- **Chủ đề:** Định dạng URL Profile người dùng (`/@username` vs `/u/[username]`).

---

## 1. Bối Cảnh & Vấn Đề
- Tránh xung đột giữa dynamic username route và các static routes hệ thống (`/marketplace`, `/login`, `/settings`...).
- Vượt qua giới hạn của Next.js App Router (không cho phép đặt tên thư mục có tiền tố `@` do xung đột với Parallel Routes).

---

## 2. Quyết Định Được Thông Qua: Option B (Public `/@username` + Proxy Rewrite sang `/u/[username]`)

1. **Public URL (Browser URL):**
   - URL công khai hiển thị trên thanh địa chỉ và chia sẻ mạng xã hội có dạng: `https://trendify.com/@username` (hoặc `/[locale]/@username`).
2. **Proxy Rewrite (`src/proxy.ts`):**
   - Edge Proxy nhận diện URL bắt đầu bằng `/@` -> âm thầm rewrite (`NextResponse.rewrite`) sang đường dẫn nội bộ: `/[locale]/u/[username]`.
3. **Filesystem Structure:**
   - File trang profile được đặt chuẩn mực tại:
     `src/app/[locale]/(main)/u/[username]/page.tsx`.
   - Thin Page đón nhận `params.username` và render `<ProfilePage username={username} />` từ `src/modules/profile`.
4. **Registry Declaration:**
   - Khai báo trong `src/modules/profile/routes.ts`:
     `user: defineRoute({ path: "/@username", access: "public" })`.
