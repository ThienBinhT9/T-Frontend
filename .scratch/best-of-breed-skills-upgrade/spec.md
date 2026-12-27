# Technical Spec: Cấy Lõi Thép Best-of-Breed (`mattpocock/skills` + `obra/superpowers`) & Đóng Gói Global Plugin Đa Dự Án

- **Effort Slug:** `best-of-breed-skills-upgrade`
- **Workflow:** `flow-feature-medium` (Chặng 2 `phase-spec` & Chặng 3 `phase-tickets`)
- **Decisions Reference:** [ADR 0009](../../docs/adr/0009-agentic-workflow-and-subagent-architecture.md)

---

## 1. Problem Statement

1. Bộ 11 Atomic Phase Skills vừa xây dựng cho Trendify đã khóa chặt kiến trúc đặc thù của dự án (`guest_id`, `httpClient`, Zustand 4 cổng, OKLCH `<Text />`, 6 Subagents, JIT Per-Wave), nhưng phần **ràng buộc tâm lý chống AI tự ngụy biện / ăn bớt bước** vẫn còn mềm hơn so với hai bộ skill nổi tiếng đã thử lửa qua hàng triệu phiên chạy là `mattpocock/skills` và `obra/superpowers`.
2. Nếu cài thô cả hai bộ `mattpocock/skills` và `obra/superpowers` chồng lên nhau (hoặc chồng lên Trendify), các skill trùng nhiệm vụ (`brainstorming` vs `grill-me`, `prd-to-plan` vs `writing-plans`, `tdd` vs `test-driven-development`, `diagnosing-bugs` vs `systematic-debugging`) sẽ xung đột tên gọi, đường dẫn lưu file và làm loãng context window.
3. Người dùng cần đồng thời **1 gói Global Plugin đã lọc sạch trùng lặp** tại `~/.gemini/config/plugins/` (có công tắc Bật/Tắt nhanh: tắt khi làm Trendify để tránh trùng, bật khi làm các dự án khác chưa có `.agents/` riêng).

---

## 2. Solution Overview

1. **Nâng cấp trực tiếp "Lõi Thép Best-of-Breed" vào bộ Skills & Subagents hiện hữu của Trendify (0 sinh thêm file skill trùng lặp trong repo):**
   - Chọn lọc đúng "nhà vô địch" ở từng khâu giữa `mattpocock/skills` và `obra/superpowers` để cấy nguyên vẹn các **Iron Laws**, **Bảng Bắt Bài Ngụy Biện (`Common Rationalizations Tables`)**, **Luật `1-Test-At-A-Time` qua Public Seam**, **Luật `3-Strike Architectural Stop`**, **Nguyên tắc `Codebase-First Before Asking`**, **Nguyên tắc `Anti-Sycophancy`**, và **Cổng `Subagent Distrust & Fresh Verification Evidence`**.
2. **Đóng gói Global Plugin độc lập tại `~/.gemini/config/plugins/best-of-breed-workflows/`:**
   - Thiết kế trung lập ngôn ngữ/framework (dùng được cho mọi repo ngoài Trendify), gồm đúng **8 Skills Tinh Hoa Không Trùng Lặp** kết hợp `mattpocock` (nửa đầu: khám phá, cắt lát dọc) + `superpowers` (nửa sau: lập plan, kỷ luật TDD, debug 3-strike, xác minh hoàn tất).
   - Đặt `"disabled": true` mặc định trong `plugin.json` để khi đang ở Trendify sẽ không bị nạp trùng; người dùng bật/tắt 1 click trên giao diện **Skills & Customizations** của Antigravity khi chuyển sang dự án khác.

---

## 3. User Stories

- **US-01 (Chống AI hỏi lười ở đầu nguồn):** Khi chạy `phase-grill` hoặc `phase-wayfinder`, Agent bắt buộc tự đọc codebase trả lời mọi câu hỏi kỹ thuật có sẵn trong code trước khi được phép hỏi User, và duyệt theo cây thiết kế từ gốc xuống nhánh.
- **US-02 (Kỷ luật TDD Thép — Xóa code nếu vi phạm & 1 test mỗi nhịp):** Khi chạy `phase-implement`, nếu Agent hoặc `slice-implementer` lỡ viết code trước khi thấy bài test chạy ĐỎ, luật cứng buộc xóa sạch đoạn code đó làm lại từ đầu; mỗi nhịp chỉ viết đúng **1 bài test hành vi qua Public Seam** rồi làm xanh mới sang bài test tiếp theo.
- **US-03 (Chống sửa mò & Dừng kiến trúc sau 3 lần trượt):** Khi chạy `diagnosing-bugs`, nếu sau 3 lần sửa liên tiếp mà lỗi không dứt hoặc đẻ lỗi mới (`3-Strike Stop Rule`), Agent bắt buộc dừng cứng không sửa lần 4 và báo cáo nghi vấn kiến trúc cho User.
- **US-04 (Cấm báo hoàn thành không có bằng chứng tươi & Không tin mù quáng Subagent):** Ở `phase-review` và `phase-handoff`, Main Orchestrator không được tin lời tự khai của Subagent mà phải tự chạy lại lệnh kiểm chứng tươi ngay trong lượt bàn giao.
- **US-05 (Global Plugin gọn sạch cho các dự án ngoài Trendify):** Người dùng có sẵn plugin `best-of-breed-workflows` trong `~/.gemini/config/plugins/` gồm 8 skills tinh hoa không trùng lặp, mặc định tắt ở Trendify và sẵn sàng bật lên cho bất kỳ dự án mới nào trên máy.

