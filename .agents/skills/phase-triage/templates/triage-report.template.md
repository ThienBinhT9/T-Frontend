# Báo Cáo Phân Loại Tồn Đọng (Triage Report) — `<Đợt Triage / Ngày>`

- **Effort Slug:** `<effort-slug>`
- **Ngày thực hiện:** `YYYY-MM-DD`
- **Tổng số hạng mục đầu vào (`needs-triage`):** `<N>`

---

## 1. Thống Kê Chuyển Đổi Nhãn (State Machine Summary)

| Nhãn đích (Target State) | Số lượng | Ý nghĩa hành động tiếp theo |
|---|---|---|
| `ready-for-agent` | `<n1>` | Đủ thông tin, thuộc Trendify Client App → Sẵn sàng giao Agent thực thi theo Flow |
| `ready-for-human` | `<n2>` | Cần quyết định Product/UX, hợp đồng Backend API mới hoặc khóa đối tác thứ ba |
| `needs-info` | `<n3>` | Thiếu bước tái hiện, log hoặc kỳ vọng nghiệp vụ → Chờ bổ sung thông tin |
| `wontfix` | `<n4>` | Vi phạm Bounded Context (VD: Seller Center), trùng lặp hoặc trái ADR hiện hành |

---

## 2. Bảng Phân Loại & Xếp Hạng Ưu Tiên Chi Tiết

| ID / Nguồn | Tóm tắt vấn đề | Độ nghiêm trọng | Trạng thái mới | Sizing & Flow đề xuất | Module ảnh hưởng | Lý do & Rủi ro (~500k MAU) |
|---|---|---|---|---|---|---|
| `#01` | `<Mô tả ngắn>` | `P0 / P1 / P2 / P3` | `ready-for-agent` | `Bug → flow-bug` | `auth`, `proxy` | `<Giải thích ngắn gọn>` |
| `#02` | `<Mô tả ngắn>` | `P2` | `ready-for-agent` | `Feature vừa → flow-feature-medium` | `marketplace` | `<Giải thích ngắn gọn>` |
| `#03` | `<Mô tả ngắn>` | `P2` | `needs-info` | `Chưa định tuyến` | `feed` | `<Thiếu thông tin gì>` |
| `#04` | `<Mô tả ngắn>` | `P3` | `wontfix` | `Đóng hạng mục` | `N/A (Seller Center)` | `<Nằm ngoài Bounded Context>` |

---

## 3. Câu Hỏi Cần Làm Rõ Cho Nhóm `needs-info` & `ready-for-human`

1. **`#<ID>` — `<Tiêu đề>`**:
   - *Thông tin còn thiếu / Quyết định cần chốt*: `<Câu hỏi cụ thể 1-2 dòng để người báo cáo trả lời ngay>`

---

## 4. Lộ Trình Thực Thi Đề Xuất Cho Nhóm `ready-for-agent`

- **Đợt ưu tiên 1 (Khẩn cấp `P0` / `P1`)**: `<Danh sách ID chạy tuần tự hoặc song song theo module độc lập>`
- **Đợt ưu tiên 2 (`P2` / `P3`)**: `<Danh sách ID tiếp theo>`
