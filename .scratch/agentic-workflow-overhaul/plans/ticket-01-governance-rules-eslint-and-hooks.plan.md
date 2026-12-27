# Micro-Plan — Ticket 01: 4 Domain Rules Mới, Mở Rộng ESLint AST Governance & Chốt Chặn Runtime `.agents/hooks.json`

- **Ticket:** [`../tasks/05-ticket-01-governance-rules-eslint-and-hooks.md`](../tasks/05-ticket-01-governance-rules-eslint-and-hooks.md)
- **Wave:** Wave 1 (Foundation)

---

## 1. File Structure

| File | Hành động | Trách nhiệm |
|---|---|---|
| `.agents/rules/modular-architecture.md` | Create | Chuẩn cấu trúc `src/modules/<mod>/`, Thin Shell `src/app/`, biên public `@<mod>`, Bounded Context |
| `.agents/rules/networking-and-query.md` | Create | Chuẩn `httpClient`, `api.ts`/`query.ts`/`actions.ts`, `runServerAction`/`unwrapServerAction`, `HydrateQueryProvider`, `useAppQuery`/`useAppMutation`, `appToast` |
| `.agents/rules/routing-and-i18n.md` | Create | Chuẩn `APP_ROUTES` (`public`/`guest`/`private`), `src/proxy.ts`, song ngữ `<mod>.{vi,en}.json`, `<AppLink>` |
| `.agents/rules/nextjs-rsc-and-hydration.md` | Create | Chuẩn RSC mặc định, `"use client"` lá, `"use server"` Zod v4, chống Hydration Mismatch (`ThemeScript`, `<ViewportGate />`, `useStoreHydrated`) |
| `.agents/rules/workflow-enforcement.md` | Modify | Đồng bộ sang chuẩn `.agents/skills/` (`flow-*` + `phase-*`), `recon.md` và `plans/ticket-*.plan.md` |
| `eslint.config.mjs` | Modify | Chặn raw `fetch()`, `localStorage`/`sessionStorage` trong `src/app/**` & `src/modules/**`; chặn deep import liên module ngoài `@<otherMod>` |
| `.agents/hooks.json` | Create | Khai báo `PreToolUse` (`run_command`) & `Stop` |
| `.agents/hooks/pre-tool-guard.mjs` | Create | Chặn `--no-verify`, `git push --force`/`-f`, `rm -rf` nguy hiểm (`< 50ms`) |
| `.agents/hooks/stop-guard.mjs` | Create | Kiểm tra sót `[DEBUG-` trong file đang sửa của `src/` khi `terminationReason === "NO_TOOL_CALL"` |
| `tests/governance/rules-and-eslint.test.ts` | Create | Kiểm thử đầy đủ 11 rules + chạy `ESLint.lintText` thực tế cho AST rules |
| `tests/governance/lifecycle-hooks.test.ts` | Create | Kiểm thử `stdin`/`stdout` JSON contract & hiệu năng `< 200ms` cho 2 hook scripts |

---

## 2. Interfaces & Contracts

- **Hook `PreToolUse` stdout:** `{ decision: "allow" | "deny", reason?: string }`
- **Hook `Stop` stdout:** `{ decision: "allow" | "continue", reason?: string }`
- **ESLint AST Selectors (`src/app/**` & `src/modules/**`):**
  - `CallExpression[callee.name='fetch']`, `CallExpression[callee.object.name=/^(window|globalThis)$/][callee.property.name='fetch']`
  - `Identifier[name=/^(localStorage|sessionStorage)$/]`: dùng `no-restricted-globals` (`localStorage`, `sessionStorage`) + `no-restricted-properties` trên `window`/`globalThis` cho `localStorage` & `sessionStorage` trong `src/app/**` & `src/modules/**`.
  - Cross-module `no-restricted-imports` cho `src/modules/<currentMod>/**`: chặn `@<otherMod>/*` và `@/modules/<otherMod>/*` (cho phép `@<otherMod>` và `@/modules/<otherMod>`).

---

## 3. Review Focus (5 Failure Modes)

1. `tests/types/store-governance.test.ts` cũ kiểm tra chuỗi `@${mod}/stores/*` trong `eslint.config.mjs` → Cần giữ tương thích hoặc đảm bảo pattern trong `eslint.config.mjs` không làm gãy bài test cũ!
2. `src/app/[locale]/(main)/layout.tsx` import `@/modules/auth/services/query` → Rule của `src/app/**` chỉ chặn `stores/*` & `components/*` nội bộ, giữ nguyên quyền import `pages/*` & `services/query*`.
3. `stop-guard.mjs` nhận JSON rỗng hoặc lỗi parse → Phải `try/catch` fail-open trả `{"decision":"allow"}` để không bao giờ làm treo Agent loop.
4. `pre-tool-guard.mjs` gặp `rm -rf .scratch/foo` hoặc `rm -rf /tmp/foo` hợp lệ → Cho phép dọn `.scratch/` và `/tmp/`, chỉ chặn `rm -rf` vào `/`, `.`, `..`, `src`, `tests`, `.git`, `.agents`, `docs`, `node_modules`.
5. `git push --force-with-lease` trên feature branch vs `git push --force` → Chặn cả `--force` / `-f` mặc định để ép an toàn, trả thông báo tiếng Việt rõ ràng.

---

## 4. TDD Steps

- [ ] Step 1: Viết `tests/governance/rules-and-eslint.test.ts` và `tests/governance/lifecycle-hooks.test.ts`
- [ ] Step 2: Chạy `npx vitest run tests/governance/` → Xác nhận **FAIL (Red)**
- [ ] Step 3: Tạo 4 Domain Rules, cập nhật `workflow-enforcement.md`, cập nhật `eslint.config.mjs`, tạo `.agents/hooks.json` & `.agents/hooks/*.mjs`
- [ ] Step 4: Chạy `npx vitest run tests/governance/ tests/types/store-governance.test.ts` + `npm run lint` + `npx tsc --noEmit` → Xác nhận **PASS (Green)**
