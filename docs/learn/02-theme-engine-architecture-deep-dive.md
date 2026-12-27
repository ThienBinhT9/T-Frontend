# Kiến Trúc Theme Engine (SSR Cookie-First & Zero-FOUC) Trong Trendify — Deep Dive

> **Tài liệu thuộc chuyên mục:** `docs/learn/`  
> **Mã chủ đề:** `02-theme-engine-architecture-deep-dive`  
> **Mục tiêu:** Hướng dẫn toàn diện và giải phẫu chi tiết luồng vận hành của hệ thống Theme Engine trong Trendify (Next.js 16 + React 19 + OKLCH Design Tokens + Cookie-First SSR).

---

## 1. Bản Đồ Tổng Thể Hệ Thống (Architecture Blueprint)

Hệ thống Theme Engine của Trendify được cấu thành từ **6 mắt xích kỹ thuật** độc lập theo kiến trúc phân tầng (Layered Architecture):

```
trendify/
├── src/
│   ├── constants/
│   │   └── cookies.ts                 <-- (1) Single Source of Truth: COOKIE_KEYS, COOKIE_MAX_AGE
│   ├── utils/
│   │   ├── cookies.ts                 <-- (2) Client Cookie Helpers (getClientCookie, setClientCookie)
│   │   └── theme.ts                   <-- (3) Pure Theme Logic & DOM Mutator (applyThemeToDom)
│   ├── hooks/
│   │   └── useTheme.ts                <-- (4) React 19 Hook: useSyncExternalStore (0 dòng useEffect)
│   ├── components/
│   │   ├── common/
│   │   │   ├── language-switcher/     <-- Language switcher component
│   │   │   └── theme-script/          <-- (5) Anti-FOUC Script via useServerInsertedHTML + Route Change Sync
│   │   └── ui/
│   │       └── theme-toggle.tsx       <-- (6) UI Tương tác: ThemeToggle & ThemeSegmentedToggle
│   └── app/
│       └── [locale]/
│           └── layout.tsx             <-- (7) Server Component RootLayout tích hợp <ThemeScript />
```

---

## 2. Giải Phẫu Chi Tiết Từng Mắt Xích & Trách Nhiệm Từng Hàm

---

### 2.1. [src/constants/cookies.ts](file:///Users/dophong/Documents/Coding/trendify/src/constants/cookies.ts) — Nguồn Sự Thật Duy Nhất

```ts
export const COOKIE_KEYS = {
  ACCESS_TOKEN: "access_token",
  REFRESH_TOKEN: "refresh_token",
  SPLASH: "trendify_splash",
  THEME: "trendify_theme",
} as const;

export type TCookieKey = (typeof COOKIE_KEYS)[keyof typeof COOKIE_KEYS];

export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
} as const;

export const COOKIE_MAX_AGE = {
  ACCESS: 60 * 15,          // 15 phút
  REFRESH: 60 * 60 * 24 * 7, // 7 ngày
  THEME: 60 * 60 * 24 * 365, // 1 năm (31,536,000s)
} as const;
```

#### Trách nhiệm & Ý nghĩa:
- **`COOKIE_KEYS.THEME`**: Tên cookie duy nhất được lưu trên trình duyệt (`"trendify_theme"`).
- **`COOKIE_MAX_AGE.THEME`**: Thời hạn sống của cookie theme (1 năm). Vì theme là lựa chọn lâu dài của người dùng, không bao giờ được để thời gian ngắn như token xác thực.
- **`TCookieKey`**: Dùng cú pháp *Indexed Access Type* để tự động trích xuất union type từ values của object:
  `"access_token" | "refresh_token" | "trendify_splash" | "trendify_theme"`. Bất cứ khi nào thêm key mới, type này tự động cập nhật.

---

### 2.2. [src/utils/cookies.ts](file:///Users/dophong/Documents/Coding/trendify/src/utils/cookies.ts) — Tầng Giao Tiếp Cookie Phía Client

