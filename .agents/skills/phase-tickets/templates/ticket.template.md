# Ticket `<ID>`: `<Tiêu Đề Lát Cắt Dọc Ngắn Gọn, Rõ Nghiệp Vụ>`

- **Execution Wave:** `Wave <N> (<Sequential | Parallel Track A/B/C>)`
- **Blocked by:** `<None (Foundation) | Ticket 01, ...>`
- **Blocks:** `<Ticket 0X, ... | None>`
- **Spec:** `` `../spec.md` ``
- **User Stories:** `US-01, ...`

---

## 1. Vertical Slice Scope (Phạm Vi Lát Cắt Dọc)

1. **Contracts & Networking (`services/`):**
   - `<Schema Zod v4 / Endpoints httpClient / Server Action runServerAction / Query Factories>`
2. **State & Hooks (`stores/` / `hooks/`):**
   - `<Selector Zustand / Custom Hook / Không phát sinh>`
3. **UI, Routing & i18n (`pages/` / `components/` / `locales/`):**
   - `<RSC Page / Leaf "use client" Component dùng Text + OKLCH + AppLink + đồng bộ .vi.json & .en.json>`
4. **Acceptance Tests (`tests/` Mirror):**
   - `<Đường dẫn cụ thể: tests/modules/<module>/...test.ts(x) — các kịch bản bắt buộc kiểm chứng>`

---

## 2. Strict File Touch Scope (Bảo Vệ Cô Lập Song Song)

> Chỉ được tạo mới hoặc chỉnh sửa các đường dẫn dưới đây (đảm bảo không va chạm với các Track khác cùng Wave):

- `src/modules/<module>/...`
- `tests/modules/<module>/...`

---

## 3. Architectural Guardrails (Ràng Buộc Bắt Buộc)

- Không gọi `fetch()` trần, không đọc `localStorage` / `window.innerWidth` trực tiếp, không dùng thẻ `<h1>`–`<h6>`/`<p>` trần hay mã màu hex.
- Giữ đúng ranh giới `guest_id` / HttpOnly JWT và không import thọc sâu vào nội bộ module khác.

---

## Definition of Done

- [ ] `npx vitest run <đường-dẫn-test-của-ticket>` — 100% PASS (đã chạy đủ chu trình Red $\rightarrow$ Green)
- [ ] `npx tsc --noEmit` — 0 errors
- [ ] `npm run lint` — 0 errors