---

## 4. Implementation Decisions

### 4.1. Bảng Cấy Lõi Thép Vào Hệ Thống `.agents/` Của Trendify

| File mục tiêu trong Trendify | Cơ chế Best-of-Breed được cấy bổ sung | Nguồn gốc |
|---|---|---|
| `.agents/skills/phase-grill/SKILL.md` & `phase-wayfinder/SKILL.md` | **Codebase-First Iron Law** (*Tự đọc code trước khi hỏi User*) + **Design-Tree Traversal** + Bảng bắt bài ngụy biện khi phỏng vấn | `mattpocock/skills` (`grill-me`, `wayfinder`) |
| `.agents/skills/phase-plan/SKILL.md` | **Zero-Context Engineer Standard** + Bảng bắt bài ngụy biện khi lập Plan (*cấm gộp bước mơ hồ, cấm bỏ qua lệnh verify*) | `obra/superpowers` (`writing-plans`) |
| `.agents/skills/phase-implement/SKILL.md` & `.agents/agents/slice-implementer.md` | **THE TDD IRON LAW** (*Viết code trước test đỏ = XÓA SẠCH LÀM LẠI*) + **1-Test-At-A-Time Vertical Tracer** + **Common Rationalizations Table** (6 cái cớ kinh điển) | Hợp bích `superpowers/tdd` + `mattpocock/tdd` |
| `.agents/skills/diagnosing-bugs/SKILL.md` & `.agents/agents/qa-adversary.md` | **THE DEBUGGING IRON LAW** + **3-Strike Architectural Stop Rule** (*3 lần sửa trượt = dừng cứng báo User, cấm sửa lần 4*) + Bảng chống ngụy biện sửa mò | Hợp bích `mattpocock/diagnosing-bugs` + `superpowers/systematic-debugging` |
| `.agents/skills/phase-review/SKILL.md`, `phase-handoff/SKILL.md` & `.agents/agents/code-auditor.md` | **THE VERIFICATION IRON LAW** (*Bằng chứng chạy tươi ngay trong lượt*) + **Subagent Distrust Gate** + **Anti-Sycophancy Rule** + Bảng chống ngụy biện khóa sổ | `obra/superpowers` (`verification-before-completion`, `receiving-code-review`) |

> **Ràng buộc Ngân sách Dung lượng:** Mọi file `SKILL.md` và `.agents/agents/*.md` sau khi cấy thêm bảng chống ngụy biện vẫn phải giữ gọn dưới trần `< 12,000` bytes (cô đọng, sắc như dao cạo, không văn vẻ thừa) để pass toàn bộ bộ kiểm thử quản trị hiện hữu.

### 4.2. Cấu Trúc Gói Global Plugin Đa Dự Án (`~/.gemini/config/plugins/best-of-breed-workflows/`)

Tuân thủ đúng chuẩn manifest `plugin.json` của Antigravity:

```text
~/.gemini/config/plugins/best-of-breed-workflows/
├── plugin.json                                     # name: "best-of-breed-workflows", disabled: true
├── README.md                                       # Hướng dẫn bật/tắt & bảng 8 skills
└── skills/
    ├── wayfinder/SKILL.md                          # [Pocock] Bản đồ quyết định Epic & Fog of War
    ├── grill-me/SKILL.md                           # [Pocock] Phỏng vấn cây thiết kế & Codebase-First
    ├── to-spec/SKILL.md                            # [Pocock] Tổng hợp đặc tả kỹ thuật chuẩn PRD
    ├── to-tickets/SKILL.md                         # [Pocock] Cắt lát dọc Tracer-Bullet Slices
    ├── writing-plans/SKILL.md                      # [Superpowers] Lập plan chi tiết 2–5 phút/step
    ├── tdd/SKILL.md                                # [Hybrid] Iron Law Delete-First + 1-Test-At-A-Time
    ├── systematic-debugging/SKILL.md               # [Hybrid] 1-Line Repro Loop + 3-Strike Stop
    └── verification-before-completion/SKILL.md     # [Superpowers] Fresh Evidence & Subagent Distrust
```

---

## 5. Testing Decisions

| Seam | Test Files | Nội dung kiểm thử |
|---|---|---|
| **1. Iron Laws & Anti-Rationalization Governance** | `tests/governance/discovery-planning-skills.test.ts`, `tests/governance/execution-verification-skills.test.ts`, `tests/governance/subagents-roster.test.ts` | Bổ sung kiểm tra sự hiện diện của các chốt chặn cốt lõi (`IRON LAW`, `Common Rationalizations` / `Ngụy biện`, `1-Test-At-A-Time`, `3-Strike`, `Subagent`, `Codebase-First`), đồng thời xác nhận tất cả files vẫn nằm dưới ngưỡng `< 12,000` bytes và `0` broken links. |
| **2. Global Plugin Inventory & Manifest Check** | Kiểm chứng qua CLI / Node script & Language Server RPC `GetAllPlugins` (hoặc kiểm tra cấu trúc JSON/YAML trực tiếp) | Xác nhận `plugin.json` hợp lệ (chỉ dùng các top-level fields được Antigravity hỗ trợ, `"disabled": true`), đủ 8 `SKILL.md` có YAML frontmatter chuẩn. |
