---
name: phase-plan
description: >-
  Thiết lập kế hoạch thực thi vi mô Just-In-Time (JIT) Per-Wave cho từng Ticket
  vào .scratch/<effort-slug>/plans/ticket-<ID>-<slug>.plan.md dựa trên code thật
  vừa hoàn thành ở Wave trước, chia bước 2–5 phút kèm chữ ký hàm, TDD 5 bước và 5 Failure Modes.
---

# Phase Skill: Lập Kế Hoạch Vi Mô Đúng Lúc Theo Sóng (`phase-plan`)

> **Triết lý cốt lõi:** Một bản kế hoạch chi tiết viết sẵn cho cả 10 tickets từ ngày đầu tiên chắc chắn sẽ mục nát từ ticket thứ 3 (*Plan Drift*). Kết hợp tư duy thực thi siêu chi tiết của `obra/superpowers` với kiến trúc sóng của Trendify, `phase-plan` áp dụng cơ chế **Just-In-Time (JIT) Per-Wave Micro-Planning**: chỉ lập kế hoạch vi mô cho **đúng Wave sắp chạy** bằng cách đọc trực tiếp những dòng code thật vừa pass ở Wave liền trước.

---

## 1. Vị Trí Trong Dây Chuyền & Chế Độ Vận Hành

- **Kích hoạt tại:**
  - `flow-feature-small`: Chạy ngay sau `phase-grill` (Fast Confirm) — không cần qua Spec/Tickets rườm rà, xuất thẳng kế hoạch vi mô cho tác vụ nhỏ.
  - `flow-feature-medium`, `flow-feature-large`, `flow-epic`: Chạy **sau khi User đã duyệt Gate 2**, lặp lại ở đầu mỗi đợt sóng `Wave 1`, `Wave 2`, `Wave 3`... trước khi giao việc cho `` `phase-implement` ``.
- **Đầu ra bắt buộc:**
  - Với Feature Vừa / Lớn / Epic: Một file `.scratch/<effort-slug>/plans/ticket-<ID>-<slug>.plan.md` riêng biệt cho **từng Ticket trong Wave hiện tại** theo biểu mẫu [micro-plan.template.md](./templates/micro-plan.template.md) (kèm cập nhật bảng tiến độ tổng tại `.scratch/<effort-slug>/plan.md` nếu điều phối nhiều Waves).
  - Với Feature Nhỏ (1 chặng duy nhất): Ghi tại `.scratch/<effort-slug>/plan.md` (hoặc `.scratch/<effort-slug>/plans/ticket-01-<slug>.plan.md`) theo cùng cấu trúc [micro-plan.template.md](./templates/micro-plan.template.md).

---

## 2. Cơ Chế Just-In-Time (JIT) Per-Wave Chống *Plan Drift*

Khi bắt đầu lập kế hoạch cho **`Wave K`**:

1. **Tuyệt đối KHÔNG lập sẵn Micro-Plan cho `Wave K+1`, `Wave K+2`:**
   - Chỉ sinh các file `plans/ticket-<ID>-<slug>.plan.md` cho những Tickets thuộc đúng `Wave K`.
2. **Neo Vào Sự Thật Trên Đĩa (`Ground-Truth Anchoring` cho $K \ge 2$):**
   - Trước khi viết bất kỳ dòng plan nào cho `Wave K`, Agent **BẮT BUỘC mở đọc các file thực tế vừa được hoàn thành và xanh test ở `Wave K-1`** (`src/modules/<module>/index.ts`, `services/schema.ts`, `routes.ts`, `src/config/routes.ts`...).
   - Sao chép **chính xác từng ký tự** tên kiểu dữ liệu (`I*`, `T*`), tên hằng số, chữ ký hàm và đường dẫn alias vào Micro-Plan của `Wave K`. Nhờ đó Worker Subagent của `Wave K` khởi chạy với *Fresh Context* sẽ khớp nối 100% ở lần biên dịch đầu tiên.
3. **Khóa Chặt Cô Lập Song Song (`Disjoint Track Verification`):**
   - Nếu `Wave K` có nhiều Tickets chạy song song (Track A, Track B...), đối chiếu bảng `File Structure` giữa các Micro-Plans cùng Wave một lần cuối để đảm bảo **0 trùng lặp đường dẫn file**.

---

## 3. Chuẩn `Zero-Context Engineer` & Độ Mịn 2–5 Phút (`obra/superpowers`)

Áp dụng chuẩn **`Zero-Context Engineer Standard`** từ `obra/superpowers`: viết Micro-Plan với giả định người thực thi là một kỹ sư giỏi nhưng **mới vào dự án phút đầu tiên, hoàn toàn không biết lịch sử trò chuyện trước đó** ([workflow-enforcement.md](../../rules/workflow-enforcement.md)). Mỗi bước phải đạt độ sắc nét **2–5 phút thao tác** (0 bước mơ hồ kiểu *"thêm xử lý lỗi phù hợp"*):

