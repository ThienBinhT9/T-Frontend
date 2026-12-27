# Micro-Plan — Ticket 03: 6 Atomic Phase Skills Nửa Đầu Dây Chuyền & Bộ 7 Templates

- **Ticket:** [`../tasks/07-ticket-03-discovery-and-planning-phase-skills.md`](../tasks/07-ticket-03-discovery-and-planning-phase-skills.md)
- **Wave:** Wave 2 — Parallel Track B

---

## 1. File Structure (Disjoint Track B)

| File | Hành động | Trách nhiệm |
|---|---|---|
| `.agents/skills/phase-recon/SKILL.md` | Create | Quy trình trinh sát đầu nguồn với `codebase-scout` |
| `.agents/skills/phase-recon/templates/recon.template.md` | Create | Biểu mẫu `recon.md` (Blast-Radius, Reusable Primitives, Constraints) |
| `.agents/skills/phase-wayfinder/SKILL.md` | Create | Quy trình lập bản đồ quyết định từng câu, Mermaid State/Sequence, `/spike` nháp, Gate 1 |
| `.agents/skills/phase-wayfinder/templates/map.template.md` | Create | Biểu mẫu `00-map.md` chuẩn Epic 2.0 |
| `.agents/skills/phase-wayfinder/templates/decision.template.md` | Create | Biểu mẫu `NN-decision-<slug>.md` |
| `.agents/skills/phase-grill/SKILL.md` | Create | Phỏng vấn 2 chế độ: Fast (1–2 câu, Feature Nhỏ) & Deep Socratic (4 phần/câu, Vừa/Lớn) |
| `.agents/skills/phase-spec/SKILL.md` | Create | Tổng hợp `spec.md` + bắt buộc kích hoạt `spec-critic` Red-Team 5 trục và tự vá |
| `.agents/skills/phase-spec/templates/spec.template.md` | Create | Biểu mẫu `spec.md` chuẩn Trendify (RSC, Cookie/Auth, Zustand 4-gate, Route tier, i18n, Seams) |
| `.agents/skills/phase-tickets/SKILL.md` | Create | Cắt Vertical Tracer-Bullet Slices + khóa Ticket 01 Contracts + gom nhóm Execution Waves DAG + Gate 2 |
| `.agents/skills/phase-tickets/templates/ticket.template.md` | Create | Biểu mẫu `NN-ticket-<ID>-<slug>.md` |
| `.agents/skills/phase-plan/SKILL.md` | Create | Cơ chế JIT Per-Wave Micro-Planning (`plans/ticket-*.plan.md`), 2–5 phút/step, TDD 5 bước, 5 Failure Modes |
| `.agents/skills/phase-plan/templates/micro-plan.template.md` | Create | Biểu mẫu `ticket-<ID>-<slug>.plan.md` |
| `tests/governance/discovery-planning-skills.test.ts` | Create | Vitest kiểm tra frontmatter, kích thước `< 12KB`, templates đầy đủ & 0 broken links |

---

## 2. Exact YAML Frontmatter & Link Rules

Mỗi `SKILL.md` bắt đầu bằng:

```yaml
---
name: <phase-name>
description: >-
  <Mô tả ngắn gọn ngôi thứ ba: skill làm gì và kích hoạt ở giai đoạn nào>
---
```

- Đường dẫn từ `.agents/skills/<skill>/SKILL.md`:
  - Tới template cùng skill: `[recon.template.md](./templates/recon.template.md)`
  - Tới rule trong `.agents/rules/`: `[workflow-enforcement.md](../../rules/workflow-enforcement.md)`
  - Tới `docs/CONTEXT.md`: `[CONTEXT.md](../../../docs/CONTEXT.md)`
  - Tới subagent `.agents/agents/` (chỉ dùng backticks `` `codebase-scout` `` hoặc đảm bảo đúng `../../agents/<name>.md`).

---

## 3. Review Focus (5 Failure Modes)

1. Tuyệt đối không viết sơ sài 20 dòng — mỗi `SKILL.md` phải là cẩm nang vận hành chi tiết 100–200 dòng (nhưng `< 12KB`) đủ để Agent tự động hóa mượt mà không cần đoán mò.
2. Mọi link tương đối `[...](./...)` / `[...](../...)` trong `SKILL.md` phải trỏ tới file có thật (chú ý trong `templates/*.template.md` nếu có ví dụ link giả định của `.scratch/` thì bọc trong fenced code block ```` ```markdown ```` hoặc inline code để trình quét link không coi là broken link!).
3. Nội địa hóa sâu các kỹ thuật của `mattpocock/skills` (One-question Socratic loop, Fog of War, Tracer-bullet slices) và `obra/superpowers` (Bite-sized 2–5m TDD steps, 5 Failure Modes) gắn liền với Next.js 16, Zustand v5, OKLCH, `tests/` mirror của Trendify.
4. Khóa cứng Hard Stop Invariant tại Gate 1 (`phase-wayfinder`) và Gate 2 (`phase-tickets`).
5. Không chạm vào bất kỳ file nào ngoài 6 thư mục skill trên và `tests/governance/discovery-planning-skills.test.ts`.

---

## 4. TDD Steps

- [ ] Step 1: Viết `tests/governance/discovery-planning-skills.test.ts`
- [ ] Step 2: Chạy `npx vitest run tests/governance/discovery-planning-skills.test.ts` → Xác nhận **FAIL (Red)**
- [ ] Step 3: Tạo 6 `SKILL.md` và 7 file `templates/*.template.md`
- [ ] Step 4: Chạy `npx vitest run tests/governance/discovery-planning-skills.test.ts` → Xác nhận **PASS (Green)**
