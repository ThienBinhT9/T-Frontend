# Automated Testing Strategy (Vitest)

Quy chuẩn tổ chức cây thư mục `tests/`, thứ tự ưu tiên chọn tầng kiểm thử (Seam Preference) và nguyên tắc Mock ở biên cho dự án Trendify (Vitest v5).
Tham chiếu: `package.json`, [coding-conventions.md](./coding-conventions.md) và [git-and-tooling.md](./git-and-tooling.md).

---

## 1. Cấu Trúc Thư Mục `tests/` & Quy Ước Đặt Tên File

Toàn bộ mã kiểm thử đặt tập trung tại thư mục gốc **`tests/`** (**CẤM** tạo thư mục `__tests__/` hay file `*.test.ts` lẫn vào bên trong `src/`):

```text
tests/
├── modules/                        # Mirror cấu trúc từng module trong src/modules/<module>/
│   └── auth/
│       ├── hooks/useAuthSession.test.tsx
│       ├── services/{schema,actions,query}.test.ts
│       └── utils/index.test.ts
├── networking/                     # Test cho src/networking/ (http.test.ts, refresh.test.ts, response.test.ts, adapters/)
├── store/                          # Test cho src/store/ (core-store.test.tsx, system.test.ts)
├── components/                     # Test cho src/components/ (typography.test.tsx, app-link.test.tsx, ui/*.test.tsx)
├── hooks/                          # Test cho src/hooks/ (use-app-query.test.tsx, use-app-router.test.tsx, use-breakpoint.test.tsx)
├── proxy/ & routes/ & config/      # Test bảo vệ Edge Proxy (guest-id, matcher, rewrite), Route Registry & i18n loader
├── integration/                    # Kiểm thử tích hợp xuyên tầng (Hydration, Session lifecycle, Vietnamese typography...)
├── governance/                     # Kiểm thử tự động hệ thống Rules, ESLint AST, Hooks, Skills & Subagents
└── mocks/                          # Dữ liệu giả lập & boundary test doubles dùng chung
```

- **Quy tắc đặt tên & Import:** Đặt hậu tố `.test.ts` hoặc `.test.tsx` (ưu tiên `kebab-case` cho shared layers hoặc khớp tên file nguồn trong `modules/`). Import mã nguồn qua alias chuẩn `@/*` hoặc `@<module>/*`.

---

## 2. Thứ Tự Ưu Tiên Chọn Điểm Kiểm Thử (5-Level Seam Preference)

Luôn viết test ở seam sát logic nghiệp vụ nhất, chạy nhanh nhất và ít phụ thuộc giả lập nhất:

| Ưu tiên | Seam kiểm thử | Ví dụ thực tế trong `tests/` | Khi nào bắt buộc có |
|---|---|---|---|
| **1** | **Zod v4 Schema & DTO Mapper** | `tests/modules/auth/services/schema.test.ts` | Mọi input form, `"use server"` Action & API contract |
| **2** | **Core Engine / Pure Utility** | `tests/networking/http.test.ts`, `tests/utils/cookies.test.ts` | Mọi hàm xử lý điều hướng, cookie, chuẩn hóa lỗi |
| **3** | **Store & Custom Hook Logic** | `tests/store/core-store.test.tsx`, `tests/hooks/use-app-query.test.tsx` | Khi hook/store chứa máy trạng thái hoặc side-effect |
| **4** | **Interactive Leaf Component** | `tests/components/ui/toast.test.tsx`, `app-link.test.tsx` | Khi component có rẽ nhánh hiển thị hoặc tương tác người dùng |
| **5** | **Contract & Integration Suite** | `tests/routes/route-contracts.test.ts`, `tests/integration/*` | Đảm bảo đồng bộ 2 chiều (key `vi`/`en`, Route Registry ↔ `proxy.ts`) |

- **Không viết test vô nghĩa cho:** Các file vỏ định tuyến mỏng không chứa logic (`src/app/[locale]/**/page.tsx`), CSS tĩnh thuần túy, hoặc cơ chế nội bộ của thư viện bên thứ ba.

---

## 3. Nguyên Tắc Mocking (Boundary-Only Mocking)

- **Ưu tiên Real Implementation:** Dùng trực tiếp Zod schemas thật, Zustand stores thật (`createAppStore`) và pure helpers thật trong bài test.
- **Chỉ Mock tại Biên (System Boundary):** Chỉ giả lập ở ranh giới mạng (`httpClient` / adapter hoặc `moduleApi`), `next/headers` cookies, hoặc các Browser APIs không có sẵn trong môi trường test.

---

## 4. Các Câu Lệnh Chạy Kiểm Thử Chuẩn

```bash
# Feedback Loop 1 dòng (< 2s) cho 1 file hoặc 1 ca kiểm thử cụ thể
npx vitest run tests/networking/http.test.ts -t "tên ca kiểm thử"

# Chạy toàn bộ test của 1 Feature Module
npx vitest run tests/modules/auth/

# Chạy toàn bộ bộ kiểm thử của dự án trước khi bàn giao
npx vitest run
```
