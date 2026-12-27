---
name: phase-implement
description: Quy trình thực thi Vertical-Slice TDD (Red-Green-Refactor) trên ngữ cảnh sạch, điều phối song song theo Wave qua run-workflow trên branch cô lập với slice-implementer, kiểm thử đối kháng với qa-adversary và khóa cổng chất lượng Wave.
---

# Atomic Phase Skill: `phase-implement` (Thực Thi Vertical-Slice TDD & Điều Phối Wave)

Skill này điều khiển giai đoạn hiện thực hóa mã nguồn cho mọi tính năng từ nhỏ đến lớn sau khi đã có Ticket và JIT Micro-Plan hợp lệ. Mục tiêu tối thượng: mỗi lát cắt dọc (Vertical Slice) đều ra đời từ bài test đỏ trước, chạy trên ngữ cảnh sạch (fresh context), không đạp chân nhau khi chạy song song và vượt qua 100% cổng kỹ thuật của Trendify trước khi mở khóa đợt sóng tiếp theo.

---

## 1. Điều Kiện Đầu Vào & Ngữ Cảnh Tối Thiểu (Fresh Context Rule)

Trước khi viết dòng code đầu tiên cho bất kỳ Ticket nào, Agent (hoặc subagent `slice-implementer`) BẮT BUỘC kiểm tra và chỉ nạp đúng bộ tài liệu cần thiết để chống loãng ngữ cảnh:

1. Ticket hiện tại tại `.scratch/<effort-slug>/tasks/NN-ticket-<ID>-<slug>.md` và JIT Micro-Plan tương ứng tại `.scratch/<effort-slug>/plans/ticket-<ID>-<slug>.plan.md` (tuân thủ [workflow-enforcement.md](../../rules/workflow-enforcement.md)).
2. Các quy chuẩn kiến trúc trực tiếp chi phối lát cắt đang làm:
   - Ranh giới module & Thin Routing Shell: [modular-architecture.md](../../rules/modular-architecture.md) và [coding-conventions.md](../../rules/coding-conventions.md).
   - Giao diện, OKLCH Tokens & `<Text />`: [ui-and-design-system.md](../../rules/ui-and-design-system.md) cùng plugin skill `modern-web-guidance`.
   - RSC / Leaf Client Islands / Hydration & tối ưu React 19: [nextjs-and-performance.md](../../rules/nextjs-and-performance.md) và [vercel-react-best-practices](../vercel-react-best-practices/SKILL.md).
   - Mạng, Zod v4, Server Actions & React Query: [networking-and-query.md](../../rules/networking-and-query.md).
   - Quy chuẩn đặt test & seam ưu tiên: [testing.md](../../rules/testing.md).
3. Kích hoạt đồng thời động cơ chính chủ từ `best-of-breed-workflows`: `` `test-driven-development` ``, `` `subagent-driven-development` ``, `` `dispatching-parallel-agents` `` và `` `using-git-worktrees` ``. Nếu gặp bất kỳ API mới nào của Next.js 16 (`params`, `searchParams`, `cookies()`, `headers()`, `src/proxy.ts`, caching), tra cứu trực tiếp tại `node_modules/next/dist/docs/` trước khi viết code.

---

## 2. Kỷ Luật Thép TDD: `THE TDD IRON LAW` + `One-Test-At-A-Time` (`superpowers` × `mattpocock`)

> ⛔ **THE TDD IRON LAW (`obra/superpowers`):**
> **NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST.**
> Nếu bạn lỡ viết code sản phẩm trong `src/` trước khi nhìn thấy bài test tương ứng chạy **FAIL (`Red`)** → **XÓA SẠCH ĐOẠN CODE VỪA VIẾT NGAY LẬP TỨC VÀ LÀM LẠI TỪ ĐẦU!** Không giữ lại làm "tham khảo", không comment lại, không sửa chắp vá. Nếu bạn chưa từng nhìn thấy bài test FAIL, bạn không hề biết bài test đó có bắt được lỗi thật hay không.

> 🎯 **QUY TẮC `One-Test-At-A-Time` QUA PUBLIC SEAM (`mattpocock/skills`):**
> **CẤM** viết sẵn một lèo 5–10 hàm `it(...)` tưởng tượng cùng lúc rồi mới đi viết code! Mỗi vòng lặp chỉ viết **ĐÚNG 1 bài test hành vi qua giao diện công khai (Public Seam)** → chạy xem nó **FAIL** → viết code tối thiểu cho nó **PASS** → rồi mới viết bài test hành vi thứ 2.

