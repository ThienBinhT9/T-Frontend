---
name: flow-feature-small
description: >-
  Luồng điều phối Feature Nhỏ tốc độ cao (≤ 3 files trong 1 module, thêm 1 field,
  chỉnh UI lá, cập nhật i18n, refactor cục bộ). Không cần Approval Gate nhưng bắt
  buộc xác nhận nhanh 1–2 câu trước khi code.
---

# Orchestrator Flow: Feature Nhỏ (`flow-feature-small`)

> **Kích hoạt khi:** Thay đổi nhỏ gọn **≤ 3 files** trong **1 module duy nhất**, không đổi public contract liên module, không đụng cơ chế Auth/Cookie hay migration dữ liệu.
> **Approval Gate:** Không cần tạo `.scratch/` spec/tickets — nhưng **BẮT BUỘC xác nhận nhanh 1–2 câu** ở Bước 2 trước khi sửa code.

---

## 1. Chuỗi Điều Phối 4 Bước Tốc Độ Cao

1. **Bước 1 — Kiểm tra ngưỡng Scope (Escalation Guard):**
   - Xác nhận thay đổi thực sự nằm trong `≤ 3 files`, 1 module, 0 thay đổi hợp đồng liên module.
   - Nếu phát hiện vượt ngưỡng (cần thêm API endpoint phức tạp, tạo Zustand store mới, hoặc ảnh hưởng ≥ 2 modules) → **Tự động nâng cấp (escalate)** sang [flow-feature-medium](../flow-feature-medium/SKILL.md) và thông báo rõ trong Router Header.
2. **Bước 2 — Xác nhận nhanh cùng User ([phase-grill](../phase-grill/SKILL.md) — Chế độ Fast Confirm):**
   - Đặt **1–2 câu hỏi ngắn gọn** xác nhận đúng vị trí trang/component và hành vi biên (validation, trạng thái ẩn/hiện, song ngữ `vi`/`en`) rồi **DỪNG LẠI** chờ User xác nhận.
3. **Bước 3 — Thực thi chuẩn TDD ([phase-implement](../phase-implement/SKILL.md)):**
   - Tuân thủ đầy đủ [coding-conventions.md](../../rules/coding-conventions.md), [ui-and-design-system.md](../../rules/ui-and-design-system.md), [nextjs-and-performance.md](../../rules/nextjs-and-performance.md) và [vercel-react-best-practices](../vercel-react-best-practices/SKILL.md).
   - Nếu có logic/validation mới: viết test trong `tests/` (mirror `src/`) theo [testing.md](../../rules/testing.md).
   - Chạy bắt buộc: `npx tsc --noEmit && npm run lint && npx vitest run`.
4. **Bước 4 — Kiểm định nhanh ([phase-review](../phase-review/SKILL.md)):**
   - Tự rà soát `git diff` theo 2 trục *Standards* & *Spec* (và dùng `chrome-devtools` kiểm tra nhanh nếu có thay đổi giao diện nhạy cảm), bàn giao tóm tắt gọn gàng cho User.
