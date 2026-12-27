---
name: phase-handoff
description: Quy trình khóa sổ bàn giao chất lượng cao — xuất verification-checklist.md kèm bằng chứng tự động và thực hiện Knowledge Crystallization vào docs/CONTEXT.md, docs/adr/ và docs/learn/.
---

# Atomic Phase Skill: `phase-handoff` (Bàn Giao Kiểm Chứng & Kết Tinh Tri Thức Hệ Thống)

Skill này là chặng cuối cùng của mọi luồng thực thi (`flow-epic`, `flow-feature-large`, `flow-feature-medium`, `flow-feature-small`, `flow-bug`). Một tính năng tại Trendify chỉ thực sự hoàn tất khi: (1) toàn bộ cổng tự động xanh tuyệt đối, (2) hồ sơ kiểm chứng được bàn giao minh bạch cho con người, và (3) mọi tri thức kiến trúc phát sinh được kết tinh vĩnh viễn vào bộ nhớ dài hạn của dự án thay vì chôn vùi trong lịch sử chat hay thư mục tạm `.scratch/`.

---

## 1. `THE VERIFICATION IRON LAW` — Cổng Bằng Chứng Tươi 5 Bước (`obra/superpowers`)

> ⛔ **THE VERIFICATION IRON LAW:**
> **NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE IN THIS TURN.**
> Nếu bạn chưa trực tiếp chạy lệnh kiểm chứng ngay trong lượt bàn giao hiện tại và đọc tận mắt mã thoát `0`, bạn **KHÔNG ĐƯỢC PHÉP** tuyên bố "đã xong / đã pass" (tuyên bố không kèm bằng chứng tươi = báo cáo sai sự thật).

Thực thi hàm khóa 5 bước (`5-Step Gate Function`) tuân thủ [workflow-enforcement.md](../../rules/workflow-enforcement.md), [testing.md](../../rules/testing.md) và [modular-architecture.md](../../rules/modular-architecture.md):

1. **IDENTIFY & RUN:** Chạy trọn vẹn `npx tsc --noEmit && npm run lint && npx vitest run`.
2. **READ:** Đọc toàn bộ kết quả trả về, đếm chính xác số test files / tests pass và kiểm tra mã thoát `0`.
3. **CLEANUP CHECK:** Xác nhận 0 còn tag `[DEBUG-xxxx]` trong `src/` hoặc `tests/`.
4. **REVIEW CHECK:** Đã có kết quả `PASS` từ `phase-review` (`code-auditor` + `browser-verifier` nếu có bề mặt UI).
5. **ONLY THEN CLAIM:** Chỉ khi đủ cả 4 bước trên mới được phép xuất `verification-checklist.md`.

| Cái cớ ngụy biện (`Common Rationalizations`) | Sự thật khắc nghiệt (`Reality Check`) |
|---|---|
| *"Should work now / Sửa nhỏ thôi chắc chắn chạy ổn rồi"* | `"Chắc ổn"` là lời dự đoán mò, không phải báo cáo kỹ thuật. Hãy chạy lệnh thật! |
| *"Linter báo 0 lỗi rồi"* | Linter $\neq$ TypeScript compiler $\neq$ Runtime Vitest. Phải xanh đồng thời cả 3. |
| *"Subagent vừa báo 100% PASS rồi, khỏi chạy lại"* | Báo cáo của Subagent chỉ là dữ liệu cần kiểm chứng lại độc lập trên workspace chính. |
| *"Nãy ở bước trước chạy pass rồi, giờ chỉ sửa lại 2 dòng chữ"* | Mọi chỉnh sửa sau lần chạy test cuối đều làm bằng chứng cũ hết hạn ngay lập tức. |

---

## 2. Xuất Hồ Sơ Kiểm Chứng (`verification-checklist.md`)

Đọc biểu mẫu chuẩn tại [verification-checklist.template.md](./templates/verification-checklist.template.md) và ghi kết quả thực tế vào `.scratch/<effort-slug>/verification-checklist.md` (với `flow-bug` hoặc `flow-feature-small` không có thư mục `.scratch/<effort-slug>/`, xuất trực tiếp tóm tắt theo đúng cấu trúc 2 phần này trong phản hồi cuối cùng):

1. **Phần 1 — Đã Kiểm Chứng Tự Động (Automated Verification)**:
   - Ghi số liệu thật vừa chạy từ CLI (`tsc`, `eslint`, số lượng file/test của `vitest`) và tóm tắt bằng chứng thực tế từ `browser-verifier` (các URL `/vi/...`, `/en/...`, viewport Desktop/Mobile, Light/Dark mode, trạng thái Cookie Jar, A11y, LCP/CLS, Heap Snapshot).
   - Không ghi chung chung kiểu *"Đã test kỹ"* mà không có số liệu hay tên route cụ thể.
