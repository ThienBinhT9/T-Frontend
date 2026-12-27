---
name: flow-epic
description: >-
  Luồng điều phối Epic Flow 2.0 (8 chặng tự động hóa theo Đợt sóng thực thi).
  Kích hoạt khi gặp bài toán lớn mù mịt, thiết kế mới từ đầu (greenfield), hoặc
  refactor đa module phức tạp có nhiều quyết định kiến trúc chưa rõ.
---

# Orchestrator Flow: Epic / Greenfield 2.0 (`flow-epic`)

> **Kích hoạt khi:** Bài toán phức tạp còn nhiều sương mù, kiến trúc nền mới, hoặc tác động sâu từ ≥ 3 modules mà chưa chốt được toàn bộ quyết định ngay từ đầu.
> **Approval Gates (2 cổng khóa cứng):**
> - **🛑 Gate 1:** Dừng sau `phase-wayfinder` (chờ User duyệt Bản đồ quyết định `00-map.md`).
> - **🛑 Gate 2:** Dừng sau `phase-spec` + `phase-tickets` (chờ User duyệt `spec.md` & Đồ thị Đợt sóng `Execution Waves DAG`).

---

## 1. Ma Trận Điều Phối 8 Chặng Khép Kín (State Machine)

Ở mỗi chặng, Main Orchestrator **CHỈ NẠP** đúng `SKILL.md` (và `templates/` / `checklists/`) của chặng hiện tại để giữ context window luôn sắc bén:

| Chặng | Atomic Phase Skill | Subagent Chủ Lực | Đầu Ra Chuẩn (`.scratch/<slug>/`) | Cổng Chuyển Pha |
|---|---|---|---|---|
| **1. Trinh sát** | [phase-recon](../phase-recon/SKILL.md) | [codebase-scout](../../agents/codebase-scout.md) *(Read-Only)* | `recon.md` (Blast-Radius ≤ 2KB) | Tự động sang Chặng 2 |
| **2. Lập bản đồ** | [phase-wayfinder](../phase-wayfinder/SKILL.md) | Main Orchestrator (+ `slice-implementer` nếu chạy `/spike`) | `tasks/00-map.md`, `01-decision-*.md`, `docs/adr/` | **🛑 DỪNG — GATE 1 (`"Bạn duyệt không?"`)** |
| **3. Đặc tả & Phản biện** | [phase-spec](../phase-spec/SKILL.md) | Main Orchestrator → [spec-critic](../../agents/spec-critic.md) *(Red-Team 5 trục)* | `spec.md` (đã tự vá lỗ hổng từ `spec-critic`) | Tự động sang Chặng 4 |
| **4. Cắt Tickets & Waves** | [phase-tickets](../phase-tickets/SKILL.md) | Main Orchestrator | `tasks/NN-ticket-<ID>-<slug>.md` + cập nhật Waves DAG tại `00-map.md` | **🛑 DỪNG — GATE 2 (`"Bạn duyệt không?"`)** |
| **5. Lập Micro-Plan (JIT)** | [phase-plan](../phase-plan/SKILL.md) | Main Orchestrator *(chạy đầu mỗi Wave)* | `plans/ticket-<ID>-<slug>.plan.md` + `plan.md` | Bám code thật vừa pass ở Wave trước |
| **6. Thực thi Song song** | [phase-implement](../phase-implement/SKILL.md) | [slice-implementer](../../agents/slice-implementer.md) + [qa-adversary](../../agents/qa-adversary.md) | Code trong `src/` + Tests trong `tests/` | Khóa Wave: `tsc` + `eslint` + `vitest` = 0 lỗi |
| **7. Kiểm định Kép** | [phase-review](../phase-review/SKILL.md) | [code-auditor](../../agents/code-auditor.md) ∥ [browser-verifier](../../agents/browser-verifier.md) | Báo cáo Audit 4 trục + Live Browser QA (Chrome DevTools MCP) | 0 `BLOCKER` trên cả code & trình duyệt |
| **8. Bàn giao & Kết tinh** | [phase-handoff](../phase-handoff/SKILL.md) | Main Orchestrator | `verification-checklist.md` + `docs/CONTEXT.md`, `docs/adr/`, `docs/learn/` | Hoàn tất Epic |

---

## 2. Quy Tắc Vận Hành Sống Còn Của `flow-epic`

### 2.1. Chống Hỏi Mù Ở Đầu Nguồn (`phase-recon` → `phase-wayfinder`)
1. Ngay khi phân loại là `Epic`, ủy quyền ngầm cho [codebase-scout](../../agents/codebase-scout.md) xuất `.scratch/<slug>/recon.md` để nắm toàn bộ modules, ADRs hiện hữu và ràng buộc ESLint.
2. Bước vào [phase-wayfinder](../phase-wayfinder/SKILL.md): tuân thủ tuyệt đối quy tắc **1 lượt = ĐÚNG 1 CÂU HỎI 4 phần** theo [workflow-enforcement.md](../../rules/workflow-enforcement.md). Kết hợp vẽ sơ đồ Mermaid State/Sequence (hoặc dùng `generative_ui`) cho các luồng phức tạp.
3. Khi Fog of War = `0%`, dừng cứng tại **Approval Gate 1**. **CẤM** tạo `spec.md` hay tickets trước khi User gõ lệnh duyệt.

