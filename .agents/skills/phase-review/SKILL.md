---
name: phase-review
description: Quy trình kiểm định kép độc lập sau khi thực thi — phối hợp song song code-auditor chấm điểm tĩnh 4 trục và browser-verifier kiểm thử động qua bộ 5 Chrome DevTools MCP skills.
---

# Atomic Phase Skill: `phase-review` (Kiểm Định Kép Độc Lập: Static Audit + Live Browser QA)

Skill này đóng vai trò chốt chặn chất lượng độc lập ngay sau `phase-implement` và trước `phase-handoff`. Nguyên tắc cốt lõi của Trendify: **tác giả vừa viết code không được tự chấm bài của chính mình bằng mắt đọc lướt**. Hệ thống tách bạch rạch ròi giữa kiểm định mã nguồn tĩnh (`code-auditor`) và kiểm thử hành vi sống trên trình duyệt thật (`browser-verifier` qua Chrome DevTools MCP).

---

## 1. Tài Liệu & Checklists Chuẩn Bắt Buộc Nạp

Trước khi phát lệnh kiểm định, đọc kỹ hai bảng kiểm chuyên dụng đi kèm trong thư mục skill này và các Domain Rules nền tảng:

1. **Rubric chấm điểm tĩnh 4 trục**: [audit-4-axis.md](./checklists/audit-4-axis.md)
2. **Kịch bản tự động hóa trình duyệt MCP**: [browser-qa-mcp.md](./checklists/browser-qa-mcp.md)
3. **Các quy tắc đối chiếu gốc**: [workflow-enforcement.md](../../rules/workflow-enforcement.md), [security-and-auth.md](../../rules/security-and-auth.md), [modular-architecture.md](../../rules/modular-architecture.md), [ui-and-design-system.md](../../rules/ui-and-design-system.md), [nextjs-and-performance.md](../../rules/nextjs-and-performance.md) và [vercel-react-best-practices](../vercel-react-best-practices/SKILL.md).

---

## 2. Ma Trận Kích Hoạt: Khi Nào Chạy Kép vs Chỉ Chạy Audit Tĩnh?

Agent BẮT BUỘC phân loại phạm vi thay đổi (`git diff` / danh sách file của các Tickets) để kích hoạt đúng chế độ kiểm định, không bỏ sót lỗi giao diện nhưng cũng không bật trình duyệt vô ích cho tác vụ thuần cấu hình:

| Phạm vi thay đổi thực tế | `code-auditor` (Static 4-Axis) | `browser-verifier` (Live Browser MCP) | Lý do kỹ thuật |
|---|---|---|---|
| **Mọi thay đổi chạm UI / JSX / CSS / OKLCH Theme / `<Text />` / Responsive** | **BẮT BUỘC** | **BẮT BUỘC** | Bắt lỗi Hydration Mismatch, vỡ layout Mobile/Desktop, sai độ tương phản Light/Dark, FOUC |
| **Thay đổi Routing (`src/app/[locale]/**`, `src/proxy.ts`, `APP_ROUTES`, i18n locales)** | **BẮT BUỘC** | **BẮT BUỘC** | Xác minh điều hướng `/vi` & `/en`, bảo vệ route `private`/`guest` và chống Open Redirect |
| **Thay đổi Auth, Session, Cookie (`access_token`, `refresh_token`, `guest_id`), API mutation** | **BẮT BUỘC** | **BẮT BUỘC** | Kiểm chứng cờ `HttpOnly`/`SameSite` trong Cookie Jar thật và không lộ JWT ra Web Storage |
| **Thay đổi Feed, Infinite Scroll, Hình ảnh lớn, Zustand Store, Realtime/Listeners** | **BẮT BUỘC** | **BẮT BUỘC** | Đo lường thực tế chỉ số LCP/CLS và chụp Heap Snapshot phát hiện rò rỉ bộ nhớ |
| **Thay đổi thuần nội bộ không giao diện** (pure TypeScript types, Zod schema chưa nối UI, scripts/hooks quản trị `.agents/`, cấu hình test/build) | **BẮT BUỘC** | *Không kích hoạt* (ghi rõ `SKIPPED: Non-UI Pure Internal Change`) | Không có bề mặt DOM/Network trên trình duyệt; kiểm증 toàn diện qua AST, Typecheck & Vitest |

