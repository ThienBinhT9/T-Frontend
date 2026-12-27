---
name: flow-bug
description: >-
  Luồng điều phối Chẩn đoán & Sửa lỗi (Bug Fix Flow) cho lỗi runtime, lệch giao
  diện, lỗi cookie/401, hydration mismatch hoặc tụt hiệu năng. Tự động hóa bằng
  Feedback Loop 1 dòng và bài test chống hồi quy.
---

# Orchestrator Flow: Bug Fix (`flow-bug`)

> **Kích hoạt khi:** Xuất hiện lỗi runtime, sai lệch UI/Dark mode, lỗi phiên đăng nhập (`guest_id` / JWT / `401`), hydration warning, hoặc suy giảm hiệu năng.
> **Approval Gate:** **Có — Dừng sau Chẩn đoán & Phương án sửa** *(cơ chế suy nghĩ lại tối đa **3 vòng** nếu User chưa duyệt; chỉ chạm tay sửa `src/` sau khi User duyệt)*.

---

## 1. Chuỗi Điều Phối 5 Bước Khoa Học

| Bước | Kỹ Năng Kích Hoạt | Subagent Phối Hợp | Mục Tiêu Cốt Lõi |
|---|---|---|---|
| **1. Phân loại độ khó** | Đánh giá nhanh | Main Orchestrator | Phân nhánh **Bug rõ nguyên nhân** vs **Bug khó / chập chờn / liên module** |
| **2. Chẩn đoán thực nghiệm** | [diagnosing-bugs](../diagnosing-bugs/SKILL.md) (Bước 1–4) | [qa-adversary](../../agents/qa-adversary.md) *(dựng repro đỏ)* / [browser-verifier](../../agents/browser-verifier.md) *(nếu lỗi trình duyệt/cookie/LCP)* | Dựng **1-line Feedback Loop chạy ĐỎ (Red)**; tối đa 3 giả thuyết khả bác bỏ; tìm đúng gốc rễ và **gỡ sạch log đo tạm `[DEBUG-xxxx]` khỏi `src/`** |
| **3. 🚦 Cổng Duyệt Chẩn Đoán & Phương Án Sửa** | [diagnosing-bugs](../diagnosing-bugs/SKILL.md) (Bước 4.5) | Main Orchestrator *(DỪNG CỨNG chờ User)* | Xuất ngắn gọn: **(1) Tại sao lỗi** → **(2) Cách giải quyết (`Vòng N/3`)** → **(3) Danh sách chỗ cần sửa**, hỏi rõ `"Bạn duyệt phương án sửa này không?"`. Nếu User từ chối: suy nghĩ lại trên context hiện tại + kiểm chứng lại code thật, đề xuất đáp án khác tối đa **3 vòng (`1/3 → 3/3`)** |
| **4. Sửa lỗi & Regression Test** | [diagnosing-bugs](../diagnosing-bugs/SKILL.md) (Bước 5–6) + [phase-implement](../phase-implement/SKILL.md) | Main Orchestrator hoặc [slice-implementer](../../agents/slice-implementer.md) | *(Chỉ chạy khi User đã duyệt)* Viết Regression Test trong `tests/` (Red) → Sửa đúng các vị trí đã duyệt (Green) → Kiểm tra không sót `[DEBUG-xxxx]` |
| **5. Kiểm định & Bàn giao** | [phase-review](../phase-review/SKILL.md) + [phase-handoff](../phase-handoff/SKILL.md) | [code-auditor](../../agents/code-auditor.md) / [browser-verifier](../../agents/browser-verifier.md) | Xác nhận `tsc` + `eslint` + `vitest` = 0 lỗi, xuất checklist ngắn gọn (Đã test tự động vs Cần test tay) |

---

## 2. Nguyên Tắc Bất Di Bất Dịch

- **CẤM đoán mò sửa bừa** khi chưa tái hiện được triệu chứng lỗi bằng test hoặc trình duyệt (`chrome-devtools` / `cookie-debugging` / `memory-leak-debugging`), và **CẤM tự ý sửa `src/` trước khi User duyệt phương án tại Bước 3**.
- **Cơ chế Phản biện & Suy nghĩ lại có trần (`Max 3 Re-Analysis Rounds`):** Khi User bác bỏ phân tích hoặc cách giải quyết, Agent phải kết hợp góc nhìn của User với context hiện tại để đọc sâu lại mã nguồn và đề xuất phương án mới thực chất (cấm lặp lại ý cũ hoặc chiều lòng cảm tính). Nếu chạm trần **3 vòng** vẫn chưa đồng thuận, dừng cứng để User chỉ định trực tiếp hướng kiến trúc.
- Mọi bản vá lỗi bắt buộc đi kèm ít nhất **1 Regression Test trong `tests/`** (theo [testing.md](../../rules/testing.md)) và tuân thủ định dạng commit `fix(<scope>): <mô tả>` theo [git-and-tooling.md](../../rules/git-and-tooling.md).
- Hook `stop-guard.mjs` sẽ chặn kết thúc lượt nếu còn sót bất kỳ nhãn `[DEBUG-...]` nào trong `src/`.
