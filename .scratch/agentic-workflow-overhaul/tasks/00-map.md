# Wayfinder Map: Tái Kiến Trúc Hệ Sinh Thái Agentic Engineering (Skills, Epic 2.0, Subagents, Rules & Hooks)

- **Effort Slug:** `agentic-workflow-overhaul`
- **Workflow:** `epic-flow.md` (Đã qua Gate 1 — Đang ở cuối Phase 3 `/to-tickets`)
- **Trạng thái Map:** ✅ **Completed — Toàn bộ 5 Tickets (3 Waves) đã triển khai & pass 229/229 Vitest tests**
- **Technical Spec:** [`../spec.md`](../spec.md)
- **ADR Chính thức:** [docs/adr/0009-agentic-workflow-and-subagent-architecture.md](../../../docs/adr/0009-agentic-workflow-and-subagent-architecture.md)

---

## 🎯 Destination (Đích Đến Cuối Cùng)

Nâng cấp toàn diện hệ điều hành Agentic của dự án Trendify (Next.js 16 + React 19 + Modular Architecture ~500k MAU) thành kiến trúc tự động hóa chuyên sâu gồm 4 trụ cột đồng bộ:
1. **Composable 2-Tier Skills (`.agents/skills/`):** 6 Thin Orchestrator Flows (`flow-*`) + 11 Atomic Phase Skills (`phase-*`, `diagnosing-bugs`) kèm `templates/` & `checklists/`, thay thế hoàn toàn legacy `.agents/workflows/`.
2. **Epic Flow 2.0 (8 Chặng Khép Kín):** Bổ sung Trinh sát tự động (`phase-recon`), Red-Team phản biện Spec (`spec-critic`), Lập Micro-Plan theo Đợt sóng thực thi (`JIT Per-Wave Planning`), Thực thi song song trên nhánh cô lập, Kiểm thử trình duyệt trực tiếp (`Live Browser QA`) và Kết tinh tri thức (`docs/learn/`).
3. **Đội hình 6 Specialist Subagents (`.agents/agents/*.md`):** Phân tách rõ quyền Đọc vs Ghi (`codebase-scout`, `spec-critic`, `slice-implementer`, `qa-adversary`, `code-auditor`, `browser-verifier`), kết nối 100% với các Plugins cài sẵn và tinh hoa nội địa hóa từ `skills.sh`.
4. **Phòng thủ 3 Lớp (Defense-in-Depth Governance):** Hoàn thiện trọn bộ 11 Rules trong `.agents/rules/` (được lập chỉ mục tại `AGENTS.md`) + Mở rộng AST `eslint.config.mjs` + Chốt chặn an toàn `< 200ms` qua `.agents/hooks.json`.

---

## 🗺️ Decision Roadmap (4/4 Resolved — Gate 1 Approved)

| ID | Chủ đề quyết định | Trạng thái | Kết quả chốt |
|---|---|---|---|
| **01** | [Kiến trúc lưu trữ & điều phối Workflows vs Phase Skills](./01-decision-composable-skills-architecture.md) | ✅ Resolved | **Option B:** Kiến trúc Lắp ghép 2 Tầng trên `.agents/skills/` (`Atomic Phase Skills` kèm `templates/` + `Thin Orchestrator Skills` `flow-*`), thay thế hoàn toàn legacy `.agents/workflows/`. |
| **02** | [Thiết kế luồng chuyên sâu **Epic Flow 2.0** & Danh mục Atomic Phase Skills](./02-decision-epic-flow-2-and-phase-skills.md) | ✅ Resolved | **Option B:** Dây chuyền 8 chặng khép kín (`phase-recon` → `phase-wayfinder` [Gate 1] → `phase-spec` [+ Red-Team] → `phase-tickets` [Waves DAG, Gate 2] → JIT Per-Wave `phase-plan` → Parallel `phase-implement` → `phase-review` [+ Live Browser QA] → `phase-handoff`), nằm trong bộ 11 Atomic Skills dùng chung. |
| **03** | [Đội hình **Specialist Subagents** (`.agents/agents/*.md`) & Chiến lược tích hợp Skills](./03-decision-specialist-subagents-and-skills-integration.md) | ✅ Resolved | **Option B:** 6 Specialist Subagents phân quyền chặt (`codebase-scout`, `spec-critic`, `slice-implementer`, `qa-adversary`, `code-auditor`, `browser-verifier`) + khai thác 100% Plugins cài sẵn + nội địa hóa tinh hoa `skills.sh` vào 11 Phase Skills. |
| **04** | [Bộ **Domain Rules bổ sung**, ESLint AST & **Lifecycle Hooks** (`.agents/hooks.json`)](./04-decision-defense-in-depth-rules-and-hooks.md) | ✅ Resolved | **Option B:** Phòng thủ 3 lớp — Bổ sung 4 Domain Rules mới (`modular-architecture`, `networking-and-query`, `routing-and-i18n`, `nextjs-rsc-and-hydration`) + Index tại `AGENTS.md` + Mở rộng `eslint.config.mjs` (chặn raw `fetch`/`localStorage` & bảo vệ biên module) + Hooks `< 200ms` (`PreToolUse` & `Stop`). |

