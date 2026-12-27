# Kiến Trúc Đa Ngôn Ngữ (i18n) Trong Trendify — Deep Dive & Request Lifecycle

> **Tài liệu thuộc chuyên mục:** `docs/learn/`  
> **Mã chủ đề:** `01-i18n-architecture-deep-dive`  
> **Mục tiêu:** Hướng dẫn toàn diện và giải phẫu chi tiết luồng vận hành của hệ thống đa ngôn ngữ (i18n) trong dự án Trendify (Next.js 16 + React 19 + `next-intl`).

---

## 1. Bản Đồ Tổng Thể Hệ Thống (Architecture Blueprint)

Hệ thống đa ngôn ngữ của Trendify được cấu thành từ **8 mắt xích kỹ thuật** độc lập nhưng liên kết chặt chẽ:

```
trendify/
├── next.config.ts                      <-- (1) Đăng ký plugin nạp i18n vào Next.js build
└── src/
    ├── config/
    │   └── i18n.ts                    <-- (2) Cấu hình định tuyến, dynamic modular loader
    ├── proxy.ts                        <-- (3) Gateway mạng: bắt locale, set-cookie, auth guard
    ├── utils/
    │   └── navigation.ts               <-- (4) Bộ primitive điều hướng tự động bảo lưu locale
    ├── locales/                        <-- (5) Từ điển dùng chung toàn app (trendify.*.json)
    ├── modules/*/locales/              <-- (6) Từ điển tách riêng theo domain module (*.*.json)
    ├── components/common/
    │   └── language-switcher/          <-- (7) Client UI: trigger startTransition đổi locale
    └── app/
        └── [locale]/                   <-- (8) App Router Segment
            ├── layout.tsx              <-- Root layout: gán <html lang>, generateStaticParams
            └── page.tsx                <-- Server Component demo: gọi getTranslations()
```

---

## 2. Chi Tiết Vai Trò Của Từng Mắt Xích

### 2.1. [next.config.ts](file:///Users/dophong/Documents/Coding/trendify/next.config.ts) — Đăng Ký Request Lifecycle Plugin
```ts
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/config/i18n.ts");
export default withNextIntl(nextConfig);
```
- **Vai trò:** Hoạt động như một Webpack / Turbopack Plugin.
- **Nhiệm vụ:** Thiết lập một virtual module alias trỏ thẳng vào file `./src/config/i18n.ts`. Bất cứ khi nào runtime của server gọi các hàm của `next-intl/server` (như `getTranslations`, `getMessages`), plugin này sẽ điều phối Next.js nạp file cấu hình `i18n.ts` vào ngữ cảnh request.

### 2.2. [src/config/i18n.ts](file:///Users/dophong/Documents/Coding/trendify/src/config/i18n.ts) — Trái Tim Cấu Hình & Modular Dictionaries
File này quản lý 3 thành phần cốt lõi:
1. **Luật định tuyến (`routing`)**:
   ```ts
   export const routing = defineRouting({
     locales: ["vi", "en"] as const,
     defaultLocale: "vi" as const,
     localePrefix: "always", // Bắt buộc mọi URL đều có tiền tố /vi hoặc /en
   });
   ```
2. **Modular Dictionary Loader (`loadMessages`)**:
   Từ điển được chia tách theo từng domain (`common`, `auth`, `feed`, `profile`, `settings`, `marketplace`). Tải song song qua `Promise.all` với dynamic `import()`:
   ```ts
   async function loadMessages(locale: TLocale) {
     const entries = await Promise.all(
       Object.entries(sources).map(async ([namespace, load]) => {
         try {
           return [namespace, (await load(locale)).default] as const;
         } catch (e) {
           console.error(`[i18n] Missing "${namespace}" for "${locale}"`, e);
           return [namespace, {}] as const; // Self-healing fallback
         }
       }),
     );
     return Object.fromEntries(entries);
   }
   ```
3. **Cấu hình request server-side (`getRequestConfig`)**:
   ```ts
   export default getRequestConfig(async (context) => {
     const requested = await context.requestLocale;
     const currentLocale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
     return {
       locale: currentLocale,
       timeZone: "Asia/Ho_Chi_Minh",
       messages: await loadMessages(currentLocale),
     };
   });
   ```

