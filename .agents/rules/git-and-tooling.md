# Git Workflow, Package Manager (`yarn`) & Pre-Commit Tooling

Quy chuẩn quản lý mã nguồn Git, khóa trình quản lý gói `yarn` và cổng kiểm định tự động trước khi commit cho dự án Trendify.
Tham chiếu: `package.json`, `.agents/hooks.json` (`pre-tool-guard.mjs`) và [workflow-enforcement.md](./workflow-enforcement.md).

---

## 1. Khóa Cứng Trình Quản Lý Gói (`yarn` — Lockfile Integrity)

- Dự án ghim cố định `"packageManager": "yarn@1.22.22"` trong `package.json` cùng nguồn khóa duy nhất là `yarn.lock`.
- **CẤM TUYỆT ĐỐI** chạy `npm install`, `npm i`, `pnpm add` hay `bun install` khi cài đặt hoặc gỡ bỏ thư viện (tránh sinh ra file rác `package-lock.json` / `pnpm-lock.yaml` gây lệch cây dependency).
- Khi cần thay đổi package, chỉ dùng `yarn add <pkg>`, `yarn add -D <pkg>` hoặc `yarn remove <pkg>`.

---

## 2. Quy Chuẩn Đặt Tên Nhánh & Cô Lập Worktree

```text
feat/<scope>/<slug>       # Tính năng mới:  feat/marketplace/listing-card
fix/<scope>/<slug>        # Sửa lỗi:        fix/auth/callback-locale-strip
refactor/<scope>/<slug>   # Tái cấu trúc:   refactor/networking/error-normalizer
chore/<slug>              # Hạ tầng/Config: chore/upgrade-agentic-rules
spike/<effort>-<topic>    # Thử nghiệm nháp (tự hủy sau khi chốt ADR/Map)
```

- Khi điều phối nhiều `slice-implementer` chạy song song trong cùng một Execution Wave có nguy cơ chạm vùng chung, khởi chạy trong không gian cô lập git worktree (`Workspace: "branch"`).

---

## 3. Chuẩn Commit Messages (Conventional Commits)

```text
<type>(<scope>): <mô tả ngắn gọn không quá 72 ký tự>
```

- **Types hợp lệ:** `feat`, `fix`, `refactor`, `chore`, `test`, `style`, `docs`.
- **Scopes hợp lệ:**
  - *Feature Modules (`src/modules/`):* `auth`, `feed`, `insights`, `marketplace`, `profile`, `settings`.
  - *Shared Layers & Governance:* `networking`, `store`, `proxy`, `config`, `hooks`, `ui`, `styles`, `i18n`, `routing`, `agents`.
- Nguyên tắc nguyên tử: **1 commit = 1 thay đổi logic hoàn chỉnh** (luôn đi kèm bài test tương ứng).

---

## 4. Cổng Kiểm Tra Bắt Buộc Trước Khi Commit (Triple Gate & Hooks)

Trước khi commit hoặc báo cáo hoàn tất bất kỳ Ticket/Bugfix nào, cả 3 lệnh sau phải xanh tuyệt đối:
1. `npx tsc --noEmit` — `0` lỗi kiểu dữ liệu TypeScript.
2. `npm run lint` (hoặc `yarn lint`) — `0` lỗi ESLint AST.
3. `npx vitest run` — `100%` bài kiểm thử liên quan PASS (và không còn sót nhãn `[DEBUG-...]` trong `src/`).

> ⛔ Runtime hook `.agents/hooks/pre-tool-guard.mjs` tự động chặn cứng mọi hành vi lách cổng bằng `--no-verify` hoặc ghi đè lịch sử bằng `git push --force` / `-f`.
