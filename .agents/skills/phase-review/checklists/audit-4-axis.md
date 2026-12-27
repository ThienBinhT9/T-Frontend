# Checklist Audit Tĩnh 4 Trục (4-Axis Code Audit Rubric)

Sử dụng rubric này cho subagent `code-auditor` (hoặc Main Agent ở luồng nhỏ) để chấm điểm độc lập toàn bộ `git diff` trước khi cho phép bàn giao. Mọi lỗi mức **CRITICAL / BLOCKER** ở bất kỳ trục nào đều trả kết quả `FAIL` và buộc quay lại vòng sửa lỗi.

---

## Trục 1: Spec, Bounded Context & ADR Alignment (Đúng Nghiệp Vụ & Kiến Trúc Đích)

- [ ] **Khóa cứng Bounded Context (`docs/CONTEXT.md`)**: Tuyệt đối không chứa bất kỳ logic, route hay UI nào của **Seller Center** (quản lý kho hàng loạt, cấu hình payout nhà bán, phân quyền nhân sự shop, báo cáo doanh thu merchant). Chỉ phục vụ **Social Media** và **Marketplace Buyer**.
- [ ] **Độ phủ Acceptance Criteria**: Thực thi đầy đủ 100% User Stories, Edge Cases và trạng thái Loading / Empty / Error đã cam kết trong `.scratch/<effort-slug>/spec.md` và ticket hiện hành.
- [ ] **Tuân thủ Ubiquitous Language & Identity Tiers**: Sử dụng đúng thuật ngữ chuẩn (`Guest` với `guest_id`, `Standard User`, `Step-Up Challenge`, `Listing`, `Storefront`, `Repost`) theo `docs/CONTEXT.md` và các quyết định đã `Accepted` trong `docs/adr/`.
- [ ] **Zero Scope Creep**: Không tự ý thêm tính năng thừa (YAGNI), không tạo file rỗng dự phòng hoặc sửa đổi các module ngoài `Strict File Scope` của ticket.

---

## Trục 2: Modular Architecture, Clean Code & Testing Seam (Chuẩn Cấu Trúc Mô-đun)

- [ ] **Ranh giới liên module (`eslint.config.mjs`)**: Giao tiếp từ Module A sang Module B bắt buộc đi qua cổng công khai `@/modules/<moduleB>` (hoặc `@<moduleB>`). Không tồn tại bất kỳ deep import trái phép nào (`@<moduleB>/services/*`, `@<moduleB>/stores/*`, `@<moduleB>/components/*`, `@<moduleB>/hooks/*`).
- [ ] **Zero Upward Dependency**: Các tầng hạ tầng dùng chung (`src/networking/`, `src/store/`, `src/hooks/`, `src/components/`, `src/utils/`) không import ngược từ `src/modules/*`.
- [ ] **Thin Routing Shell (`src/app/[locale]/**`)**: Các file `page.tsx`, `layout.tsx` chỉ làm nhiệm vụ giải nén async `params`/`searchParams`, Conditional Server Prefetch (`getQueryClient()` + `<HydrateQueryProvider>`) và render Page RSC từ `@<module>/pages/*`.
- [ ] **Giới hạn kích thước & Quy ước đặt tên**:
  - React Component (`.tsx`) `≤ 200` dòng; Utility (`.ts`) `≤ 150` dòng; Service (`api.ts`, `schema.ts`, `actions.ts`) `≤ 250` dòng.
  - Đúng prefix TypeScript (`I*` Interface, `T*` Type, `E*` Enum, Zod inferred type PascalCase không prefix) và chuẩn hóa lỗi qua `isAppApiError(error)` (không dùng `catch (error: any)`).
- [ ] **Testing Seam & Mirroring**: File test đặt tại `tests/` mirror chính xác đường dẫn `src/` (không có `__tests__/` trong `src/`), test đúng seam ưu tiên (Zod schema/mapper → core engine → hook → component logic) và không mock các pure helper nội bộ.
- [ ] **Dọn sạch dấu vết Debug**: Không còn sót bất kỳ tag `[DEBUG-xxxx]` hay `console.log` tạm thời nào trong `src/` và `tests/`.

