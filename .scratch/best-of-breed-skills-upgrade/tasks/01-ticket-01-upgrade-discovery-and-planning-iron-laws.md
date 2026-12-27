# Ticket 01: Cấy Lõi Thép Khám Phá & Lập Kế Hoạch (`Codebase-First` + `Design-Tree` + `Zero-Context Plan`)

- **Execution Wave:** Wave 1 (Parallel Track A — chạy song song được với Ticket 02)
- **Blocked by:** None
- **Blocks:** None
- **Spec:** [`../spec.md`](../spec.md)
- **User Stories:** US-01

---

## Vertical Slice Scope

1. **Nâng cấp 3 Skills đầu nguồn trong `.agents/skills/` (giữ kích thước `< 12KB`/file):**
   - `.agents/skills/phase-grill/SKILL.md`: Cấy **Codebase-First Iron Law** (*câu gì tự đọc code trả lời được thì cấm hỏi User*), thuật toán **Design-Tree Traversal** (duyệt từ nhánh gốc xuống nhánh phụ thuộc) từ `mattpocock/skills/grill-me`, và **Bảng Bắt Bài Ngụy Biện Khi Phỏng Vấn**.
   - `.agents/skills/phase-wayfinder/SKILL.md`: Bổ sung **Codebase-First Iron Law** và bảng chống ngụy biện khi lập bản đồ Epic (cấm đoán mò thay User, cấm hỏi gộp nhiều quyết định).
   - `.agents/skills/phase-plan/SKILL.md`: Cấy chuẩn **Zero-Context Engineer Assumption** và **Bảng Bắt Bài Ngụy Biện Khi Lập Plan** từ `obra/superpowers/writing-plans`.
2. **Acceptance Tests:**
   - Cập nhật `tests/governance/discovery-planning-skills.test.ts` kiểm tra đầy đủ các Iron Laws & Rationalization Tables mới và đảm bảo `< 12,000` bytes / `0` broken links.

---

## Definition of Done
- [x] `npx vitest run tests/governance/discovery-planning-skills.test.ts` — 100% PASS
- [x] `npx tsc --noEmit` & `npm run lint` — 0 errors
