# JIT Micro-Plan — Ticket `<ID>`: `<Tên Ngắn Gọn Của Ticket>`

- **Ticket gốc:** `` `../tasks/NN-ticket-<ID>-<slug>.md` ``
- **Wave hiện tại:** `Wave <N> (<Sequential | Parallel Track X>)`
- **Hợp đồng thực tế kế thừa từ Wave trước:** `<Liệt kê exact exports/types đã đọc thật trên đĩa từ Wave K-1, hoặc ghi "Wave 1 Foundation">`

---

## 1. Disjoint File Structure (Bảng Phân Vai File Cụ Thể)

| Đường dẫn File (từ gốc repo) | Hành động (`Create` / `Modify`) | Trách nhiệm duy nhất |
|---|---|---|
| `tests/modules/<module>/...test.ts` | `Create` | `<Kiểm chứng seam ...>` |
| `src/modules/<module>/...` | `Create / Modify` | `<Cài đặt logic / UI ...>` |
| `src/modules/<module>/locales/<module>.vi.json` | `Modify` | `<Thêm từ điển tiếng Việt>` |
| `src/modules/<module>/locales/<module>.en.json` | `Modify` | `<Đồng bộ 100% key tiếng Anh>` |

---

## 2. Exact Contracts & Signatures (Chữ Ký Chính Xác — 0 Đoán Mò)

```ts
// Ghi rõ Zod v4 schema, TypeScript interfaces (I*), types (T*), chữ ký hàm/hook/component
// và các Trendify primitives sử dụng (httpClient, runServerAction, Text, AppLink, appToast...)
```

---

## 3. Bite-Sized 5-Step TDD Execution Plan (2–5 Phút / Bước)

- [ ] **Step 1 — Write Failing Test (`Red Setup`):**
  - Tạo file `tests/modules/<module>/...test.ts` bao phủ luồng chuẩn, luồng `guest_id`/JWT và biên lỗi (`401`/`429`/Zod invalid).
- [ ] **Step 2 — Verify FAIL (`Confirm Red`):**
  - Chạy: `npx vitest run tests/modules/<module>/...test.ts` $\rightarrow$ Xác nhận **FAIL** đúng kỳ vọng nghiệp vụ.
- [ ] **Step 3 — Implement Minimal Clean Code (`Write Implementation`):**
  - Bước 3.1 (2–5m): `<Cài đặt schema / transport / hook với chữ ký ở Mục 2>`.
  - Bước 3.2 (2–5m): `<Cài đặt RSC / Leaf Client UI với Text + Semantic OKLCH + i18n vi/en>`.
- [ ] **Step 4 — Verify PASS & Refactor (`Confirm Green`):**
  - Chạy: `npx vitest run tests/modules/<module>/...test.ts` $\rightarrow$ Xác nhận **100% PASS**, tối ưu code sạch.
- [ ] **Step 5 — Full Quality Gate & Ticket Check-off:**
  - Chạy tuần tự: `npx tsc --noEmit`, `npm run lint`, `npx vitest run` $\rightarrow$ `0 errors`, cập nhật `[x]` vào Ticket.

---

## 4. Pre-Flight Review: 5 Failure Modes Check

1. **Hallucinated Symbols / ESLint Traps:** `<Đã xác thực mọi đường dẫn import; 0 fetch trần, 0 localStorage trần, 0 next/link, 0 sonner>`
2. **Parallel File Contention:** `<Đã đối chiếu 0 trùng file với các Track song song trong cùng Wave>`
3. **RSC Boundary & Hydration Safety:** `<"use client" đặt ở node lá; đã dùng ViewportGate / useStoreHydrated nếu cần>`
4. **Testing Seam & Mock Boundary:** `<Chỉ mock tại biên mạng httpClient; test chạy trên Zod/logic thật>`
5. **i18n Parity & OKLCH Typography:** `<Khớp 1-1 key .vi.json & .en.json; 100% dùng component Text và Semantic Tokens>`
