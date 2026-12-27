---
name: diagnosing-bugs
description: Quy trình chẩn đoán và sửa lỗi khoa học 6 bước theo chuẩn Feedback Loop 1 dòng — tái hiện lỗi đỏ trước khi đọc code đoán mò, đặt tối đa 3 giả thuyết khả bác bỏ, gắn thẻ [DEBUG-xxxx] an toàn bảo mật và khóa bằng bài test hồi quy.
---

# Atomic Skill: `diagnosing-bugs` (Chẩn Đoán Khoa Học 6 Bước & Feedback Loop 1 Dòng)

Skill này là trái tim của `flow-bug` và được kích hoạt song hành cùng skill chính chủ `` `systematic-debugging` `` (từ `best-of-breed-workflows`, bao gồm `root-cause-tracing.md`, `defense-in-depth.md`, `condition-based-waiting.md`, `find-polluter.sh`) bất cứ khi nào gặp lỗi runtime, sai lệch giao diện/hydration, lỗi phiên đăng nhập HTTP-only cookie, rò rỉ bộ nhớ hoặc test thất bại chưa rõ nguyên nhân.

> ⛔ **QUY TẮC KHÓA CỨNG SỐ 1 (ZERO SHOTGUN DEBUGGING INVARIANT):**
> **CẤM TUYỆT ĐỐI đọc lan man hàng chục file code để đoán mò nguyên nhân hoặc sửa thử cầu may ("thử thêm dòng này xem hết lỗi không") TRƯỚC KHI dựng xong Feedback Loop 1 dòng tái hiện được lỗi chạy đỏ (`Red`)!** Mọi suy đoán không có vòng lặp tái hiện tự động đều dẫn tới sửa sai chỗ, che giấu triệu chứng và đẻ thêm bug mới.

---

## Quy Trình 6 Bước Bắt Buộc

### Bước 1 — Dựng Feedback Loop 1 Dòng (`Build 1-Line Feedback Loop`)
Mục tiêu đầu tiên không phải là tìm ra dòng code hỏng, mà là tạo ra **một lệnh duy nhất chạy dưới 5 giây** chứng minh lỗi đang tồn tại (`FAIL` / `Red`):

- **Lỗi Logic, Zod Schema, Mapper, HTTP Client, Server Action, Hook hoặc RSC**:
  - Tạo hoặc mở file test tương ứng trong `tests/` (tuân thủ [testing.md](../../rules/testing.md)) và chạy lệnh 1 dòng:
    `npx vitest run tests/<module-or-layer>/<target>.test.ts -t "<tên ca lỗi>"`
- **Lỗi chỉ xảy ra trên Trình duyệt thật (Hydration Mismatch, Cookie/Redirect, CSS/Layout, Memory Leak)**:
  - Khởi động kịch bản tái hiện tự động qua bộ Chrome DevTools MCP skills (`chrome-devtools` cho lỗi Console/DOM/Hydration, `cookie-debugging` cho lỗi `401`/`403`/vòng lặp redirect `src/proxy.ts` hoặc mất `HttpOnly` cookie, `memory-leak-debugging` cho hiện tượng đơ trang/tràn bộ nhớ khi cuộn Feed).
- Nếu chưa quan sát thấy lỗi tái hiện ổn định (100% deterministic `Red`), tiếp tục thu hẹp điều kiện đầu vào ở Bước 2 — **tuyệt đối chưa được chạm tay sửa `src/`**.

### Bước 2 — Tái Hiện & Tối Giản Hóa Ca Lỗi (`Reproduce & Minimize`)
Cắt bỏ mọi yếu tố nhiễu để cô lập mẫu đầu vào nhỏ nhất vẫn gây ra lỗi (Minimal Failing Case):
- Rút gọn JSON payload API, URL query params, hoặc cây JSX xuống thành phần nhỏ nhất còn phát sinh lỗi.
- Đối chiếu ngay với các điểm nhạy cảm đặc thù của Trendify theo [nextjs-and-performance.md](../../rules/nextjs-and-performance.md) và [networking-and-query.md](../../rules/networking-and-query.md):
  1. Quên `await` trên `params`, `searchParams`, `cookies()`, `headers()` của Next.js 16?
  2. Đọc state lưu trữ Zustand mà quên cổng `useStoreHydrated(...)` hoặc rẽ nhánh màn hình không qua `<ViewportGate />`?
  3. Lệch định dạng giữa Zod schema tại `services/schema.ts` và payload thực tế từ Backend / `runServerAction`?
  4. Sai cờ cookie hoặc logic `resolveSafeCallbackUrl` trong `src/proxy.ts`?