### 2.2. Chốt Chặn Red-Team Tự Động Trước Gate 2 (`phase-spec` → `spec-critic`)
1. Sau khi User duyệt Gate 1, tổng hợp `spec.md` theo [phase-spec](../phase-spec/SKILL.md).
2. **BẮT BUỘC** gọi [spec-critic](../../agents/spec-critic.md) kiểm tra độc lập trên 5 tử huyệt của Trendify (*RSC/Hydration, `guest_id`/JWT & `401`, Cross-module boundary & Zustand 4-gate, Waterfall/Bundle ~500k MAU, Edge UX states*).
3. Tự cập nhật `spec.md` vá triệt để các lỗ hổng do `spec-critic` chỉ ra, sau đó chạy [phase-tickets](../phase-tickets/SKILL.md) gom các lát cắt dọc thành **Execution Waves (`Wave 1`, `Wave 2 [Parallel]`, `Wave 3`...)** và dừng cứng tại **Approval Gate 2**.

### 2.3. Vòng Lặp Đợt Sóng (JIT Wave Loop & Parallel Subagents)
Sau khi User duyệt Gate 2, **KHÔNG** viết trước code mẫu cho toàn bộ 10–15 tickets cùng lúc (tránh *Plan Drift*). Thực thi lặp theo từng Wave `W = 1..K`:
1. Đọc trạng thái code thật hiện tại → chạy [phase-plan](../phase-plan/SKILL.md) sinh các file `plans/ticket-*.plan.md` cho riêng các tickets thuộc `Wave W`.
2. Nếu `Wave W` có nhiều tickets độc lập không chạm trùng file: khởi chạy song song các bản thể [slice-implementer](../../agents/slice-implementer.md) (qua `invoke_subagent` song song hoặc `run-workflow` với `workspace="branch"` khi có nguy cơ đụng vùng chung), kết hợp [qa-adversary](../../agents/qa-adversary.md) kiểm tra edge-cases.
3. Cuối mỗi Wave, chạy cổng kiểm tra bắt buộc:
   ```bash
   npx tsc --noEmit && npm run lint && npx vitest run
   ```
   Chỉ khi xanh 100% mới chuyển sang lập JIT Micro-Plan cho `Wave W + 1`.

### 2.4. Kiểm Định Cuối & Kết Tinh Tri Thức (`phase-review` → `phase-handoff`)
- Khởi chạy song song [code-auditor](../../agents/code-auditor.md) (quét `git diff` 4 trục) và [browser-verifier](../../agents/browser-verifier.md) (nếu Epic có thay đổi UI, Routing, Cookie/Auth, Theme hoặc Performance — dùng bộ 5 skills `chrome-devtools`, `cookie-debugging`, `a11y-debugging`, `debug-optimize-lcp`, `memory-leak-debugging`).
- Khóa sổ bằng [phase-handoff](../phase-handoff/SKILL.md): tạo `.scratch/<slug>/verification-checklist.md`, chuyển trạng thái ADR sang `Accepted`, và đúc kết bài viết chuyên sâu vào `docs/learn/` nếu Epic tạo ra kiến trúc nền mới.

### 2.5. Giao Thức Xử Lý Khi Bị Bác Bỏ Tại Cổng Duyệt (`Gate Rejection Protocol`)
- **Từ chối tại Gate 1 (`00-map.md`):** Giữ nguyên tại [phase-wayfinder](../phase-wayfinder/SKILL.md) — mở lại Decision Ticket cần sửa kèm kiểm tra hiệu ứng Domino (`Cascade Impact Check`), chạy nhánh thử nghiệm `/spike` nếu cần số liệu chứng minh, hoặc dọn nháp ADR & hạ cấp xuống [flow-feature-medium](../flow-feature-medium/SKILL.md) nếu User thu hẹp phạm vi về 1 module.
- **Từ chối tại Gate 2 (`spec.md` & Waves DAG):** Tuyệt đối không sinh `plans/*`; nếu chỉ lệch cách chia việc thì cắt lại ở [phase-tickets](../phase-tickets/SKILL.md); nếu đổi yêu cầu kỹ thuật thì lùi về [phase-spec](../phase-spec/SKILL.md) (chạy lại [spec-critic](../../agents/spec-critic.md)); nếu đổi kiến trúc nền thì lùi về [phase-wayfinder](../phase-wayfinder/SKILL.md).
