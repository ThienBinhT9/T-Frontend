# Workflow Enforcement

Quy tắc bắt buộc tuân thủ hệ thống quy trình (Orchestrator Flows + Atomic Phase Skills) cho mọi task. Agent vi phạm bất kỳ quy tắc nào dưới đây = phản hồi KHÔNG HỢP LỆ.

---

## 1. Đọc Trước Khi Làm (Mandatory Read)

**TRƯỚC KHI bắt đầu bất kỳ task nào**, Agent PHẢI:

1. Đọc `AGENTS.md` — Bảng Định Tuyến, danh mục Subagents, Rules & Skills.
2. Đọc `docs/CONTEXT.md` — Bounded Context & Thuật ngữ nghiệp vụ (Ubiquitous Language).
3. Sizing task → Xác định Orchestrator Skill phù hợp (`flow-epic`, `flow-feature-large`, `flow-feature-medium`, `flow-feature-small`, `flow-bug`, `flow-triage`) và đọc `SKILL.md` của luồng đó.
4. Ở từng giai đoạn (Phase), kích hoạt và đọc đúng **Atomic Phase Skill** tương ứng (`phase-recon`, `phase-wayfinder`, `phase-grill`, `phase-spec`, `phase-tickets`, `phase-plan`, `phase-implement`, `phase-review`, `phase-handoff`, `diagnosing-bugs`, `phase-triage`) cùng `templates/` / `checklists/` đi kèm.
5. Đọc các Domain Rules liên quan trong `.agents/rules/` trước khi thiết kế hoặc viết code.

> ⛔ Agent KHÔNG ĐƯỢC nhảy vào viết code hay sinh hồ sơ mà chưa đọc Orchestrator Flow và Phase Skill của bước hiện tại.

---

## 2. Phase Gate Enforcement — Không Được Nhảy Phase

Mỗi luồng điều phối có các phase tuần tự. Agent **CẤM TUYỆT ĐỐI** nhảy cóc qua bất kỳ phase nào.

### 2.1. Quy tắc Phỏng vấn Theo Lượt (Turn-by-turn Interactive Loop)
Áp dụng cho các phase phỏng vấn sâu (`phase-wayfinder` và `phase-grill` ở Feature Vừa/Lớn):
- Mỗi lượt phản hồi CHỈ ĐƯỢC PHÉP hỏi và xử lý **ĐÚNG 1 CÂU HỎI**.
- **Cấu trúc bắt buộc 4 phần của mỗi câu hỏi:**
  1. **Bối cảnh & Vấn đề cần chốt**: Giải thích rõ tại sao câu hỏi này quan trọng đối với kiến trúc/nghiệp vụ.
  2. **Các phương án lựa chọn (Options A, B, C...)**: Liệt kê rõ ràng các hướng đi khả thi.
  3. **Khuyến nghị từ Tech Lead (Recommendation)**: Chỉ rõ phương án nên chọn, gắn nhãn `(Recommended)`.
  4. **Giải thích Tại sao (Deep-dive Rationale)**: Phân tích chuyên sâu về hiệu năng Next.js 16, DX của team, khả năng mở rộng (~500k MAU) và rủi ro/failure modes nếu chọn sai.
- **Dừng lại ngay lập tức**: Sau khi gửi câu hỏi, Agent BẮT BUỘC DỪNG LẠI và CHỜ User trả lời. Tuyệt đối không được tự ý tạo plan, spec, tickets hay sinh trước các file decision tiếp theo.

### 2.2. Khóa Cứng Tại Điểm Duyệt (Hard Stop Invariant)
Tại mọi **Approval Gate** ("Dừng sau Chẩn đoán & Phương án sửa", "Dừng sau Map", "Dừng sau Spec & Tickets", "Dừng sau Triage"):
- Agent **BỊ CẤM TUYỆT ĐỐI** gọi bất kỳ tool nào (`write_file`, `edit_file`, `run_command`, `invoke_subagent`...) để thực hiện công việc của phase kế tiếp.
- Lượt phản hồi tại Approval Gate PHẢI kết thúc bằng câu hỏi duyệt rõ ràng (ví dụ: *"Bạn duyệt không?"* hoặc *"Bạn duyệt phương án sửa này không?"*) và **DỪNG LẠI** chờ User phản hồi bằng văn bản.
- Chỉ khi User gửi tin nhắn đồng ý ("duyệt", "ok", "tiếp tục") thì Agent mới được kích hoạt phase tiếp theo.

