---
name: phase-grill
description: >-
  Thực thi pha phỏng vấn phản biện 2 chế độ (Fast Confirm 1–2 câu cho Feature Nhỏ
  kèm ngưỡng leo thang tự động, và Deep Socratic Loop từng câu 4 phần cho Feature
  Vừa/Lớn) nhằm khóa chặt nghiệp vụ và cập nhật docs/CONTEXT.md cùng docs/adr/.
---

# Phase Skill: Phỏng Vấn Phản Biện & Khóa Nghiệp Vụ (`phase-grill`)

> **Triết lý cốt lõi:** Mọi giờ phút làm rõ góc khuất ở pha phỏng vấn tiết kiệm hàng chục giờ đập đi xây lại ở pha code. Kế thừa tinh thần `grill-me` từ `mattpocock/skills` nhưng được điều chỉnh thông minh theo độ lớn tác vụ của Trendify: **Nhanh gọn không rườm rà cho việc nhỏ — Sắc bén từng câu một cho việc lớn.**

---

## 1. Vị Trí Trong Dây Chuyền & Điều Kiện Tiên Quyết

- **Kích hoạt tại:**
  - `flow-feature-small` $\rightarrow$ Chạy ở chế độ **Fast Confirm Mode**.
  - `flow-feature-medium` & `flow-feature-large` $\rightarrow$ Chạy ngay sau `phase-recon` ở chế độ **Deep Socratic Loop Mode**.
- **Nguyên tắc Cấm Hỏi Mù (`CODEBASE-FIRST IRON LAW` — từ `mattpocock/skills`):**
  > **THE CODEBASE-FIRST IRON LAW:** *"Bất kỳ câu hỏi nào có thể tự tìm câu trả lời bằng cách đọc mã nguồn, `recon.md`, `docs/adr/`, `eslint.config.mjs` hoặc `.agents/rules/` thì Agent **BẮT BUỘC TỰ ĐỌC CODE ĐỂ TRẢ LỜI — CẤM LÀM PHIỀN USER!**"* Chỉ hỏi User những quyết định về sản phẩm, đánh đổi nghiệp vụ hoặc lựa chọn kiến trúc chưa tồn tại trong repo.
- **Thuật toán Duyệt Cây Thiết Kế (`Design-Tree Traversal`):** Không hỏi danh sách phẳng lộn xộn; luôn đi từ **nhánh gốc (Root Decision)** xuống **nhánh phụ thuộc (Child Branch)** — giải quyết xong nút cha mới mở ra câu hỏi con (nếu câu trả lời cha đã triệt tiêu nhánh con thì bỏ qua luôn không hỏi thừa).
- **Giới hạn hành vi cứng ([workflow-enforcement.md](../../rules/workflow-enforcement.md)):** Trong suốt thời gian đang chờ User trả lời phỏng vấn, **CẤM TUYỆT ĐỐI** viết code, tạo `spec.md`, tạo `tasks/*` hay `plans/*`.

---

## 2. Cơ Chế Phỏng Vấn 2 Chế Độ (`Dual-Mode Protocol`)

### Chế Độ A — `Fast Confirm Mode` (Dành riêng cho `flow-feature-small`)

Áp dụng khi tác vụ có phạm vi siêu hẹp (thêm 1 trường dữ liệu đơn giản, tinh chỉnh giao diện Semantic OKLCH, cập nhật từ điển i18n `vi`/`en`, hoặc chỉnh sửa hành vi nhỏ gọn trong 1 module duy nhất):

1. **Trường hợp yêu cầu đã rõ ràng 100%:**
   - Không làm phiền User bằng câu hỏi thủ tục. Tóm tắt ngắn gọn 3–4 gạch đầu dòng xác nhận phạm vi thực thi và chuyển thẳng sang pha lập Micro-Plan / TDD.
2. **Trường hợp còn 1–2 chi tiết nhỏ chưa tường minh:**
   - Gom gọn tối đa **1–2 câu hỏi ngắn trong duy nhất 1 lượt phản hồi**, mỗi câu đều đính kèm gợi ý mặc định `(Recommended)` để User chỉ cần gật đầu `"ok"` là chạy tiếp.
