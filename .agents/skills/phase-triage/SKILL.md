---
name: phase-triage
description: Quy trình phân loại tồn đọng (Bug reports & Feature requests) theo State Machine chuẩn của Trendify, xếp hạng mức độ ưu tiên ở quy mô 500k MAU và khóa cứng tại Approval Gate trước khi thực thi.
---

# Atomic Phase Skill: `phase-triage` (Phân Loại Tồn Đọng & Định Tuyến Thực Thi)

Skill này điều khiển giai đoạn rà soát, sàng lọc và xếp hạng ưu tiên cho một danh sách tồn đọng (nhiều bug reports, phản hồi người dùng, danh sách nợ kỹ thuật hoặc yêu cầu tính năng thô cùng lúc) trong `flow-triage`. Mục tiêu là biến một tập yêu cầu hỗn độn ở trạng thái `needs-triage` thành bảng kế hoạch hành động rõ ràng, đúng ranh giới kiến trúc của Trendify trước khi tiêu tốn token vào việc lập đặc tả hay viết code.

---

## 1. Ngữ Cảnh & Tài Liệu Bắt Buộc Đối Chiếu

Trước khi phân loại bất kỳ hạng mục nào, Agent PHẢI đối chiếu với:
1. `docs/CONTEXT.md` và [modular-architecture.md](../../rules/modular-architecture.md) — xác định yêu cầu có nằm trong **Bounded Context** của `Trendify Client App` (*Social Media + Marketplace Buyer*) hay không.
2. `docs/adr/` và [security-and-auth.md](../../rules/security-and-auth.md) — nhận diện các yêu cầu liên quan tới phiên HTTP-only cookie, Step-Up Auth, Rate Limiting hoặc xung đột với các quyết định kiến trúc đã `Accepted`.
3. Quy tắc khóa cổng phê duyệt tại [workflow-enforcement.md](../../rules/workflow-enforcement.md) và biểu mẫu báo cáo chuẩn tại [triage-report.template.md](./templates/triage-report.template.md).

> ⛔ **Giới hạn trong lúc Triage**: Chỉ thực hiện tra cứu nhẹ (read-only) vào `src/` để xác minh nhanh module liên quan và mức độ lan tỏa (blast radius). **CẤM TUYỆT ĐỐI** sửa code, viết spec chi tiết hay tự ý chạy `diagnosing-bugs` sửa lỗi ngay trong pha `phase-triage`.

---

## 2. State Machine 5 Nhãn Chuẩn Của Trendify

Mọi hạng mục đầu vào mặc định mang nhãn `needs-triage`. Agent phân tích từng hạng mục và chuyển sang **đúng 1 trong 4 trạng thái đích** dưới đây:

```text
                  ┌──► ready-for-agent  (Rõ phạm vi, thuộc Client App → gắn Sizing & Flow đích)
                  │
                  ├──► ready-for-human  (Cần chốt Product/UX, Backend contract mới, hoặc khóa 3P)
needs-triage ─────┤
                  ├──► needs-info       (Thiếu bước tái hiện, thiếu môi trường/log, kỳ vọng mơ hồ)
                  │
                  └──► wontfix          (Thuộc Seller Center, trùng lặp, hoặc trái ngược ADR chuẩn)
```

### Tiêu chí phân loại chi tiết:
1. **`ready-for-agent`**:
   - Vấn đề đã rõ triệu chứng hoặc yêu cầu nghiệp vụ sáng tỏ, nằm gọn trong `Trendify Client App` và có thể kiểm chứng tự động qua Vitest / Chrome DevTools MCP.
   - **Bắt buộc gán kèm Sizing & Orchestrator Flow đích**:
     - Lỗi runtime, sai UI, hỏng hydration/cookie → `Bug` (`flow-bug`).
     - Thêm 1 field, chỉnh token màu/copy đa ngôn ngữ đơn giản → `Feature nhỏ` (`flow-feature-small`).
     - Thêm 1 màn hình hoặc luồng CRUD trong phạm vi 1 module → `Feature vừa` (`flow-feature-medium`).
     - Tính năng xuyên nhiều modules (`feed` + `marketplace` + `auth`...) → `Feature lớn` (`flow-feature-large`).
     - Phân hệ mới lớn chưa rõ kiến trúc → `Epic` (`flow-epic`).
