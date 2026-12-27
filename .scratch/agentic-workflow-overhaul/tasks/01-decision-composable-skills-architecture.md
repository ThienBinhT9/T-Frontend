# Decision 01: Kiến Trúc Lắp Ghép 2 Tầng Trên Chuẩn `.agents/skills/` (Atomic Phase Skills + Thin Orchestrator Skills)

- **Trạng thái:** ✅ Resolved (Option B)
- **Ngày chốt:** 2026-11-27

---

## Quyết định đã chốt

1. **Chuẩn hóa 100% về `.agents/skills/` (Progressive Disclosure Native):**
   - Chuyển đổi toàn bộ quy trình từ thư mục legacy `.agents/workflows/*.md` sang chuẩn `.agents/skills/<skill-name>/SKILL.md` của Antigravity (các file cũ trong `.agents/workflows/` sẽ được dọn dẹp/lưu trữ an toàn và cập nhật Bảng Định Tuyến tại `AGENTS.md`).
2. **Kiến trúc Lắp ghép 2 Tầng (Composable 2-Tier Skill Architecture):**
   - **Tầng 1 — Atomic Phase Skills (`.agents/skills/phase-*/` + skill chuyên biệt):** Mỗi giai đoạn kỹ thuật là một mô-đun độc lập, đi kèm `SKILL.md` chuyên sâu (150–250 dòng), thư mục `templates/` (biểu mẫu đầu ra chuẩn) và `checklists/` (tiêu chí kiểm định chất lượng). Hệ thống chỉ nạp chi tiết của đúng giai đoạn đang chạy để tiết kiệm tối đa context window và hỗ trợ gọi lẻ bằng slash command `/<skill-name>`.
   - **Tầng 2 — Thin Orchestrator Skills (`.agents/skills/flow-*/`):** 6 luồng điều phối theo kích cỡ task (`flow-epic`, `flow-feature-large`, `flow-feature-medium`, `flow-feature-small`, `flow-bug`, `flow-triage`) chỉ giữ vai trò State Machine — quy định thứ tự nối các Phase Skills, Subagent phụ trách từng bước, điều kiện chuyển pha (Phase Check), và khóa cứng tại Approval Gates.
