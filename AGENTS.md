<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project Agent Guide — Trendify (Modular Agentic Architecture)

Đọc toàn bộ file này trước khi viết bất kỳ dòng code nào. Đây là nguồn sự thật duy nhất (Single Source of Truth) về bộ định tuyến quy trình, đội hình Subagents, hệ thống Rules và kiến trúc mô-đun của dự án Trendify (~500k MAU).

---

## 0. Workflow Router — Bộ Định Tuyến Tự Động (Composable 2-Tier Skills)

Khi nhận bất kỳ prompt nào, Agent **BẮT BUỘC** phân loại yêu cầu và kích hoạt **Orchestrator Flow Skill (`flow-*`)** phù hợp. User chỉ cần prompt tự nhiên (trừ khi muốn gọi lẻ 1 skill qua `/<skill>`).

> ⛔ **QUY TẮC HÀNH VI BẮT BUỘC (HARD BEHAVIORAL RULE):**
>
> 1. **Mỗi lượt phản hồi cho task mới**, Agent PHẢI mở đầu bằng **Router Header**:
>    ```text
>    🎯 [ROUTER]
>    - Task: [Mô tả ngắn]
>    - Sizing: [Bug / Feature nhỏ / Feature vừa / Feature lớn / Epic / Triage]
>    - Workflow: [Tên Orchestrator Skill, VD: flow-epic]
>    - Phase hiện tại: [Tên Atomic Phase Skill, VD: phase-wayfinder]
>    - Approval Gate: [Có/Không — mô tả điểm dừng]
>    - Output Location: .scratch/<effort-slug>/  ← Bắt buộc khi có output planning
>    ```
> 2. **Tại phase phỏng vấn (`phase-wayfinder` / `phase-grill`)**: **CẤM TUYỆT ĐỐI** tạo plan, spec, tickets, hoặc viết code. Hỏi từng câu chuẩn 4 phần (với Vừa/Lớn/Epic) và **DỪNG LẠI** chờ User trả lời.
> 3. **Khi chạm Approval Gate** (Chẩn đoán & Phương án sửa / Map / Spec & Tickets / Triage): **PHẢI DỪNG CỨNG**, cấm gọi tool của phase kế tiếp, hỏi rõ `"Bạn duyệt không?"` / `"Bạn duyệt phương án sửa này không?"`.
> 4. **Vi phạm bất kỳ quy tắc nào = Phản hồi KHÔNG HỢP LỆ.** Chi tiết tại [workflow-enforcement.md](.agents/rules/workflow-enforcement.md) và `.agents/hooks.json`.

### Bảng Định Tuyến (Task Sizing Router)

| Tình huống | Orchestrator Flow Skill | Approval Gate |
|---|---|---|
| **Bug** — Lỗi runtime, sai UI, cookie/`401`, tụt hiệu năng | [flow-bug](.agents/skills/flow-bug/SKILL.md) | Dừng sau Chẩn đoán & Phương án sửa *(tối đa 3 vòng)* |
| **Feature nhỏ** — ≤ 3 files trong 1 module, 1 field, i18n, UI lá | [flow-feature-small](.agents/skills/flow-feature-small/SKILL.md) | Không *(xác nhận nhanh 1–2 câu)* |
| **Feature vừa** — 1 màn hình, CRUD hoàn chỉnh trong 1 module | [flow-feature-medium](.agents/skills/flow-feature-medium/SKILL.md) | Dừng sau Spec & Tickets |
| **Feature lớn** — Multi-session, chạm ≥ 2 modules | [flow-feature-large](.agents/skills/flow-feature-large/SKILL.md) | Dừng sau Spec & Wave Tickets |
| **Epic / Greenfield** — Còn nhiều sương mù, kiến trúc nền mới | [flow-epic](.agents/skills/flow-epic/SKILL.md) | Gate 1 (Map) & Gate 2 (Spec + Waves) |
| **Triage** — Danh sách tồn đọng bug reports / requests | [flow-triage](.agents/skills/flow-triage/SKILL.md) | Dừng sau Bảng Triage |

---

## 1. Đội Hình 6 Specialist Subagents (`.agents/agents/`)

Phân tách nghiêm ngặt theo Nguyên tắc Đặc quyền Tối thiểu để chống *Context Pollution* và *Self-Grading Bias*:

| Subagent | Quyền hạn | Nhiệm vụ chuyên trách |
|---|---|---|
| [codebase-scout](.agents/agents/codebase-scout.md) | Strict Read-Only | Trinh sát AST, modules, ADRs, xuất `.scratch/<slug>/recon.md` (≤ 2KB) trước khi phỏng vấn. |
| [spec-critic](.agents/agents/spec-critic.md) | Strict Read-Only | Red-Team phản biện `spec.md` trên 5 tử huyệt của Trendify trước cổng duyệt. |
| [slice-implementer](.agents/agents/slice-implementer.md) | Read/Write + Terminal | Thực thi 1 Vertical-Slice Ticket theo Micro-Plan & TDD trong fresh context (`branch` worktree). |
| [qa-adversary](.agents/agents/qa-adversary.md) | Write `tests/` + Terminal | Dựng Feedback Loop 1 dòng tái hiện bug và viết Integration/Edge-case tests độc lập. |
| [code-auditor](.agents/agents/code-auditor.md) | Read-Only + Checks | Kiểm định tĩnh `git diff` theo 4 trục (`BLOCKER` / `WARNING` / `NIT`). |
| [browser-verifier](.agents/agents/browser-verifier.md) | Read-Only + Chrome MCP | Kiểm thử trình duyệt sống (Cookie `guest_id`/JWT, Dark OKLCH, Mobile, A11y, LCP). |

---

## 2. Hệ Thống 11 Domain & Process Rules (`.agents/rules/`)

Đọc các rules liên quan trước khi thiết kế hoặc sửa code (kết hợp cùng [CONTEXT.md](docs/CONTEXT.md) và `docs/adr/`):

- **Kiến trúc, Code & Hiệu năng:** [modular-architecture.md](.agents/rules/modular-architecture.md) (Bounded Context *Social + Buyer*, `src/modules/*`, Thin Shell) · [coding-conventions.md](.agents/rules/coding-conventions.md) (TS/File naming, `env.ts`) · [nextjs-and-performance.md](.agents/rules/nextjs-and-performance.md) (RSC, Hydration, `next/image`, CWV).
- **Dữ liệu, Định tuyến & Bảo mật:** [networking-and-query.md](.agents/rules/networking-and-query.md) (`httpClient`, `services/*`, React Query) · [state-management.md](.agents/rules/state-management.md) (Zustand v5 Phễu 4 cổng) · [routing-and-i18n.md](.agents/rules/routing-and-i18n.md) (`APP_ROUTES`, `proxy.ts`, `<AppLink>`, `vi`/`en`) · [security-and-auth.md](.agents/rules/security-and-auth.md) (HttpOnly JWT + `guest_id`, `401`, XSS).
- **UI, Kiểm thử & Quy trình:** [ui-and-design-system.md](.agents/rules/ui-and-design-system.md) (OKLCH, `<Text />`, A11y) · [testing.md](.agents/rules/testing.md) (`tests/`) · [git-and-tooling.md](.agents/rules/git-and-tooling.md) (`yarn`, Git) · [workflow-enforcement.md](.agents/rules/workflow-enforcement.md).

---

## 3. Bộ Kỹ Năng Chuyên Sâu & Vệ Sinh Ngữ Cảnh

- **11 Atomic Phase Skills (`.agents/skills/`):** [phase-recon](.agents/skills/phase-recon/SKILL.md) → [phase-wayfinder](.agents/skills/phase-wayfinder/SKILL.md) / [phase-grill](.agents/skills/phase-grill/SKILL.md) → [phase-spec](.agents/skills/phase-spec/SKILL.md) → [phase-tickets](.agents/skills/phase-tickets/SKILL.md) → [phase-plan](.agents/skills/phase-plan/SKILL.md) → [phase-implement](.agents/skills/phase-implement/SKILL.md) → [phase-review](.agents/skills/phase-review/SKILL.md) → [phase-handoff](.agents/skills/phase-handoff/SKILL.md), [diagnosing-bugs](.agents/skills/diagnosing-bugs/SKILL.md), [phase-triage](.agents/skills/phase-triage/SKILL.md).
- **Động cơ chính chủ (`best-of-breed-workflows` + Plugins):** Kết hợp [vercel-react-best-practices](.agents/skills/vercel-react-best-practices/SKILL.md), `modern-web-guidance`, `chrome-devtools-plugin` (x5) cùng bộ gốc `test-driven-development`, `systematic-debugging`, `writing-plans`, `subagent-driven-development`, `verification-before-completion`, `domain-modeling`, `grilling`.
- **Context Hygiene & Labels:** Giữ `grill/wayfinder → spec → tickets` chung window; mỗi ticket chạy **fresh context**; `/compact` ở ~150k tokens. Labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