```ts
import { COOKIE_OPTIONS, TCookieKey, ICookieOptions } from "@/constants";

export function getClientCookie(name: TCookieKey): string | null {
  if (typeof document === "undefined") return null;

  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function setClientCookie(name: TCookieKey, value: string, options?: ICookieOptions): void {
  if (typeof document === "undefined") return;

  const path = options?.path ?? COOKIE_OPTIONS.path;
  const secure = options?.secure ?? COOKIE_OPTIONS.secure;
  const maxAge = options?.maxAge;
  const sameSite = options?.sameSite ?? COOKIE_OPTIONS.sameSite;

  let cookieString = `${name}=${encodeURIComponent(value)}; path=${path}; SameSite=${sameSite}`;
  if (secure) cookieString += "; Secure";
  if (maxAge) cookieString += `; max-age=${maxAge}`;

  document.cookie = cookieString;
}

export function deleteClientCookie(name: TCookieKey, path = COOKIE_OPTIONS.path): void {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; path=${path}; max-age=0; SameSite=${COOKIE_OPTIONS.sameSite}`;
}
```

#### Trách nhiệm của từng hàm:
1. **`getClientCookie(name)`**:
   - Sử dụng Regex `(?:^|; )name=([^;]*)` để bóc tách chính xác cookie theo tên mà không bị nhầm lẫn với các cookie có tên tương tự.
   - Luôn kiểm tra `if (typeof document === "undefined") return null;` để đảm bảo khi chạy trên môi trường SSR (Server) không bao giờ bị ném lỗi `ReferenceError: document is not defined`.
2. **`setClientCookie(name, value, options)`**:
   - Ghi cookie vào `document.cookie` kèm theo mã hóa `encodeURIComponent(value)`.
   - Tự động kế thừa các cấu hình mặc định an toàn từ `COOKIE_OPTIONS` (`path="/"`, `SameSite="lax"`).
3. **`deleteClientCookie(name, path)`**:
   - Xóa cookie an toàn bằng cách thiết lập `max-age=0`.

> ⚠️ **Quy tắc Kiến Trúc:** File này **TUYỆT ĐỐI KHÔNG ĐƯỢC** import `cookies` từ `next/headers`. Việc giữ file này thuần túy client giúp tránh lỗi **Bundle Poisoning** khi các Client Component (`"use client"`) import cookie helpers.

---

### 2.3. [src/utils/theme.ts](file:///Users/dophong/Documents/Coding/trendify/src/utils/theme.ts) — Bộ Não Xử Lý Theme & Thao Tác DOM

```ts
import { COOKIE_KEYS, COOKIE_MAX_AGE } from "@/constants";
import { getClientCookie, setClientCookie } from "@/utils/cookies";

export type TTheme = "light" | "dark" | "system";
export type TResolvedTheme = "light" | "dark";

export function parseTheme(value?: string | null): TTheme {
  if (value === "light" || value === "dark" || value === "system") {
    return value;
  }
  return "system";
}

export function resolveEffectiveTheme(theme: TTheme, isSystemDark: boolean): TResolvedTheme {
  if (theme === "dark") return "dark";
  if (theme === "light") return "light";

  return isSystemDark ? "dark" : "light";
}

export function getClientTheme(): TTheme {
  const cookieValue = getClientCookie(COOKIE_KEYS.THEME);
  return parseTheme(cookieValue);
}

export function setThemeCookie(theme: TTheme): void {
  setClientCookie(COOKIE_KEYS.THEME, theme, {
    maxAge: COOKIE_MAX_AGE.THEME,
  });
}

