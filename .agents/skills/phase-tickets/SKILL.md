---
name: phase-tickets
description: >-
  Phân rã đặc tả spec.md thành các Vertical Tracer-Bullet Slices độc lập, khóa
  cứng Ticket 01 cho Shared Contracts, lập đồ thị Execution Waves DAG để chạy
  song song không xung đột file và khóa cứng tại Approval Gate 2.
---

# Phase Skill: Cắt Vé Dọc & Lập Đồ Thị Sóng Thực Thi (`phase-tickets`)

> **Triết lý cốt lõi:** Đừng bao giờ chia việc theo tầng vật lý rời rạc kiểu *"Ticket 1 viết hết API, Ticket 2 dựng hết UI, Ticket 3 cuối tuần mới viết Test"*. Kế thừa kỹ thuật **Tracer-Bullet Vertical Slicing** từ `mattpocock/skills` và điều phối đa tác nhân song song: mỗi Ticket phải là một nhát cắt dọc xuyên suốt từ hợp đồng dữ liệu tới giao diện và kiểm thử tự động, được xếp vào các **Execution Waves DAG** có tập file tách biệt tuyệt đối.

---

## 1. Vị Trí Trong Dây Chuyền & Đầu Vào / Đầu Ra

- **Kích hoạt tại:** Ngay sau khi `.scratch/<effort-slug>/spec.md` đã vượt qua vòng phản biện Red-Team (`0 BLOCKER`) trong cùng một Context Window (`phase-grill` $\rightarrow$ `phase-spec` $\rightarrow$ `phase-tickets`).
- **Đầu vào bắt buộc:** `.scratch/<effort-slug>/spec.md` + `.scratch/<effort-slug>/recon.md` (và `.scratch/<effort-slug>/tasks/00-map.md` đối với Epic).
- **Đầu ra bắt buộc:**
  - Bộ vé `.scratch/<effort-slug>/tasks/NN-ticket-<ID>-<slug>.md` tuân thủ biểu mẫu [ticket.template.md](./templates/ticket.template.md).
  - *Quy ước đánh số `NN`:* Nếu thư mục `tasks/` chưa có file quyết định của Wayfinder thì bắt đầu từ `01-ticket-01-...`; nếu đã có `00-map.md` và `01..0K-decision-*.md` thì đánh số `NN` nối tiếp liền mạch (ví dụ `05-ticket-01-...`) để thứ tự sắp xếp file trong thư mục phản ánh đúng dòng thời gian.

---

## 2. Nguyên Tắc Cắt Lát Dọc Đạn Vạch Đường (`Vertical Tracer-Bullet Slices`)

1. **Cấm Cắt Ngang Theo Tầng (`No Horizontal Layer Tickets`):**
   - Không tạo các ticket "chỉ viết UI giả không gắn query", "chỉ viết schema để trống không ai gọi", và **tuyệt đối cấm gom toàn bộ việc viết test dồn vào một ticket cuối kỳ**.
2. **Cấu trúc một Lát Cắt Dọc Chuẩn Trendify:**
   Mỗi Ticket nghiệp vụ đi xuyên qua đúng những mắt xích cần thiết để bàn giao một hành vi người dùng kiểm chứng được ngay (`US-XX`):
   - **Data Contract & Transport** ([networking-and-query.md](../../rules/networking-and-query.md)): Zod v4 schema (`schema.ts`) $\rightarrow$ `httpClient` endpoint (`api.ts`) / `"use server"` action bọc `runServerAction` (`actions.ts`) $\rightarrow$ `queryOptions` / `mutationOptions` (`query.ts`).
   - **State & Hook** ([state-management.md](../../rules/state-management.md)): Selector/action trên Zustand store (nếu có) hoặc custom hook.
   - **Presentation & i18n** ([nextjs-and-performance.md](../../rules/nextjs-and-performance.md), [ui-and-design-system.md](../../rules/ui-and-design-system.md), [routing-and-i18n.md](../../rules/routing-and-i18n.md)): RSC Page / Leaf `"use client"` island dùng `<Text />`, Semantic OKLCH, `<AppLink>`, kèm từ điển song ngữ `.vi.json` & `.en.json` khớp key 100%.
   - **Acceptance Test** ([testing.md](../../rules/testing.md)): Bài test tự động tại `tests/` (mirror `src/`) chứng minh lát cắt chạy đúng cả luồng chuẩn lẫn biên lỗi.
3. **Bất biến Xanh Toàn Cục (`Always-Buildable Repo`):**
   - Sau khi khép lại bất kỳ Ticket nào, kho mã nguồn đều phải vượt qua trọn vẹn `npx tsc --noEmit`, `npm run lint` và `npx vitest run`.

---

## 3. Luật Khóa Cứng **Ticket 01 = Shared Contracts & Foundation (`Wave 1`)**

Khi bài toán có từ **2 Tickets trở lên**, **Ticket 01** luôn đóng vai trò viên gạch móng duy nhất ở **`Wave 1`** để giải phóng các nhánh song song ở `Wave 2`:

- Khai báo trước các Shared Interfaces/Types (`I*`, `T*`), Zod v4 contracts cốt lõi và xuất qua cổng công khai `src/modules/<module>/index.ts` ([modular-architecture.md](../../rules/modular-architecture.md)).
- Khai báo tập trung `<MODULE>_ROUTES` (`access: "public" | "guest" | "private"`), nối vào `src/config/routes.ts` (`APP_ROUTES`) và đăng ký bộ nạp từ điển mới vào `src/config/i18n.ts` nếu tạo module mới.
- Viết bộ Contract / Schema Tests đầu tiên trong `tests/` để khóa cứng giao ước giữa các nhánh.

