# Ticket 03: Nhóm 6 Atomic Phase Skills Nửa Đầu Dây Chuyền (Khám Phá → Đặc Tả → Chia Wave → Lập Plan) & Bộ Templates

- **Execution Wave:** Wave 2 (Parallel Track B — chạy song song với Ticket 02 & Ticket 04)
- **Blocked by:** Ticket 01
- **Blocks:** Ticket 05
- **Spec:** [`../spec.md`](../spec.md)
- **User Stories:** US-01, US-02

---

## Vertical Slice Scope

1. **Xây dựng 6 Atomic Phase Skills đầu nguồn trong `.agents/skills/` (nội địa hóa tinh hoa `mattpocock/skills` + `obra/superpowers` cho Trendify):**
   - `.agents/skills/phase-recon/`:
     - `SKILL.md`: Quy trình cử `codebase-scout` quét modules, ADRs, `CONTEXT.md`, `eslint.config.mjs` trước khi phỏng vấn.
     - `templates/recon.template.md`: Biểu mẫu `Blast-Radius & Reusable Assets Snapshot`.
   - `.agents/skills/phase-wayfinder/`:
     - `SKILL.md`: Quy trình lập bản đồ quyết định từng câu hỏi (cấu trúc 4 phần bắt buộc), vẽ sơ đồ Mermaid State/Sequence, nhánh `/spike` thử nghiệm nháp trên branch tạm, quản lý Fog of War và khóa cứng tại Approval Gate 1.
     - `templates/map.template.md` & `templates/decision.template.md`.
   - `.agents/skills/phase-grill/`:
     - `SKILL.md`: Quy trình phỏng vấn phản biện 2 chế độ — *Fast Confirm (1–2 câu)* cho Feature Nhỏ (kèm ngưỡng leo thang tự động) và *Deep Socratic Loop (từng câu 4 phần)* cho Feature Vừa/Lớn, cập nhật `docs/CONTEXT.md` & `docs/adr/`.
   - `.agents/skills/phase-spec/`:
     - `SKILL.md`: Quy trình tổng hợp `spec.md` chuẩn Trendify + **bước bắt buộc gọi `spec-critic` chạy Red-Team Pre-Mortem 5 trục** và tự vá Spec trước khi chuyển pha.
     - `templates/spec.template.md`: Biểu mẫu đặc tả có sẵn các mục kiểm tra RSC/Client boundary, Identity (`guest_id`/JWT), Zustand 4-gate, Route tier, i18n và Testing seams.
   - `.agents/skills/phase-tickets/`:
     - `SKILL.md`: Quy tắc cắt Vertical Tracer-Bullet Slices (Schema → API → Store/Hook → UI → Test), khóa cứng Ticket `01` cho Shared Contracts, và thuật toán gom nhóm **Execution Waves DAG** để chạy song song.
     - `templates/ticket.template.md`.
   - `.agents/skills/phase-plan/`:
     - `SKILL.md`: Cơ chế **Just-In-Time Per-Wave Micro-Planning** (đọc code thật vừa pass ở Wave trước để sinh `plans/ticket-<ID>-<slug>.plan.md` cho Wave hiện tại, chống *Plan Drift*), chia bước 2–5 phút kèm exact signatures, TDD 5 bước và 5 Failure Modes.
     - `templates/micro-plan.template.md`.
2. **Acceptance Tests:**
   - Tạo `tests/governance/discovery-planning-skills.test.ts`: kiểm tra frontmatter `name`/`description`, giới hạn kích thước `< 12KB` mỗi `SKILL.md`, sự tồn tại và các section bắt buộc của toàn bộ 7 file templates đi kèm.

---

## Definition of Done
- [x] `npx vitest run tests/governance/discovery-planning-skills.test.ts` — 100% PASS
- [x] `npx tsc --noEmit` — 0 errors
- [x] `npm run lint` — 0 errors
