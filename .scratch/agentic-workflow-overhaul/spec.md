# Technical Spec: Hệ Sinh Thái Agentic Engineering Thế Hệ 2 (Composable Skills, Epic Flow 2.0, 6 Specialist Subagents & Defense-in-Depth Governance)

- **Effort Slug:** `agentic-workflow-overhaul`
- **Workflow:** `epic-flow.md` (Phase 2 — `/to-spec` & Phase 3 — `/to-tickets`)
- **Wayfinder Map:** [`tasks/00-map.md`](./tasks/00-map.md)
- **Decisions Reference:** [ADR 0009](../../docs/adr/0009-agentic-workflow-and-subagent-architecture.md) (mở rộng trên nền [ADR 0001](../../docs/adr/0001-i18n-architecture.md) → [ADR 0008](../../docs/adr/0008-identity-tiers-and-session-lifecycle.md))

---

## 1. Problem Statement

Khi dự án Trendify (Next.js 16 + React 19 + Modular Monolith hướng tới ~500,000 MAU) bước sang giai đoạn xây dựng các phân hệ nghiệp vụ phức tạp (Marketplace Buyer, Feed, Messenger, Insights), hệ thống `.agents/` hiện tại bộc lộ 4 điểm nghẽn cản trở tự động hóa:

1. **Quy trình từng bước còn mỏng & dùng chuẩn cũ (`.agents/workflows/*.md`):** Toàn bộ các giai đoạn (`/wayfinder`, `/grill-with-docs`, `/to-spec`, `/to-tickets`, `/writing-plans`, `/implement`, `/code-review`, `/diagnosing-bugs`) đang chỉ là những đoạn tóm tắt 5–15 dòng lặp lại trong nhiều file workflow, thiếu biểu mẫu chuẩn (`templates/`), thiếu rubric chấm điểm và gây lãng phí context window.
2. **Thiếu hoàn toàn đội ngũ Specialist Subagents (`.agents/agents/` đang trống):** Mọi công việc từ trinh sát code, hỏi nghiệp vụ, viết Spec, viết Test, viết Code đến tự Review đều dồn vào 1 Agent duy nhất, dẫn đến *Context Pollution* (loãng ngữ cảnh) và *Self-Grading Bias* (người viết code tự chấm bài của chính mình).
3. **Đứt gãy tự động hóa trong Epic lớn:** Mô hình viết 1 file `plan.md` khổng lồ cho cả chục tickets ngay từ đầu dễ bị cắt cụt token và lệch chuẩn (*Plan Drift*) khi các ticket đầu thay đổi chữ ký hàm; đồng thời bỏ phí bộ công cụ mạnh đã cài sẵn (`chrome-devtools-plugin` MCP, `modern-web-guidance`, `run-workflow` song song).
4. **Thiếu hụt Rules trọng yếu & chốt chặn Runtime:** `AGENTS.md` chưa có bảng chỉ mục tới `.agents/rules/`; thiếu 4 Domain Rules sống còn (`modular-architecture`, `networking-and-query`, `routing-and-i18n`, `nextjs-rsc-and-hydration`); chưa chặn `fetch()`/`localStorage` trần ở tầng tính năng và chưa có `.agents/hooks.json` bảo vệ vòng lặp.

---

## 2. Solution

Triển khai kiến trúc đồng bộ gồm **4 trụ cột**:

1. **Composable 2-Tier Skills Architecture (`.agents/skills/`):**
   - Chuyển đổi 100% từ legacy `.agents/workflows/` sang chuẩn `.agents/skills/` hỗ trợ *Progressive Disclosure* và slash command trực tiếp `/<skill-name>`.
   - **Tầng 1 — 11 Atomic Phase Skills** (đi kèm `templates/` & `checklists/` chuẩn Trendify, nội địa hóa tinh hoa từ `mattpocock/skills` và `obra/superpowers`): `phase-recon`, `phase-wayfinder`, `phase-grill`, `phase-spec`, `phase-tickets`, `phase-plan`, `phase-implement`, `phase-review`, `phase-handoff`, `diagnosing-bugs`, `phase-triage`.
   - **Tầng 2 — 6 Thin Orchestrator Skills**: `flow-epic`, `flow-feature-large`, `flow-feature-medium`, `flow-feature-small`, `flow-bug`, `flow-triage`.
