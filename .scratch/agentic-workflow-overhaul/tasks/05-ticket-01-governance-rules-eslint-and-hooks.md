# Ticket 01: 4 Domain Rules Mới, Mở Rộng ESLint AST Governance & Chốt Chặn Runtime `.agents/hooks.json`

- **Execution Wave:** Wave 1 (Foundation)
- **Blocked by:** None
- **Blocks:** Ticket 02, Ticket 03, Ticket 04, Ticket 05
- **Spec:** [`../spec.md`](../spec.md)
- **User Stories:** US-05

---

## Vertical Slice Scope

1. **Hoàn thiện Bộ 11 Rules trong `.agents/rules/`:**
   - Tạo mới 4 Domain Rules cốt lõi bám sát codebase thực tế và ADRs `0001`→`0008`:
     - `.agents/rules/modular-architecture.md`: Cấu trúc chuẩn `src/modules/<module>/`, nguyên tắc Thin Routing Shell tại `src/app/[locale]/**`, giao tiếp liên module qua cổng công khai `@<module>` (`index.ts`), và khóa cứng Bounded Context (*Social Media + Marketplace Buyer*, cấm viết nghiệp vụ *Seller Center*).
     - `.agents/rules/networking-and-query.md`: Quy chuẩn `serverAdapter` vs `browserAdapter`, `QUERY_KEYS` + `queryOptions`, `<HydrateQueryProvider>`, chuẩn hóa `AppApiError` và dùng `appToast`.
     - `.agents/rules/routing-and-i18n.md`: Quy chuẩn đăng ký Route Descriptor (`public` / `guest` / `private`) đồng bộ `src/proxy.ts` và quy ước song ngữ `<module>.vi.json` / `<module>.en.json`.
     - `.agents/rules/nextjs-rsc-and-hydration.md`: Ranh giới Server Component mặc định / `"use client"` ở lá / `"use server"` Actions (validate Zod độc lập) và quy tắc chống Hydration Mismatch cho Theme, Breakpoint (`<ViewportGate />`), Persisted Store (`useStoreHydrated`).
   - Cập nhật `.agents/rules/workflow-enforcement.md` đồng bộ với kiến trúc `.agents/skills/` (Orchestrators `flow-*` + Atomic `phase-*`), cấu trúc `.scratch/<slug>/` (`recon.md`, `plans/ticket-*.plan.md`), và quy tắc JIT Per-Wave Micro-Planning.
2. **Mở rộng Hàng rào Tĩnh AST tại `eslint.config.mjs`:**
   - Chặn gọi `fetch()` / `window.fetch()` / `globalThis.fetch()` trực tiếp và chặn truy cập `localStorage` / `sessionStorage` trực tiếp trong `src/app/**/*.{ts,tsx}` và `src/modules/**/*.{ts,tsx}` kèm thông báo tiếng Việt hướng dẫn dùng `@/networking` và `createPersistedStore` từ `@/store`.
   - Nâng cấp hàng rào biên liên module: trong `src/modules/<currentMod>/**/*.{ts,tsx}`, cấm import thọc sâu vào bất kỳ đường dẫn nội bộ nào của module khác (`@<otherMod>/*`, `@/modules/<otherMod>/*`), ép đi qua cổng công khai `@<otherMod>` hoặc `@/modules/<otherMod>`. (Giữ nguyên tương thích cho `src/app/**` khi gọi `pages/*` và `services/query*`).
3. **Thiết lập Lifecycle Hooks Siêu Nhanh (`.agents/hooks.json` + `.agents/hooks/*.mjs`):**
   - `.agents/hooks.json`: cấu hình `PreToolUse` (`matcher: "run_command"`) và `Stop` với `timeout: 5`.
   - `.agents/hooks/pre-tool-guard.mjs`: đọc JSON camelCase từ `stdin`, chặn cứng `--no-verify`, `git push --force` / `git push -f`, và `rm -rf` nguy hiểm ngoài `.scratch`/`/tmp`.
   - `.agents/hooks/stop-guard.mjs`: đọc JSON từ `stdin`; chỉ khi `terminationReason === "NO_TOOL_CALL"`, kiểm tra các file đang thay đổi trong `src/` xem còn sót tag `[DEBUG-` hay không — nếu còn thì trả `{"decision": "continue", "reason": "..."}` nhắc dọn sạch, nếu sạch trả `{"decision": "allow"}`.
4. **Acceptance Tests:**
   - Tạo `tests/governance/rules-and-eslint.test.ts`: kiểm tra đủ 11 rules và dùng ESLint programmatic API verify các vi phạm AST mới bị bắt lỗi chính xác trong khi toàn bộ `src/` hiện hữu vẫn `0 errors`.
   - Tạo `tests/governance/lifecycle-hooks.test.ts`: kiểm thử thực thi `stdin`/`stdout` JSON và thời gian phản hồi `< 200ms` cho cả 2 hook scripts.

---

## Definition of Done
- [x] `npx vitest run tests/governance/rules-and-eslint.test.ts tests/governance/lifecycle-hooks.test.ts` — 100% PASS
- [x] `npm run lint` — 0 errors trên toàn bộ repo hiện tại
- [x] `npx tsc --noEmit` — 0 errors