---

## 🎫 Implementation Tickets & Execution Waves DAG (5 Tickets — 3 Waves)

```mermaid
flowchart LR
    subgraph Wave1["Wave 1: Foundation"]
        T01["Ticket 01<br/>4 Domain Rules + ESLint AST + Hooks"]
    end
    subgraph Wave2["Wave 2: 3x Parallel Build"]
        T02["Ticket 02<br/>6 Specialist Subagents"]
        T03["Ticket 03<br/>6 Discovery/Plan Skills + Templates"]
        T04["Ticket 04<br/>5 Exec/Review/Bug/Triage Skills + Checklists"]
    end
    subgraph Wave3["Wave 3: Switchover & E2E"]
        T05["Ticket 05<br/>6 Orchestrator Flows + AGENTS.md + Cleanup + E2E Test"]
    end
    T01 --> T02 & T03 & T04
    T02 & T03 & T04 --> T05
```

| Wave | Ticket | File | Blocked by | Mô tả lát cắt dọc (bao gồm Acceptance Test) |
|---|---|---|---|---|
| **Wave 1** | **01** | [05-ticket-01-governance-rules-eslint-and-hooks.md](./05-ticket-01-governance-rules-eslint-and-hooks.md) | — | 4 Domain Rules mới + cập nhật `workflow-enforcement.md` + mở rộng AST `eslint.config.mjs` + `.agents/hooks.json` (`< 50ms`) + Vitest AST & Hook I/O tests |
| **Wave 2** *(Parallel)* | **02** | [06-ticket-02-specialist-subagents-roster.md](./06-ticket-02-specialist-subagents-roster.md) | 01 | Trọn bộ 6 Specialist Subagents trong `.agents/agents/*.md` + Vitest schema & permission tests |
| **Wave 2** *(Parallel)* | **03** | [07-ticket-03-discovery-and-planning-phase-skills.md](./07-ticket-03-discovery-and-planning-phase-skills.md) | 01 | 6 Phase Skills nửa đầu (`recon`, `wayfinder`, `grill`, `spec`, `tickets`, `plan`) kèm 7 files `templates/` + Vitest validation tests |
| **Wave 2** *(Parallel)* | **04** | [08-ticket-04-execution-verification-and-special-skills.md](./08-ticket-04-execution-verification-and-special-skills.md) | 01 | 5 Phase Skills nửa sau (`implement`, `review`, `handoff`, `diagnosing-bugs`, `triage`) kèm `checklists/` & `templates/` + Vitest validation tests |
| **Wave 3** | **05** | [09-ticket-05-orchestrator-flows-router-and-e2e-integration.md](./09-ticket-05-orchestrator-flows-router-and-e2e-integration.md) | 02, 03, 04 | 6 Thin Orchestrator Flows (`flow-*`) + nâng cấp `AGENTS.md` + dọn dẹp `.agents/workflows/` + E2E Link/Budget Integrity Test |
