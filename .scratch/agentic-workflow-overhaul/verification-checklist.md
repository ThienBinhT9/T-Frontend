# Verification Checklist: Hệ Sinh Thái Agentic Engineering Thế Hệ 2 (`agentic-workflow-overhaul`)

- **Spec:** [`spec.md`](./spec.md)
- **Wayfinder Map:** [`tasks/00-map.md`](./tasks/00-map.md)
- **ADR Chính thức:** [`docs/adr/0009-agentic-workflow-and-subagent-architecture.md`](../../docs/adr/0009-agentic-workflow-and-subagent-architecture.md)
- **Deep-Dive Doc:** [`docs/learn/08-agentic-engineering-architecture-deep-dive.md`](../../docs/learn/08-agentic-engineering-architecture-deep-dive.md)

---

## ✅ Phần A — Đã Test Tự Động (Agent Đã Verify 100%)

- [x] **Full Test Suite (`npx vitest run`)**: `53/53` test files PASS (`229/229` tests xanh 100%, bao gồm toàn bộ 6 file kiểm thử quản trị & tích hợp mới).
- [x] **TypeScript Strict (`npx tsc --noEmit`)**: `0 errors`.
- [x] **ESLint AST Governance (`npm run lint`)**: `0 errors` trên toàn bộ codebase hiện tại.
- [x] **ESLint Programmatic Boundary Tests (`tests/governance/rules-and-eslint.test.ts`)**:
  - Chặn chính xác `fetch()` trần trong `src/modules/**` & `src/app/**`.
  - Chặn chính xác `localStorage` / `sessionStorage` trực tiếp ở tầng tính năng.
  - Chặn chính xác import thọc sâu liên module (`@auth/services/api` từ `feed`), cho phép cổng công khai (`@/modules/profile`).
- [x] **Lifecycle Hooks Runtime Contract (`tests/governance/lifecycle-hooks.test.ts`)**:
  - `pre-tool-guard.mjs` phản hồi `< 100ms`, chặn cứng `--no-verify`, `git push --force`, `rm -rf src/...`, cho phép dọn `.scratch/...`.
  - `stop-guard.mjs` phản hồi `< 100ms`, kiểm tra sót tag `[DEBUG-...]` khi `terminationReason === "NO_TOOL_CALL"`, bỏ qua an toàn khi `USER_CANCELED`.
- [x] **6 Specialist Subagents Schema & Least Privilege (`tests/governance/subagents-roster.test.ts`)**:
  - Xác nhận YAML frontmatter chuẩn (`subagent: true`, `mainAgent: false`, `model: inherit`), ranh giới Read-Only vs Write-Scope và kết nối đủ 5 Chrome DevTools MCP skills.
- [x] **18 Workspace Skills + Templates + Checklists & 0 Broken Links (`tests/integration/agentic-ecosystem-integrity.test.ts`)**:
  - Đủ 6 Orchestrator Flows (`flow-*`), 11 Atomic Phase Skills (`phase-*`, `diagnosing-bugs`) + `vercel-react-best-practices`.
  - `AGENTS.md` tinh gọn dưới `8.5KB` (`< 24KB` cap cho toàn bộ 11 rules).
  - Đã dọn sạch 100% file legacy trong `.agents/workflows/` và quét 100% markdown relative links đạt **0 broken links**.

---

## 🧪 Phần B — Cần Kiểm Tra / Trải Nghiệm Thực Tế (User Verify)

### 1. Khởi động lại phiên / kiểm tra nhận diện Customizations trên UI Antigravity
- [ ] Mở bảng **Skills & Customizations** (hoặc gõ `/` trên khung chat mới) để kiểm tra danh sách 6 `flow-*` skills, 11 `phase-*` skills và 6 Specialist Subagents (`codebase-scout`, `spec-critic`, `slice-implementer`, `qa-adversary`, `code-auditor`, `browser-verifier`) hiển thị đầy đủ. *(Một số mục mới tạo trong `.agents/agents/` hoặc `.agents/hooks.json` sẽ được nạp đầy đủ nhất ở cuộc hội thoại mới hoặc sau khi reload cửa sổ).*

### 2. Chạy thử nghiệm thực chiến 1 Task mẫu
- [ ] **Test luồng Nhỏ (`flow-feature-small`):** Thử prompt thêm 1 key dịch thuật hoặc chỉnh nhẹ 1 component lá → quan sát Agent mở đầu bằng `🎯 [ROUTER]` (`Workflow: flow-feature-small`) và hỏi xác nhận nhanh 1–2 câu.
- [ ] **Test luồng Epic 2.0 (`flow-epic`):** Khi bắt đầu phân hệ lớn tiếp theo (ví dụ: *Marketplace Listing & Storefront* hoặc *Feed Post Creation*), quan sát Agent tự cử `codebase-scout` lập `.scratch/<slug>/recon.md` trước khi đặt câu hỏi đầu tiên của `phase-wayfinder`, và tự gọi `spec-critic` phản biện `spec.md` trước cổng duyệt Gate 2!
