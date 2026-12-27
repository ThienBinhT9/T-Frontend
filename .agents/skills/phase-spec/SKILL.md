---
name: phase-spec
description: >-
  Tổng hợp đặc tả kỹ thuật chuẩn kiến trúc Trendify vào .scratch/<effort-slug>/spec.md,
  đồng thời kích hoạt subagent spec-critic thực hiện Red-Team Pre-Mortem 5 trục
  và tự động vá triệt để lỗ hổng trước khi chuyển sang pha cắt tickets.
---

# Phase Skill: Đặc Tả Kỹ Thuật & Phản Biện Red-Team (`phase-spec`)

> **Triết lý cốt lõi:** Một bản đặc tả tốt không phải là văn bản chép lại lời User, mà là **bản thiết kế kỹ thuật đã qua thử lửa**. Ở Trendify, mọi `spec.md` phải khóa chặt ranh giới RSC/Client, định danh `guest_id`/JWT, Phễu 4 Cổng Zustand, Design System OKLCH và vượt qua vòng phản biện độc lập **Red-Team Pre-Mortem 5 trục** trước khi được phép cắt thành Tickets.

---

## 1. Vị Trí Trong Dây Chuyền & Vệ Sinh Ngữ Cảnh (`Context Hygiene`)

- **Kích hoạt tại:** Ngay sau khi hoàn tất `phase-grill` (ở `flow-feature-medium` / `flow-feature-large`) hoặc sau khi User đã duyệt Gate 1 của `phase-wayfinder` (ở `flow-epic`).
- **Quy tắc Cùng Cửa Sổ Ngữ Cảnh:** Giữ liền mạch chuỗi `phase-grill` $\rightarrow$ `phase-spec` $\rightarrow$ `phase-tickets` trong **cùng 1 context window** ([workflow-enforcement.md](../../rules/workflow-enforcement.md)) để toàn bộ ngữ cảnh thảo luận với User được kết tinh trọn vẹn vào `spec.md` mà không thất thoát chi tiết.
- **Đầu ra bắt buộc:** `.scratch/<effort-slug>/spec.md` tuân thủ nghiêm ngặt biểu mẫu [spec.template.md](./templates/spec.template.md).

---

## 2. Cấu Trúc Chuẩn Của `spec.md` Gắn Chặt Kiến Trúc Trendify

Khi biên soạn `.scratch/<effort-slug>/spec.md`, Agent bắt buộc điền đầy đủ và cụ thể (0 câu chữ chung chung kiểu *"xử lý hợp lý"*) cho 5 trụ cột sau:

### 2.1. `Problem Statement` & `Non-Goals`
- Nêu rõ bài toán thực tế của người dùng trên mạng xã hội / sàn thương mại điện tử Trendify (~500,000 MAU).
- Liệt kê rõ `Non-Goals`, đặc biệt khẳng định không xâm phạm Bounded Context của **Seller Center** ([modular-architecture.md](../../rules/modular-architecture.md)).

### 2.2. `Solution Overview`
- Mô tả luồng trải nghiệm đầu-cuối (End-to-End UX flow) và sơ đồ tương tác (kèm sơ đồ Mermaid nếu có luồng bất đồng bộ phức tạp).

### 2.3. `User Stories` & Ma Trận Edge-Cases (`US-01`, `US-02`...)
- Viết từng User Story có mã định danh rõ ràng (`US-01`, `US-02`...) để các Tickets ở pha sau tham chiếu ngược 1-1.
- Bắt buộc bao phủ các kịch bản biên: người dùng `Anonymous (guest_id)` vs `Standard User (JWT)`, dữ liệu rỗng (Empty State), lỗi mạng / `HTTP 401` / `HTTP 429` Rate Limit, và thao tác đồng thời (Double-submit / Race condition).