### 2.3. [src/proxy.ts](file:///Users/dophong/Documents/Coding/trendify/src/proxy.ts) — Gateway Mạng & Kiểm Soát Truy Cập
File này chạy trước khi request đi vào App Router:
- **Tự động bắt subpath (`handleI18nRouting`)**:
  - Gặp URL gốc `/` ➔ Đọc cookie `NEXT_LOCALE` hoặc cấu hình mặc định để redirect sang `/vi` hoặc `/en` (HTTP 307).
  - Tự động gắn header `Set-Cookie: NEXT_LOCALE=...` để ghi nhớ sở thích ngôn ngữ của user.
- **Tích hợp Guard Xác Thực (Auth Guard)**:
  - Nếu đã đăng nhập mà vào trang Guest (`/vi/login`) ➔ Chuyển hướng sang `/vi/feed`.
  - Nếu chưa đăng nhập mà vào trang Private (`/vi/settings`) ➔ Chuyển hướng sang `/vi/login?callbackUrl=%2Fsettings`.
  - Hàm `extractLocaleAndPath` bóc tách an toàn locale và pathname sạch, loại bỏ triệt để nguy cơ double-slash (`//`).

### 2.4. [src/utils/navigation.ts](file:///Users/dophong/Documents/Coding/trendify/src/utils/navigation.ts) — Bộ Điều Hướng Nhận Biết Locale
```ts
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
```
- `<Link href="/marketplace">`: Tự động chuyển thành `<a href="/vi/marketplace">` (hoặc `/en/marketplace`).
- `usePathname()`: Trả về pathname thuần không chứa tiền tố locale (ví dụ `/marketplace`), giúp so sánh route sạch sẽ.
- `useRouter()`: Cung cấp `router.replace(pathname, { locale: "en" })` để chuyển ngôn ngữ mượt mà.

### 2.5. [src/components/common/language-switcher/LanguageSwitcher.tsx](file:///Users/dophong/Documents/Coding/trendify/src/components/common/language-switcher/LanguageSwitcher.tsx) — Client Switcher
```tsx
const [isPending, startTransition] = useTransition();

const handleLocaleChange = (nextLocale: TLocale) => {
  if (nextLocale === currentLocale) return;
  startTransition(() => {
    router.replace(pathname, { locale: nextLocale });
  });
};
```
- Sử dụng React 19 `startTransition`: Đánh dấu việc đổi ngôn ngữ là tác vụ nền (non-blocking). Giao diện không bị đơ, nút bấm có trạng thái `isPending` trong khi server stream dữ liệu về.
- Sử dụng `router.replace`: Ghi đè URL hiện tại trên thanh địa chỉ, không làm rác lịch sử Back/Forward của trình duyệt.

### 2.6. [src/app/[locale]/layout.tsx](file:///Users/dophong/Documents/Coding/trendify/src/app/[locale]/layout.tsx) — Root Segment Layout
- Cập nhật thuộc tính ngữ nghĩa HTML: `<html lang={locale}>`.
- Kích hoạt cơ chế Static Pre-rendering:
  ```tsx
  export function generateStaticParams() {
    return routing.locales.map((locale) => ({ locale }));
  }
  ```
  Giúp Next.js sinh sẵn HTML tĩnh cho cả 2 ngôn ngữ `/vi` và `/en` trong quá trình build production.

---

## 3. Giải Phẫu Chi Tiết 4 Thắc Mắc Kỹ Thuật (Under-The-Hood Q&A)

### Câu Hỏi 1: `handleI18nRouting` có đính 2 trường `locale` và `NEXT_LOCALE` vào Cookie không?
**Trả lời:**
- `handleI18nRouting` chỉ gắn **1 trường Cookie duy nhất**, đó là:
  ```http
  Set-Cookie: NEXT_LOCALE=en; Path=/; SameSite=lax
  ```
- Không có cookie nào tên là `locale`.
- Cookie `NEXT_LOCALE` chỉ đóng vai trò **ghi nhớ sở thích (preference memory)**. Khi người dùng mở tab mới và gõ `http://localhost:3001/` (URL trọc, không có tiền tố), proxy đọc cookie này để redirect họ về đúng `/en` hoặc `/vi`.
- Khi request tiếp tục đi sâu vào App Router, thông tin locale được truyền qua **Request Header nội bộ** (`x-next-intl-locale: en`) và qua tham số URL (`[locale]`).