2. **Dây chuyền 8 Chặng `Epic Flow 2.0` (Wave-Driven Automation):**
   - Khép kín: `phase-recon` (tự động xuất `recon.md`) → `phase-wayfinder` (+ Mermaid & `/spike`, **Gate 1**) → `phase-spec` (+ tự động phản biện Red-Team `spec-critic`) → `phase-tickets` (Contract-First + Execution Waves DAG, **Gate 2**) → `phase-plan` (**JIT Per-Wave Micro-Plans** `plans/NN-plan.md` bám sát code thật của Wave liền trước) → `phase-implement` (chạy song song theo Wave trên `branch` worktree) → `phase-review` (Audit tĩnh 4 trục + **Live Browser QA** qua Chrome DevTools MCP) → `phase-handoff` (`verification-checklist.md` + kết tinh `docs/CONTEXT.md`, `docs/adr/`, `docs/learn/`).
3. **Đội hình 6 Specialist Subagents phân quyền chặt (`.agents/agents/*.md`):**
   - Phân tách theo Nguyên tắc Đặc quyền Tối thiểu: `codebase-scout` (Read-Only), `spec-critic` (Read-Only Red-Team), `slice-implementer` (Read/Write + Terminal, `branch` isolation), `qa-adversary` (`tests/` Write + Terminal), `code-auditor` (Read-Only + Static Checks), `browser-verifier` (Read-Only + Chrome DevTools MCP).
4. **Phòng thủ 3 Lớp "Defense-in-Depth" (`Rules + ESLint AST + Hooks < 200ms`):**
   - Hoàn thiện trọn bộ 11 Rules trong `.agents/rules/` + lập Bảng Chỉ Mục tinh gọn (`< 8KB`) tại `AGENTS.md`.
   - Mở rộng `eslint.config.mjs`: chặn `fetch()` trần, chặn `localStorage`/`sessionStorage` trực tiếp trong `src/app/**` & `src/modules/**`, và chặn import thọc sâu liên module ngoài cổng công khai `@<module>`.
   - Cấu hình `.agents/hooks.json` kèm 2 Node scripts (`< 50ms`, 0 dependency ngoài): `pre-tool-guard.mjs` chặn `--no-verify` / `git push --force` / `rm -rf` nguy hiểm, và `stop-guard.mjs` chặn để sót tag `[DEBUG-...]` trong `src/`.

---

## 3. User Stories

- **US-01 (Định tuyến tự động & Nạp ngữ cảnh tiết kiệm):** Là Developer của Trendify, khi tôi gửi một yêu cầu bất kỳ bằng ngôn ngữ tự nhiên, Agent mở đầu bằng `🎯 [ROUTER]`, chọn đúng `flow-*` trong `.agents/skills/`, và ở mỗi giai đoạn chỉ nạp đúng `SKILL.md` + `templates/` của giai đoạn đó mà không làm phình context window.
- **US-02 (Epic Flow 2.0 chuyên sâu, không hỏi mù & không lệch Plan):** Khi tôi khởi chạy một Epic phức tạp, Agent tự cử `codebase-scout` lập `recon.md` trước khi hỏi từng câu trong `phase-wayfinder`, tự gọi `spec-critic` phản biện `spec.md` trước khi trình tôi duyệt ở Gate 2, và sinh Micro-Plan JIT theo từng `Execution Wave` để các ticket sau luôn khớp 100% với code thật của Wave trước.
- **US-03 (Chạy song song & Chống vừa đá bóng vừa thổi còi):** Khi thực thi các vertical-slice tickets cùng một Wave, hệ thống có thể giao cho các `slice-implementer` độc lập, được kiểm thử phản biện bởi `qa-adversary` và được chấm điểm độc lập bởi `code-auditor`.
- **US-04 (Kiểm thử trình duyệt tự động bằng Chrome DevTools MCP):** Trước khi bàn giao tính năng UI/Auth, `browser-verifier` tự động dùng bộ 5 skills của `chrome-devtools-plugin` kiểm tra Cookie `guest_id`/JWT, Dark/Light OKLCH, Mobile/Desktop, Console/Network errors, A11y và LCP, giảm tối đa khối lượng test tay cho tôi.
- **US-05 (Hàng rào kỹ thuật tự động 3 lớp):** Nếu bất kỳ Agent nào viết `fetch()` trần, đọc `localStorage` trực tiếp trong module, import thọc sâu sang nội bộ module khác, dùng `--no-verify` hay để quên log `[DEBUG-xxxx]` trong `src/`, ESLint và Lifecycle Hooks sẽ tự động chặn lại kèm thông báo hướng dẫn sửa đúng chuẩn Trendify.

