# Ticket 02: Đội Hình 6 Specialist Subagents Phân Quyền Chặt (`.agents/agents/*.md`)

- **Execution Wave:** Wave 2 (Parallel Track A — chạy song song với Ticket 03 & Ticket 04)
- **Blocked by:** Ticket 01
- **Blocks:** Ticket 05
- **Spec:** [`../spec.md`](../spec.md)
- **User Stories:** US-02, US-03, US-04

---

## Vertical Slice Scope

1. **Thiết lập 6 Specialist Subagents trong `.agents/agents/` với chuẩn YAML Frontmatter (`subagent: true`, `mainAgent: false`, `model: inherit`):**
   - `.agents/agents/codebase-scout.md` *(Strict Read-Only)*: Trinh sát AST, modules, `docs/adr/`, `docs/CONTEXT.md`, `eslint.config.mjs`; trả về báo cáo tóm tắt phạm vi ảnh hưởng (`Blast-Radius Snapshot` ≤ 2KB) phục vụ `phase-recon` và tra cứu giữa luồng.
   - `.agents/agents/spec-critic.md` *(Strict Read-Only — Red-Team Architect)*: Phản biện độc lập bản `spec.md` (và `00-map.md`) trên 5 trục rủi ro của Trendify (*Next.js 16 RSC/Hydration, `guest_id`/JWT & bão `401`, Cross-module boundary & Zustand 4-gate, Performance/Waterfall ~500k MAU, Edge UX states*), trả về bảng lỗ hổng cụ thể để vá trước cổng duyệt.
   - `.agents/agents/slice-implementer.md` *(Read/Write + Sandbox Terminal — Isolated `branch` Worktree)*: Nhận đúng 1 Vertical-Slice Ticket + 1 Micro-Plan trong fresh context; bắt buộc kích hoạt `vercel-react-best-practices`, `modern-web-guidance` và các Domain Rules liên quan; thực thi nghiêm ngặt TDD Red → Green → Refactor và chỉ báo hoàn tất khi `tsc`, `eslint`, `vitest` đều xanh.
   - `.agents/agents/qa-adversary.md` *(Write giới hạn ở `tests/` & `.scratch/` + Terminal)*: Chuyên dựng Feedback Loop 1 dòng tái hiện bug cho `diagnosing-bugs` và viết các bài Integration / Edge-case Tests độc lập dựa trên Spec (không nhìn theo lối mòn của `slice-implementer`).
   - `.agents/agents/code-auditor.md` *(Read-Only + Static Check Commands)*: Kiểm định tĩnh toàn bộ `git diff` độc lập theo 4 trục (*Spec & ADR Compliance, Modular Boundary & Clean Code, Security & Cookie, React 19 Perf & Design System OKLCH*), phân loại `BLOCKER` / `WARNING` / `NIT` kèm `file:line`.
   - `.agents/agents/browser-verifier.md` *(Read-Only Code + Chrome DevTools MCP)*: Điều khiển trực tiếp bộ 5 skills của `chrome-devtools-plugin` (`chrome-devtools`, `cookie-debugging`, `a11y-debugging`, `debug-optimize-lcp`, `memory-leak-debugging`) kiểm tra sống trên trình duyệt (Cookie `guest_id`/JWT, luồng `401` Auth Dialog, Light/Dark OKLCH, Responsive `375px`/`768px`/`1440px`, `VI ↔ EN`, Console/Network 0 lỗi, A11y & LCP).
2. **Acceptance Tests:**
   - Tạo `tests/governance/subagents-roster.test.ts`: kiểm tra sự tồn tại của đủ 6 subagents, parse YAML frontmatter hợp lệ, kiểm tra ràng buộc quyền hạn (Read-Only vs Write), định dạng Output Contract và sự kết nối tới đúng các skills/rules của dự án.

---

## Definition of Done
- [x] `npx vitest run tests/governance/subagents-roster.test.ts` — 100% PASS
- [x] `npx tsc --noEmit` — 0 errors
- [x] `npm run lint` — 0 errors