---

## Trục 3: Security, HTTP-Only Cookie & Boundary Validation (An Toàn Bảo Mật ~500k MAU)

- [ ] **Zero Client Token Exposure**: Tuyệt đối không đọc, lưu trữ hay truyền `access_token` / `refresh_token` qua `localStorage`, `sessionStorage`, `document.cookie` hoặc state phía Client JS. Mọi xác thực dựa hoàn toàn vào HTTP-only, Secure, `SameSite=Lax` cookies.
- [ ] **Zod v4 Boundary Validation**: Mọi dữ liệu đầu vào của `"use server"` Actions (`src/modules/<module>/services/actions.ts`) và phản hồi biên API (`schema.ts`) đều được `safeParse` độc lập phía Server cùng `runServerAction` / `unwrapServerAction`.
- [ ] **Chống XSS & Open Redirect**: Không dùng `dangerouslySetInnerHTML` cho nội dung người dùng tạo (Post, Bio, Listing, Messenger). Mọi `callbackUrl` chuyển hướng đều đi qua `resolveSafeCallbackUrl` (`src/proxy.ts`).
- [ ] **Rate Limiting & Step-Up Auth**: Tôn trọng `HTTP 429` (`Retry-After`, không retry bão), áp dụng đúng `Step-Up Challenge` cho thao tác nhạy cảm và che (redact) toàn bộ PII / token / OTP trong log.

---

## Trục 4: React 19 RSC Performance & OKLCH Design System (Hiệu Năng & Giao Diện)

- [ ] **RSC Mặc Định & Leaf Client Islands**: Mặc định dùng Server Component (`0KB` Client JS); chỉ đẩy `"use client"` xuống node lá tương tác nhỏ nhất. Không re-export tràn lan Client Components qua `index.ts` của module.
- [ ] **Chống Waterfall & Streaming**: Dùng `Promise.all(...)` cho các truy vấn độc lập và bọc `<Suspense fallback={<Skeleton />}>` hợp lý theo bộ quy tắc `vercel-react-best-practices`.
- [ ] **An Toàn Hydration 3 Vùng Nhạy Cảm**:
  - Theme chỉ thao tác qua `<ThemeScript />` và `useTheme()`.
  - Không đọc `window.innerWidth` / `window.matchMedia` trực tiếp; dùng Tailwind breakpoints hoặc `<ViewportGate />` / `useBreakpoint()`.
  - Không gọi thẳng `localStorage` / `sessionStorage`; dùng `createPersistedStore` kèm kiểm tra `useStoreHydrated(...)`.
- [ ] **OKLCH 2-Tier Tokens & Unified Typography**:
  - Chỉ dùng semantic classes (`bg-background`, `text-foreground`, `bg-primary`, `bg-card`, `text-muted-foreground`...), không dùng mã hex cứng (`bg-[#...]`) hoặc biến `--primitive-*` trực tiếp.
  - Mọi văn bản dùng `<Text />` từ `@/components/common` (dùng `font="mono" tabular` cho giá tiền/con số), không viết thẻ `<h1>`–`<h6>` hay `<p>` trần; điều hướng dùng `<AppLink>` / `<ExternalLink>` và route từ `APP_ROUTES`.

---

## Mẫu Kết Luận Của `code-auditor`

```text
[STATIC AUDIT VERDICT]: PASS | FAIL
- Trục 1 (Spec & ADR): PASS/FAIL — [ghi chú bằng chứng file:line]
- Trục 2 (Modular & Clean Code): PASS/FAIL — [ghi chú bằng chứng file:line]
- Trục 3 (Security & Cookie): PASS/FAIL — [ghi chú bằng chứng file:line]
- Trục 4 (React 19 & OKLCH): PASS/FAIL — [ghi chú bằng chứng file:line]
Blocking Issues (nếu có):
1. [CRITICAL/MAJOR] <file>:<line> — <mô tả vi phạm> → <hướng sửa cụ thể>
```
