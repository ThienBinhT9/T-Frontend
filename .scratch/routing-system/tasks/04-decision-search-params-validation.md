# Decision 04: Chuẩn Hóa & Đồng Bộ SearchParams (Server Component & Client)

- **Trạng thái:** ✅ Resolved (2026-10-13)
- **Chủ đề:** Làm thế nào để xử lý Query String (`searchParams`) an toàn, có type-safe, không throw lỗi 500 khi user nhập rác, và đồng bộ mượt mà giữa Server Component và Client?

---

## 1. Bối Cảnh & Vấn Đề
- Tránh lỗi 500 do người dùng/bot truyền searchParams sai định dạng (ví dụ: chuỗi thay vì số, ký tự đặc biệt).
- Đảm bảo tính nhất quán giữa việc sinh URL (`buildPath()`) và đọc URL trên Server Component / Client Hook.

---

## 2. Quyết Định Được Thông Qua: Option C (Zod Contract Trong Descriptor + Safe Fallback Parser)

1. **Khai báo tập trung:**
   - Schema được khai báo trực tiếp trong `defineRoute({ searchParams: z.object({...}) })`.
   - Schema này vừa tự động suy luận kiểu dữ liệu cho `buildPath({ searchParams })`, vừa dùng để parse dữ liệu.
2. **Server Safe Parser (`parseSearchParams`):**
   - Tự động chuẩn hóa dữ liệu mảng/chuỗi từ Next.js App Router (`Promise<Record<string, string | string[] | undefined>>`).
   - Sử dụng cơ chế Zod `.catch(defaultValue)`: Nếu param không hợp lệ, tự động fallback về giá trị an toàn, **tuyệt đối không crash trang hoặc throw lỗi 500**.
3. **Client State Sync:**
   - Cung cấp hook chuẩn `useRouteSearchParams(route)` cho client component đọc và cập nhật query params êm ái mà không gây full-page re-render.
