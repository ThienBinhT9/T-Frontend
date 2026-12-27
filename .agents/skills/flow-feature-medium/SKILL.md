---
name: flow-feature-medium
description: >-
  Luồng điều phối Feature Vừa trong phạm vi 1 module (thêm màn hình mới, luồng
  CRUD hoàn chỉnh, 2–5 vertical-slice tickets). Dừng duyệt sau Spec & Tickets.
---

# Orchestrator Flow: Feature Vừa Trong 1 Module (`flow-feature-medium`)

> **Kích hoạt khi:** Xây dựng màn hình mới, tính năng hoàn chỉnh hoặc luồng CRUD nằm gọn trong **1 module duy nhất**, quy mô **2–5 vertical-slice tickets**, không phá vỡ hợp đồng của module khác.
> **Approval Gate:** **🛑 Dừng sau `phase-spec` & `phase-tickets`** — chờ User duyệt bằng văn bản.

---

## 1. Chuỗi Điều Phối 6 Chặng Gọn Sắc

| Chặng | Atomic Phase Skill | Thực Thi Bởi | Đầu Ra Chuẩn (`.scratch/<slug>/`) |
|---|---|---|---|
| **1. Phỏng vấn phản biện** | [phase-grill](../phase-grill/SKILL.md) *(Chế độ Deep)* | Main Orchestrator *(có thể gọi [codebase-scout](../../agents/codebase-scout.md) nếu module lớn)* | Hỏi từng câu 4 phần, cập nhật `docs/CONTEXT.md` / `docs/adr/` nếu cần |
| **2. Đặc tả** | [phase-spec](../phase-spec/SKILL.md) | Main Orchestrator *(gọi [spec-critic](../../agents/spec-critic.md) nếu có Auth/Hydration phức tạp)* | `spec.md` đầy đủ 5 phần bắt buộc |
| **3. Cắt Tickets dọc** | [phase-tickets](../phase-tickets/SKILL.md) | Main Orchestrator | `tasks/01-ticket-*.md`..`0N-ticket-*.md` → **🛑 DỪNG DUYỆT (`"Bạn duyệt không?"`)** |
| **4. Lập Plan TDD** | [phase-plan](../phase-plan/SKILL.md) | Main Orchestrator | `plans/ticket-*.plan.md` (với 2–3 tickets nhỏ có thể sinh gọn trong 1 lượt) |
| **5. Thực thi TDD** | [phase-implement](../phase-implement/SKILL.md) | Main Orchestrator hoặc [slice-implementer](../../agents/slice-implementer.md) | Code chuẩn RSC/OKLCH/Zod + Vitest xanh + `tsc` + `eslint` |
| **6. Review & Bàn giao** | [phase-review](../phase-review/SKILL.md) → [phase-handoff](../phase-handoff/SKILL.md) | [code-auditor](../../agents/code-auditor.md) + [browser-verifier](../../agents/browser-verifier.md) | Báo cáo kiểm định + `verification-checklist.md` |

---

## 2. Quy Tắc Trọng Tâm

- Giữ `phase-grill` → `phase-spec` → `phase-tickets` liền mạch trong **cùng 1 context window** theo [workflow-enforcement.md](../../rules/workflow-enforcement.md).
- Khi thực thi UI mới, bắt buộc kết hợp [vercel-react-best-practices](../vercel-react-best-practices/SKILL.md), `modern-web-guidance`, [ui-and-design-system.md](../../rules/ui-and-design-system.md) và [routing-and-i18n.md](../../rules/routing-and-i18n.md) (đồng bộ cả `.vi.json` & `.en.json`).