### 2.4. `Implementation Decisions` (Bản Thiết Kế 6 Chiều Của Trendify)
1. **Module Ownership & Cross-Module Contracts** ([modular-architecture.md](../../rules/modular-architecture.md)):
   - Chỉ rõ module chủ quản (`src/modules/<module>/`), Thin Routing Shell tại `src/app/[locale]/**`, và danh sách symbol tối thiểu được xuất qua cổng `src/modules/<module>/index.ts`.
2. **Next.js 16 RSC vs Leaf `"use client"` & Hydration Safety** ([nextjs-and-performance.md](../../rules/nextjs-and-performance.md)):
   - Phân định rạch ròi component nào là RSC (0KB Client JS), lá tương tác nào gắn `"use client"`, vùng nào dùng `Promise.all` + `<Suspense>` chống waterfall, và cách tránh lỗi Hydration ở Theme / `<ViewportGate />` / Persisted Store.
3. **Networking, Zod v4 Contracts & Session Lifecycle** ([networking-and-query.md](../../rules/networking-and-query.md), [security-and-auth.md](../../rules/security-and-auth.md)):
   - Thiết kế bộ 4 file `services/{schema,api,actions,query}.ts`: hợp đồng Zod v4, endpoints gọi qua `httpClient` (truyền `signal` cho query đọc), `"use server"` actions bọc `runServerAction` + tiêu thụ qua `unwrapServerAction`, Conditional SSR Prefetch với `getQueryClient()` + `<HydrateQueryProvider>`, xử lý `guest_id` / HttpOnly JWT và thông báo qua `appToast`.
4. **State Management — Chứng Minh Qua Phễu 4 Cổng** ([state-management.md](../../rules/state-management.md)):
   - Giải trình từng nhóm state thuộc Cổng 1 (`useState`), Cổng 2 (`React Query`), Cổng 3 (`URL searchParams`) hay Cổng 4 (`createAppStore` / `createPersistedStore` kèm `version`, `partialize`, `resetOnLogout` và `useStoreHydrated`).
5. **Routing Registry & Song Ngữ `next-intl`** ([routing-and-i18n.md](../../rules/routing-and-i18n.md)):
   - Khai báo `<MODULE>_ROUTES` với `access: "public" | "guest" | "private"` đăng ký vào `APP_ROUTES` (`src/proxy.ts`), điều hướng qua `<AppLink>` / `useAppRouter`, và cấu trúc key từ điển đồng bộ tuyệt đối giữa `.vi.json` và `.en.json`.
6. **Design System 2-Tier OKLCH & Unified Typography** ([ui-and-design-system.md](../../rules/ui-and-design-system.md)):
   - Sử dụng Semantic Color Tokens (`bg-background`, `bg-card`, `bg-primary`, `text-muted-foreground`...), component `<Text />` cho toàn bộ chữ hiển thị (kèm `font="mono" tabular` cho giá cả/số đếm), tương thích trọn vẹn Light & Dark mode.

### 2.5. `Testing Decisions` ([testing.md](../../rules/testing.md))
- Ánh xạ chính xác các file test sẽ đặt tại `tests/` (mirror `src/`), chọn đúng Seam ưu tiên (1. Zod Schema & Mapper $\rightarrow$ 2. Core Utils/Networking $\rightarrow$ 3. Hooks $\rightarrow$ 4. Conditional Components $\rightarrow$ 5. System Contracts), và quy định rõ chỉ mock tại biên mạng (`httpClient` adapter / API boundary).

---

## 3. Vòng Phản Biện Độc Lập Với `spec-critic` (`5-Axis Red-Team Pre-Mortem`)

Sau khi lưu bản thảo `.scratch/<effort-slug>/spec.md`:

- **Đối với `flow-feature-large` và `flow-epic`:** **BẮT BUỘC** triệu hồi subagent chỉ đọc `` `spec-critic` `` (truyền đường dẫn `.scratch/<effort-slug>/spec.md`, `.scratch/<effort-slug>/recon.md` và [CONTEXT.md](../../../docs/CONTEXT.md)) để kiểm toán độc lập bằng góc nhìn đối kháng.
- **Đối với `flow-feature-medium`:** Thực hiện tự kiểm toán nghiêm ngặt theo đúng 5 trục dưới đây (hoặc gọi `` `spec-critic` `` nếu luồng chạm vào xác thực, thanh toán hay lưu trữ trình duyệt).

### 5 Trục Red-Team Pre-Mortem ("Giả sử tính năng gây sự cố Production ở 500k MAU, nó vỡ ở đâu?")

1. **Trục 1 — Phá Vỡ Kiến Trúc & Phình Bundle (`Architecture & RSC Leak`):**
   - Đặt `"use client"` quá cao trên cây component? Re-export Client hooks qua `index.ts`? Import thọc sâu liên module vi phạm `eslint.config.mjs`? Lọt nghiệp vụ Seller Center? Gây chuỗi `await` tuần tự (RSC Waterfall)?
2. **Trục 2 — Lỗ Hổng Định Danh, Bảo Mật & Đua Trạng Thái (`Identity, Security & Race Conditions`):**
   - Quên validate Zod v4 bên trong `"use server"` action? Lộ PII hoặc token vào Web Storage? Gãy luồng chuyển tiếp từ `Anonymous (guest_id)` sang `Standard User`? Hở Open Redirect ở `callbackUrl`? Prefetch dữ liệu cá nhân khi không có `accessToken`?
3. **Trục 3 — Bẫy Hydration & Ô Nhiễm Trạng Thái (`Hydration & State Drift`):**
   - Đọc `window.innerWidth` / `localStorage` trần khi SSR? Sao chép dữ liệu React Query sang lưu trùng trong Zustand? Thiếu `useStoreHydrated` hoặc quên `resetOnLogout: true` khiến tài khoản sau nhìn thấy nháp của tài khoản trước?
4. **Trục 4 — Gãy Trải Nghiệm UI, OKLCH & Đa Ngôn Ngữ (`UX, Design Tokens & i18n`):**
   - Thiếu xử lý `HTTP 429` Rate Limit, lỗi mạng, trạng thái rỗng? Dùng mã màu hex cứng hoặc thẻ `<h1>`–`<h6>`/`<p>` trần? Quên đồng bộ key `.vi.json` & `.en.json` hoặc quên đăng ký namespace mới vào `src/config/i18n.ts`?
5. **Trục 5 — Điểm Mù Kiểm Thử (`Testing Blindspots`):**
   - Kế hoạch test thiếu kiểm chứng hợp đồng Zod / luồng lỗi thật, hoặc lạm dụng mock nội bộ khiến test xanh giả tạo?

---

## 4. Vòng Tự Vá Đặc Tả (`Self-Patching Loop`) Trước Khi Chuyển Pha

Khi nhận báo cáo từ `` `spec-critic` ``:

1. **Tự vá ngay lập tức** toàn bộ các điểm `BLOCKER` và `MAJOR` thuộc phạm vi kỹ thuật vào `.scratch/<effort-slug>/spec.md`.
2. Ghi lại tóm tắt các lỗ hổng đã phát hiện và cách đã khắc phục vào bảng `Red-Team Pre-Mortem Audit Log` ở cuối file `spec.md`.
3. Chỉ trong trường hợp `` `spec-critic` `` phát hiện **mâu thuẫn logic sản phẩm nghiêm trọng** không thể tự quyết: tạm dừng để hỏi User đúng 1 câu cấu trúc 4 phần, nhận câu trả lời và cập nhật hoàn chỉnh vào `spec.md`.
4. Khi `spec.md` đạt chuẩn `0 BLOCKER` $\rightarrow$ Chuyển thẳng sang `` `phase-tickets` `` (chưa dừng hỏi duyệt đơn lẻ nếu luồng quy định cổng duyệt gộp *"Dừng sau Spec & Tickets"* tại Gate 2).