---

### Câu Hỏi 2: Next.js làm sao tự biết gọi vào `getRequestConfig` trong `src/config/i18n.ts`?
**Trả lời:**
- Điểm mấu chốt nằm ở [next.config.ts](file:///Users/dophong/Documents/Coding/trendify/next.config.ts):
  ```ts
  const withNextIntl = createNextIntlPlugin("./src/config/i18n.ts");
  ```
- Hàm `createNextIntlPlugin` hoạt động như một Webpack / Turbopack hook. Nó đăng ký đường dẫn file cấu hình vào module resolution map của server runtime.
- Khi Server Component hoặc tầng server gọi bất kỳ hàm nào của thư viện (như `getTranslations()`), `next-intl` runtime sẽ tự động tra cứu file cấu hình được gắn qua plugin này để thực thi `getRequestConfig`.

---

### Câu Hỏi 3: Tại sao lại chạy vào `layout.tsx` tiếp? Có bị re-render lại toàn bộ trang không?
**Trả lời:**

#### Tại sao lại chạy vào `layout.tsx`?
Trong Next.js App Router, cấu trúc route là `src/app/[locale]/layout.tsx`.
- `[locale]` là một dynamic route segment.
- Khi chuyển đổi từ `/vi` sang `/en`, tham số segment thay đổi (`params.locale: "vi"` ➔ `"en"`).
- Thẻ `<html lang="...">` nằm trong `layout.tsx`. Để tài liệu HTML cập nhật chuẩn thuộc tính `lang="en"`, Next.js bắt buộc phải thực thi lại từ cấp layout tương ứng với segment đó.

#### Có bị "re-render đập đi xây lại" toàn bộ không?
Cần phân biệt rõ giữa **Server Execution** và **Browser DOM Rendering**:

| Môi trường | Cơ chế diễn ra |
|---|---|
| **Server** | `layout.tsx` và `page.tsx` đều chạy hàm trên server để tạo ra RSC Flight Stream mới chứa các text tiếng Anh. |
| **Browser (Client)** | **KHÔNG hề unmount hay reload lại trang (F5)!** |

React 19 áp dụng thuật toán **Reconciliation**:
- Giữ nguyên toàn bộ cấu trúc DOM, các file stylesheet (`globals.css`), font chữ đã tải, và JavaScript runtime.
- Chỉ hoán đổi đúng các đoạn text node bị thay đổi (từ tiếng Việt sang tiếng Anh).
- Form input đang nhập, trạng thái scroll của trang vẫn được duy trì nguyên vẹn.

---

### Câu Hỏi 4: Từ `getRequestConfig`, làm sao hàm `const t = await getTranslations("common")` biết được dữ liệu?
**Trả lời:**
Cơ chế chia sẻ dữ liệu này hoạt động thông qua **AsyncLocalStorage** và **Request Memoization (`React.cache`)**:

```mermaid
flowchart TD
    A["Request tới Server: GET /en/page"] --> B["proxy.ts kiểm tra & chuyển tiếp"]
    B --> C["HomePage gọi: await getTranslations('common')"]
    C --> D{"Trong Request này<br/>đã có messages chưa?"}
    D -- "Chưa có" --> E["next-intl kích hoạt getRequestConfig(context)"]
    E --> F["loadMessages('en') đọc các file .en.json"]
    F --> G["Lưu messages vào Request Memoization Store"]
    G --> H["Lấy nhánh messages['common']"]
    D -- "Đã có sẵn trong store" --> H
    H --> I["Trả về hàm t(key) cho component sử dụng"]
```

1. Khi component gọi `const t = await getTranslations("common")`:
   - `getTranslations` truy cập vào request store nội bộ (sử dụng Node.js `AsyncLocalStorage`).
2. Nếu request này chưa tải từ điển:
   - Nó tự động kích hoạt hàm trong `getRequestConfig`.
   - `loadMessages("en")` tải các file JSON và trả về object từ điển tổng hợp:
     ```json
     {
       "common": { "appName": "Trendify", ... },
       "auth": { ... },
       "marketplace": { ... }
     }
     ```
   - `next-intl` lưu kết quả này vào bộ nhớ tạm của request (Request Cache).
3. `getTranslations("common")` trích xuất đúng nhánh `messages["common"]` và trả về hàm `t(key)`.
4. **Hiệu năng tối ưu:** Nếu trên trang có 10 component cùng gọi `await getTranslations("common")`, `loadMessages` **chỉ chạy đúng 1 lần duy nhất** trong suốt vòng đời của request đó.

---

## 4. Vòng Đời Chi Tiết Của Một Lượt Chuyển Ngôn Ngữ (End-to-End Sequence)

Dưới đây là sơ đồ chuỗi thời gian khi người dùng bấm chuyển từ Tiếng Việt sang Tiếng Anh:

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng
    participant Switcher as LanguageSwitcher (Client)
    participant ClientRouter as Next Client Router
    participant Proxy as src/proxy.ts (Server)
    participant i18nConfig as src/config/i18n.ts (Server)
    participant Page as HomePage RSC (Server)
    
    User->>Switcher: Click nút "🇬🇧 English"
    Switcher->>ClientRouter: startTransition(() => router.replace(pathname, { locale: "en" }))
    Note over Switcher: Trạng thái isPending = true (giao diện không bị khóa)
    ClientRouter->>Proxy: Gửi RSC Request: GET /en/page
    Note over Proxy: Ghi đè Cookie NEXT_LOCALE=en<br/>Kiểm tra Auth Guard hợp lệ
    Proxy->>i18nConfig: Chuyển tiếp request đến App Router với locale="en"
    i18nConfig->>i18nConfig: getRequestConfig gọi loadMessages("en") song song
    i18nConfig->>Page: Cung cấp dictionary tiếng Anh qua Request Store
    Page-->>ClientRouter: Trả về RSC Flight Stream (HTML/RSC node tiếng Anh)
    ClientRouter-->>Switcher: React 19 đối soát Virtual DOM & cập nhật text node
    Note over Switcher: URL đổi thành /en/page (Không reload trang, isPending = false)
```

---

## 5. Cẩm Nang Lập Trình Chuẩn Hiệu Năng (Zero-Bloat Best Practices)

Tuân thủ bộ quy tắc kỹ thuật từ **Vercel React Best Practices**:

### 🟢 1. Server-First: Ưu tiên dịch trong Server Component (RSC)
```tsx
// ✅ TỐI ƯU: 0 byte JavaScript gửi về client
import { getTranslations } from "next-intl/server";

export async function ProductCard({ title }: { title: string }) {
  const t = await getTranslations("marketplace");
  return <h3>{title} — {t("badge.new")}</h3>;
}
```

### 🟡 2. Truyền Text đã dịch qua Props cho Client Component
Thay vì đặt `"use client"` rồi gọi `useTranslations()`, hãy dịch tại component Server cha và truyền string xuống:
```tsx
// ✅ TỐI ƯU: Client Component chỉ nhận string thuần, không kéo theo bundle từ điển
// ParentServerComponent.tsx
const t = await getTranslations("common");
return <ConfirmButton label={t("actions.confirm")} cancelLabel={t("actions.cancel")} />;
```

### 🔴 3. Luôn dùng công cụ điều hướng từ `@/utils/navigation`
```tsx
// ✅ ĐÚNG: Tự động bảo lưu locale và query params
import { Link, useRouter, usePathname, redirect } from "@/utils/navigation";

// ❌ TRÁNH: Làm mất tiền tố /vi hoặc /en, gây redirect loop hoặc 404
import Link from "next/link";
import { useRouter } from "next/navigation";
```

### 🔵 4. Tổ chức từ điển Modular theo Domain Module
- Khi tạo module mới (ví dụ `src/modules/cart`):
  1. Tạo `cart.vi.json` và `cart.en.json` trong `src/modules/cart/locales/`.
  2. Khai báo thêm namespace `cart` vào `sources` trong [src/config/i18n.ts](file:///Users/dophong/Documents/Coding/trendify/src/config/i18n.ts).
  3. Chỉ dùng `trendify.*.json` cho các từ khóa toàn cục (Header, Footer, Button action, Phân trang).