> ⛔ **Quy tắc bất biến**: Hễ có dù chỉ 1 dòng sửa trong `src/app/**`, `src/modules/**/components/**`, `src/modules/**/pages/**`, `src/components/**`, `src/styles/**` hoặc `src/proxy.ts` → **BẮT BUỘC** kích hoạt song song cả `code-auditor` và `browser-verifier`.

---

## 3. Luồng Thực Thi Kiểm Định Kép Song Song

### Nhánh A — Static 4-Axis Audit (`code-auditor`)
Khởi chạy subagent chỉ-đọc `code-auditor` (truyền cho nó đường dẫn `.scratch/<effort-slug>/spec.md`, danh sách Tickets và bảng kiểm [audit-4-axis.md](./checklists/audit-4-axis.md)) để rà soát toàn bộ thay đổi trên 4 trục:

1. **Trục 1 — Spec, Bounded Context & ADR**: Đủ 100% yêu cầu nghiệp vụ; tuyệt đối không lẫn tính năng **Seller Center** vào `Trendify Client App`; tuân thủ `docs/CONTEXT.md` và `docs/adr/`.
2. **Trục 2 — Modular Architecture, Clean Code & Testing**: Không có deep import liên module trái phép; `src/app/[locale]/**` giữ mỏng (Thin Routing Shell); kích thước file đúng ngưỡng (`.tsx ≤ 200`, `.ts ≤ 150`, service `≤ 250`); test đặt chuẩn trong `tests/` và sạch bóng tag `[DEBUG-xxxx]`.
3. **Trục 3 — Security & HTTP-Only Cookie**: Zero JWT trên Client JS / `localStorage` / `sessionStorage`; Zod v4 `safeParse` đầy đủ ở `"use server"` Actions; không dùng `dangerouslySetInnerHTML` cho UGC; kiểm tra `resolveSafeCallbackUrl` và che PII trong log.
4. **Trục 4 — React 19 Perf & OKLCH Design System**: RSC mặc định, `"use client"` đẩy xuống tận node lá, chống waterfall bằng `Promise.all` + `<Suspense>`; an toàn hydration ở 3 vùng (`useTheme`, `<ViewportGate />`, `useStoreHydrated`); dùng đúng semantic OKLCH classes, `<Text />` và `<AppLink>`.

### Nhánh B — Live Browser QA (`browser-verifier` + 5 Chrome DevTools MCP Skills)
**Bước Pre-Flight bắt buộc của Main Orchestrator trước khi gọi `browser-verifier`:**
1. **Đảm bảo `http://localhost:3000` đang sống:** Kiểm tra nhanh cổng `3000`; nếu dev server chưa chạy, **Main Orchestrator** chủ động khởi động `npm run dev` ở chế độ nền (`IsDaemon: true`) và đợi server sẵn sàng rồi mới gọi `browser-verifier` (vì `browser-verifier` ở chế độ `STRICT READ-ONLY`).
2. **Chuẩn bị phiên cho tính năng cần Đăng nhập (`Auth Bootstrap`):** Đối chiếu giao thức 3 tầng trong [browser-qa-mcp.md](./checklists/browser-qa-mcp.md) (tái sử dụng cookie lưu sẵn tại `chrome-profile` → tài khoản test `.env.local` → **dừng lại hỏi User tài khoản Test Dev** kèm tùy chọn lưu vào `.env.local`, hoặc mở sẵn tab `/login` nếu dùng OAuth/OTP/mật khẩu thật; cấm tắt khóa `src/proxy.ts`).

