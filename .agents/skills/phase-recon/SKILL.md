---
name: phase-recon
description: >-
  Thực thi pha trinh sát kiến trúc đầu nguồn với subagent codebase-scout để lập
  bản đồ hiện trạng, phạm vi ảnh hưởng (Blast-Radius), tài sản tái sử dụng và
  ràng buộc ESLint vào .scratch/<effort-slug>/recon.md trước khi phỏng vấn hay đặc tả.
---

# Phase Skill: Trinh Sát Đầu Nguồn (`phase-recon`)

> **Triết lý cốt lõi:** *"Đọc thật kỹ trước khi mở lời hỏi."* Agent không bao giờ được hỏi User những câu mà mã nguồn, ADR hoặc `eslint.config.mjs` đã có sẵn câu trả lời. Mọi quyết định ở các pha sau đều phải đứng trên dữ kiện thực tế từ `recon.md`.

---

## 1. Vị Trí Trong Dây Chuyền & Điều Kiện Kích Hoạt

- **Kích hoạt tại:** Bước mở màn của `flow-epic`, `flow-feature-large`, `flow-feature-medium`, hoặc khi `diagnosing-bugs` cần khoanh vùng lỗi liên module.
- **Đầu vào:** Yêu cầu gốc từ User + `<effort-slug>` đã định danh trên Router Header.
- **Đầu ra bắt buộc:** `.scratch/<effort-slug>/recon.md` tuân thủ biểu mẫu [recon.template.md](./templates/recon.template.md).
- **Chế độ thực thi:** **100% Read-Only đối với `src/` và `tests/`** (chỉ ghi duy nhất file báo cáo `recon.md` vào `.scratch/<effort-slug>/`).

---

## 2. Chốt Chặn Ranh Giới Hệ Thống (System Boundary Pre-Check)

Trước khi quét sâu, đối chiếu ngay yêu cầu với [CONTEXT.md](../../../docs/CONTEXT.md) và [modular-architecture.md](../../rules/modular-architecture.md):

1. **Hợp lệ trong `Trendify Client App`:**
   - **Social Media:** Feed, Post, Repost, Comment, Follow, Block, Messenger, Activity, Insights cá nhân, Profile, Settings.
   - **Marketplace Buyer:** Khám phá Listing, xem Storefront công khai, giỏ hàng (`guest_id` cho Anonymous User & JWT cho Standard User), đặt Order, theo dõi vận đơn, quản lý Shipping Address / Payment Method cá nhân, chat với Shop.
2. **Vi phạm ranh giới (`Seller Center` — CẤM TUYỆT ĐỐI):**
   - Nếu yêu cầu chứa nghiệp vụ quản trị của nhà bán (RBAC nhân sự Shop, nhập xuất kho hàng loạt, đối soát Payout Merchant, cấu hình khuyến mãi kênh người bán), ghi cảnh báo đỏ ngay đầu `recon.md` và dừng lại báo User tách sang repo Seller Center.

---

## 3. Quy Trình Trinh Sát 5 Lớp Với `codebase-scout`

Để bảo vệ Context Window của phiên chính (tránh nhồi hàng chục file code thô vào bộ nhớ làm việc), ưu tiên ủy quyền cho subagent chỉ đọc `` `codebase-scout` `` (hoặc tự đọc có chọn lọc nếu phạm vi gói gọn trong $\le 3$ file của 1 module).

Yêu cầu quá trình quét thu thập chính xác **5 lớp dữ kiện của Trendify**:

### Lớp 1 — Ngôn Ngữ Chung & Lịch Sử Quyết Định (`Docs & ADRs`)
- Quét [CONTEXT.md](../../../docs/CONTEXT.md) để lấy đúng Ubiquitous Language (ví dụ: phân biệt `Anonymous User` có `guest_id` với `Standard User`, phân biệt `Repost` với `Post`).
- Liệt kê các ADR trong `docs/adr/` và bài học trong `docs/learn/` chạm tới bài toán (HTTP client, React Query, Typography, Zustand, Identity & Session Lifecycle).

### Lớp 2 — Bề Mặt Module & Cross-Module Contracts (`src/modules/*`)
- Xác định module chủ quản trong 6 modules hiện hữu (`auth`, `feed`, `insights`, `marketplace`, `profile`, `settings`) hoặc đề xuất module mới nếu chưa tồn tại.
- Kiểm tra cấu trúc thực tế của module liên quan:
  - Cổng xuất công khai `src/modules/<module>/index.ts` (những gì module khác được phép import theo quy tắc không thọc sâu `@<module>/services/*`).
  - Định tuyến `routes.ts` và tầng truy cập `TRouteAccess` (`"public" | "guest" | "private"`) trong `src/config/routes.ts` & `src/proxy.ts`.
  - Bộ tứ giao tiếp dữ liệu `services/{schema,api,actions,query}.ts` và `stores/<module>.store.ts`.

