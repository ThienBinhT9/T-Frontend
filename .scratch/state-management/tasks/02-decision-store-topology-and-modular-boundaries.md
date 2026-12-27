# Decision 02: Quy hoạch Topology & Ranh giới Modular (`src/store/` vs `src/modules/<module>/stores/`)

- **Status**: ✅ Resolved
- **Effort**: `state-management`
- **Date**: 2026-11-14
- **Chosen Option**: **Option A — Kiến trúc Phân Tầng 2 Lớp (2-Tier Hybrid Modular Topology) + Khóa ESLint chéo Module**

---

## 1. Bối cảnh & Vấn đề cần chốt
Dự án Trendify có đồng thời thư mục gốc `src/store/` và 6 phân hệ nghiệp vụ trong `src/modules/` (`@auth`, `@feed`, `@insights`, `@marketplace`, `@profile`, `@settings`). Cần quy hoạch rõ nơi đặt store và chiều phụ thuộc để vừa cho phép tầng `src/networking/adapters/browser.ts` tương tác với Global UI / Session Reset mà không tạo Circular Dependency, vừa giữ tính đóng gói độc lập của từng module.

---

## 2. Các Phương Án Đã Xét
- **Option A (`Chosen`): Kiến trúc Phân Tầng 2 Lớp (`src/store/` + `src/modules/<module>/stores/`)**
  - **Tầng 1 (`src/store/`)**: Chứa Core Store Factory, Session Reset Registry và các App-Shell Global UI Stores (`dialog.store.ts`...).
  - **Tầng 2 (`src/modules/<module>/stores/`)**: Chứa các store nghiệp vụ riêng của từng phân hệ (`*.store.ts`).
  - **ESLint Governance**: Khóa import chéo trực tiếp vào nội bộ `stores/*` của module khác.
- **Option B: Tập trung 100% tại `src/store/`** — Bị loại do phá vỡ tính đóng gói Modular và dễ gây xung đột Git khi làm việc nhóm lớn.
- **Option C: Phân tán 100% vào `src/modules/<module>/stores/`, xóa `src/store/`** — Bị loại do khiến tầng hạ tầng (`browser.ts`) không có điểm neo toàn cục sạch sẽ.

---

## 3. Quyết định Chốt
Chọn **Option A**: Áp dụng mô hình **2-Tier Hybrid Modular Topology** với quy ước hậu tố file `*.store.ts` (ví dụ `src/store/dialog.store.ts`, `src/modules/feed/stores/feedMedia.store.ts`) và khóa ESLint chống import thọc sâu xuyên module.