| Cái cớ ngụy biện (`Common Rationalizations`) | Sự thật khắc nghiệt (`Reality Check`) |
|---|---|
| *"Hàm này đơn giản quá, không cần viết test trước"* | Code đơn giản vẫn vỡ như thường. Viết 1 test chỉ mất 30 giây. |
| *"Để viết code xong rồi viết test sau cũng đạt kết quả như nhau"* | **SAI.** Test viết sau pass ngay từ lần chạy đầu = chứng minh **con số 0**. Test trước hỏi *"Code phải làm gì?"*; test sau chỉ chép lại *"Code vừa lỡ viết gì?"*. |
| *"Lỡ viết 40 dòng code rồi, xóa đi phí quá"* | Chi phí chìm (*Sunk cost*). Giữ code viết không qua TDD là giữ mầm lỗi — xóa sạch làm lại nhanh và sạch hơn. |
| *"Test thủ công / nhìn bằng mắt thấy ổn rồi"* | Kiểm tra tay không để lại lưới bảo vệ tự động và chắc chắn hỏng khi refactor ở Wave sau. |

### Bước 1 — Write Failing Acceptance Test (`Red`)
- Tạo file test tại `tests/` mirror chính xác cấu trúc `src/` (ví dụ `src/modules/marketplace/services/schema.ts` → `tests/modules/marketplace/services/schema.test.ts`). Không bao giờ tạo `__tests__/` bên trong `src/`.
- Viết test bám sát seam gần business logic nhất:
  1. **Zod v4 Schema & DTO Mapper**: kiểm tra cả payload hợp lệ lẫn payload biên/lỗi.
  2. **Service / Action / Hook**: kiểm tra chuẩn hóa lỗi `AppApiError` (`isAppApiError`), `runServerAction` / `unwrapServerAction`, query key invalidation.
  3. **Component / Contract**: kiểm tra rẽ nhánh UI quan trọng, trạng thái rỗng/lỗi hoặc đối chiếu đồng bộ `APP_ROUTES` ↔ `src/app/[locale]/**`.

### Bước 2 — Verify FAIL (`Confirm Red`)
- Chạy lệnh đơn lẻ: `npx vitest run <path-to-test-file>`.
- Bắt buộc nhìn thấy test **FAIL vì thiếu hành vi nghiệp vụ** (không phải fail do sai cú pháp cấu hình).

### Bước 3 — Minimal Clean Implementation (`Green`)
- Viết phần code tối thiểu, sạch và tuân thủ nghiêm ngặt kiến trúc Trendify để làm xanh bài test:
  - Mặc định dùng **Server Component (RSC)**; chỉ gắn `"use client"` ở node lá tương tác nhỏ nhất.
  - Dùng duy nhất `<Text />` cho văn bản (`font="mono" tabular` cho giá tiền/số liệu), `<AppLink>` / `<ExternalLink>` cho điều hướng, và bảng màu semantic OKLCH (`bg-background`, `bg-card`, `text-foreground`, `bg-primary`...).
  - Không bao giờ gọi `fetch()` trần, không đọc/ghi trực tiếp `localStorage` / `sessionStorage` (dùng `createPersistedStore` + `useStoreHydrated`), không đọc `window.innerWidth` (dùng Tailwind breakpoints hoặc `<ViewportGate />`), và không import thọc sâu sang nội bộ module khác (`@<moduleB>/services/*`).

### Bước 4 — Verify PASS & Refactor (`Green → Refactor`)
- Chạy lại `npx vitest run <path-to-test-file>` cho đến khi xanh 100%.
- Tái cấu trúc (Refactor) để đảm bảo giới hạn kích thước file (`.tsx ≤ 200` dòng, `.ts ≤ 150` dòng, service `≤ 250` dòng), tách helper thuần khiết nếu cần và giữ nguyên test xanh.

### Bước 5 — Dọn Dẹp Dấu Vết Debug (`[DEBUG-xxxx]` Hygiene)
- Trước khi báo hoàn tất slice, kiểm tra và xóa sạch 100% mọi log tạm hoặc tag `[DEBUG-xxxx]` trong `src/` và `tests/`. Lifecycle hook `.agents/hooks/stop-guard.mjs` sẽ tự động chặn phiên làm việc nếu còn sót tag `[DEBUG-xxxx]`.