export function applyThemeToDom(theme: TTheme): void {
  if (typeof document === "undefined") return;

  const root = document.documentElement;
  const isSystemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const effectiveTheme = resolveEffectiveTheme(theme, isSystemDark);

  if (effectiveTheme === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }

  root.setAttribute("data-theme", effectiveTheme);
}
```

#### Trách nhiệm của từng hàm:
1. **`parseTheme(value)`**:
   - Hàm thuần túy (Pure Function) dùng để chuẩn hóa dữ liệu đầu vào.
   - Nếu cookie bị rỗng, null, hoặc chứa giá trị rác (`"unknown"`, `""`), hàm luôn trả về mặc định an toàn là `"system"`.
2. **`resolveEffectiveTheme(theme, isSystemDark)`**:
   - Phân biệt giữa **Ý định người dùng (Preference Intent: `"light" | "dark" | "system"`)** và **Màu sắc thực tế trên màn hình (Effective Visual: `"light" | "dark"`)**.
   - Nếu người dùng chọn `"dark"` $\rightarrow$ luôn là `"dark"`.
   - Nếu người dùng chọn `"light"` $\rightarrow$ luôn là `"light"`.
   - Nếu người dùng chọn `"system"` $\rightarrow$ phụ thuộc hoàn toàn vào cờ `isSystemDark` của hệ điều hành.
3. **`getClientTheme()`**:
   - Đọc cookie `trendify_theme` ở client qua `getClientCookie`, bọc qua `parseTheme` để trả về giá trị typed chuẩn.
4. **`setThemeCookie(theme)`**:
   - Ghi theme vào cookie với hạn sử dụng 1 năm (`COOKIE_MAX_AGE.THEME`).
5. **`applyThemeToDom(theme)`**:
   - Đây là **hàm duy nhất trong toàn bộ hệ sinh thái có quyền thao tác trực tiếp lên DOM gốc (`document.documentElement`)**:
     - Gắn / gỡ class `.dark` (để kích hoạt CSS của Tailwind v4).
     - Gán attribute `data-theme={effectiveTheme}` (để đồng bộ các biến CSS trong `semantic.css` và thư viện bên thứ 3).

---

### 2.4. [src/hooks/useTheme.ts](file:///Users/dophong/Documents/Coding/trendify/src/hooks/useTheme.ts) — React 19 Custom Hook (0 Dòng `useEffect`)

```ts
"use client";

import { useState, useCallback, useSyncExternalStore } from "react";
import {
  type TTheme,
  applyThemeToDom,
  getClientTheme,
  resolveEffectiveTheme,
  setThemeCookie,
} from "@/utils/theme";

function subscribeSystemTheme(callback: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

  const handler = () => {
    // Khi Mac/Windows đổi chế độ, nếu người dùng đang ở "system" thì đổi màu DOM ngay lập tức!
    const currentTheme = getClientTheme();
    if (currentTheme === "system") {
      applyThemeToDom("system");
    }
    callback(); // Báo cho React 19 re-render Virtual DOM
  };

  mediaQuery.addEventListener("change", handler);

  return () => mediaQuery.removeEventListener("change", handler);
}

function getSystemThemeSnapshot() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function getSystemThemeServerSnapshot() {
  return false;
}

let themeListeners: Array<() => void> = [];

function subscribeTheme(callback: () => void) {
  themeListeners.push(callback);
  return () => {
    themeListeners = themeListeners.filter((l) => l !== callback);
  };
}

function notifyThemeChange() {
  themeListeners.forEach((l) => l());
}

function getThemeSnapshot(): TTheme {
  return getClientTheme();
}

function getThemeServerSnapshot(): TTheme {
  return "system";
}

