---
name: flow-feature-large
description: >-
  Luồng điều phối Feature Lớn đa module (Multi-session, ≥ 2 modules, hướng đi đã
  khá rõ nhưng có tương tác liên module phức tạp). Dừng duyệt sau Spec & Tickets.
---

# Orchestrator Flow: Feature Lớn Đa Module (`flow-feature-large`)

> **Kích hoạt khi:** Tính năng rõ mục tiêu nhưng chạm từ **≥ 2 modules**, có hợp đồng liên module (shared types, cross-module queries/events), dự kiến **6–15 vertical-slice tickets**.
> **Khác với `flow-epic`:** Đích đến đã rõ (không cần lập Wayfinder Map nhiều vòng), đi thẳng từ Trinh sát sang Phỏng vấn sâu `phase-grill`.
> **Approval Gate:** **🛑 Dừng sau `phase-spec` & `phase-tickets`** — chờ User duyệt bằng văn bản.

---

## 1. Chuỗi Điều Phối 7 Chặng

| Chặng | Atomic Phase Skill | Subagent Hỗ Trợ | Đầu Ra Chuẩn (`.scratch/<slug>/`) |
|---|---|---|---|
| **1. Trinh sát** | [phase-recon](../phase-recon/SKILL.md) | [codebase-scout](../../agents/codebase-scout.md) | `recon.md` (tập trung vào biên giao tiếp giữa các modules) |
| **2. Phỏng vấn sâu** | [phase-grill](../phase-grill/SKILL.md) *(Chế độ Deep)* | Main Orchestrator | Chốt từng câu hỏi 4 phần, cập nhật `docs/CONTEXT.md` & `docs/adr/` |
| **3. Đặc tả & Phản biện** | [phase-spec](../phase-spec/SKILL.md) | [spec-critic](../../agents/spec-critic.md) | `spec.md` (đã qua Red-Team 5 trục & kiểm tra backward compatibility) |
| **4. Cắt Tickets & Waves** | [phase-tickets](../phase-tickets/SKILL.md) | Main Orchestrator | `tasks/NN-ticket-*.md` (Wave DAG) → **🛑 DỪNG DUYỆT (`"Bạn duyệt không?"`)** |
| **5. JIT Wave Plan & Impl** | [phase-plan](../phase-plan/SKILL.md) → [phase-implement](../phase-implement/SKILL.md) | [slice-implementer](../../agents/slice-implementer.md) + [qa-adversary](../../agents/qa-adversary.md) | `plans/ticket-*.plan.md` + Code `src/` + Tests `tests/` xanh từng Wave |
| **6. Kiểm định Kép** | [phase-review](../phase-review/SKILL.md) | [code-auditor](../../agents/code-auditor.md) ∥ [browser-verifier](../../agents/browser-verifier.md) | Audit 4 trục trên toàn bộ diff + Live Browser QA |
| **7. Bàn giao** | [phase-handoff](../phase-handoff/SKILL.md) | Main Orchestrator | `verification-checklist.md` + đồng bộ ADRs / `docs/learn/` |

---

## 2. Lưu Ý Quản Trị Ngữ Cảnh & Ranh Giới Liên Module

- Tuân thủ nghiêm ngặt [modular-architecture.md](../../rules/modular-architecture.md): Ticket `01` luôn thiết lập Shared Types (`src/types/`) hoặc cổng xuất công khai `@<module>` (`index.ts`) trước khi các modules con chạy song song ở Wave 2.
- Nếu phiên làm việc tiến gần ngưỡng ~150k tokens tại ranh giới giữa hai Wave, khuyến nghị `/compact` trước khi bắt đầu Wave kế tiếp.
