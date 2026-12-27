# Decision 02: Mô Hình `httpClient` — 1 Isomorphic Client Với 2 Adapter

- **Trạng thái**: ✅ Resolved
- **Ngày chốt**: 2026-10-28
- **Người chốt**: User

## 1. Bối cảnh
Sau Decision #01, khi gọi API thì Server và Browser khác nhau ở 4 điểm: đích gọi (BE trực tiếp hay `/api/v1/*`), cách gắn token (Bearer từ cookie hay để Next gắn hộ), cách xử lý `401` (redirect hay dọn state + redirect/dialog), nguồn ngôn ngữ. Khoảng 80% logic còn lại dùng chung (URL, timeout, retry, chuẩn hóa response/lỗi). Mobile và client khác không dùng `httpClient` của web nên không ảnh hưởng câu hỏi này.

## 2. Các phương án đã cân nhắc
- **Option A (Selected)**: 1 `httpClient` công khai; bên trong tách lõi chung + 2 adapter (`server`, `browser`).
- **Option B**: 2 client riêng (`serverHttp`, `browserHttp`) — lặp code API, dễ gọi nhầm.
- **Option C**: Module nhận client qua tham số (`createFeedApi(http)`) — phương án dự phòng.

## 3. Quyết định
Chọn **Option A**:
```text
src/networking/
  http.ts              ← lõi chung + chọn adapter theo môi trường
  adapters/server.ts   ← base BE, Bearer từ cookie, 401 → hết phiên phía server
  adapters/browser.ts  ← base /api/v1, 401 → hết phiên phía client
```
- Module viết API **1 lần** trong `services/api.ts`, gọi được ở cả Server Component lẫn hook.
- Mọi khác biệt Server/Browser chỉ nằm trong 2 adapter; lõi không rải `if (isServer)`.

## 4. Rủi ro & điều kiện
- Adapter server dùng `next/headers` có thể lọt vào client bundle → kiểm chứng bằng `/prototype` trên Next 16 trước khi implement.
- Nếu không chọn adapter an toàn được → chuyển sang Option C.
