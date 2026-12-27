---
name: phase-wayfinder
description: >-
  Dẫn dắt pha định hướng kiến trúc cho Epic và bài toán nhiều ẩn số thông qua
  vòng lặp Socratic từng câu 4 phần, sơ đồ Mermaid, nhánh thử nghiệm /spike,
  quản lý Fog of War và khóa cứng tại Approval Gate 1.
---

# Phase Skill: Bản Đồ Định Hướng Kiến Trúc (`phase-wayfinder`)

> **Triết lý cốt lõi:** Khi đối mặt với một Epic lớn hoặc vùng đất mới nhiều sương mù, sai lầm đắt giá nhất là vội vã viết đặc tả 1.000 dòng dựa trên giả định. `phase-wayfinder` biến sự mơ hồ thành chuỗi quyết định kiến trúc sắc gọn, trực quan hóa bằng sơ đồ Mermaid, kiểm chứng giả thuyết rủi ro bằng `/spike` nháp và **khóa cứng tại Gate 1** trước khi đi sâu vào chi tiết.

---

## 1. Vị Trí Trong Dây Chuyền & Đầu Vào / Đầu Ra

- **Kích hoạt tại:** Pha thứ 2 của `flow-epic` (ngay sau khi hoàn tất `.scratch/<effort-slug>/recon.md`), hoặc khi `phase-grill` phát hiện độ phức tạp vượt ngưỡng Epic.
- **Đầu vào bắt buộc:** `.scratch/<effort-slug>/recon.md` + [CONTEXT.md](../../../docs/CONTEXT.md) + [modular-architecture.md](../../rules/modular-architecture.md) (kết hợp gọi các skill chính chủ `` `grilling` ``, `` `domain-modeling` ``, `` `prototype` ``, `` `research` `` từ `best-of-breed-workflows`).
- **Đầu ra bắt buộc:**
  1. Chuỗi hồ sơ quyết định `.scratch/<effort-slug>/tasks/NN-decision-<slug>.md` theo [decision.template.md](./templates/decision.template.md).
  2. Bản đồ tổng thể `.scratch/<effort-slug>/tasks/00-map.md` theo [map.template.md](./templates/map.template.md).
  3. Cập nhật ADR mới tại `docs/adr/` và thuật ngữ tại [CONTEXT.md](../../../docs/CONTEXT.md) nếu xác lập chuẩn kiến trúc mới.

---

## 2. Vòng Lặp Phỏng Vấn Socratic Từng Câu (`One-Question Loop`)

Kế thừa cơ chế phỏng vấn tương tác từ `mattpocock/skills` và luật cứng tại [workflow-enforcement.md](../../rules/workflow-enforcement.md):

> **THE CODEBASE-FIRST IRON LAW:** *"Câu hỏi nào tự trả lời được bằng cách đọc `src/`, `recon.md` hoặc `docs/adr/` thì **BẮT BUỘC tự đọc code**, tuyệt đối không đẩy gánh nặng tra cứu sang cho User!"*

| Cái cớ ngụy biện (`Common Rationalizations`) | Luật chặn đứng (`Reality`) |
|---|---|
| *"Epic lớn quá, hỏi luôn 3 câu 1 lượt cho nhanh xong Map"* | Vi phạm luật 1 câu/lượt. Quyết định gốc thay đổi sẽ xóa sổ toàn bộ nhánh con phía sau. |
| *"Tự điền sẵn hết quyết định rồi viết thẳng `spec.md` luôn"* | Cấm đoán thay kiến trúc sư trưởng; phải dừng khóa cứng ở **Gate 1** chờ duyệt `00-map.md`. |

1. **Sắp xếp câu hỏi theo Độ Bất Định Kiến Trúc (Architectural Leverage):**
   - Hỏi câu có sức nặng thay đổi cấu trúc hệ thống trước (Bounded Context, mô hình dữ liệu giữa các modules, vòng đời phiên `guest_id` $\rightarrow$ `Standard User`, phân bổ Server/Client state). Không hỏi màu nút hay câu chữ chi tiết ở pha này.
