# Decision 03: Đội Hình Tinh Nhuệ 6 Specialist Subagents & Chiến Lược Tích Hợp Skills

- **Trạng thái:** ✅ Resolved (Option B)
- **Ngày chốt:** 2026-11-27

---

## Quyết định đã chốt

1. **Thiết lập 6 Specialist Subagents trong `.agents/agents/*.md` phân quyền theo Nguyên tắc Đặc quyền Tối thiểu (Least Privilege):**
   - `codebase-scout` *(Strict Read-Only)*: Trinh sát đầu nguồn cho `phase-recon` và tra cứu nhanh giữa luồng; trả về báo cáo tóm tắt phạm vi ảnh hưởng (~1–2KB) giữ sạch context của Main Orchestrator.
   - `spec-critic` *(Strict Read-Team Read-Only)*: Phản biện độc lập bản `spec.md` (và `00-map.md`) trên 5 tử huyệt của Trendify (*RSC/Hydration mismatch, `guest_id`/JWT & bão `401`, lộ biên `@<module>/*` & Zustand 4-gate, RSC Waterfall/Bundle, Edge UI states*).
   - `slice-implementer` *(Read/Write + Terminal — Isolated `branch` Worktree)*: Thực thi trọn vẹn 1 Vertical-Slice Ticket theo Micro-Plan trong fresh context; hỗ trợ chạy song song nhiều bản thể cùng Wave qua `run_workflow`; bắt buộc xanh `tsc` + `eslint` + `vitest`.
   - `qa-adversary` *(Write giới hạn ở `tests/` & `.scratch/` + Terminal)*: Xây Feedback Loop 1 dòng cho `diagnosing-bugs` và viết Integration / Edge-case Tests độc lập dựa trên Spec để chống *Self-Grading Bias*.
   - `code-auditor` *(Read-Only + Check Commands)*: Kiểm định tĩnh toàn bộ `git diff` trên 4 trục (*Spec & ADR Compliance, Modular Boundary & Clean Code, Security & Cookie, Performance React 19 & Design System OKLCH*).
   - `browser-verifier` *(Read-Only Code + Chrome DevTools MCP)*: Kiểm định động trên trình duyệt thật bằng bộ 5 skills của `chrome-devtools-plugin` (Cookie `guest_id`/JWT, Auth Dialog `401`, Light/Dark OKLCH, Mobile/Desktop, Console/Network 0 lỗi, A11y & LCP).
2. **Chiến lược tích hợp Skills ("Khai thác 100% Plugins cài sẵn + Nội địa hóa tinh hoa `skills.sh`"):**
   - Nối trực tiếp các skills đã cài sẵn (`vercel-react-best-practices`, `modern-web-guidance`, `chrome-devtools`, `cookie-debugging`, `a11y-debugging`, `debug-optimize-lcp`, `memory-leak-debugging`, `generative_ui`, `run-workflow`) vào đúng Phase Skill và Subagent tương ứng.
   - Không cài thô (raw install) từ `skills.sh`; chắt lọc và "Trendify-hóa" các kỹ thuật từ `mattpocock/skills` và `obra/superpowers` thẳng vào 11 Atomic Phase Skills (bám sát `.scratch/`, `tests/` mirror, Next.js 16, Zustand v5, OKLCH).
