# Micro-Plan — Ticket 02: Đội Hình 6 Specialist Subagents Phân Quyền Chặt (`.agents/agents/*.md`)

- **Ticket:** [`../tasks/06-ticket-02-specialist-subagents-roster.md`](../tasks/06-ticket-02-specialist-subagents-roster.md)
- **Wave:** Wave 2 — Parallel Track A

---

## 1. File Structure (Disjoint Track A)

| File | Hành động | Trách nhiệm |
|---|---|---|
| `.agents/agents/codebase-scout.md` | Create | Subagent Read-Only trinh sát AST/modules/ADRs, xuất `Blast-Radius Snapshot` ≤ 2KB |
| `.agents/agents/spec-critic.md` | Create | Subagent Read-Only Red-Team phản biện Spec trên 5 trục tử huyệt của Trendify |
| `.agents/agents/slice-implementer.md` | Create | Subagent Read/Write + Sandbox Terminal thực thi 1 Vertical-Slice Ticket theo TDD |
| `.agents/agents/qa-adversary.md` | Create | Subagent Write giới hạn `tests/` & `.scratch/`, dựng Feedback Loop & Edge-case Tests độc lập |
| `.agents/agents/code-auditor.md` | Create | Subagent Read-Only kiểm định tĩnh `git diff` theo 4 trục (`BLOCKER`/`WARNING`/`NIT`) |
| `.agents/agents/browser-verifier.md` | Create | Subagent Read-Only + Chrome DevTools MCP 5 skills kiểm thử trình duyệt sống |
| `tests/governance/subagents-roster.test.ts` | Create | Vitest kiểm tra YAML frontmatter, phân quyền Least Privilege, skills wiring & 0 dead links |

---

## 2. Exact YAML Frontmatter & Structure Contract

Mỗi file `.agents/agents/<name>.md` PHẢI bắt đầu bằng:

```yaml
---
name: <exact-kebab-name>
description: <concise 1-2 sentence description in third-person stating what it does and when to delegate to it>
subagent: true
mainAgent: false
model: inherit
---
```

Và thân bài Markdown gồm đủ 5 phần chuyên sâu:
1. `## 1. Vai Trò & Ranh Giới Quyền Hạn (Permission Boundary)` — ghi rõ `STRICT READ-ONLY` hoặc phạm vi được phép ghi (`tests/` vs `src/ + tests/`).
2. `## 2. Bộ Kỹ Năng & Quy Chuẩn Bắt Buộc Kích Hoạt` — liên kết tương đối chính xác tới các file có thật trong `../rules/*.md` hoặc `../skills/vercel-react-best-practices/SKILL.md` (hoặc gọi tên các built-in/plugin skills như `modern-web-guidance`, `chrome-devtools`, `cookie-debugging`, `a11y-debugging`, `debug-optimize-lcp`, `memory-leak-debugging` dưới dạng inline code `` `skill-name` ``, KHÔNG tạo markdown link giả tới plugin ngoài repo).
3. `## 3. Quy Trình Tác Chiến Từng Bước (Execution Protocol)` — chi tiết từng bước thực thi tự động.
4. `## 4. Điều Cấm Kỵ Tuyệt Đối (Hard Anti-Patterns)` — chống Self-Grading Bias, chống vượt rào.
5. `## 5. Định Dạng Báo Cáo Trả Về (Output Contract)` — biểu mẫu Markdown cô đọng trả về cho Main Orchestrator.

---

## 3. Review Focus (5 Failure Modes)

1. Đường dẫn tương đối từ `.agents/agents/*.md` sang `.agents/rules/*.md` phải là `../rules/<file>.md` (không phải `./rules/`).
2. Không đặt markdown link `[...](...)` tới các plugin cài ngoài `~/.gemini/config/plugins/` (dùng backticks `` `chrome-devtools` `` để không bị tính là broken relative link).
3. `model` trong frontmatter bắt buộc là `inherit`.
4. Dung lượng mỗi file từ `2KB` đến `12KB` — đủ sâu sắc để tự động hóa, không sơ sài.
5. Không chạm vào bất kỳ file nào ngoài `.agents/agents/` và `tests/governance/subagents-roster.test.ts`.

---

## 4. TDD Steps

- [ ] Step 1: Viết `tests/governance/subagents-roster.test.ts`
- [ ] Step 2: Chạy `npx vitest run tests/governance/subagents-roster.test.ts` → Xác nhận **FAIL (Red)**
- [ ] Step 3: Tạo đủ 6 files `.agents/agents/*.md`
- [ ] Step 4: Chạy `npx vitest run tests/governance/subagents-roster.test.ts` → Xác nhận **PASS (Green)**