---

## 4. Implementation Decisions

### 4.1. Module & Customization Dependency Map

```mermaid
flowchart LR
    AGENTS["AGENTS.md<br/>(Router + Compact Index)"] --> Flows[".agents/skills/flow-*<br/>(6 Thin Orchestrators)"]
    AGENTS --> Rules[".agents/rules/*.md<br/>(11 Domain & Process Rules)"]
    AGENTS --> Subagents[".agents/agents/*.md<br/>(6 Specialist Subagents)"]
    Flows --> Phases[".agents/skills/phase-* & diagnosing-bugs<br/>(11 Atomic Phase Skills + templates/)"]
    Phases --> Subagents
    Subagents --> Installed["Installed Skills & MCP<br/>(vercel-react, modern-web, chrome-devtools x5)"]
    Hooks[".agents/hooks.json + hooks/*.mjs"] -.->|Runtime Guard| Subagents
    ESLint["eslint.config.mjs"] -.->|Static AST Guard| Src["src/app/** & src/modules/**"]
```

### 4.2. Shared Contracts & Conventions

1. **Chuẩn YAML Frontmatter cho Skills (`.agents/skills/<name>/SKILL.md`):**
   - `name`: kebab-case khớp chính xác tên thư mục (`flow-epic`, `phase-spec`...).
   - `description`: mô tả ngôi thứ ba rõ ràng **làm gì** và **khi nào kích hoạt** (dưới 300 ký tự).
   - Dung lượng mỗi `SKILL.md` giữ gọn `< 12KB`; biểu mẫu dài tách sang `templates/*.md` hoặc `checklists/*.md`.
2. **Chuẩn YAML Frontmatter cho Subagents (`.agents/agents/<name>.md`):**
   - Khai báo `name`, `description`, `subagent: true`, `mainAgent: false`, `model: inherit`.
   - Khóa rõ **Permission Contract** (Read-Only vs Write scope) và **Output Schema** ngay đầu System Prompt để dữ liệu trả về cho Main Orchestrator luôn ngắn gọn, có cấu trúc.
3. **Chuẩn cấu trúc `.scratch/<effort-slug>/` thống nhất cho Epic 2.0 & Feature Flows:**
   ```text
   .scratch/<effort-slug>/
     recon.md                        ← Output của phase-recon (codebase-scout)
     spec.md                         ← Output của phase-spec (đã qua spec-critic)
     verification-checklist.md       ← Output của phase-handoff
     tasks/
       00-map.md                     ← Wayfinder Map (Epic) hoặc Execution Wave Index
       01-decision-<slug>.md         ← Decision tickets (Epic)
       NN-ticket-<ID>-<slug>.md      ← Vertical-slice tickets (khai báo Wave & Blocked by)
     plans/
       ticket-<ID>-<slug>.plan.md    ← JIT Micro-Plans sinh theo từng Wave (hoặc plan.md cho Medium nhỏ)
   ```