2. **Phần 2 — Cần Kiểm Tra Thủ Công Tinh Gọn (Concise Human Verification)**:
   - Chỉ giữ lại **tối đa 1–3 kịch bản cốt lõi** mà môi trường tự động/MCP không thể xác thực trọn vẹn (ví dụ: thanh toán qua cổng 3DS/ngân hàng thật, luồng OAuth đối tác bên ngoài, cảm giác vuốt chạm vật lý trên điện thoại thật, hoặc duyệt thẩm mỹ chuyển động).
   - Tuyệt đối không đẩy lại cho User những việc máy đã tự kiểm tra được (như kiểm tra lỗi console, kiểm tra thiếu key đa ngôn ngữ hay kiểm tra redirect cơ bản).

---

## 3. Kết Tinh Tri Thức Hệ Thống (Knowledge Crystallization — 3 Tầng Bộ Nhớ)

Mọi hồ sơ trong `.scratch/<effort-slug>/` chỉ là giàn giáo thi công tạm thời. Trước khi kết thúc phiên, Agent PHẢI rà soát và chưng cất tri thức mới vào 3 tầng tài liệu chính thống của repo:

### Tầng 1 — Đồng Bộ Ngôn Ngữ Chung & Ranh Giới Nghiệp Vụ (`docs/CONTEXT.md`)
Cập nhật `docs/CONTEXT.md` khi tính năng vừa hoàn thành:
- Giới thiệu thực thể nghiệp vụ mới, trạng thái đơn hàng/bài viết mới, hoặc mở rộng quy tắc của các cấp định danh (`Guest`, `Standard User`, `Step-Up Challenge`).
- Làm rõ thêm ranh giới giữa `Trendify Client App` (Social Media + Marketplace Buyer) và các hệ thống ngoài để các phiên Agent tương lai không bao giờ hiểu sai thuật ngữ.

### Tầng 2 — Chốt Trạng Thái Quyết Định Kiến Trúc (`docs/adr/`)
Kiểm tra thư mục `docs/adr/`:
- Nếu trong `phase-wayfinder` / `phase-grill` đã tạo bản nháp ADR ở trạng thái `Proposed`, nay code đã chạy thực tế và vượt qua `phase-review` → chuyển trạng thái ADR sang **`Accepted`**, cập nhật ngày hiệu lực và ghi chú ngắn nếu quá trình thi công có tinh chỉnh nhỏ so với thiết kế ban đầu.
- Nếu trong lúc thi công phát sinh một quyết định kiến trúc mới có ảnh hưởng toàn cục (thay đổi quy ước caching, routing, state persistence, networking hoặc hệ thống agentic governance) mà chưa có ADR → tạo mới `docs/adr/NNNN-<slug>.md` đánh số tiếp nối.

### Tầng 3 — Đúc Kết Tài Liệu Chuyên Sâu (`docs/learn/NN-<topic>-deep-dive.md`)
Không tạo file tràn lan trong `docs/learn/` cho mọi tính năng nhỏ. Áp dụng **Tiêu Chí Kích Hoạt Rõ Ràng** dưới đây để quyết định khi nào BẮT BUỘC viết mới hoặc cập nhật `docs/learn/NN-<topic>-deep-dive.md`:

- **PHẢI TẠO MỚI / CẬP NHẬT `docs/learn/` KHI** tác vụ vừa xây dựng hoặc cải tổ một **Cơ Chế Hạ Tầng Xuyên Module (Cross-Cutting Architectural Subsystem)** được tái sử dụng bởi `≥ 3` modules hoặc định hình nền móng kỹ thuật của Trendify — tương đương tầm vóc các bài hiện có (`01-i18n`, `02-theme-engine`, `03-font-system`, `04-auth-session`, `05-react-query`, `06-breakpoint-system`, `07-identity-session`). Nội dung bài viết cần giải thích sâu: *Bài toán cốt lõi & Failure modes ở quy mô ~500k MAU → Sơ đồ luồng dữ liệu → Giải thích từng quyết định thiết kế → Hướng dẫn sử dụng chuẩn & Anti-patterns cần tránh*.
- **KHÔNG TẠO `docs/learn/` KHI** tác vụ chỉ là thêm màn hình CRUD thông thường trong 1 module, sửa giao diện, vá bug cục bộ hoặc thêm endpoint theo đúng mẫu hạ tầng đã có sẵn.

---

## 4. Định Dạng Báo Cáo Kết Thúc Tới User (Clean Sign-off)

Khép lại luồng công việc bằng bản tóm tắt ngắn gọn, súc tích gồm:
1. Danh sách các lát cắt / files chính đã hoàn thành (kèm đường dẫn clickable).
2. Đường dẫn tới `.scratch/<effort-slug>/verification-checklist.md` và các file tài liệu vừa kết tinh trong `docs/CONTEXT.md`, `docs/adr/`, `docs/learn/` (nếu có).
3. Mục **Cần Kiểm Tra Thủ Công** rút gọn để User có thể nghiệm thu ngay trong vài phút.
