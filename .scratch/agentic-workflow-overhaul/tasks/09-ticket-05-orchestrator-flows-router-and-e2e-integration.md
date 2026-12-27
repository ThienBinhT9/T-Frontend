# Ticket 05: 6 Thin Orchestrator Flows (`flow-*`), Nâng Cấp `AGENTS.md` Router, Dọn Dẹp Legacy `.agents/workflows/` & E2E Integration Tests

- **Execution Wave:** Wave 3 (Integration & Switchover)
- **Blocked by:** Ticket 02, Ticket 03, Ticket 04
- **Blocks:** None
- **Spec:** [`../spec.md`](../spec.md)
- **User Stories:** US-01, US-02, US-03, US-04, US-05

---

## Vertical Slice Scope

1. **Xây dựng 6 Thin Orchestrator Skills trong `.agents/skills/`:**
   - `.agents/skills/flow-epic/SKILL.md`: State Machine điều phối trọn vẹn **8 chặng của `Epic Flow 2.0`**, chỉ định rõ Phase Skill cần nạp, Subagent đảm nhiệm từng bước, mẫu `run_workflow` chạy song song theo Wave, và khóa cứng tại **Approval Gate 1 (Map)** & **Approval Gate 2 (Spec + Wave Tickets)**.
   - `.agents/skills/flow-feature-large/SKILL.md`: Điều phối đa module (`phase-recon` → `phase-grill` [Deep] → `phase-spec` [+ `spec-critic`] → `phase-tickets` [Waves, **Approval Gate**] → JIT `phase-plan` → Parallel `phase-implement` → `phase-review` → `phase-handoff`).
   - `.agents/skills/flow-feature-medium/SKILL.md`: Điều phối 1 module (`phase-grill` → `phase-spec` → `phase-tickets` [**Approval Gate**] → `phase-plan` → `phase-implement` → `phase-review` → `phase-handoff`).
   - `.agents/skills/flow-feature-small/SKILL.md`: Điều phối gọn ≤ 3 files (Scope check + ngưỡng leo thang → `phase-grill` [Fast 1–2 câu] → `phase-implement` → `phase-review` [Self-audit]).
   - `.agents/skills/flow-bug/SKILL.md`: Phân nhánh Bug đơn giản vs Bug khó → `diagnosing-bugs` (6 phases + `qa-adversary`) → `phase-handoff` gọn.
   - `.agents/skills/flow-triage/SKILL.md`: `phase-triage` → **Approval Gate (Duyệt bảng ưu tiên)** → định tuyến từng mục `ready-for-agent` sang `flow-bug` / `flow-feature-small` / `flow-feature-medium`.
2. **Nâng cấp `AGENTS.md` & Hoàn tất Chuyển Đổi (Switchover & Cleanup):**
   - Cập nhật `AGENTS.md` (giữ gọn `< 8KB` để tối ưu `<user_rules>` budget): chuyển toàn bộ Bảng Định Tuyến sang `.agents/skills/flow-*/SKILL.md`, bổ sung **Bảng Chỉ Mục 6 Specialist Subagents, 11 Domain & Process Rules, và Bộ Atomic Phase Skills**.
   - Xóa sạch 6 file legacy trong `.agents/workflows/*.md` (tránh trùng lặp nguồn sự thật).
   - Cập nhật trạng thái `Accepted` cho `docs/adr/0009-agentic-workflow-and-subagent-architecture.md`.
3. **End-to-End Ecosystem Integration Tests:**
   - Tạo `tests/integration/agentic-ecosystem-integrity.test.ts`:
     - Kiểm tra sự tồn tại và YAML frontmatter của toàn bộ 18 workspace skills (`6 flow-*` + `11 phase/special` + `vercel-react-best-practices`), 6 subagents và 11 rules.
     - Kiểm tra dung lượng `AGENTS.md` `< 8KB` và mọi file rule `< 24KB` (không chạm trần cắt cụt của Antigravity).
     - Xác nhận thư mục `.agents/workflows/` không còn file `.md` legacy và không còn tham chiếu cũ trỏ về `.agents/workflows/` trong `AGENTS.md` hay `.agents/**`.
     - **Trình quét Link Tương Đối Toàn Diện**: parse toàn bộ markdown links `[...](./...)` / `[...](../...)` trong `AGENTS.md`, `.agents/rules/**/*.md`, `.agents/skills/**/*.md`, `.agents/agents/**/*.md` để đảm bảo **100% file đích tồn tại thực tế (0 dead links)**.

---

## Definition of Done
- [x] `npx vitest run` — 100% PASS trên toàn bộ test suite dự án (cả tests nghiệp vụ cũ lẫn bộ `tests/governance/` & `tests/integration/agentic-ecosystem-integrity.test.ts`)
- [x] `npx tsc --noEmit` — 0 errors
- [x] `npm run lint` — 0 errors