Song song với Nhánh A (khi thuộc diện có bề mặt trình duyệt), khởi chạy subagent `browser-verifier` thực thi theo [browser-qa-mcp.md](./checklists/browser-qa-mcp.md), điều phối bộ 5 skills chuyên biệt của `chrome-devtools-plugin`:

1. **`chrome-devtools`**: Điều hướng trang thật, kiểm tra DOM snapshot, thực hiện thao tác click/nhập form trên cả Desktop (`1440px`) và Mobile (`375px`), xác nhận `0` Console errors, `0` React Hydration Mismatch warnings và Network `/api/*` lành mạnh.
2. **`cookie-debugging`**: Soi trực tiếp Cookie Jar (`access_token`, `refresh_token`, `guest_id` có `HttpOnly`, `SameSite=Lax`), xác nhận Web Storage sạch bóng token và kiểm chứng luồng redirect bảo vệ trang của `src/proxy.ts`.
3. **`a11y-debugging`**: Kiểm toán cây ngữ nghĩa HTML sinh bởi `<Text />`, nhãn `aria-label`, thứ tự focus bàn phím (`Tab` / `Escape`), kích thước điểm chạm `≥ 44x44px` và độ tương phản màu OKLCH ở cả Light lẫn Dark mode.
4. **`debug-optimize-lcp`**: Ghi nhận Performance Trace cho các trang trọng điểm (Feed, Storefront, Listing detail), đảm bảo LCP `< 2.5s`, CLS `< 0.1`, ưu tiên ảnh đầu trang và không chớp trắng/đen (Zero FOUC).
5. **`memory-leak-debugging`**: Chụp và đối chiếu Heap Snapshots trước/sau khi chuyển trang hoặc cuộn danh sách dài để bắt sớm các `Detached DOM nodes`, listener hoặc subscription quên dọn dẹp khi unmount.

*(Nếu gặp lỗi kết nối trình duyệt hoặc cổng MCP chưa phản hồi, kích hoạt skill `troubleshooting` để khôi phục kết nối thay vì bỏ qua bước kiểm thử động).*

---

## 4. Cổng `Subagent Distrust`, `Anti-Sycophancy` & Vòng Lặp Khắc Phục (`obra/superpowers`)

1. **Nguyên tắc Không Tin Mù Quáng Subagent (`Subagent Distrust Gate`):**
   - Lời báo cáo *"Đã chạy pass hết"* từ `slice-implementer` **chỉ là lời tự khai đầu vào, KHÔNG PHẢI bằng chứng nghiệm thu**. `code-auditor` và Main Orchestrator bắt buộc độc lập đối chiếu `git diff` và đọc kết quả lệnh kiểm tra tươi trên nhánh chính.
2. **Nguyên tắc Chống Nịnh Bợ & Tiếp Nhận Phản Biện Có Kiểm Chứng (`Anti-Sycophancy Rule`):**
   - Khi nhận góp ý review (từ Subagent hoặc con người), **CẤM** phản xạ xuôi chiều kiểu *"Hoàn toàn chính xác!"* rồi sửa mù quáng làm hỏng kiến trúc; phải đối chiếu lại với `docs/adr/`, `.agents/rules/` và code thực tế trước khi áp dụng bản sửa.
3. **Vòng lặp khắc phục lỗi (Fix-and-Reverify Loop — Tối đa 3 vòng):**
   - **Nếu cả hai nhánh cùng `PASS`:** Chuyển bằng chứng thật sang `phase-handoff`.
   - **Nếu có `BLOCKER` / `CRITICAL` / `MAJOR`:** Giao lại tọa độ `file:line` + bằng chứng tái hiện cho `slice-implementer` viết thêm Regression Test → vá lỗi → chạy lại `tsc && lint && vitest` và kiểm định lại (nếu quá `3 vòng` không dứt → dừng báo User).