1. **Exact File Paths:** Chỉ rõ hành động (`Create` | `Modify`) kèm đường dẫn đầy đủ trong `src/` và `tests/` (mirror chính xác cấu trúc `src/` theo [testing.md](../../rules/testing.md)).
2. **Exact TypeScript Contracts & Trendify Primitives:**
   - Ghi rõ chữ ký hàm, Zod v4 schema, query key tuple `as const`, tên biến thể `<Text variant="..." />`, semantic token OKLCH ([ui-and-design-system.md](../../rules/ui-and-design-system.md)), `<AppLink>` ([routing-and-i18n.md](../../rules/routing-and-i18n.md)).
   - Chỉ rõ biên giao tiếp mạng: dùng `httpClient` từ `@/networking`, bọc Server Action trong `runServerAction`, giải nén ở client query bằng `unwrapServerAction`, báo lỗi bằng `appToast` ([networking-and-query.md](../../rules/networking-and-query.md)).
   - Nếu đọc persisted store trên Client: ghi rõ bước kiểm tra `useStoreHydrated` ([nextjs-and-performance.md](../../rules/nextjs-and-performance.md), [state-management.md](../../rules/state-management.md)).
3. **Exact Verification Command:** Ghi sẵn câu lệnh terminal cụ thể cho từng bước để kiểm chứng ngay lập tức, không đợi dồn cuối buổi.

---

## 4. Chu Trình TDD 5 Bước Bất Biến (`Mandatory 5-Step TDD Loop`)

Mọi Micro-Plan trong dự án Trendify **BẮT BUỘC** dẫn dắt trình tự thực thi qua đúng 5 bước kỷ luật sắt:

- **Bước 1 — `Write Failing Test`:** Tạo/cập nhật file test trong `tests/...` kiểm tra cả kịch bản thành công, kịch bản khách `guest_id` / người dùng JWT, và kịch bản dữ liệu sai / lỗi mạng (`401`, `429`).
- **Bước 2 — `Verify FAIL (Red)`:** Chạy `npx vitest run <path-to-test>` và xác nhận test **FAIL đúng vì hành vi nghiệp vụ chưa được cài đặt** (nếu test pass ngay khi chưa viết code thì bài test bị vô nghĩa — phải sửa lại test ngay!).
- **Bước 3 — `Implement Minimal Production Code`:** Viết mã nguồn sản phẩm gọn, sạch, tuân thủ tuyệt đối [modular-architecture.md](../../rules/modular-architecture.md) và `eslint.config.mjs` chỉ đủ để làm xanh bộ test.
- **Bước 4 — `Verify PASS (Green) & Clean Refactor`:** Chạy lại `npx vitest run <path-to-test>` xác nhận **100% PASS**, tối ưu hóa cấu trúc code/types mà không làm gãy bất kỳ test nào.
- **Bước 5 — `Full Quality Gate & Sign-off`:** Chạy bộ ba cổng kiểm định `npx tsc --noEmit`, `npm run lint`, `npx vitest run` đạt `0 errors`, xác nhận không sót cờ debug, và tích `[x]` vào Definition of Done của Ticket.

---

## 5. Rà Soát Chủ Động **5 Failure Modes** Trước Khi Bàn Giao

Cuối mỗi file `ticket-<ID>-<slug>.plan.md`, người lập kế hoạch **BẮT BUỘC** điền mục kiểm tra phòng vệ chống lại **5 Failure Modes** kinh điển:

1. **Failure Mode 1 — `Hallucinated Symbols & Forbidden Imports`:** Kế hoạch có vô tình hướng dẫn import hàm không có thật, hoặc dùng các API bị ESLint cấm (`fetch()` trần, `localStorage` trần, `next/link`, `sonner`, `zustand` trực tiếp) không?
2. **Failure Mode 2 — `Cross-Track File Contention`:** Có file dùng chung nào (`index.ts`, `routes.ts`, `.vi.json`/`.en.json`) bị 2 Micro-Plans trong cùng một Wave chạm vào cùng lúc không?
3. **Failure Mode 3 — `RSC Boundary Leak & Hydration Mismatch`:** Có đặt `"use client"` quá cao gây mất lợi thế Server Component 0KB JS, gây RSC Waterfall, hoặc quên `<ViewportGate />` / `useStoreHydrated` khi xử lý responsive & storage không?
4. **Failure Mode 4 — `Mocking Internal Logic (False-Positive Tests)`:** Kế hoạch test có mắc lỗi mock luôn hàm nội bộ thay vì chỉ mock ở biên mạng `httpClient`, khiến bài test trở thành tự khen mình không?
5. **Failure Mode 5 — `i18n Drift & Raw HTML/Hex Styles`:** Đã liệt kê đối xứng từng key giữa `.vi.json` và `.en.json`, và thay thế hoàn toàn thẻ `<h1>`–`<h6>`/`<p>` trần cùng mã màu hex bằng `<Text />` + Semantic OKLCH chưa?

---

## 6. Bảng Bắt Bài Ngụy Biện Khi Lập Plan (`Common Rationalizations`)

| Cái cớ tự nhủ (`Excuse`) | Sự thật khắc nghiệt (`Reality Check`) |
|---|---|
| *"Viết đại ý gạch đầu dòng thôi, lúc vào code tính chi tiết sau"* | Subagent ở fresh context không đọc được ý nghĩ của bạn; plan mơ hồ = code bịa chữ ký hàm & gãy tích hợp. |
| *"Tiện tay viết luôn Micro-Plan cho cả Wave 2, Wave 3 từ bây giờ"* | Vi phạm luật JIT Per-Wave — Wave 1 đổi nhẹ 1 interface là toàn bộ plan viết sớm của Wave 2–3 thành rác (*Plan Drift*). |
| *"Bước chạy kiểm tra để dồn cuối Ticket chạy 1 lần là đủ"* | Mỗi bước nhỏ phải gắn kèm lệnh `npx vitest run <file>` cụ thể để bắt lỗi ngay tại chỗ trong 3 giây. |
