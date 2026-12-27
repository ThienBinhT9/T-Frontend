# Decision 02: Kiến Trúc 8 Chặng Của `Epic Flow 2.0` & Cơ Chế Lập Plan Theo Đợt Sóng (JIT Per-Wave Micro-Plans)

- **Trạng thái:** ✅ Resolved (Option B)
- **Ngày chốt:** 2026-11-27

---

## Quyết định đã chốt

1. **Chuẩn hóa Bộ 11 Atomic Phase Skills dùng chung toàn dự án (`.agents/skills/`):**
   - **8 Phase Skills xương sống của `flow-epic` (và tái sử dụng theo tập con cho `flow-feature-large` / `flow-feature-medium`):**
     1. `phase-recon`: Quét tự động các modules liên quan, `docs/adr/`, `docs/CONTEXT.md`, `eslint.config.mjs` → xuất `.scratch/<slug>/recon.md` trước khi phỏng vấn.
     2. `phase-wayfinder`: Phỏng vấn từng câu (cấu trúc 4 phần bắt buộc) + sơ đồ Mermaid State/Sequence + hỗ trợ nhánh `/spike` thử nghiệm nháp → cập nhật `00-map.md` & `docs/adr/` → **🛑 Approval Gate 1 (Duyệt Map)**.
     3. `phase-spec`: Viết `spec.md` theo biểu mẫu kiến trúc Trendify + **tự động chạy vòng phản biện độc lập Red-Team (`spec-critic`)** soi 5 nhóm lỗi (SSR/Hydration, 401 & Cookie `guest_id`/JWT, Cross-module coupling, RSC Waterfall/Bundle, Empty/Error/Loading UX) và tự vá trước khi qua bước kế tiếp.
     4. `phase-tickets`: Ticket `01` khóa cứng Shared Contracts (Types + Zod Schemas + Route/Query Keys); các vertical-slice tickets sau gom thành các **Đợt sóng thực thi (`Wave 1`, `Wave 2 [Parallel]`, `Wave 3`...)** → **🛑 Approval Gate 2 (Duyệt Spec + Tickets + Wave Graph)**.
     5. `phase-plan` (**Just-In-Time Per-Wave Micro-Plan**): Bỏ mô hình viết 1 file `plan.md` khổng lồ cho cả Epic từ đầu (chống *Plan Drift* và *Token Truncation*). Ở đầu mỗi Wave, đọc code thật vừa pass ở Wave trước để sinh `plans/NN-<ticket>.plan.md` (exact types, 2–5 phút/step, TDD cycle) cho đúng các tickets thuộc Wave đó. *(Với `flow-feature-medium` quy mô 2–3 tickets thì sinh gọn trong 1 lượt).*
     6. `phase-implement`: Thực thi TDD Red → Green → Refactor; các tickets cùng 1 Wave chạy song song trên nhánh workspace cô lập (`branch`), chốt cổng `tsc --noEmit` + `npm run lint` + `npx vitest run` xanh 100% cuối mỗi Wave.
     7. `phase-review`: Chạy độc lập 2 nhánh kiểm định: (a) Code Audit 4 trục (Architecture, Security/Cookie, Vercel React 19 Perf, Design System OKLCH) và (b) **Live Browser QA** qua Chrome DevTools MCP (UI Light/Dark, Mobile/Desktop, Cookie `guest_id`/JWT, Console/Network 0 lỗi, A11y & LCP).
     8. `phase-handoff`: Xuất `verification-checklist.md` (đính kèm bằng chứng tự động) + đồng bộ `docs/CONTEXT.md`, chốt trạng thái `Accepted` cho `docs/adr/`, và kết tinh tài liệu vào `docs/learn/` khi có kiến trúc nền mới.
   - **3 Phase Skills bổ trợ cho các luồng chuyên biệt:**
     9. `phase-grill`: Phỏng vấn phản biện gọn/mở rộng cho `flow-feature-small`, `flow-feature-medium`, `flow-feature-large`.
     10. `diagnosing-bugs`: Quy trình 6 bước tìm & diệt bug bằng Feedback Loop cho `flow-bug`.
     11. `phase-triage`: Phân loại & xếp hạng tồn đọng cho `flow-triage`.