2. **Quy tắc ĐÚNG 1 CÂU HỎI mỗi lượt:**
   - Mỗi phản hồi gửi tới User chỉ giải quyết **duy nhất 1 nút thắt**.
   - **Cấu trúc 4 phần bắt buộc cho mọi câu hỏi:**
     - **Phần 1 — Bối cảnh & Vấn đề cần chốt:** Trích dẫn dữ kiện thật từ `recon.md`, giải thích vì sao nút thắt này quyết định hình hài các bước tiếp theo.
     - **Phần 2 — Các phương án khả thi (`Options A, B, C...`):** Đưa ra 2–3 phương án thực tế kèm ưu/nhược điểm sòng phẳng.
     - **Phần 3 — Khuyến nghị từ Tech Lead (`(Recommended)`):** Chỉ đích danh phương án tối ưu nhất cho Trendify.
     - **Phần 4 — Giải thích Tại sao (`Deep-dive Rationale`):** Phân tích sâu trên 4 trục: hiệu năng Next.js 16 RSC/Streaming ([nextjs-and-performance.md](../../rules/nextjs-and-performance.md)), an toàn phiên & mạng ([networking-and-query.md](../../rules/networking-and-query.md), [security-and-auth.md](../../rules/security-and-auth.md)), khả năng chịu tải ~500,000 MAU, và các Failure Modes nếu chọn sai.
3. **Dừng chờ & Ghi chép tức thì:**
   - Gửi xong 1 câu hỏi $\rightarrow$ **DỪNG NGAY LẬP TỨC** chờ User chốt.
   - Khi User trả lời chốt quyết định thứ `NN`, ghi ngay file `.scratch/<effort-slug>/tasks/NN-decision-<slug>.md` trước khi đặt câu hỏi kế tiếp.

---

## 3. Trực Quan Hóa Bằng Sơ Đồ Mermaid (Mandatory Visual Architecture)

Văn bản thuần túy rất dễ che giấu lỗ hổng race condition. Trong `00-map.md` (và trong từng lượt thảo luận phức tạp), Agent **BẮT BUỘC** vẽ ít nhất 1 sơ đồ **Mermaid** hợp lệ:

- **`sequenceDiagram`:** Khi luồng đi xuyên qua nhiều biên giới (ví dụ: Browser Leaf Component $\rightarrow$ `"use server"` Action `runServerAction` $\rightarrow$ `httpClient` `serverAdapter` $\rightarrow$ Backend API, hoặc luồng hết hạn token `401` trên route `public` mở Auth Dialog kèm Deferred Clear).
- **`stateDiagram-v2`:** Khi thực thể nghiệp vụ có nhiều trạng thái chuyển đổi phức tạp (vòng đời Order Marketplace, đồng bộ giỏ hàng `guest_id` sau đăng nhập, trạng thái upload/publish bài Post đa phương tiện).
- **`flowchart TD` / `flowchart LR`:** Khi biểu diễn quan hệ phụ thuộc giữa các Feature Modules qua cổng `index.ts` và thứ tự các đợt sóng triển khai.

> **Lưu ý cú pháp Mermaid:** Luôn bọc nhãn có dấu ngoặc đơn/vuông trong dấu nháy kép `id["Nhãn (Chi tiết)"]` và không chèn thẻ HTML để sơ đồ render 100% không lỗi.

---

## 4. Giao Thức Nhánh Thử Nghiệm `/spike` (`Throwaway Spike Protocol`)

Khi gặp một ẩn số kỹ thuật không thể suy luận chắc chắn bằng lý thuyết (ví dụ: kiểm chứng hành vi cache/streaming của Next.js 16.3, đo độ trễ ảo hóa danh sách Feed dài, hoặc thử nghiệm tích hợp SDK mới):

1. **Đề xuất rõ mục tiêu `/spike`:** Nêu giả thuyết cần chứng minh, tiêu chí thành bại (Pass/Fail metric) và giới hạn thời gian/phạm vi tối thiểu.
2. **Cô lập tuyệt đối môi trường nháp:**
   - Thực hiện trên git branch tạm `spike/<effort-slug>-<topic>` hoặc phái cử subagent chạy ở chế độ cô lập `Workspace: "branch"` (hoặc viết script kiểm chứng trong `.scratch/<effort-slug>/spikes/`).
3. **Thu hoạch tri thức, vứt bỏ code nháp (Keep the Lesson, Discard the Code):**
   - Đúc kết kết quả đo đạc vào file `NN-decision-<slug>.md` tương ứng.
   - **Xóa/reset hoàn toàn code thử nghiệm nháp** — tuyệt đối không mang code `/spike` viết vội thiếu TDD ghép thẳng vào nhánh sản phẩm.

---

## 5. Quản Trị Sương Mù Chiến Tranh (`Fog of War`)

Học từ triết lý Wayfinding của `mattpocock/skills`: không cố gắng đoán trước 100% chi tiết vi mô ở ngày đầu tiên của Epic. Trong `00-map.md`, phân loại rành mạch 3 vùng:

1. **Locked Architecture (Đã khóa cứng):** Bounded Context, phân chia module `src/modules/*`, hợp đồng xác thực/quyền truy cập (`public`/`guest`/`private` tại [routing-and-i18n.md](../../rules/routing-and-i18n.md)), chiến lược quản lý state ([state-management.md](../../rules/state-management.md)).
2. **Strategic Tracks / Milestones:** Các chặng lớn theo thứ tự phụ thuộc để dẫn đường cho pha cắt vé sau này.
3. **Fog of War Register (Vùng Sương Mù Có Kiểm Soát):** Liệt kê minh bạch những chi tiết hạ nguồn *chủ động hoãn lại* (ví dụ: hiệu ứng micro-animation phụ hoặc thuật toán gợi ý nâng cao ở chặng cuối), kèm thời điểm mở khóa (Unblock Trigger) để không làm tê liệt tiến độ hiện tại.

---

## 6. Khóa Cứng Tại Approval Gate 1 (`Hard Stop Invariant`)

Tuân thủ nghiêm ngặt mục 2.2 của [workflow-enforcement.md](../../rules/workflow-enforcement.md):

1. Sau khi tất cả nút thắt nền tảng đã chốt và `.scratch/<effort-slug>/tasks/00-map.md` (cùng các `NN-decision-*.md`) đã được ghi xuống đĩa:
   - Kiểm tra lại danh sách kiểm mục Phase Check.
   - Cập nhật `docs/CONTEXT.md` và `docs/adr/` nếu có quyết định kiến trúc cấp hệ thống.
2. **HARD STOP TẠI GATE 1:**
   - **CẤM TUYỆT ĐỐI** tự động kích hoạt `` `phase-spec` ``, `` `phase-tickets` `` hay `` `phase-plan` `` trong cùng lượt phản hồi này.
   - Trình bày bản tóm tắt điều hành của `00-map.md` (các quyết định đã khóa, sơ đồ kiến trúc chính, vùng `Fog of War` còn lại) và kết thúc phản hồi bằng câu hỏi rõ ràng:
     > *"Bản đồ định hướng kiến trúc `00-map.md` đã hoàn tất tại **Approval Gate 1**. Bạn duyệt không để chuyển sang pha đặc tả kỹ thuật (`phase-spec`)?"*
   - Dừng hoàn toàn mọi lời gọi tool và chờ User xác nhận bằng văn bản.

### 6.1. Giao Thức Xử Lý Khi User Từ Chối Tại Gate 1 (`Gate Rejection & Cascade Rollback Protocol`)

Nếu User phản hồi **không đồng ý / yêu cầu chỉnh sửa** tại Gate 1, Agent **TUYỆT ĐỐI KHÔNG** chuyển sang `` `phase-spec` `` mà định tuyến theo đúng 3 nhánh sau:

1. **Nhánh A — Bác bỏ cục bộ một/vài quyết định (`Targeted Decision Revision`):**
   - Chuyển trạng thái file `NN-decision-<slug>.md` bị phản bác về `🔄 Revising`.
   - Thực hiện **Cascade Impact Check (Kiểm tra Hiệu ứng Domino)**: rà soát toàn bộ các quyết định `MM > NN` đã chốt sau đó xem có phụ thuộc vào giả định cũ của `NN` không — nếu có, đánh dấu `🔄 Needs Re-validation` trên `00-map.md`.
   - Quay lại vòng lặp Socratic 1 câu 4 phần để chốt phương án mới $\rightarrow$ cập nhật `00-map.md` và bản nháp `docs/adr/` $\rightarrow$ trình duyệt lại **Approval Gate 1**.
2. **Nhánh B — Chưa đủ bằng chứng thuyết phục (`Empirical /spike Verification`):**
   - Kích hoạt giao thức `/spike` tại Mục 4 trên nhánh cô lập hoặc `.scratch/<effort-slug>/spikes/` để đo đạc thực nghiệm, đính kèm số liệu thật vào Decision Ticket rồi trình duyệt lại **Gate 1**.
3. **Nhánh C — Đổi hướng chiến lược hoặc thu hẹp phạm vi (`Pivot / Scope De-escalation`):**
   - Dọn sạch hoặc đánh dấu `Superseded` bản nháp ADR chưa duyệt (không để rác trong `docs/adr/`).
   - Nếu đổi hẳn sang phân hệ khác $\rightarrow$ chạy lại `` `phase-recon` `` cho vùng code mới; nếu User cắt giảm scope thành MVP gọn trong 1 module $\rightarrow$ hạ cấp luồng (`De-escalate`) về `flow-feature-medium`.
