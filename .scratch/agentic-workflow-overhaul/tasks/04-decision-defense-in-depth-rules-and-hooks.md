# Decision 04: Kiến Trúc Phòng Thủ 3 Lớp "Defense-in-Depth" (Domain Rules + ESLint AST + Lightweight Lifecycle Hooks)

- **Trạng thái:** ✅ Resolved (Option B)
- **Ngày chốt:** 2026-11-27

---

## Quyết định đã chốt

1. **Lớp 1 — Bổ sung 4 Domain Rules cốt lõi vào `.agents/rules/` & Bảng Chỉ Mục tại `AGENTS.md`:**
   - `modular-architecture.md`: Chuẩn cấu trúc bên trong `src/modules/<module>/` (`pages`, `components`, `hooks`, `services`, `stores`, `locales`, `constants`, `types`, `utils`, `routes.ts`, `index.ts`); quy tắc `src/app/[locale]/**` chỉ là **Thin Routing Shell**; giao tiếp liên module bắt buộc qua cổng công khai `@<module>` hoặc `src/types/`; khóa cứng Bounded Context (*Social Media + Marketplace Buyer*, tuyệt đối không viết nghiệp vụ *Seller Center*).
   - `networking-and-query.md`: Quy chuẩn `serverAdapter` vs `browserAdapter`, `QUERY_KEYS` factory + `queryOptions`, `<HydrateQueryProvider>`, chuẩn hóa lỗi `AppApiError` và dùng `appToast` (từ ADR 0003, 0005, 0008).
   - `routing-and-i18n.md`: Quy chuẩn đăng ký Route Descriptor (`public` / `guest` / `private`) đồng bộ `src/proxy.ts` và quy ước song ngữ `<module>.vi.json` / `<module>.en.json` của `next-intl` (từ ADR 0001, 0002).
   - `nextjs-rsc-and-hydration.md`: Ranh giới Server Component mặc định / `"use client"` ở lá / `"use server"` Actions (validate Zod độc lập), và quy tắc chống Hydration Mismatch cho Theme (`ThemeScript` / `useTheme`), Breakpoint (`<ViewportGate />` / `useBreakpoint`), Persisted Store (`useStoreHydrated`).
   - Cập nhật `AGENTS.md` thêm **Bảng Chỉ Mục 11 Rules, 17 Skills (6 Orchestrators + 11 Atomic Phase Skills + `vercel-react-best-practices`) & 6 Specialist Subagents** gọn nhẹ để mọi phiên làm việc đều nắm trọn bản đồ ngay từ đầu.
2. **Lớp 2 — Mở rộng Hàng rào AST trong `eslint.config.mjs`:**
   - Chặn gọi `fetch()` trần và chặn truy cập trực tiếp `localStorage` / `sessionStorage` trong `src/modules/**` và `src/app/**` (ép đi qua `src/networking/` và `createPersistedStore` tại `src/store/`).
   - Mở rộng bảo vệ biên import nội bộ giữa các modules (chỉ import qua cổng công khai `@<module>`).
3. **Lớp 3 — Chốt chặn Runtime Siêu Nhanh bằng `.agents/hooks.json` (`< 200ms`, không gây trễ vòng lặp):**
   - `PreToolUse` (`run_command`): Chặn cứng các cờ vượt rào an toàn (`--no-verify`, `git push --force`, `rm -rf` nguy hiểm ngoài `.scratch`).
   - `Stop` Guard nhẹ: Khi kết thúc lượt có thay đổi trong `src/`, quét nhanh xem còn sót tag `[DEBUG-...]` không — nếu còn thì tự động chặn dừng và nhắc dọn sạch trước khi bàn giao.
