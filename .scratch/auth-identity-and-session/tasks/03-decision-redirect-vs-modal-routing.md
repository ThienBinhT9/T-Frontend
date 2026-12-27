# Decision 03: Quy Tắc Tự Động Chọn Redirect `/login` vs Mở Login Modal

- **Trạng thái:** ✅ Resolved — **Option A (Route-Aware + Upgrade-Aware + Escape Hatch)**
- **Ngày chốt:** 2026-11-22

---

## Quyết định đã chốt (Option A)

1. **Tự động Redirect sang trang `/login` khi:**
   - Truy cập trực tiếp URL trang `private` (`/following`, `/orders`, `/settings`...) khi chưa phải `standard` user (`unauthenticated` hoặc `anonymous`) $\rightarrow$ `src/proxy.ts` redirect sang `/${locale}/login?callbackUrl=...`.
   - Đang đứng trên trang `private` (hoặc route chưa khai báo — fail-closed) mà API trả về `401` $\rightarrow$ `browserAdapter` xóa sạch state ngay lập tức và redirect đúng 1 lần (chống bão `401`) về `/${locale}/login?sessionExpired=true&callbackUrl=...`.
2. **Tự động Mở Login Modal ngay tại chỗ (không rời trang) khi:**
   - Đang đứng trên trang `public` (Feed `/`, trang sản phẩm, Profile công khai) mà API trả về `401` (hết hạn phiên).
   - Người dùng (`unauthenticated` hoặc `anonymous`) kích hoạt tính năng yêu cầu `standard` user — bắt tự động ở **cả 2 lớp**:
     - Lớp UI (0ms mạng): gọi hook kiểm tra `getUserType(user) !== "standard"`.
     - Lớp Network (`httpClient` / `browserAdapter`): tự động bắt mã lỗi `403` kèm `code: "ACCOUNT_UPGRADE_REQUIRED"` từ Backend để bật Login Modal.
3. **Escape Hatch:** Giữ tùy chọn `expiredAction?: "redirect" | "dialog"` trên `IHttpRequestOptions` cho các trường hợp ngoại lệ cần ghi đè theo từng request.
