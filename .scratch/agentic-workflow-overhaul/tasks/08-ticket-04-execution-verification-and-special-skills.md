# Ticket 04: Nhóm 5 Atomic Phase Skills Nửa Sau Dây Chuyền (Thực Thi → Review & Live Browser QA → Bàn Giao + Bug/Triage)

- **Execution Wave:** Wave 2 (Parallel Track C — chạy song song với Ticket 02 & Ticket 03)
- **Blocked by:** Ticket 01
- **Blocks:** Ticket 05
- **Spec:** [`../spec.md`](../spec.md)
- **User Stories:** US-01, US-03, US-04

---

## Vertical Slice Scope

1. **Xây dựng 5 Atomic Phase Skills thực thi, kiểm định & chuyên biệt trong `.agents/skills/`:**
   - `.agents/skills/phase-implement/`:
     - `SKILL.md`: Quy trình thực thi Vertical-Slice TDD (Red → Green → Refactor) trên fresh context; mẫu điều phối song song theo Wave qua `run_workflow` (`workspace: "branch"`) với `slice-implementer` và kiểm thử chéo với `qa-adversary`; cổng khóa Wave (`tsc --noEmit` + `npm run lint` + `npx vitest run`).
   - `.agents/skills/phase-review/`:
     - `SKILL.md`: Quy trình kiểm định kép độc lập sau khi code xong — chạy song song `code-auditor` (tĩnh) và `browser-verifier` (động qua Chrome DevTools MCP).
     - `checklists/audit-4-axis.md`: Rubric chấm điểm 4 trục (*Spec & ADR, Modular & Clean Code, Security & Cookie, React 19 Perf & OKLCH Design System*).
     - `checklists/browser-qa-mcp.md`: Kịch bản kiểm thử trình duyệt tự động bằng 5 skills của `chrome-devtools-plugin` (`chrome-devtools`, `cookie-debugging`, `a11y-debugging`, `debug-optimize-lcp`, `memory-leak-debugging`).
   - `.agents/skills/phase-handoff/`:
     - `SKILL.md`: Quy trình xuất `verification-checklist.md` (kèm bằng chứng tự động) và **Knowledge Crystallization** (đồng bộ `docs/CONTEXT.md`, chuyển trạng thái `Accepted` cho `docs/adr/`, và sinh bài viết vào `docs/learn/` khi có kiến trúc nền mới).
     - `templates/verification-checklist.template.md`.
   - `.agents/skills/diagnosing-bugs/`:
     - `SKILL.md`: Quy trình 6 bước chuẩn `mattpocock/skills` nội địa hóa cho Trendify (*Build 1-Line Feedback Loop → Reproduce & Minimize → Max 3 Falsifiable Hypotheses → Instrument `[DEBUG-xxxx]` → Regression Test Red-Green → Cleanup & Verify*), tích hợp `cookie-debugging` / `memory-leak-debugging` / `chrome-devtools` khi gặp lỗi trình duyệt.
   - `.agents/skills/phase-triage/`:
     - `SKILL.md` + `templates/triage-report.template.md`: State machine phân loại tồn đọng (`needs-triage` → `ready-for-agent` / `ready-for-human` / `needs-info` / `wontfix`) và định tuyến sang flow tương ứng sau khi duyệt.
2. **Acceptance Tests:**
   - Tạo `tests/governance/execution-verification-skills.test.ts`: kiểm tra frontmatter `name`/`description`, giới hạn kích thước `< 12KB`, sự tồn tại và đầy đủ nội dung của các file trong `templates/` & `checklists/`, cùng liên kết tới bộ Chrome DevTools MCP skills.

---

## Definition of Done
- [x] `npx vitest run tests/governance/execution-verification-skills.test.ts` — 100% PASS
- [x] `npx tsc --noEmit` — 0 errors
- [x] `npm run lint` — 0 errors