---

## 4. Thuật Toán Lập Đồ Thị **Execution Waves DAG** & Cô Lập File Song Song

Để điều phối nhiều Worker Subagents chạy song song ở pha thực thi mà **0 xung đột Git / 0 ghi đè file của nhau**, Agent phân nhóm toàn bộ Tickets vào đồ thị có hướng không chu trình (**Execution Waves DAG**):

```text
Wave 1 (Foundation — Sequential):
  └── Ticket 01: Shared Contracts, Route Registry & Core Schemas
        │
        ├──► Wave 2 (Parallel Tracks — Disjoint File Scopes):
        │      ├── Track A: Ticket 02 (Vertical Slice A — files A/*)
        │      └── Track B: Ticket 03 (Vertical Slice B — files B/*)
        │
        └──► Wave 3 (Integration & Polish — Blocked by Ticket 02, Ticket 03):
               └── Ticket 04 (Cross-slice integration, end-to-end contract tests)
```

### Quy Tắc Vàng Cho Các Tracks Chạy Chung 1 Wave (`Disjoint File Touch Rule`)

Hai Tickets `X` và `Y` **CHỈ ĐƯỢC PHÉP** xếp chung một Wave song song khi và chỉ khi:

1. Không có quan hệ phụ thuộc trực tiếp (`X` không cần code chưa viết của `Y`).
2. **Giao của 2 tập file dự kiến chạm tới bằng rỗng ($\text{Files}(X) \cap \text{Files}(Y) = \emptyset$):**
   - Nếu cả `X` và `Y` đều cần thêm key vào cùng một file `src/modules/<module>/locales/<module>.vi.json` hoặc cùng sửa `src/modules/<module>/index.ts`:
     - **Giải pháp ưu tiên:** Đẩy phần khai báo khung dùng chung (re-exports tại `index.ts`, khung key i18n hoặc shared query keys) về **Ticket 01 (`Wave 1`)**, còn mỗi Track ở `Wave 2` tách thành các sub-files component/hook/test độc lập.
     - **Giải pháp dự phòng:** Nếu không thể tách rời file, bắt buộc xếp sang 2 Wave kế tiếp nhau (`Wave 2` $\rightarrow$ `Wave 3`). An toàn dữ liệu luôn cao hơn tốc độ gượng ép.

---

## 5. Khóa Cứng Tại Approval Gate 2 (`Hard Stop Invariant`)

Áp dụng cho cả `flow-feature-medium`, `flow-feature-large` và `flow-epic` theo mục 2.2 của [workflow-enforcement.md](../../rules/workflow-enforcement.md):

1. Tự rà soát danh mục **Phase Check**:
   - Mọi User Story (`US-01`, `US-02`...) trong `spec.md` đều đã được phủ bởi ít nhất 1 Ticket.
   - Mọi Ticket đều khai báo rõ `Execution Wave`, `Blocked by`, `Allowed File Scope` và `Acceptance Tests` trong `tests/`.
   - Đồ thị **Execution Waves DAG** không có phụ thuộc vòng và các nhánh chung Wave không trùng bất kỳ đường dẫn file nào.
2. **HARD STOP TẠI GATE 2 ("Dừng sau Spec & Tickets"):**
   - **CẤM TUYỆT ĐỐI** gọi bất kỳ công cụ nào để tạo Micro-Plan (`plans/*`) hay sửa mã nguồn `src/` ngay trong lượt phản hồi này.
   - Xuất bảng tổng quan **Execution Waves DAG** trực quan ra màn hình chat cho User nắm toàn cục và kết thúc bằng câu hỏi duyệt dứt khoát:
     > *"Đặc tả kỹ thuật `spec.md` và bộ Vertical-Slice Tickets (chia theo Execution Waves DAG) đã hoàn tất tại **Approval Gate 2**. Bạn duyệt không để chuyển sang lập JIT Micro-Plan cho Wave 1?"*
   - Dừng lại hoàn toàn và chờ User phản hồi xác nhận bằng văn bản.

### 5.1. Giao Thức Xử Lý Khi User Từ Chối Tại Gate 2 (`Gate Rejection & Re-slicing Protocol`)

Nếu User **không đồng ý** tại Gate 2, Agent giữ nguyên khóa cứng (cấm tạo `plans/*` hay sửa `src/`) và xử lý theo nguyên nhân:

1. **Chỉnh sửa cách chia Ticket hoặc thứ tự Đợt sóng (`Wave / Slice Adjustment`):** Cắt lại phạm vi các file `NN-ticket-*.md`, kiểm tra lại điều kiện `Disjoint File Touch Rule`, cập nhật bảng Waves DAG tại `00-map.md` và trình duyệt lại **Gate 2**.
2. **Thay đổi yêu cầu nghiệp vụ / hợp đồng trong `spec.md` (`Spec Amendment`):** Lùi về `` `phase-spec` `` cập nhật `spec.md`, chạy lại vòng kiểm tra `spec-critic` cho phần thay đổi, đồng bộ lại các Tickets bị ảnh hưởng rồi trình duyệt lại **Gate 2**.
3. **Đảo ngược quyết định kiến trúc cốt lõi của Epic (`Architectural Rollback`):** Lùi hẳn về `` `phase-wayfinder` `` (mở lại Decision Ticket + ADR liên quan, chạy `Cascade Impact Check`) và duyệt lại từ Gate 1.