export function useTheme() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot,
  );

  const isSystemDark = useSyncExternalStore(
    subscribeSystemTheme,
    getSystemThemeSnapshot,
    getSystemThemeServerSnapshot,
  );

  const resolvedTheme = resolveEffectiveTheme(theme, isSystemDark);

  const setTheme = useCallback((newTheme: TTheme) => {
    setThemeCookie(newTheme);
    applyThemeToDom(newTheme);
    notifyThemeChange();
  }, []);

  const toggleTheme = useCallback(() => {
    const nextTheme: TTheme = resolvedTheme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
  }, [resolvedTheme, setTheme]);

  return { theme, resolvedTheme, setTheme, toggleTheme };
}
```

#### Điểm sáng kỹ thuật & Trách nhiệm:
1. **`useSyncExternalStore` kép (Dual Store Architecture)**:
   - Quản lý đồng bộ cả **Theme Cookie** và **System Media Query** thông qua React 19 `useSyncExternalStore`.
   - Với `getThemeServerSnapshot()` trả về `"system"`, SSR và bước Hydration đầu tiên trên Client luôn ăn khớp 100% (cùng render icon `<Laptop />`), triệt tiêu hoàn toàn lỗi **Hydration Mismatch**.
   - Ngay sau hydration, `getThemeSnapshot()` đọc cookie thực tế và đồng bộ mượt mà sang icon tương ứng (`<Sun />` hoặc `<Moon />`).
2. **`subscribeSystemTheme` kết hợp DOM Mutator:**
   - Khi hệ điều hành đổi Sáng/Tối trong lúc người dùng đang mở trang web:
     - Hàm `handler` bắt sự kiện `mediaQuery.change`.
     - Nếu `currentTheme === "system"`, nó gọi ngay `applyThemeToDom("system")` để đổi màu thẻ `<html>`.
     - Sau đó gọi `callback()` để React cập nhật icon Mặt Trời / Mặt Trăng.
   - **Nhờ thiết kế này, hook hoàn toàn KHÔNG CẦN BẤT KỲ DÒNG `useEffect` NÀO!**
3. **`setTheme(newTheme)`**:
   - Đóng gói 3 hành động thành 1 giao dịch nguyên tử: Cập nhật State $\rightarrow$ Ghi Cookie $\rightarrow$ Thao tác DOM.

---

### 2.5. [src/components/common/theme-script/ThemeScript.tsx](file:///Users/dophong/Documents/Coding/trendify/src/components/common/theme-script/ThemeScript.tsx) & [src/app/[locale]/layout.tsx](file:///Users/dophong/Documents/Coding/trendify/src/app/[locale]/layout.tsx) — Anti-FOUC Script & Locale-Theme Sync Chuẩn React 19

#### Vấn đề gốc rễ giữa Next.js 16 + React 19 và Locale Navigation:
1. **Lỗi React 19 Console Error:**
   `Encountered a script tag while rendering React component. Scripts inside React components are never executed when rendering on the client.`
   Khi người dùng đổi ngôn ngữ (`/vi` $\leftrightarrow$ `/en`), Next.js thực hiện client-side navigation. Phân đoạn dynamic route `[locale]` nằm ở `layout.tsx`, khiến `RootLayout` được render lại trên client. React 19 có cơ chế kiểm duyệt nghiêm ngặt: **cấm thẻ `<script>` trần nằm trong JSX component render ở client**.
2. **Hiện tượng giật về Light Mode:**
   Khi chuyển locale trên client, React đối soát (reconciliation) thẻ `<html className="...">` với Server Component mới. Do theme là `"system"`, Server không biết preference của client nên trả về `isExplicitDark = false`. React Virtual DOM xóa mất class `.dark`. Vì script trần không chạy trên client và không có hook đồng bộ theo route, trang bị rơi về Light mode cho đến khi F5.

#### Giải pháp thiết kế: Component `ThemeScript`
```tsx
// src/components/common/theme-script/ThemeScript.tsx
"use client";