### Lớp 3 — Kho Tài Sản Tái Sử Dụng (`Reusable Trendify Primitives`)
Kiểm kê những building blocks có sẵn để **cấm viết lại từ đầu** ở pha thiết kế:
- **UI & Design System** ([ui-and-design-system.md](../../rules/ui-and-design-system.md)): `<Text />`, `<AppLink />`, `<ExternalLink />`, `appToast`, `<ViewportGate />`, các Radix/Shadcn primitives trong `src/components/ui/`, semantic tokens OKLCH trong `src/styles/semantic.css`.
- **Networking & Query** ([networking-and-query.md](../../rules/networking-and-query.md)): `httpClient`, `runServerAction`, `unwrapServerAction`, `getQueryClient`, `<HydrateQueryProvider>`, `useAppQuery`, `useAppMutation`, `useAppInfinite`, type-guards `isAppApiError` / `isRateLimitError`.
- **State & Auth** ([state-management.md](../../rules/state-management.md)): `createAppStore`, `createPersistedStore`, `useStoreHydrated`, `useShallow`, `useRequireAuth`, `useBreakpoint`, `useTheme`.

### Lớp 4 — Hàng Rào Quản Trị Tự Động (`ESLint & Rules`)
- Đối chiếu `eslint.config.mjs` và bộ rules trong `.agents/rules/` để ghi rõ các lằn ranh đỏ áp lên khu vực sắp chạm tới (cấm `fetch()` trần, cấm `localStorage` trực tiếp, cấm `window.innerWidth`, cấm thẻ `<h1>`–`<h6>`/`<p>` trần, cấm mã màu hex `bg-[#...]`, cấm import `next/link` hay `sonner`).

### Lớp 5 — Hiện Trạng Kiểm Thử (`Test Seams`)
- Kiểm tra các file test hiện có tại `tests/modules/<module>/` hoặc `tests/` tương ứng để nắm cách project đang mock biên mạng và kiểm chứng schema/hooks ([testing.md](../../rules/testing.md)).

---

## 4. Phân Tích Blast-Radius & Rút Trích Ẩn Số

Sau khi nhận báo cáo từ `` `codebase-scout` ``, tổng hợp vào `.scratch/<effort-slug>/recon.md` theo [recon.template.md](./templates/recon.template.md) với 3 đầu mục trọng tâm:

1. **Bản đồ Phạm vi Ảnh hưởng (Blast-Radius Matrix):**
   - **Direct Targets:** Các file dự kiến sửa hoặc tạo mới trong module chính.
   - **Cross-Module Consumers:** Các module khác đang tiêu thụ Public Surface API `index.ts` hoặc `APP_ROUTES` có nguy cơ gãy contract.
   - **Shared Infrastructure Impact:** Có chạm vào `src/proxy.ts`, `src/config/i18n.ts` (`vi`/`en` sources), hay `src/store/system.ts` không? (Nếu chạm $\ge 3$ modules thì đánh dấu nâng cấp lên `src/`).
2. **Rủi ro Hydration, Auth & Hiệu năng (~500k MAU):**
   - Chỉ rõ trang nào là RSC cần Conditional Prefetch, vùng nào cần Leaf `"use client"` ([nextjs-and-performance.md](../../rules/nextjs-and-performance.md)), và hành vi khác biệt giữa khách `guest_id` với người dùng đã đăng nhập.
3. **Danh sách Ẩn số Kiến trúc & Nghiệp vụ (`Open Questions for Next Phase`):**
   - Chỉ giữ lại những điểm **thật sự mơ hồ về mặt sản phẩm hoặc đánh đổi kiến trúc** mà mã nguồn chưa quy định, sắp xếp theo mức độ rủi ro giảm dần để chuyển giao trực tiếp cho `` `phase-wayfinder` `` hoặc `` `phase-grill` ``.

---

## 5. Checklist Kiểm Tra Trước Khi Rời Pha (`Phase Exit Check`)

tuân thủ [workflow-enforcement.md](../../rules/workflow-enforcement.md):

- [ ] File `.scratch/<effort-slug>/recon.md` đã được ghi đầy đủ theo [recon.template.md](./templates/recon.template.md).
- [ ] Đã xác nhận tính năng 100% nằm trong Bounded Context của `Trendify Client App` (không lẫn nghiệp vụ Seller Center).
- [ ] Mọi đường dẫn file, tên hàm, tên component nêu trong `recon.md` đều đã được xác thực là tồn tại thật trên ổ đĩa (0 hallucinated paths).
- [ ] Không có bất kỳ chỉnh sửa nào làm bẩn `src/` hoặc `tests/` trong suốt pha trinh sát.
