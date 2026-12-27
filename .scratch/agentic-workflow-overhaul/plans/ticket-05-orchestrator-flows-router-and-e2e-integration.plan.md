# Micro-Plan — Ticket 05: 6 Thin Orchestrator Flows (`flow-*`), Nâng Cấp `AGENTS.md` Router, Dọn Dẹp Legacy `.agents/workflows/` & E2E Integration Tests

- **Ticket:** [`../tasks/09-ticket-05-orchestrator-flows-router-and-e2e-integration.md`](../tasks/09-ticket-05-orchestrator-flows-router-and-e2e-integration.md)
- **Wave:** Wave 3 (Integration & Switchover — chạy ngay khi cả 3 nhánh Wave 2 hoàn tất)

---

## 1. File Structure

| File | Hành động | Trách nhiệm |
|---|---|---|
| `.agents/skills/flow-epic/SKILL.md` | Create | Nhạc trưởng 8 chặng `Epic Flow 2.0` + bảng ánh xạ Phase ↔ Subagent + mẫu `run_workflow` song song + Gate 1 & Gate 2 |
| `.agents/skills/flow-feature-large/SKILL.md` | Create | Nhạc trưởng Feature Lớn đa module (Recon → Deep Grill → Spec + Red-Team → Wave Tickets [Gate] → JIT Plan → Parallel Impl → Review → Handoff) |
| `.agents/skills/flow-feature-medium/SKILL.md` | Create | Nhạc trưởng Feature Vừa 1 module (Grill → Spec → Tickets [Gate] → Plan → Impl → Review → Handoff) |
| `.agents/skills/flow-feature-small/SKILL.md` | Create | Nhạc trưởng Feature Nhỏ ≤ 3 files (Scope check & ngưỡng leo thang → Fast Grill 1–2 câu → Impl → Self-Review) |
| `.agents/skills/flow-bug/SKILL.md` | Create | Nhạc trưởng Bug Fix (Phân loại Đơn giản vs Khó → `diagnosing-bugs` + `qa-adversary` → Handoff) |
| `.agents/skills/flow-triage/SKILL.md` | Create | Nhạc trưởng Triage (`phase-triage` → Gate duyệt ưu tiên → định tuyến sang `flow-*` tương ứng) |
| `AGENTS.md` | Modify | Giữ nguyên khối `<!-- BEGIN:nextjs-agent-rules -->` ở đầu; cập nhật Router trỏ sang `.agents/skills/flow-*/SKILL.md`; bổ sung Bảng Chỉ Mục 6 Subagents, 11 Rules & 11 Phase Skills (`< 8KB`) |
| `.agents/workflows/*.md` | Delete | Dọn sạch 6 file legacy (xóa thư mục `.agents/workflows/` sau khi chuyển sang `.agents/skills/flow-*/`) |
| `docs/adr/0009-agentic-workflow-and-subagent-architecture.md` | Modify | Chuyển trạng thái sang `Accepted` |
| `tests/integration/agentic-ecosystem-integrity.test.ts` | Create | E2E Test kiểm tra toàn diện 18 workspace skills, 6 subagents, 11 rules, giới hạn dung lượng `< 8KB` / `< 24KB`, xóa sạch `.agents/workflows/`, và 0 broken relative markdown links |

---

## 2. Review Focus (5 Failure Modes)

1. **Bảo toàn khối Next.js 16 ở đầu `AGENTS.md`:** Tuyệt đối giữ nguyên khối `<!-- BEGIN:nextjs-agent-rules --> ... <!-- END:nextjs-agent-rules -->` từ dòng 1–9 của `AGENTS.md` (như cảnh báo của `next dev`).
2. **Ngân sách Context `AGENTS.md`:** Phải giữ kích thước `AGENTS.md` dưới `8,000` bytes để không ăn lẹm ngân sách `<user_rules>` của mọi lượt chat.
3. **Đường dẫn liên kết tương đối từ `flow-*/SKILL.md`:**
   - Sang Phase Skill anh em: `[phase-recon](../phase-recon/SKILL.md)`
   - Sang Subagent: `[codebase-scout](../../agents/codebase-scout.md)`
   - Sang Rule: `[workflow-enforcement.md](../../rules/workflow-enforcement.md)`
4. **Không còn tham chiếu mồ côi tới `.agents/workflows/`:** Kiểm tra cả `AGENTS.md`, `.agents/rules/**`, `.agents/skills/**`, `.agents/agents/**` đảm bảo không còn đường dẫn nào trỏ tới `.agents/workflows/`.
5. **Chạy toàn bộ Test Suite dự án:** Không chỉ chạy `tests/governance/`, phải chạy full `npx vitest run` đảm bảo toàn bộ 100% các bài test cũ (proxy, networking, store, auth, ui...) đều xanh mượt.

---

## 4. TDD Steps

- [ ] Step 1: Viết `tests/integration/agentic-ecosystem-integrity.test.ts`
- [ ] Step 2: Chạy `npx vitest run tests/integration/agentic-ecosystem-integrity.test.ts` → Xác nhận **FAIL (Red)**
- [ ] Step 3: Tạo 6 `flow-*/SKILL.md`, cập nhật `AGENTS.md` & `ADR 0009`, xóa `.agents/workflows/`
- [ ] Step 4: Chạy `npx vitest run` + `npm run lint` + `npx tsc --noEmit` → Xác nhận **PASS (Green)**