4. **Ranh giới AST mới trong `eslint.config.mjs` (đã đối chiếu code thật trong `src/`):**
   - **Cross-Module Deep Import Ban (`src/modules/<currentMod>/**`):** Cấm mọi import dạng `@<otherMod>/*` và `@/modules/<otherMod>/*` (áp dụng cho cả `stores`, `components`, `hooks`, `services`, `utils`, `constants` nội bộ của module khác) — chỉ cho phép import qua cổng công khai `@<otherMod>` hoặc `@/modules/<otherMod>` (`index.ts`).
   - **Thin Routing Shell Boundary (`src/app/**`):** Giữ quyền cho `src/app/**` import `@<mod>`, `@<mod>/pages/*`, `@/modules/<mod>/pages/*`, `@<mod>/services/query*`, `@/modules/<mod>/services/query*` (phục vụ RSC Page & Server Prefetch không kéo `"use client"` barrel), nhưng cấm thọc vào `stores/*`, `components/*` nội bộ.
   - **Raw `fetch` & Direct Web Storage Ban (`src/app/**` & `src/modules/**`):**
     - Chặn gọi `fetch(...)` / `window.fetch(...)` / `globalThis.fetch(...)` trực tiếp → hướng dẫn dùng `httpClient` / `serverAdapter` / `browserAdapter` từ `@/networking`.
     - Chặn truy cập `localStorage` / `sessionStorage` (cả global lẫn `window.localStorage` / `window.sessionStorage`) → hướng dẫn dùng `createPersistedStore` từ `@/store` (các tầng hạ tầng `src/networking/**`, `src/store/**`, `src/utils/**`, `src/components/common/**` nằm ngoài phạm vi chặn này nên 100% tương thích ngược).
5. **Hợp đồng JSON I/O cho `.agents/hooks.json`:**
   - Do working directory khi chạy hook là thư mục chứa `hooks.json` (`.agents/`), các lệnh dùng đường dẫn tương đối `node ./hooks/pre-tool-guard.mjs` và `node ./hooks/stop-guard.mjs` (timeout `5` giây, thực chạy `< 50ms`).
   - `PreToolUse` (`matcher: "run_command"`): đọc `toolCall.args.CommandLine` từ `stdin` JSON; trả `{"decision": "deny", "reason": "..."}` nếu phát hiện `--no-verify`, `git push --force` / `git push -f`, hoặc `rm -rf` nhắm vào gốc dự án/`src`/`tests`/`.git`; ngược lại trả `{"decision": "allow"}`.
   - `Stop`: đọc `terminationReason` và `workspacePaths` từ `stdin` JSON; chỉ kiểm tra khi `terminationReason === "NO_TOOL_CALL"`; dùng `git status --porcelain -- src/` lấy danh sách file đang sửa trong `src/` và kiểm tra chuỗi `[DEBUG-`; nếu còn sót trả `{"decision": "continue", "reason": "..."}`, nếu sạch trả `{"decision": "allow"}`.

### 4.3. Migration Plan (Từ `.agents/workflows/` sang `.agents/skills/`)

1. Tạo đầy đủ 11 Atomic Phase Skills và 6 Thin Orchestrator Skills trong `.agents/skills/` trước.
2. Cập nhật Bảng Định Tuyến tại `AGENTS.md` và `.agents/rules/workflow-enforcement.md` trỏ sang `.agents/skills/flow-*/SKILL.md`.
3. Xóa sạch 6 file legacy trong `.agents/workflows/*.md` (lịch sử đã được bảo toàn trong Git) để tránh tồn tại song song 2 nguồn sự thật gây nhiễu bộ nạp của Antigravity.

### 4.4. Red-Team Pre-Mortem Self-Audit (`spec-critic` Check)

