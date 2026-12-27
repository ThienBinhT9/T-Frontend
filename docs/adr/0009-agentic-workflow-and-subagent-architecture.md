# ADR 0009: Kiến Trúc Hệ Sinh Thái Agentic Engineering (Composable Skills, Epic 2.0, Specialist Subagents & Defense-in-Depth Governance)

- **Trạng thái:** Accepted
- **Ngày:** 2026-11-27
- **Wayfinder Map:** [`.scratch/agentic-workflow-overhaul/tasks/00-map.md`](../../.scratch/agentic-workflow-overhaul/tasks/00-map.md)

---

## 1. Bối Cảnh (Context)

Dự án Trendify (Next.js 16, React 19, Modular Architecture hướng tới ~500,000 MAU) đã thiết lập bộ định tuyến task tại `AGENTS.md` và 7 rules nền tảng. Tuy nhiên, khi vận hành thực tế cho các tính năng lớn và Epic, hệ thống bộc lộ 4 điểm nghẽn:
1. Các file `.agents/workflows/*.md` thuộc chuẩn cũ (legacy), nhồi chung mô tả rút gọn của mọi giai đoạn vào một nơi khiến từng bước bị sơ sài, trùng lặp và thiếu biểu mẫu (templates) để tự động hóa.
2. Chưa có các Specialist Subagents (`.agents/agents/*.md`) để cô lập ngữ cảnh và tách bạch vai trò viết code với phản biện/kiểm thử (*Self-Grading Bias*).
3. Chưa khai thác các công cụ mạnh đã cài sẵn (Chrome DevTools MCP, `modern-web-guidance`, `run-workflow` song song) vào quy trình kiểm chứng tự động, đồng thời mô hình 1 file `plan.md` khổng lồ dễ gây lệch chuẩn (*Plan Drift*) khi Epic kéo dài nhiều tickets.
4. Thiếu 4 Domain Rules cốt lõi (`modular-architecture`, `networking-and-query`, `routing-and-i18n`, `nextjs-rsc-and-hydration`), thiếu bảng chỉ mục tại `AGENTS.md`, và thiếu chốt chặn tự động qua `hooks.json`.

---

## 2. Các Quyết Định Kiến Trúc (Decisions)

### 2.1. Kiến Trúc Lắp Ghép 2 Tầng Trên Chuẩn `.agents/skills/` (Decision #01)
- Chuẩn hóa toàn bộ hệ thống quy trình sang `.agents/skills/` để tận dụng cơ chế *Progressive Disclosure* (chỉ nạp chi tiết kỹ thuật của giai đoạn đang chạy, giữ context window sạch) và hỗ trợ gọi trực tiếp qua slash command `/<skill-name>`.
- Tách thành 2 tầng rõ rệt:
  1. **Atomic Phase Skills (`phase-*` & chuyên biệt):** Chứa quy trình chi tiết từng bước, `templates/` và `checklists/` riêng cho từng giai đoạn.
  2. **Thin Orchestrator Skills (`flow-*`):** Đóng vai trò State Machine mỏng điều phối thứ tự các Phase Skills, phân công Subagent và kiểm soát Approval Gates cho từng cỡ task (`epic`, `feature-large`, `feature-medium`, `feature-small`, `bug`, `triage`).

### 2.2. Chuỗi 8 Chặng `Epic Flow 2.0` & Cơ Chế Lập Plan Theo Đợt Sóng JIT (Decision #02)
- Xây dựng bộ **11 Atomic Phase Skills** dùng chung toàn dự án (`phase-recon`, `phase-wayfinder`, `phase-grill`, `phase-spec`, `phase-tickets`, `phase-plan`, `phase-implement`, `phase-review`, `phase-handoff`, `diagnosing-bugs`, `phase-triage`).
- Bổ sung 4 chốt kiểm soát chất lượng tự động cho `flow-epic`:
  1. **Trinh sát đầu nguồn (`phase-recon`):** Tự động xuất `.scratch/<slug>/recon.md` trước khi phỏng vấn để nắm chắc AST/modules/ADRs hiện hữu.
  2. **Red-Team Pre-Mortem trong `phase-spec`:** Phản biện độc lập tìm 5 nhóm kịch bản lỗi kiến trúc trước khi đưa ra cổng duyệt.
  3. **Just-In-Time Per-Wave Micro-Plan (`phase-plan`):** Thay thế mô hình 1 file `plan.md` khổng lồ viết trước toàn cục bằng các file `plans/NN-<ticket>.plan.md` sinh theo từng Đợt sóng thực thi (`Execution Wave`) dựa trên code thật vừa pass ở Wave trước, loại bỏ hoàn toàn lỗi *Plan Drift* và tràn token.
  4. **Live Browser QA (`phase-review`) & Knowledge Crystallization (`phase-handoff`):** Tích hợp kiểm thử trực tiếp trên trình duyệt và đồng bộ tri thức ngược về `docs/CONTEXT.md`, `docs/adr/`, `docs/learn/`.