import { useEffect, useLayoutEffect } from "react";
import { useServerInsertedHTML, usePathname } from "next/navigation";
import { COOKIE_KEYS } from "@/constants";
import { getClientTheme, applyThemeToDom } from "@/utils/theme";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function ThemeScript() {
  const pathname = usePathname();

  // (1) Phía Server (SSR): Bơm script chống FOUC vào <head> thông qua useServerInsertedHTML
  // Component trả về null trên client -> Hoàn toàn không sinh thẻ <script> trong Virtual DOM!
  useServerInsertedHTML(() => {
    return (
      <script
        key="theme-prepaint-script"
        dangerouslySetInnerHTML={{
          __html: `
            try {
              const match = document.cookie.match(/(?:^|; )${COOKIE_KEYS.THEME}=([^;]*)/);
              const cookieTheme = match ? decodeURIComponent(match[1]) : 'system';
              const isDark = cookieTheme === 'dark' || (cookieTheme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
              if (isDark) {
                document.documentElement.classList.add('dark');
                document.documentElement.setAttribute('data-theme', 'dark');
              } else {
                document.documentElement.classList.remove('dark');
                document.documentElement.setAttribute('data-theme', 'light');
              }
            } catch (_) {}
          `,
        }}
      />
    );
  });

  // (2) Phía Client: Khôi phục tức thì class .dark khi người dùng chuyển route / đổi ngôn ngữ
  // useIsomorphicLayoutEffect chạy đồng bộ trước paint -> 0ms chớp nháy!
  useIsomorphicLayoutEffect(() => {
    const currentTheme = getClientTheme();
    applyThemeToDom(currentTheme);
  }, [pathname]);

  return null;
}
```

Và tại `src/app/[locale]/layout.tsx`:
```tsx
export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const currentParams = await params;

  if (!hasLocale(routing.locales, currentParams.locale)) {
    notFound();
  }

  const { theme, isExplicitDark } = await getInitialTheme();

  return (
    <html
      lang={currentParams.locale}
      data-theme={theme === "system" ? undefined : theme}
      className={`${geistSans.variable} ${geistMono.variable} ${
        isExplicitDark ? "dark" : ""
      } h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider locale={currentParams.locale}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
```

#### Trách nhiệm & Vai trò tối thượng:
1. **`useServerInsertedHTML` (Next.js Hook chuẩn SSR streaming)**:
   - Next.js thu thập snippet được trả về và gắn trực tiếp vào luồng HTML `<head>` ban đầu khi Server trả về client.
   - Nhưng khi chạy trên Client, `ThemeScript` return `null`, React 19 Virtual DOM không hề chứa thẻ `<script>`, triệt tiêu 100% cảnh báo React 19!
2. **`useIsomorphicLayoutEffect([pathname])` (Đồng bộ đồng nhất trước Paint)**:
   - Khi người dùng bấm đổi ngôn ngữ (`LanguageSwitcher`) từ `/vi` sang `/en`, React update DOM.
   - `useIsomorphicLayoutEffect` can thiệp ngay ở giai đoạn commit phase (trước khi trình duyệt kịp render pixel lên màn hình), đọc cookie hiện tại và áp lại `.dark` và `data-theme="dark"`.
   - Loại bỏ hoàn toàn tình trạng bị reset về Light mode!
3. **`suppressHydrationWarning`**:
   - Khi ở chế độ `system`, server không thể biết máy khách là Dark hay Light nên chưa gắn class `dark`.
   - Thuộc tính này ra lệnh cho React 19 bỏ qua sự khác biệt class trên thẻ `<html>` giữa Server và Client, không báo lỗi đỏ.
   - Nhờ vậy, người dùng không bao giờ thấy cảnh màn hình trắng chớp lên rồi mới chuyển sang đen.

---

## 3. Vòng Đời Vận Hành Qua 4 Kịch Bản Thực Tế

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng
    participant Browser as Trình duyệt (Browser)
    participant Server as Next.js Server (RSC)
    participant HeadScript as Pre-paint Script (<head>)
    participant ReactHook as Hook useTheme()

    Note over User, Server: KỊCH BẢN 1: Mở web lần đầu (Chế độ System)
    User->>Browser: Truy cập trendify.com/vi
    Browser->>Server: Gửi Request (chưa có cookie THEME)
    Server->>Server: getInitialTheme() -> theme = "system", isExplicitDark = false
    Server-->>Browser: Trả HTML (thẻ html chưa có class dark)
    Browser->>HeadScript: Thực thi script đồng bộ ở <head> trước khi paint
    HeadScript->>HeadScript: matchMedia('(prefers-color-scheme: dark)') -> Máy tính là Dark
    HeadScript->>Browser: Gắn ngay class 'dark' và data-theme='dark' vào <html>
    Browser->>User: Vẽ toàn bộ giao diện MÀU TỐI ngay khung hình đầu tiên (Zero-FOUC!)
    Browser->>ReactHook: Hydration hoàn tất, useTheme kích hoạt

    Note over User, ReactHook: KỊCH BẢN 2: Click đổi sang Light Mode
    User->>ReactHook: Bấm nút đổi sang "Sáng" -> setTheme("light")
    ReactHook->>Browser: Ghi cookie: trendify_theme=light (1 năm)
    ReactHook->>Browser: applyThemeToDom("light") -> gỡ class 'dark' khỏi <html>
    Browser->>User: Giao diện chuyển sang tông sáng tức thì!

    Note over User, Server: KỊCH BẢN 3: F5 Reload lại trang
    User->>Browser: Bấm F5
    Browser->>Server: Gửi Request kèm Cookie: trendify_theme=light
    Server->>Server: getInitialTheme() -> isExplicitDark = false
    Server-->>Browser: Trả HTML Light chuẩn xác ngay từ Server

    Note over User, ReactHook: KỊCH BẢN 4: Đang xem web, gạt đổi theme trên macOS Control Center
    User->>Browser: Gạt macOS sang Dark Mode (không F5 web)
    Browser->>ReactHook: Sự kiện mediaQuery 'change' kích hoạt
    ReactHook->>Browser: applyThemeToDom("system") -> thêm class 'dark' vào <html>
    ReactHook->>User: Toàn bộ trang web tự động tối lại đồng bộ với macOS!
```

---

## 4. Các "Cái Bẫy" Thường Gặp & Bài Học Kiến Trúc (Gotchas & FAQs)

### Q1: Tại sao không dùng `useEffect` trong hook `useTheme`?
- **Trả lời:** Nếu dùng `useEffect` để đổi theme khi vào trang, React sẽ vẽ giao diện Sáng trước (khung hình 1), sau đó `useEffect` mới chạy và đổi sang Tối (khung hình 2) $\rightarrow$ Người dùng bị **chớp trắng màn hình (FOUC)**. Bằng cách dùng script ở `<head>` và bắt sự kiện `mediaQuery` trực tiếp trong `subscribeSystemTheme`, chúng ta loại bỏ hoàn toàn `useEffect`.

### Q2: Tại sao Safari tự đổi màu theo Mac, còn Google Chrome thì không?
- **Trả lời:** Safari tuân thủ 100% theo giao diện macOS. Còn Google Chrome có cài đặt giao diện riêng tại `chrome://settings/appearance`. Nếu Chrome đang chọn cố định là "Sáng (Light)", Chrome sẽ cố tình ép `window.matchMedia("(prefers-color-scheme: dark)").matches = false`. Chỉ cần đổi cài đặt Chrome thành **"Theo thiết bị (Device)"** là Chrome sẽ đổi y hệt Safari.

### Q3: Tại sao không viết `getServerCookie` chung file với `getClientCookie`?
- **Trả lời:** Đây là lỗi **Bundle Poisoning**. `next/headers` chỉ chạy được trên Node.js. Nếu viết chung file, bất kỳ Client Component nào (`"use client"`) import file đó sẽ bị Webpack/Turbopack báo lỗi đỏ ngay vì đưa module của server vào gói tải của trình duyệt.

### Q4: Thuộc tính `suppressHydrationWarning` trên `<html>` có ý nghĩa gì?
- **Trả lời:** Ở chế độ `system`, Server render ra HTML chưa có class `dark`. Nhưng script ở `<head>` đã chèn class `dark` trước khi React kịp hydrate. `suppressHydrationWarning` thông báo cho React 19 biết đây là khác biệt có chủ đích, ngăn chặn cảnh báo lỗi đỏ *"Prop `className` did not match"*.

### Q5: Sự khác biệt giữa `class="dark"` của Tailwind và `data-theme="dark"`?
- **`class="dark"`**: Công tắc nhị phân (Bật / Tắt) dành riêng cho Tailwind CSS (`dark:bg-...`).
- **`data-theme="dark"`**: Nhãn ngữ nghĩa dành cho Design System Tokens (`[data-theme="dark"]`) và các thư viện component chuẩn quốc tế (như DaisyUI, Radix UI).