---

## 3. Điều Phối Song Song Theo Đợt Sóng (Parallel Wave Execution & `run-workflow`)

Đối với `flow-feature-large` và `flow-epic` có nhiều Tickets chia thành các đợt sóng (`Wave 1`, `Wave 2`, ...):

1. **Điều kiện chạy song song trong cùng 1 Wave**:
   - Chỉ phát lệnh chạy song song các Tickets cùng Wave khi và chỉ khi tập file chạm tới (`Strict File Scope` khai báo trong Micro-Plan) **hoàn toàn rời nhau (100% Disjoint File Sets)** — không dùng chung `index.ts` barrel, `src/config/routes.ts` hay file locale dùng chung trong cùng một pha ghi.
2. **Mẫu điều phối bằng `run-workflow` / Subagents trên `branch` cô lập**:
   - Main Orchestrator kích hoạt skill `run-workflow` hoặc gọi song song nhiều phiên subagent `slice-implementer` với chế độ cô lập cây thư mục `workspace: "branch"` (hoặc `workspace: "share"` khi cần nhánh độc lập nhẹ dung lượng) cho các track lớn có nguy cơ va chạm tạm thời; hoặc `workspace: "inherit"` khi đã khóa cứng `Strict File Scope` rời nhau tuyệt đối.
   - Mỗi `slice-implementer` nhận gói lệnh khép kín: đường dẫn Ticket + đường dẫn Micro-Plan + danh sách `Strict File Scope` được phép sửa + lệnh cấm chạm sang file của track bên cạnh.
   - Sau khi các nhánh `branch` hoàn tất TDD xanh, Main Orchestrator hợp nhất kết quả về workspace chính theo thứ tự định sẵn trước khi khóa cổng Wave.

```text
Wave N Start
  ├── Track A: slice-implementer (Ticket 02, workspace: "branch", Strict File Scope A)
  ├── Track B: slice-implementer (Ticket 03, workspace: "branch", Strict File Scope B)
  └── Track C: slice-implementer (Ticket 04, workspace: "branch", Strict File Scope C)
Wave N Merge & Adversarial Check (qa-adversary) → Wave Lock Gate → Unlock Wave N+1
```

---

## 4. Kiểm Thử Chéo Đối Kháng Với `qa-adversary`

Với các lát cắt nhạy cảm (Auth/Session, Thanh toán & Đơn hàng Marketplace, Hydration state phức tạp, phân trang/đồng bộ cache), người viết code thường có điểm mù xác nhận (confirmation bias). Sau khi `slice-implementer` báo `Green`:

- Kích hoạt subagent `qa-adversary` (chỉ đọc Spec + Code vừa viết, không đọc suy nghĩ của người viết) để tấn công các góc khuất:
  - Dữ liệu rỗng, chuỗi Unicode tiếng Việt dài tràn khung, số âm/0, `HTTP 429` Rate Limit, mất mạng giữa chừng khi chạy Optimistic Update, hoặc race condition khi bấm liên tiếp nhiều lần.
- Nếu `qa-adversary` bổ sung được bài test làm gãy code (`Red`), chuyển trả cho `slice-implementer` vá triệt để cho tới khi toàn bộ suite xanh trở lại.

---

## 5. Cổng Khóa Đợt Sóng (Wave Lock Gate — Hard Invariant)

Không một Ticket hay một Execution Wave nào được phép đánh dấu `[x]` hoàn thành nếu chưa vượt qua đồng thời 4 cổng kiểm tra sau trên workspace chính:

```bash
npx tsc --noEmit          # 0 lỗi TypeScript strict
npm run lint              # 0 lỗi ESLint AST & ranh giới kiến trúc
npx vitest run            # 100% test files PASS
```

- Đánh dấu `[x]` vào mục **Definition of Done** trong file Ticket tương ứng tại `.scratch/<effort-slug>/tasks/` chỉ sau khi cả 3 lệnh trên trả mã thoát `0` và không còn bất kỳ tag `[DEBUG-xxxx]` nào.
- Khi toàn bộ các Wave của tính năng đã xanh, chuyển tiếp bắt buộc sang `phase-review` (tuyệt đối không nhảy thẳng sang `phase-handoff`).