### 2.3. Cổng Duyệt Chẩn Đoán Bug & Vòng Lặp Suy Nghĩ Lại Tối Đa 3 Lần (`flow-bug`)
Trong `flow-bug`, sau khi tái hiện lỗi và xác định gốc rễ bằng bằng chứng thực nghiệm, Agent **CẤM tự ý sửa `src/` ngay** mà phải:
1. Gỡ sạch mọi log đo tạm `[DEBUG-xxxx]` khỏi `src/`, trình bày ngắn gọn **Phiếu Chẩn Đoán 3 Phần** (*Tại sao bị lỗi* → *Cách giải quyết đề xuất* → *Danh sách file & vị trí cần sửa*) và dừng cứng hỏi: `"Bạn duyệt phương án sửa này không?"`.
2. **Nếu User không chấp nhận / phản biện:** Kích hoạt vòng lặp suy nghĩ lại trên context hiện tại + kiểm chứng lại mã nguồn thực tế để đưa ra phương án giải quyết mới xác đáng hơn, giới hạn tối đa **3 vòng (`1/3 → 2/3 → 3/3`)**. Quá 3 vòng vẫn chưa đồng thuận thì dừng hẳn để User chốt trực tiếp hướng kiến trúc (cấm đoán mò sang vòng thứ 4).

**Trước khi chuyển sang phase tiếp theo**, Agent PHẢI tự kiểm tra:

```text
✅ Phase Check:
- [ ] Phase hiện tại đã tạo đúng output file tại đúng location trong .scratch/<slug>/?
- [ ] Output file có đủ các section bắt buộc theo template của Phase Skill?
- [ ] Nếu là phase-spec ở Feature Lớn / Epic → đã chạy vòng phản biện độc lập (spec-critic)?
- [ ] Nếu có Approval Gate → đã hỏi user và được duyệt bằng văn bản?
- [ ] Nếu có thuật ngữ / quyết định kiến trúc mới → đã cập nhật docs/CONTEXT.md và docs/adr/?
```

---

## 3. Output Location — File Phải Đúng Chỗ

| Phase Skill | Output bắt buộc | Location chuẩn |
|---|---|---|
| `phase-recon` | Bản đồ hiện trạng & phạm vi ảnh hưởng | `.scratch/<effort-slug>/recon.md` |
| `phase-wayfinder` | Wayfinder Map + Decision Tickets + ADR | `.scratch/<effort-slug>/tasks/00-map.md`, `01-decision-*.md`, `docs/adr/` |
| `phase-grill` | Cập nhật thuật ngữ / ADR (nếu có) | `docs/CONTEXT.md`, `docs/adr/` |
| `phase-spec` | Đặc tả kỹ thuật (đã qua Red-Team check) | `.scratch/<effort-slug>/spec.md` |
| `phase-tickets` | Các Vertical-Slice Tickets + Wave DAG | `.scratch/<effort-slug>/tasks/NN-ticket-<ID>-<slug>.md` |
| `phase-plan` | JIT Micro-Plans theo từng Wave (hoặc `plan.md` tổng) | `.scratch/<effort-slug>/plans/ticket-<ID>-<slug>.plan.md` + `plan.md` |
| `phase-implement` | Source code + Acceptance Tests | `src/` + `tests/` (mirror `src/`) |
| `phase-review` | Báo cáo Audit 4 trục + Live Browser QA | Inline / `.scratch/<effort-slug>/` |
| `phase-handoff` | Verification Checklist + Kết tinh tài liệu | `.scratch/<effort-slug>/verification-checklist.md` (+ `docs/learn/` nếu cần) |

> ⛔ Agent KHÔNG ĐƯỢC ghi output quy trình vào thư mục artifact của IDE thay cho `.scratch/<effort-slug>/`.

---

## 4. Tiêu Chuẩn Bắt Buộc Của Spec, Tickets, Plans & Implement

1. **Spec (`spec.md`):** Phải đủ `Problem Statement`, `Solution`, `User Stories`, `Implementation Decisions` (kèm Red-Team Pre-Mortem check cho Feature Lớn / Epic), và `Testing Decisions`.
2. **Tickets (`tasks/`):** Phải cắt **Vertical-Slice** qua các tầng cần thiết, khai báo `Execution Wave` + `Blocked by`, và **BẮT BUỘC có Acceptance Test** trong `tests/`.
3. **JIT Micro-Plans (`plans/`):** Không viết 1 file plan khổng lồ dễ lỗi thời cho Epic nhiều đợt sóng; sinh Micro-Plan theo từng Wave dựa trên code thật vừa pass ở Wave trước, kèm 5 Failure Modes và chu trình **TDD 5 bước** (`Write failing test → Verify FAIL → Implement → Verify PASS → Commit/Gate`).
4. **Implement & Handoff:** Không bao giờ báo hoàn thành nếu chưa xanh đồng thời `npx tsc --noEmit`, `npm run lint`, `npx vitest run` (và không còn sót tag `[DEBUG-xxxx]` trong `src/`), kèm `verification-checklist.md` rõ ràng phần Đã Test Tự Động vs Cần Test Thủ Công.
