# Ticket 02: Cấy Lõi Thép TDD, Debug `3-Strike Stop` & Cổng Xác Minh `Subagent Distrust`

- **Execution Wave:** Wave 1 (Parallel Track B — chạy song song được với Ticket 01)
- **Blocked by:** None
- **Blocks:** None
- **Spec:** [`../spec.md`](../spec.md)
- **User Stories:** US-02, US-03, US-04

---

## Vertical Slice Scope

1. **Nâng cấp 4 Skills thực thi/kiểm định & 3 Subagents trong `.agents/` (giữ kích thước `< 12KB`/file):**
   - `.agents/skills/phase-implement/SKILL.md` & `.agents/agents/slice-implementer.md`:
     - Cấy **THE TDD IRON LAW** (`obra/superpowers`): *"Viết code sản phẩm trước khi thấy bài test chạy ĐỎ = XÓA SẠCH ĐOẠN CODE ĐÓ VÀ LÀM LẠI TỪ ĐẦU (không giữ làm tham khảo, không comment lại)."*
     - Cấy **One-Test-At-A-Time Vertical Rule** (`mattpocock/skills/tdd`): chỉ viết **1 bài test hành vi qua Public Seam** tại một thời điểm, làm xanh xong mới viết bài test tiếp theo (cấm sinh hàng loạt 10 bài test tưởng tượng cùng lúc).
     - Bổ sung **Bảng Bắt Bài Ngụy Biện TDD** (6 cái cớ kinh điển).
   - `.agents/skills/diagnosing-bugs/SKILL.md` & `.agents/agents/qa-adversary.md`:
     - Cấy **THE 3-STRIKE ARCHITECTURAL STOP RULE** (`obra/superpowers/systematic-debugging`): sửa **3 lần liên tiếp** không dứt điểm hoặc đẻ lỗi mới → **DỪNG CỨNG LẬP TỨC, CẤM SỬA LẦN 4**, hoàn tác bản sửa dở và báo cáo nghi vấn sai kiến trúc cho User.
     - Bổ sung **Bảng Bắt Bài Ngụy Biện Debug**.
   - `.agents/skills/phase-review/SKILL.md`, `.agents/skills/phase-handoff/SKILL.md` & `.agents/agents/code-auditor.md`:
     - Cấy **THE VERIFICATION IRON LAW** & **Subagent Distrust Gate** (`obra/superpowers/verification-before-completion`): lời báo cáo của Subagent không phải bằng chứng; bắt buộc chạy lệnh kiểm chứng tươi ngay trong lượt bàn giao + **Anti-Sycophancy Rule** + **Bảng Bắt Bài Ngụy Biện Khóa Sổ**.
2. **Acceptance Tests:**
   - Cập nhật `tests/governance/execution-verification-skills.test.ts` và `tests/governance/subagents-roster.test.ts` khóa cứng sự hiện diện của các Iron Laws, `3-Strike`, `1-Test-At-A-Time`, `Subagent Distrust`, giới hạn `< 12,000` bytes và `0` broken links.

---

## Definition of Done
- [x] `npx vitest run tests/governance/ tests/integration/agentic-ecosystem-integrity.test.ts` — 100% PASS
- [x] `npx tsc --noEmit` & `npm run lint` — 0 errors