### Bước 3 — Lập Tối Đa 3 Giả Thuyết Khả Bác Bỏ (`Max 3 Falsifiable Hypotheses`)
Trước khi chèn log hay đọc sâu, viết ra rõ ràng **tối đa 3 giả thuyết nguyên nhân gốc rễ**, sắp xếp theo xác suất từ cao xuống thấp. Mỗi giả thuyết phải trả lời được câu hỏi: *"Nếu giả thuyết này đúng, giá trị biến X tại ranh giới Y phải bằng bao nhiêu; nếu khác đi thì giả thuyết bị bác bỏ ngay"*.

```text
H1 (Khả năng cao nhất): [Mô tả điểm gãy cụ thể + dự đoán giá trị quan sát được]
H2 (Khả năng thứ hai):  [Mô tả điểm gãy cụ thể + dự đoán giá trị quan sát được]
H3 (Khả năng thứ ba):   [Mô tả điểm gãy cụ thể + dự đoán giá trị quan sát được]
```

### Bước 4 — Đặt Đầu Đo Có Nhãn `[DEBUG-xxxx]` (`Targeted Instrumentation`)
- Chỉ đặt log hoặc assertion quan sát tại đúng ranh giới phân tách giữa `H1`, `H2`, `H3` với tiền tố định danh duy nhất `[DEBUG-<4-ký-tự-hex>]` (ví dụ: `console.info("[DEBUG-7f2a] action input:", safeSummary)`).
- **Tuân thủ nghiêm ngặt [security-and-auth.md](../../rules/security-and-auth.md)**: Tuyệt đối KHÔNG BAO GIỜ in `access_token`, `refresh_token`, `cookie`, `password`, `otp` hay PII nhạy cảm ra log kể cả trong lúc debug.
- Chạy lại đúng **Feedback Loop 1 dòng** ở Bước 1, đọc dữ liệu thực tế xuất ra từ `[DEBUG-xxxx]` để bác bỏ các giả thuyết sai và khóa chính xác thủ phạm gốc rễ (Root Cause). Nếu cả 3 giả thuyết đều bị bác bỏ bởi dữ liệu thật, gỡ đầu đo cũ và lập bộ 3 giả thuyết mới dựa trên bằng chứng vừa thu được.
- **Quan trọng trước khi chuyển sang Cổng Duyệt:** Ngay khi đã thu đủ bằng chứng xác nhận Root Cause, **gỡ sạch các dòng đo tạm `[DEBUG-xxxx]` khỏi `src/`** để working tree hoàn toàn sạch (không vướng `stop-guard.mjs`) trong lúc dừng chờ User duyệt.

### Bước 4.5 — 🚦 Cổng Duyệt Chẩn Đoán & Phương Án Sửa (`Approval Gate & Max 3 Re-Analysis Loop`)
**CẤM TUYỆT ĐỐI chạm tay sửa code nghiệp vụ trong `src/` ở lượt này!** Trình bày cho User đọc một bản **Phiếu Chẩn Đoán & Đề Xuất Sửa Lỗi** cô đọng trong 1 màn hình theo đúng 3 phần bắt buộc:

1. **🔍 Tại sao bị lỗi (`Root Cause & Evidence`):** Giải thích rõ luồng dữ liệu gây gãy, tọa độ chính xác `file:line`, và bằng chứng thực nghiệm vừa tái hiện được (kết quả test `Red`, trạng thái cookie/header, hoặc hành vi DOM).
2. **💡 Phân tích cách giải quyết (`Fix Strategy` — Đề xuất Vòng `1/3`):** Phương án xử lý tận gốc kiến trúc + lý do tại sao chọn hướng này thay vì các cách chắp vá khác (nêu ngắn 1 dòng phương án thay thế nếu đáng cân nhắc).
3. **📂 Những chỗ cần sửa (`Target Files`):** Liệt kê rõ từng file/hàm trong `src/` sẽ chỉnh sửa gì và file Regression Test nào trong `tests/` sẽ được bổ sung.

Kết thúc bằng câu hỏi khóa cổng: **`"Bạn duyệt phương án sửa này không?"`** và **DỪNG CỨNG** chờ User phản hồi:
- **Nếu User DUYỆT:** Chuyển thẳng sang Bước 5 để thực thi đúng các vị trí đã thống nhất.
- **Nếu User KHÔNG CHẤP NHẬN / PHẢN BIỆN (`Re-Analysis Protocol — Vòng 1/3 → 2/3 → 3/3`):**
  1. Giữ nguyên toàn bộ context bằng chứng hiện có, kết hợp trực tiếp phản biện/ràng buộc mới từ User để **đọc kiểm chứng lại code thật** (nếu nghi ngờ giả thuyết cũ chưa trọn vẹn, chạy thêm kiểm chứng đọc/repro mới — cấm cãi cố bảo thủ nhưng cũng cấm đoán mò chiều lòng theo quán tính).
  2. Xuất lại Phiếu Chẩn Đoán mới (ghi rõ **`Vòng 2/3`** hoặc **`Vòng 3/3`**) giải thích điểm đã điều chỉnh so với vòng trước và hỏi lại `"Bạn duyệt phương án sửa này không?"`.
  3. **Chốt trần tối đa 3 vòng (`3/3`):** Nếu hết vòng `3/3` mà User vẫn chưa duyệt, **DỪNG CỨNG hoàn toàn** — tóm tắt ngắn gọn 3 hướng đã phân tích và mời User chỉ định trực tiếp hướng thiết kế (hoặc leo thang sang `phase-grill` nếu phát hiện mâu thuẫn nghiệp vụ lớn). Tuyệt đối không tự suy diễn sang vòng thứ 4.

