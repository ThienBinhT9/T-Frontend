---
name: flow-triage
description: >-
  Luồng điều phối Phân loại & Xếp hạng tồn đọng (Triage Flow) cho danh sách bug
  reports hoặc yêu cầu tính năng gửi về. Dừng cứng sau bảng Triage chờ User duyệt.
---

# Orchestrator Flow: Triage Tồn Đọng (`flow-triage`)

> **Kích hoạt khi:** User đưa vào một danh sách gồm nhiều bug reports, phản hồi người dùng hoặc feature requests tồn đọng cần phân loại và sắp xếp thứ tự ưu tiên.
> **Approval Gate:** **🛑 Dừng sau Báo cáo Triage** — chờ User duyệt thứ tự ưu tiên và giải đáp các mục `needs-info`.

---

## 1. Chuỗi Điều Phối 3 Bước

1. **Bước 1 — Khảo sát & Phân loại theo State Machine ([phase-triage](../phase-triage/SKILL.md)):**
   - Có thể cử [codebase-scout](../../agents/codebase-scout.md) kiểm tra nhanh vị trí code của từng issue.
   - Đưa từng mục qua máy trạng thái chuẩn (`needs-triage` → `ready-for-agent` / `ready-for-human` / `needs-info` / `wontfix`), gắn mức độ ưu tiên `P0`–`P3` ở quy mô ~500k MAU và ước lượng kích cỡ (`Bug` / `Nhỏ` / `Vừa` / `Lớn` / `Epic`).
2. **Bước 2 — Xuất Báo cáo Triage & Dừng Duyệt:**
   - Lưu bảng tổng hợp vào `.scratch/<triage-slug>/triage-report.md` theo biểu mẫu của [phase-triage](../phase-triage/SKILL.md).
   - **🛑 HARD STOP:** Kết thúc phản hồi bằng câu hỏi `"Bạn duyệt không?"` và dừng lại chờ User xác nhận thứ tự thực thi.
3. **Bước 3 — Định tuyến Thực thi Từng Mục Đã Duyệt:**
   - Với từng mục `ready-for-agent` theo thứ tự User chốt, chuyển sang luồng điều phối tương ứng trong context sạch:
     - Lỗi → [flow-bug](../flow-bug/SKILL.md)
     - Thay đổi nhỏ ≤ 3 files → [flow-feature-small](../flow-feature-small/SKILL.md)
     - Tính năng 1 module → [flow-feature-medium](../flow-feature-medium/SKILL.md)
     - Tính năng đa module / phức tạp → [flow-feature-large](../flow-feature-large/SKILL.md) hoặc [flow-epic](../flow-epic/SKILL.md)
