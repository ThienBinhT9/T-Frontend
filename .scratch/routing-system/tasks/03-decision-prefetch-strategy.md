# Decision 03: Chiến Lược Prefetching Chống DDoS/RSC Waterfall (Scale 500k MAU)

- **Trạng thái:** ✅ Resolved (2026-10-13)
- **Chủ đề:** Làm thế nào để kiểm soát cơ chế prefetching của Next.js, tránh làm sập backend và nghẽn mạng client khi hiển thị danh sách lớn?

---

## 1. Bối Cảnh & Vấn Đề
- Tránh việc Next.js tự động prefetch bừa bãi toàn bộ các link lọt vào viewport trên các trang danh sách/cuộn vô tận.
- Bảo vệ hạ tầng backend khỏi hiện tượng tự làm nghẽn (self-DDoS) và giảm chi phí băng thông CDN cho 500.000 MAU.

---

## 2. Quyết Định Được Thông Qua: Option C (Prefetch Theo Intent Người Dùng + Opt-in Viewport)

1. **Component `<AppLink>`:**
   - Hỗ trợ prop `prefetch?: "intent" | "viewport" | "none"`.
   - **Mặc định toàn hệ thống là `"intent"`:**
     - Desktop: Prefetch khi `onMouseEnter` hoặc `onFocus` có thời gian dừng chuột (dwell time) ≥ 120ms (sử dụng timer debounce để lọc hành vi lia chuột lướt qua).
     - Mobile: Prefetch ngay khi có sự kiện `onTouchStart` (cho browser 80 - 130ms tải trước RSC payload trước khi sự kiện `click`/`touchend` xảy ra).
2. **Opt-in `"viewport"`:**
   - Chỉ bật cho các menu điều hướng trọng điểm có xác suất click rất cao (Header Navbar, Bottom Navigation).
3. **Opt-out `"none"`:**
   - Dùng cho các danh sách lớn (Data Table, Dropdown menu ẩn, Logout button).