### 2.3. Đội Hình 6 Specialist Subagents & Chiến Lược Nội Địa Hóa Skills (Decision #03)
- Tổ chức **6 Specialist Subagents** tại `.agents/agents/*.md` theo ranh giới quyền hạn (Least Privilege) và tương thích hoàn toàn với kiến trúc Vertical-Slice Tickets:
  1. `codebase-scout` (Read-Only): Trinh sát AST/modules/ADRs tạo `recon.md`.
  2. `spec-critic` (Read-Only): Red-Team phản biện Spec trước cổng duyệt.
  3. `slice-implementer` (Read/Write + Terminal, `branch` isolation): Thực thi từng lát cắt dọc theo TDD.
  4. `qa-adversary` (Write giới hạn `tests/` + Terminal): Tái hiện bug bằng Feedback Loop và viết Integration/Edge-case tests độc lập.
  5. `code-auditor` (Read-Only + Check Commands): Kiểm định tĩnh 4 trục trên `git diff`.
  6. `browser-verifier` (Read-Only + Chrome DevTools MCP): Kiểm định động UI, Cookie `guest_id`/JWT, Dark Mode, Responsive, A11y & LCP trên trình duyệt.
- Tích hợp 100% các plugins đã cài sẵn và nội địa hóa các kỹ thuật từ `mattpocock/skills` + `obra/superpowers` trực tiếp vào 11 Phase Skills thay vì cài thô gây lệch quy chuẩn dự án.

### 2.4. Kiến Trúc Phòng Thủ 3 Lớp — Domain Rules, ESLint AST & Lifecycle Hooks (Decision #04)
- **Lớp 1 (Markdown Rules & Index):** Bổ sung 4 Domain Rules mới (`modular-architecture.md`, `networking-and-query.md`, `routing-and-i18n.md`, `nextjs-and-performance.md`) nâng tổng số lên 11 Rules, đồng thời lập Bảng Chỉ Mục tập trung tại `AGENTS.md` (giữ gọn dưới ngân sách `20,000` tokens).
- **Lớp 2 (Static AST Governance):** Mở rộng `eslint.config.mjs` chặn `fetch()` trần, chặn `localStorage`/`sessionStorage` trực tiếp trong `src/app/**` & `src/modules/**`, và bảo vệ biên công khai `@<module>`.
- **Lớp 3 (Lightweight Runtime Hooks `< 200ms`):** Cấu hình `.agents/hooks.json` với `PreToolUse` chặn các cờ vượt rào (`--no-verify`, `git push --force`, `rm -rf` nguy hiểm) và `Stop` kiểm tra nhanh không để sót tag `[DEBUG-...]` trong `src/`.

---

## 3. Hệ Quả (Consequences)

- **Tích cực:**
  - Xóa bỏ hoàn toàn tình trạng "quy trình sơ sài trên giấy"; mỗi giai đoạn có biểu mẫu và tiêu chí kiểm chứng tự động rõ ràng.
  - Giảm mạnh token tiêu thụ mỗi lượt nhờ *Progressive Disclosure* và cô lập ngữ cảnh qua 6 Subagents chuyên trách.
  - Chặn tự động từ gốc các lỗi vi phạm kiến trúc (raw `fetch`, lộ `localStorage`, xuyên thủng module boundary, sót mã debug) bằng ESLint AST + Hooks dưới `200ms`.
- **Đánh đổi & Kiểm soát:**
  - Cần duy trì đồng bộ danh mục tại `AGENTS.md` khi thêm module/skill mới (được chuẩn hóa ngay trong `phase-handoff`).
