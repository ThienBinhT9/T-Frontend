# Decision 01: Vòng Đời `QueryClient` (Server vs Browser) & Xoá Cache Ngoài React Tree

- **Trạng thái**: ✅ Resolved
- **Ngày chốt**: 2026-11-02
- **Người chốt**: User

## 1. Quyết định
Chọn **Phương án A**: Sử dụng hàm `getQueryClient()` kết hợp:
- **Trên Server (`isServer === true`)**: Bọc `makeQueryClient()` trong `React.cache()` của React 19 để tạo **Request-scoped Singleton** (mọi Server Component trong cùng 1 HTTP request chia sẻ chung 1 `QueryClient`, và tự động giải phóng khi request kết thúc, cô lập hoàn toàn giữa các người dùng).
- **Trên Browser (`isServer === false`)**: Giữ biến module-level singleton `browserQueryClient` để cả `<QueryProvider>` lẫn các hàm ngoài React Tree (như `clearClientSessionState()` trong `src/networking/adapters/browser.ts`) đều có thể gọi `getQueryClient().clear()` trực tiếp.

## 2. Lý do
- Tránh rò rỉ dữ liệu chéo (Cross-request Data Leak) giữa các user trên Node.js Server.
- Giải quyết trực tiếp việc xoá cache khi hết hạn phiên (`401`) trong `browserAdapter` mà không cần phát sự kiện `window` vòng vèo.
- Chống mất state khi React 19 `<Suspense>` tạm dừng (suspend) ở lần render đầu tiên.
