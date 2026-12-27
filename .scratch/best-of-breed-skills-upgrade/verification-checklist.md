# Verification Checklist: Cấy Lõi Thép Best-of-Breed & Global Plugin (`best-of-breed-skills-upgrade`)

- **Spec:** [`spec.md`](./spec.md)
- **Plan:** [`plans/tickets-01-to-03.plan.md`](./plans/tickets-01-to-03.plan.md)

---

## ✅ Phần 1 — Đã Kiểm Chứng Tự Động (`Fresh Verification Evidence`)

- [x] **Full Test Suite (`npx vitest run`)**: `53/53` test files (`230/230` tests PASS — bao gồm kiểm tra các Iron Laws, Bảng chống ngụy biện, `1-Test-At-A-Time`, `3-Strike Stop`, `Subagent Distrust`, `Anti-Sycophancy`, giới hạn `< 12KB`/file và `0` broken links).
- [x] **TypeScript Strict (`npx tsc --noEmit`)**: `0 errors`.
- [x] **ESLint AST Governance (`npm run lint`)**: `0 errors`.
- [x] **Global Plugin Validation (`~/.gemini/config/plugins/best-of-breed-workflows/`)**:
  - Đã kiểm tra JSON schema của `plugin.json` (`"disabled": true` mặc định) và đủ 8 `skills/*/SKILL.md` (`wayfinder`, `grill-me`, `to-spec`, `to-tickets`, `writing-plans`, `tdd`, `systematic-debugging`, `verification-before-completion`).

---

## 🧪 Phần 2 — Cần Kiểm Tra Thủ Công Tinh Gọn (User Verify)

- [ ] **Restart Antigravity (CLI / App / IDE) 1 lần** để hệ thống nhận diện thư mục Global Plugin mới tạo `[best-of-breed-workflows](customization://best-of-breed-workflows)`:
  - Khi làm **Trendify**: để nguyên trạng thái **Disabled (Tắt)** mặc định để chạy bộ 18 skills chuyên biệt của Trendify.
  - Khi mở **bất kỳ dự án khác** ngoài Trendify: bật công tắc **Enable** của `best-of-breed-workflows` trong bảng **Skills & Customizations** để dùng ngay bộ 8 skills tinh hoa của Matt Pocock & Superpowers!