2. **`ready-for-human`**:
   - Yêu cầu thay đổi chiến lược sản phẩm, phê duyệt nhận diện thương hiệu mới, tích hợp cổng thanh toán/đối tác thứ ba chưa có khóa môi trường, hoặc cần đội Backend chốt lại hợp đồng API đang thiếu.
3. **`needs-info`**:
   - Bug report không đủ dữ liệu để dựng Feedback Loop (không rõ xảy ra ở `/vi` hay `/en`, Guest hay Standard User, Mobile hay Desktop, không có bước tái hiện). Phải đính kèm câu hỏi ngắn gọn để hỏi lại ngay.
4. **`wontfix`**:
   - Yêu cầu đi lạc sang **Seller Center** (quản lý kho hàng loạt của shop, đối soát payout nhà bán, phân quyền nhân viên cửa hàng), yêu cầu lưu JWT vào `localStorage` vi phạm [security-and-auth.md](../../rules/security-and-auth.md), hoặc bản sao trùng lặp của hạng mục khác trong cùng danh sách.

---

## 3. Thang Chấm Điểm Ưu Tiên Ở Quy Mô ~500,000 MAU

Xếp hạng độ nghiêm trọng dựa trên tác động thực tế tới người dùng và an toàn hệ thống:

- **`P0 — Blocker (Khẩn cấp tức thì)`**: Lỗ hổng bảo mật/rò rỉ token hoặc PII, hỏng luồng đăng nhập/refresh cookie trên diện rộng, lỗi `src/proxy.ts` chặn nhầm người dùng, sập trang chủ Feed hoặc kẹt bước đặt hàng/thanh toán Marketplace.
- **`P1 — Critical (Ưu tiên cao)`**: Hỏng một tính năng cốt lõi trên một nhánh thiết bị/ngôn ngữ (ví dụ: Hydration Mismatch trên Mobile, lỗi tạo bài Post/Repost, không thêm được vào giỏ hàng `guest_id`), hoặc suy giảm nặng LCP/rò rỉ bộ nhớ.
- **`P2 — Major (Ưu tiên chuẩn)`**: Tính năng mới trong kế hoạch phát triển hoặc lỗi giao diện/nghiệp vụ có cách lách tạm thời, ảnh hưởng một nhóm người dùng hẹp.
- **`P3 — Minor (Ưu tiên thấp)`**: Tinh chỉnh vi mô khoảng cách, câu chữ đa ngôn ngữ, tối ưu dọn dẹp code nội bộ không ảnh hưởng hành vi runtime.

---

## 4. Xuất Báo Cáo & Khóa Cứng Tại Điểm Duyệt (Hard Stop Approval Gate)

1. Tạo file báo cáo tại `.scratch/<effort-slug>/triage-report.md` tuân thủ đầy đủ các bảng mục trong [triage-report.template.md](./templates/triage-report.template.md), bao gồm thứ tự thực thi đề xuất (gom nhóm các hạng mục `ready-for-agent` không đụng chung module để có thể chạy song song nếu User muốn).
2. Trình bày bảng tóm tắt súc tích ngay trong phản hồi cho User, nêu bật các ca `P0`/`P1`, các câu hỏi cho nhóm `needs-info` và lý do loại trừ nhóm `wontfix`.
3. **KHÓA CỨNG TẠI APPROVAL GATE ("Dừng sau Triage")**:
   - Kết thúc lượt phản hồi bằng câu hỏi rõ ràng: **"Bạn duyệt không?"** (kèm gợi ý User xác nhận hạng mục `ready-for-agent` nào muốn kích hoạt trước).
   - **DỪNG LẠI NGAY LẬP TỨC** — tuyệt đối không gọi thêm bất kỳ tool nào để bắt đầu sửa bug hay tạo spec cho đến khi nhận được phản hồi đồng ý bằng văn bản từ User.
   - Sau khi User duyệt và chọn hạng mục ưu tiên, chuyển tiếp mượt mà sang đúng Orchestrator Flow đã định tuyến (`flow-bug`, `flow-feature-small`, `flow-feature-medium`, `flow-feature-large`, hoặc `flow-epic`).