| # | Rủi ro tiềm ẩn | Giải pháp đã khóa trong Spec |
|---|---|---|
| 1 | `AGENTS.md` quá dài vượt ngưỡng `24KB` hoặc ăn mòn `20,000` tokens budget | Giữ `AGENTS.md` dưới `8KB` (chỉ chứa Router + Bảng Chỉ Mục); toàn bộ nội dung dài nằm trong `.agents/skills/` (Progressive Disclosure). |
| 2 | ESLint rule mới làm gãy code hiện hữu ở `src/app/[locale]/(main)/layout.tsx` hoặc `src/config/{routes,i18n}.ts` | Đã quét thực tế `src/`: giới hạn rule chặn `fetch`/Web Storage ở `src/app/**` & `src/modules/**`, giữ quyền import `services/query*` cho `src/app/**`, không ảnh hưởng `src/config/**`, `src/networking/**`, `src/store/**`. |
| 3 | Hook `Stop` gây vòng lặp vô tận khi phiên dừng do lỗi hoặc người dùng bấm Cancel | Chỉ kích hoạt kiểm tra khi `terminationReason === "NO_TOOL_CALL"` và chỉ quét các file đang modified trong `src/`. |
| 4 | Lỗi sai đường dẫn working directory khi chạy `.agents/hooks.json` | Đặt scripts tại `.agents/hooks/*.mjs`, gọi `node ./hooks/<script>.mjs` và định vị repo root qua `path.resolve(import.meta.dirname, "..", "..")`. |
| 5 | Link tương đối bị đứt gãy sau khi xóa `.agents/workflows/*.md` | Bổ sung bài Integration Test tự động quét 100% markdown links trong `AGENTS.md` và toàn bộ `.agents/**`. |

---

## 5. Testing Decisions

Toàn bộ các thay đổi cấu hình, ESLint AST, Lifecycle Hooks và hệ thống Markdown Skills/Agents/Rules đều được kiểm thử tự động trong `tests/governance/` và `tests/integration/`:

| Seam | Test Files | Chiến lược kiểm thử |
|---|---|---|
| **1. Domain Rules & ESLint AST Boundaries** | `tests/governance/rules-and-eslint.test.ts` | Chạy ESLint `Linter` / `ESLint` programmatic API trên các đoạn code giả lập trong `src/modules/feed/test.tsx` và `src/app/[locale]/page.tsx` để xác nhận: (a) báo lỗi khi gọi `fetch()`, `localStorage`, hoặc import `@auth/services/api`; (b) PASS khi import cổng công khai `@auth` hoặc dùng `createPersistedStore` tại `src/store/`. Kiểm tra sự tồn tại và các mục bắt buộc của đủ 11 file trong `.agents/rules/`. |
| **2. Lifecycle Hooks Runtime I/O** | `tests/governance/lifecycle-hooks.test.ts` | Thực thi thật `node .agents/hooks/pre-tool-guard.mjs` và `stop-guard.mjs` qua `execFileSync` với các payload `stdin` JSON chuẩn Antigravity (`allow` lệnh thường, `deny` lệnh `--no-verify` / `git push --force`, kiểm tra thời gian chạy `< 200ms`, kiểm tra `Stop` bỏ qua khi `terminationReason !== "NO_TOOL_CALL"`). |
| **3. Specialist Subagents Roster** | `tests/governance/subagents-roster.test.ts` | Parse YAML frontmatter & nội dung của đủ 6 files trong `.agents/agents/*.md`, xác nhận quyền Read-Only vs Write-Scope, `subagent: true`, `model: inherit`, và liên kết đúng các MCP/Workspace skills. |
| **4. Atomic Phase Skills & Templates** | `tests/governance/discovery-planning-skills.test.ts`, `tests/governance/execution-verification-skills.test.ts` | Kiểm tra đủ 11 Atomic Phase Skills (`SKILL.md` frontmatter, giới hạn kích thước `< 12KB`, sự tồn tại và cấu trúc chuẩn của toàn bộ file trong `templates/` & `checklists/`). |
| **5. End-to-End Ecosystem Integrity** | `tests/integration/agentic-ecosystem-integrity.test.ts` | Kiểm tra 6 Orchestrator `flow-*` skills, giới hạn dung lượng `AGENTS.md` (`< 8KB`), xác nhận `.agents/workflows/` legacy đã được dọn sạch, và **quét 100% đường dẫn tương đối Markdown** trên toàn bộ `AGENTS.md` + `.agents/**` đảm bảo 0 broken links. |
