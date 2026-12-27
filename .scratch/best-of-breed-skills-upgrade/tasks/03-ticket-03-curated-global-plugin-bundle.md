# Ticket 03: Đóng Gói Global Plugin Đa Dự Án `~/.gemini/config/plugins/best-of-breed-workflows/`

- **Execution Wave:** Wave 2 (Global Packaging — chạy độc lập ngoài repo)
- **Blocked by:** Ticket 01, Ticket 02
- **Blocks:** None
- **Spec:** [`../spec.md`](../spec.md)
- **User Stories:** US-05

---

## Vertical Slice Scope

1. **Khởi tạo gói Global Plugin chuẩn Antigravity tại `~/.gemini/config/plugins/best-of-breed-workflows/`:**
   - `plugin.json`: khai báo hợp lệ (`name: "best-of-breed-workflows"`, `displayName`, `description`, `version: "1.0.0"`, `disabled: true`, `suggestedPrompts` 3 gợi ý). Đặt `"disabled": true` mặc định để khi mở dự án Trendify sẽ hoàn toàn tắt, không gây trùng lặp; khi sang dự án khác người dùng bật 1 click trong **Skills & Customizations**.
   - `README.md`: hướng dẫn sử dụng ngắn gọn cho người dùng.
2. **Biên soạn đủ 8 Skills Tinh Hoa Trung Lập Ngôn Ngữ (Project-Agnostic — dùng được cho mọi ngôn ngữ Python, Go, TS, Rust, React...):**
   - `skills/wayfinder/SKILL.md` *(Matt Pocock — Epic Decision Map & Fog of War)*
   - `skills/grill-me/SKILL.md` *(Matt Pocock — Codebase-First Design-Tree Interview)*
   - `skills/to-spec/SKILL.md` *(Matt Pocock — Zero-Ambiguity Technical PRD)*
   - `skills/to-tickets/SKILL.md` *(Matt Pocock — Vertical Tracer-Bullet Slices)*
   - `skills/writing-plans/SKILL.md` *(Superpowers — 2–5m Bite-Sized Zero-Context Plans & 5 Failure Modes)*
   - `skills/tdd/SKILL.md` *(Hybrid — Iron Law Delete-First + 1-Test-At-A-Time Public Seams + Rationalization Table)*
   - `skills/systematic-debugging/SKILL.md` *(Hybrid — 1-Line Repro Loop + 3-Strike Stop + Rationalization Table)*
   - `skills/verification-before-completion/SKILL.md` *(Superpowers — Fresh Evidence Gate + Subagent Distrust + Rationalization Table)*
3. **Verification Check:**
   - Kiểm tra cấu trúc JSON của `plugin.json` và YAML frontmatter của đủ 8 `SKILL.md` (cùng kiểm tra xung đột tên plugin qua inventory nếu Language Server khả dụng).

---

## Definition of Done
- [x] `plugin.json` và đủ 8 `skills/*/SKILL.md` tồn tại hợp lệ tại `~/.gemini/config/plugins/best-of-breed-workflows/` với `"disabled": true` mặc định
- [x] Toàn bộ test suite của repo Trendify (`npx vitest run`) vẫn xanh 100%