3. **Ngưỡng Leo Thang Tự Động (`Auto-Escalation Trigger`):**
   - Trong lúc rà soát hoặc đọc câu trả lời của User, nếu phát hiện **bất kỳ dấu hiệu nào dưới đây**, Agent **BẮT BUỘC nâng hạng Sizing** lên `flow-feature-medium` (hoặc `flow-feature-large`) và chuyển ngay sang **Deep Socratic Loop Mode**:
     - Tác động lan sang $\ge 2$ modules hoặc phải sửa hợp đồng xuất công khai tại `src/modules/<module>/index.ts`.
     - Tạo route mới trong `src/app/[locale]/**` hoặc thay đổi tầng quyền truy cập `TRouteAccess` (`"public" | "guest" | "private"`) tại `src/proxy.ts`.
     - Phát sinh nhu cầu tạo Zustand Store mới (chạm Cổng 4 của [state-management.md](../../rules/state-management.md)) hoặc đụng tới vòng đời xác thực `guest_id` / HttpOnly JWT.

### Chế Độ B — `Deep Socratic Loop Mode` (Bắt buộc cho `flow-feature-medium` & `flow-feature-large`)

Áp dụng luật phỏng vấn tương tác từng nhịp theo mục 2.1 của [workflow-enforcement.md](../../rules/workflow-enforcement.md):

1. **Mỗi lượt phản hồi CHỈ HỎI ĐÚNG 1 CÂU HỎI:**
   - Rút câu hỏi có mức rủi ro cao nhất từ mục `Open Unknowns` của `recon.md` (hoặc câu hỏi mở ra nhánh rẽ của câu vừa trả lời).
2. **Cấu trúc 4 phần bắt buộc cho mỗi câu hỏi:**
   - **1. Bối cảnh & Vấn đề cần chốt:** Nêu rõ hiện trạng code trong Trendify và lý do phải chốt điểm này trước khi thiết kế.
   - **2. Các phương án lựa chọn (`Options A, B, C...`):** Liệt kê các hướng giải quyết khả thi, rõ ràng, không mập mờ.
   - **3. Khuyến nghị từ Tech Lead (`(Recommended)`):** Đề xuất phương án tối ưu nhất và gắn nhãn `(Recommended)`.
   - **4. Giải thích Tại sao (`Deep-dive Rationale`):** Phân tích chuyên sâu về hiệu năng Next.js 16 RSC/Streaming, bảo mật & trải nghiệm người dùng ở quy mô ~500,000 MAU, chi phí bảo trì của team và các Failure Modes nếu chọn sai.
3. **Dừng lại ngay lập tức (`Turn Stop`):**
   - Đặt câu hỏi xong là kết thúc lượt phản hồi, chờ User chốt rồi mới đi tiếp câu sau cho tới khi xóa sạch mọi điểm mù trên cây quyết định.

---

## 3. Ma Trận 6 Trục Nướng Nghiệp Vụ Chuẩn Trendify (`Trendify Grill Matrix`)

Khi dẫn dắt cuộc phỏng vấn, luôn rà quét qua 6 trục đặc thù của dự án để không bỏ sót góc khuất:

1. **Ranh Giới Nghiệp Vụ (`Bounded Context`):** Tính năng phục vụ Social Media hay Marketplace Buyer? Có chi tiết nào vô tình lấn sang nghiệp vụ quản trị Shop/Kho/Payout của **Seller Center** ([modular-architecture.md](../../rules/modular-architecture.md)) cần cắt bỏ ngay không?
2. **Trải Nghiệm Định Danh Kép (`Anonymous guest_id` vs `Standard User`):**
   - Khách chưa đăng nhập (`guest_id`) có được xem hoặc thao tác tạm không?
   - Nếu thao tác đòi hỏi tài khoản trên trang `"public"`, ta mở **Auth Dialog tại chỗ** qua `useRequireAuth()` (giữ nguyên trang & dữ liệu đang nhập) hay điều hướng sang trang khác ([routing-and-i18n.md](../../rules/routing-and-i18n.md))?