### Bước 5 — Khóa Lỗi Bằng Regression Test Đỏ → Vá Gốc Rễ → Xanh (`Red → Green` — Chỉ chạy sau khi User duyệt)
Khi đã xác định 100% nguyên nhân gốc rễ bằng bằng chứng thực nghiệm:
1. Chuyển hóa ca tái hiện thành **Vitest Regression Test vĩnh viễn** đặt đúng vị trí mirror trong `tests/` (nếu Bước 1 mới chỉ tái hiện trên trình duyệt thì nay viết thêm unit/integration test khóa đúng hàm/schema/hook gây lỗi). Xác nhận test chạy **FAIL (`Red`)**.
2. Thực hiện bản vá sạch, tối giản, giải quyết tận gốc kiến trúc theo [coding-conventions.md](../../rules/coding-conventions.md) (chuẩn hóa lỗi qua `isAppApiError`, không dùng `try/catch` nuốt lỗi câm, không thêm `if` chắp vá triệu chứng ở tầng UI cho lỗi dữ liệu ở tầng `services/`).
3. Chạy lại lệnh Feedback Loop 1 dòng → xác nhận chuyển sang **PASS (`Green`)** ngay lập tức; nếu là lỗi trình duyệt, chạy lại kịch bản `chrome-devtools` / `cookie-debugging` / `memory-leak-debugging` xác nhận triệu chứng biến mất hoàn toàn.

### Bước 6 — Dọn Sạch `[DEBUG-xxxx]` & Xác Minh Toàn Cục (`Cleanup & Full Gate`)
1. Xóa sạch 100% mọi dòng log, comment và đầu đo mang nhãn `[DEBUG-xxxx]` vừa thêm ở Bước 4 (hook `.agents/hooks/stop-guard.mjs` sẽ tự động kiểm tra và từ chối cho kết thúc nếu còn sót `[DEBUG-`).
2. Chạy trọn bộ cổng kiểm định của dự án để đảm bảo bản vá không làm gãy tính năng lân cận:
   - `npx tsc --noEmit` (`0 errors`)
   - `npm run lint` (`0 errors`)
   - `npx vitest run` (`100% PASS`)
3. Báo cáo ngắn gọn 4 ý cho User: **Nguyên nhân gốc rễ (Root Cause)** → **Bằng chứng xác nhận** → **Giải pháp đã áp dụng** → **Bài test hồi quy bảo vệ lâu dài**.

---

## Luật Dừng Kiến Trúc `3-Strike Architectural Stop Rule` & Bảng Chống Sửa Mò (`obra/superpowers`)

> 🛑 **THE 3-STRIKE ARCHITECTURAL STOP RULE:**
> Nếu bạn đã thực hiện **3 lần sửa chữa liên tiếp** mà lỗi vẫn không dứt điểm (hoặc sửa chỗ này lại nảy sinh lỗi mới ở chỗ khác) → **DỪNG CỨNG NGAY LẬP TỨC! TUYỆT ĐỐI CẤM THỬ SỬA LẦN THỨ 4!**
> Ba lần sửa thất bại liên tiếp chứng minh đây **không còn là lỗi code cục bộ mà là dấu hiệu lệch kiến trúc / hiểu sai thiết kế nền**. Bạn phải hoàn tác các bản chắp vá dở dang, tổng hợp bằng chứng của cả 3 lần thử và báo cáo thẳng cho User để chốt lại hướng kiến trúc.

| Cái cớ ngụy biện (`Common Rationalizations`) | Sự thật khắc nghiệt (`Reality Check`) |
|---|---|
| *"Lỗi rõ rành rành thế này, sửa nhanh 1 dòng `if` luôn khỏi cần dựng repro"* | "Sửa nhanh 1 dòng" không qua repro đỏ là nguồn gốc của 80% ca sửa nhầm triệu chứng và đẻ bug dây chuyền. |
| *"Thử đổi đại tham số này xem biết đâu chạy được"* | Đoán mò cầu may (*Shotgun debugging*) tiêu tốn thời gian gấp 5 lần so với đặt 1 dòng đo `[DEBUG-xxxx]` có giả thuyết. |
| *"Mới trượt 3 lần thôi, cố thử thêm cách thứ 4 chắc chắn được"* | **DỪNG LẠI.** Chạm ngưỡng `3-Strike` mà cố đấm ăn xôi sẽ biến codebase sạch thành bãi chiến trường chắp vá. |
