# Micro-Plans — Tickets 01, 02 & 03: Best-of-Breed Iron Laws & Global Plugin

- **Spec:** [`../spec.md`](../spec.md)
- **Tickets:** `01-ticket-01`, `02-ticket-02`, `03-ticket-03`

---

## 1. File Structure & Byte Cap Plan (`< 12,000` bytes cho mọi SKILL.md & Subagent)

| File | Hành động | Nội dung cốt lõi |
|---|---|---|
| `.agents/skills/phase-grill/SKILL.md` | Modify | Thêm `CODEBASE-FIRST IRON LAW`, `Design-Tree Traversal` và bảng `Common Rationalizations` |
| `.agents/skills/phase-wayfinder/SKILL.md` | Modify | Thêm `CODEBASE-FIRST IRON LAW` & bảng `Common Rationalizations` gọn sắc (giữ `< 12KB`) |
| `.agents/skills/phase-plan/SKILL.md` | Modify | Thêm `Zero-Context Engineer Standard` & bảng `Common Rationalizations` |
| `.agents/skills/phase-implement/SKILL.md` | Modify | Thêm `THE TDD IRON LAW` (Delete-First), `One-Test-At-A-Time` và bảng 6 `Common Rationalizations` |
| `.agents/skills/diagnosing-bugs/SKILL.md` | Modify | Thêm `THE DEBUGGING IRON LAW`, `3-Strike Architectural Stop Rule` và bảng `Common Rationalizations` |
| `.agents/skills/phase-review/SKILL.md` | Modify | Thêm `Anti-Sycophancy Rule` & `Subagent Distrust Gate` |
| `.agents/skills/phase-handoff/SKILL.md` | Modify | Thêm `THE VERIFICATION IRON LAW` (5-Step Gate Function) & bảng `Common Rationalizations` |
| `.agents/agents/slice-implementer.md` | Modify | Thêm `THE TDD IRON LAW` (Delete-First) & `One-Test-At-A-Time` (giữ `< 12KB`) |
| `.agents/agents/qa-adversary.md` | Modify | Thêm `3-Strike Architectural Stop` & `Public Seam Only` (giữ `< 12KB`) |
| `.agents/agents/code-auditor.md` | Modify | Thêm `Anti-Sycophancy & Evidence-First Iron Law` (giữ `< 12KB`) |
| `tests/governance/*.test.ts` | Modify | Bổ sung các assertions khóa cứng Iron Laws & Anti-Rationalization Tables |
| `~/.gemini/config/plugins/best-of-breed-workflows/**` | Create | `plugin.json` (`disabled: true`) + `README.md` + 8 curated project-agnostic `SKILL.md` |

---

## 2. Review Focus (5 Failure Modes)

1. Vượt trần `12,000` bytes ở `phase-wayfinder/SKILL.md` hoặc `slice-implementer.md` → Viết bảng chống ngụy biện súc tích, cô đọng từng chữ và kiểm tra bằng `wc -c` + Vitest.
2. Trùng tên plugin Global → Đặt tên duy nhất `best-of-breed-workflows` với `"disabled": true` mặc định.
3. Gắn nhầm đặc thù Trendify vào Global Plugin → Toàn bộ 8 skills trong `~/.gemini/config/plugins/best-of-breed-workflows/` viết 100% trung lập ngôn ngữ/framework để chạy tốt trên mọi dự án Python/Go/Rust/React.
4. Sót trường top-level lạ trong `plugin.json` → Chỉ dùng đúng các trường chuẩn của Antigravity (`name`, `displayName`, `description`, `version`, `disabled`, `suggestedPrompts`).
5. Broken markdown links khi thêm bảng mới → Không thêm link giả định ngoài code block; chạy lại full E2E link scanner.

---

## 3. TDD Steps

- [ ] Step 1: Viết assertions mới vào 3 file `tests/governance/*.test.ts`
- [ ] Step 2: Chạy `npx vitest run tests/governance/` → Xác nhận **FAIL (Red)**
- [ ] Step 3: Cấy Iron Laws & Anti-Rationalization Tables vào 7 Skills + 3 Subagents; tạo Global Plugin tại `~/.gemini/config/plugins/best-of-breed-workflows/`
- [ ] Step 4: Chạy `npx vitest run` + `npm run lint` + `npx tsc --noEmit` + verify Global Plugin → Xác nhận **PASS (Green)**
