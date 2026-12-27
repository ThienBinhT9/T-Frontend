# Decision 02: Kiến Trúc Lưu Trữ & Đồng Bộ Thông Tin `user` Qua F5 (Gold Standard)

- **Trạng thái:** ✅ Resolved — **Gold Standard (`Minimal JWT` + `GET /auth/me` Redis + `RSC React Query Hydration`)**
- **Ngày chốt:** 2026-11-22

---

## Quyết định đã chốt

1. **Cookie JWT siêu gầy (`{ sub, sid, type }`)**:
   - Chỉ chứa 3 trường định danh tối thiểu (~150 bytes) để `src/proxy.ts` và Backend Auth Guard kiểm tra quyền trong 0ms mà không chạm DB.
2. **Endpoint `GET /auth/me` bọc Redis trên Backend**:
   - BE đọc thông tin cơ bản của `user` (`id`, `type: "anonymous" | "standard"`, `username`, `fullName`, `avatarUrl`...) từ Redis `user:me:{userId}` (~0.5ms).
   - Khi user sửa Profile/Avatar hoặc nâng cấp từ `anonymous` lên `standard`, BE xóa key Redis tương ứng để đảm bảo đồng bộ đa thiết bị tức thì.
3. **Conditional Prefetch trên Server Layout + React Query (`staleTime: Infinity, gcTime: Infinity`)**:
   - Không lưu thông tin `user` xuống `localStorage` hay tạo thêm Zustand `auth.store.ts` (tuân thủ tuyệt đối `state-management.md`).
   - Tại Server Layout: nếu không có cookie `access_token` $\rightarrow$ set `me = null` ngay (0 gọi API); nếu có cookie $\rightarrow$ gọi `GET /auth/me` Server-to-Server và bơm sẵn vào HTML qua `<HydrateQueryProvider>`.
   - Trên Client: đặt `staleTime: Infinity, gcTime: Infinity` nên không bắn lại request `/auth/me` khi chuyển trang; lúc Login / Register / Anonymous Login thành công thì ghi thẳng `res.user` vào cache React Query (`setQueryData`).
4. **Hàm Helper kiểm tra danh tính tập trung (`getUserType(user)`)**:
   - Trả về `"unauthenticated" | "anonymous" | "standard"` — điểm mở rộng duy nhất trên FE khi sau này bổ sung thêm điều kiện (`status`, `role`, `isVerified`...).