3. **Vị Trí Đặt Trạng Thái (`4-Gate State Placement`):**
   - Bộ lọc/tab có cần giữ trên URL `searchParams` khi người dùng F5 hoặc chia sẻ link không?
   - Bản nháp dữ liệu có cần sống xuyên trang trong `createPersistedStore` (và có xóa sạch qua `resetOnLogout: true` khi đổi tài khoản không)?
4. **Trạng Thái Biên & Chịu Lỗi (`Edge, Empty, Rate-Limit & Optimistic UI`):**
   - Giao diện lúc đang tải dùng `<Suspense>` Skeleton như thế nào ([nextjs-and-performance.md](../../rules/nextjs-and-performance.md))?
   - Hành động tương tác (Like, Follow, Thêm giỏ hàng) dùng Optimistic Update hay chờ phản hồi thật từ `httpClient` / `runServerAction` ([networking-and-query.md](../../rules/networking-and-query.md))? Khi gặp `HTTP 429` hoặc mất kết nối thì hiển thị `appToast` ra sao?
5. **Hệ Thống Thiết Kế & Đa Ngôn Ngữ (`OKLCH, Typography & i18n`):**
   - Sự khác biệt bố cục giữa Mobile và Desktop xử lý thuần bằng CSS Tailwind hay cần `<ViewportGate />`? Các con số biến động/giá tiền đã quy ước hiển thị `<Text font="mono" tabular>` chưa ([ui-and-design-system.md](../../rules/ui-and-design-system.md))? Thuật ngữ hiển thị tiếng Việt (`vi`) và tiếng Anh (`en`) gọi chính xác là gì?
6. **Tiêu Chí Nghiệm Thu (`Acceptance Criteria`):**
   - Đâu là 3–5 kịch bản kiểm chứng cốt lõi mà nếu pass trong `tests/` ([testing.md](../../rules/testing.md)) thì khẳng định tính năng hoạt động hoàn hảo?

---

## 4. Đồng Bộ Tài Liệu Sống (`Living Documentation Sync`)

Trước khi khép lại `phase-grill` để bước sang `` `phase-spec` `` (vẫn giữ nguyên trong **cùng 1 Context Window** theo quy tắc Context Hygiene):

- Nếu buổi phỏng vấn định nghĩa **thuật ngữ nghiệp vụ mới** hoặc làm rõ ranh giới thực thể $\rightarrow$ Cập nhật ngay vào [CONTEXT.md](../../../docs/CONTEXT.md).
- Nếu chốt một **quyết định kiến trúc có tầm ảnh hưởng lâu dài xuyên nhiều modules** $\rightarrow$ Ghi nhận ADR mới tại thư mục `docs/adr/`.
- Xác nhận với bản thân: *"Đã hết sạch câu hỏi giả định — đủ 100% chất liệu để viết `spec.md` sắc nét."*

---

## 5. Bảng Bắt Bài Ngụy Biện Khi Phỏng Vấn (`Common Rationalizations`)

| Cái cớ tự nhủ trong đầu AI (`Excuse`) | Sự thật khắc nghiệt (`Reality Check`) |
|---|---|
| *"Hỏi gộp 3–4 câu 1 lượt cho tiết kiệm thời gian"* | **CẤM.** Hỏi dồn làm User quá tải và trả lời hời hợt; câu trả lời #1 thường làm câu #2–#4 trở nên vô nghĩa trên `Design-Tree`. |
| *"Chi tiết nhỏ này tự đoán đại luôn cho nhanh"* | Đoán mò 1 phút ở đầu nguồn = đập đi viết lại 3 giờ ở cuối nguồn. Chưa rõ nghiệp vụ thì phải hỏi kèm `(Recommended)`. |
| *"Hỏi luôn User xem project đang dùng thư viện/hàm gì"* | Vi phạm `CODEBASE-FIRST IRON LAW`. Mở file trong `src/` ra đọc — User không phải công cụ tìm kiếm code của bạn. |
| *"Tạo luôn bản nháp `spec.md` trong lúc đang hỏi cho tiện"* | Vi phạm luật cứng: đang ở `phase-grill` tuyệt đối không sinh `spec.md` hay `tasks/*` trước khi chốt hết câu hỏi. |
