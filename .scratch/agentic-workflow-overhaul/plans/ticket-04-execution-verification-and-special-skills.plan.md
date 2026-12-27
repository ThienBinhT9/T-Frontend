# Micro-Plan — Ticket 04: 5 Atomic Phase Skills Nửa Sau Dây Chuyền (Thực Thi → Review & Live Browser QA → Bàn Giao + Bug/Triage)

- **Ticket:** [`../tasks/08-ticket-04-execution-verification-and-special-skills.md`](../tasks/08-ticket-04-execution-verification-and-special-skills.md)
- **Wave:** Wave 2 — Parallel Track C

---

## 1. File Structure (Disjoint Track C)

| File | Hành động | Trách nhiệm |
|---|---|---|
| `.agents/skills/phase-implement/SKILL.md` | Create | Thực thi TDD Red-Green-Refactor, chạy song song theo Wave (`run_workflow` / `slice-implementer` + `qa-adversary`), cổng khóa Wave |
| `.agents/skills/phase-review/SKILL.md` | Create | Kiểm định kép độc lập: Static Audit (`code-auditor`) + Live Browser QA (`browser-verifier`) |
| `.agents/skills/phase-review/checklists/audit-4-axis.md` | Create | Rubric chấm điểm 4 trục (Spec/ADR, Modular/Clean Code, Security/Cookie, React 19 Perf & OKLCH) |
| `.agents/skills/phase-review/checklists/browser-qa-mcp.md` | Create | Kịch bản tự động hóa 5 skills Chrome DevTools MCP (`chrome-devtools`, `cookie-debugging`, `a11y-debugging`, `debug-optimize-lcp`, `memory-leak-debugging`) |
| `.agents/skills/phase-handoff/SKILL.md` | Create | Xuất `verification-checklist.md` + Knowledge Crystallization (`docs/CONTEXT.md`, `docs/adr/`, `docs/learn/`) |
| `.agents/skills/phase-handoff/templates/verification-checklist.template.md` | Create | Biểu mẫu bàn giao 2 phần: Đã Test Tự Động (CLI + Browser MCP) & Cần Test Thủ Công tinh gọn |
| `.agents/skills/diagnosing-bugs/SKILL.md` | Create | Quy trình 6 bước Feedback Loop (`mattpocock/skills` nội địa hóa Trendify + `[DEBUG-xxxx]` cleanup) |
| `.agents/skills/phase-triage/SKILL.md` | Create | State machine phân loại tồn đọng & khóa cứng tại Approval Gate Triage |
| `.agents/skills/phase-triage/templates/triage-report.template.md` | Create | Biểu mẫu bảng báo cáo & xếp hạng ưu tiên Triage |
| `tests/governance/execution-verification-skills.test.ts` | Create | Vitest kiểm tra frontmatter, kích thước `< 12KB`, checklists/templates & kết nối MCP skills |

---

## 2. Exact YAML Frontmatter & Link Rules

- Mỗi `SKILL.md` có YAML frontmatter `name` (khớp tên thư mục) và `description` rõ ràng, dung lượng từ `2.5KB` đến `< 12KB`.
- Đường dẫn từ `.agents/skills/<skill>/SKILL.md` tới `.agents/rules/<rule>.md` là `../../rules/<rule>.md`; tới `vercel-react-best-practices` là `../vercel-react-best-practices/SKILL.md`.
- Khi gọi tên các plugin/built-in skills bên ngoài repo (`chrome-devtools`, `cookie-debugging`, `a11y-debugging`, `debug-optimize-lcp`, `memory-leak-debugging`, `modern-web-guidance`, `run-workflow`, `generative_ui`), viết trong backticks `` `skill-name` `` (không dùng markdown file link để tránh broken relative path).
- Trong các file `templates/*.template.md`, ví dụ link giả định bọc trong code block nếu cần để không tạo dead link.

---

## 3. Review Focus (5 Failure Modes)

1. `phase-implement` phải chỉ rõ cách dùng `run-workflow` / song song hóa các tickets cùng Wave trên `workspace: "branch"` khi không đụng file, và bắt buộc xóa mọi tag `[DEBUG-xxxx]` trước khi kết thúc (khớp với `stop-guard.mjs`).
2. `phase-review` phải tách bạch rõ khi nào bắt buộc kích hoạt `browser-verifier` (mọi thay đổi UI, Routing, Cookie/Auth, Theme, Performance) vs chỉ chạy `code-auditor` (thay đổi thuần types/configs nội bộ không giao diện).
3. `diagnosing-bugs` phải khóa cứng nguyên tắc **CẤM đọc code đoán mò trước khi dựng xong Feedback Loop 1 dòng chạy đỏ (Red)**.
4. `phase-handoff` phải hướng dẫn rõ tiêu chí khi nào cần đúc kết thêm bài viết chuyên sâu vào `docs/learn/NN-<topic>-deep-dive.md`.
5. Không chạm vào bất kỳ file nào ngoài 5 thư mục skill trên và `tests/governance/execution-verification-skills.test.ts`.

---

## 4. TDD Steps

- [ ] Step 1: Viết `tests/governance/execution-verification-skills.test.ts`
- [ ] Step 2: Chạy `npx vitest run tests/governance/execution-verification-skills.test.ts` → Xác nhận **FAIL (Red)**
- [ ] Step 3: Tạo 5 `SKILL.md` cùng 2 `checklists/*.md` và 2 `templates/*.template.md`
- [ ] Step 4: Chạy `npx vitest run tests/governance/execution-verification-skills.test.ts` → Xác nhận **PASS (Green)**
