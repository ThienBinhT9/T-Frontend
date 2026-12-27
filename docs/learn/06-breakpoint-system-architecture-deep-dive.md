# Kiến Trúc Breakpoint & Responsive Viewport (Next.js 16 + React 19 + Tailwind CSS v4) — Deep Dive & Thực Chiến

> **Tài liệu thuộc chuyên mục:** `docs/learn/`  
> **Mã chủ đề:** `06-breakpoint-system-architecture-deep-dive`  
> **Task:** Giải thích toàn diện kiến trúc Hệ thống Breakpoint 2 tầng & 4 Hàng Rào Quản Trị đang vận hành trong dự án Trendify (`globals.css`, `constants/breakpoints.ts`, `utils/breakpoints.ts`, `hooks/useBreakpoints.ts`, `<ViewportGate />`, `<Toaster />`, `eslint.config.mjs`) kèm ví dụ thực chiến cho Social Feed & Marketplace  
> **Sizing:** Kiến trúc & Hướng dẫn thực chiến  
> **Workflow:** `feature-medium-flow.md` (Architecture Deep Dive)  
> **Mục tiêu:** Giúp bạn nắm trọn vẹn lý do đằng sau từng dòng code, phân biệt rạch ròi ranh giới giữa **Tailwind CSS** và **JS Breakpoint**, và có sẵn "sổ tay chuẩn" khi phát triển hàng chục màn hình sau này mà không bao giờ bị rác `if/else` hay lệch giao diện.

---

## 1. Bản Đồ Toàn Bộ Các File Breakpoint Đang Có Trong Dự Án

Để dễ dàng tra cứu khi mở dự án, đây là toàn bộ 8 mảnh ghép tạo nên hệ thống Breakpoint của Trendify:

```
src/
├── app/
│   └── globals.css                              # 1. Khai báo CSS @theme (--breakpoint-*: initial + sm..2xl theo px)
├── constants/
│   └── breakpoints.ts                           # 2. Nguồn sự thật duy nhất ở tầng TS (BREAKPOINTS, BREAKPOINT_ORDER_DESC)
├── utils/
│   └── breakpoints.ts                           # 3. Pure logic: Cache trạng thái bất biến & hàm thác nước resolveResponsiveValue
├── hooks/
│   └── useBreakpoints.ts                        # 4. Singleton matchMedia Store + useSyncExternalStore (useBreakpoint, useResponsiveValue)
└── components/common/
    ├── viewport-gate/
    │   ├── ViewportGate.tsx                     # 5. Component cổng chặn khai báo (<ViewportGate up="xl" | only="mobile" ... />)
    │   └── index.ts                             # Barrel export
    └── toast/
        └── Toaster.tsx                          # 6. Ứng dụng thực tế: Tự đổi "top-center" (Mobile) <-> "bottom-right" (Desktop)

eslint.config.mjs                                # 7. ESLint khóa chặt window.innerWidth, matchMedia & resize event tự phát
tests/types/breakpoint-tokens.test.ts            # 8. Contract Test đối chiếu tự động 1:1 giữa globals.css và breakpoints.ts
```

---

## 2. Tại Sao Dự Án Lớn Dễ "Vỡ Trận" Khi Làm Responsive? (3 Cái Bẫy Chết Người)

Khi một nền tảng lai giữa **Social Media** (Newsfeed vô tận, Messenger) và **Marketplace** (Lưới sản phẩm, Bộ lọc nhiều tầng, Giỏ hàng) phát triển lên 50–80 màn hình, các đội ngũ thiếu kiến trúc chuẩn thường sập vào **3 cái bẫy** sau:

### Bẫy 1: Bão Re-render ("Resize Storm" — 60 lần/giây)
- **Cách làm sai lầm phổ biến**: Gắn `window.addEventListener("resize", () => setWidth(window.innerWidth))` trong `useEffect`.
- **Hậu quả**: Khi người dùng kéo cạnh cửa sổ trình duyệt hoặc xoay ngang iPad, trình duyệt bắn sự kiện `resize` liên tục **60 lần mỗi giây**. Toàn bộ cây component React (hàng chục thẻ bài viết và sản phẩm) bị ép tính toán lại 60 lần/giây gây đơ khựng khung hình.
- **Cách Trendify giải quyết**: Tuyệt đối không nghe sự kiện `resize`. Thay vào đó dùng **`window.matchMedia("(min-width: ...px)")`**. Trình duyệt chỉ phát tín hiệu ở tầng C++ **đúng 1 lần duy nhất khi chiều rộng thực sự bước qua ngưỡng ranh giới** (ví dụ từ `767px` sang `768px`), còn kéo chuột từ `1500px` xuống `1300px` thì **0 lần re-render**!

### Bẫy 2: Lệch Pha Giữa Đơn Vị `rem` Của Tailwind v4 Và `px` Của JavaScript
- **Sự thật ít người để ý**: Trong mã nguồn gốc của Tailwind CSS v4 (`node_modules/tailwindcss/theme.css`), các breakpoint mặc định được định nghĩa bằng đơn vị **`rem`** (`--breakpoint-md: 48rem`, `--breakpoint-lg: 64rem`).
- **Hậu quả**: Nếu một người dùng cài đặt cỡ chữ mặc định của trình duyệt là `20px` (chế độ chữ lớn dễ đọc) thay vì `16px`, thì `48rem` trong CSS biến thành `48 × 20 = 960px`, trong khi JS `768px` vẫn là `768px`! Giao diện sẽ bị "tâm thần phân liệt" (Split-Brain) suốt khoảng từ `768px` đến `960px`.
- **Cách Trendify giải quyết**: Ghi đè tường minh `--breakpoint-*: initial` và định nghĩa lại toàn bộ `--breakpoint-sm` $\rightarrow$ `--breakpoint-2xl` bằng đơn vị **`px`** trong `src/app/globals.css`, khóa chặt bằng bài test đối chiếu tự động `tests/types/breakpoint-tokens.test.ts`.

### Bẫy 3: Ngốn RAM & Gọi API Ngầm Trên Điện Thoại Khi Chỉ Giấu Bằng CSS `hidden`
- **Ví dụ thực tế**: Ở màn hình máy tính rộng (`xl >= 1280px`), trang chủ Trendify có cột phụ bên phải là `<SuggestedSellersWidget />` (tự gọi API lấy danh sách người bán gợi ý) và `<MiniMessengerDock />` (mở kết nối WebSocket).
- **Hậu quả nếu chỉ viết `<div className="hidden xl:block"><SuggestedSellersWidget /></div>`**:
  Class `hidden` của Tailwind chỉ là `display: none` (che mắt người dùng), nhưng **React vẫn khởi tạo và chạy ngầm 100% component đó trên điện thoại**, âm thầm bắn request API và ngốn 4G + pin của người dùng Mobile!
- **Cách Trendify giải quyết**: Dùng `<ViewportGate up="xl">` (hoặc `useBreakpoint`) để **cắt hẳn component khỏi cây React (`return null`)** khi màn hình nhỏ hơn `1280px`.

---

## 3. Bảng Thang Đo 6 Vùng Kích Thước & 3 Nhóm Thiết Bị Của Trendify

Hệ thống chia làm **2 tầng ngữ nghĩa** chạy trên cùng 1 bộ số đo chuẩn:

| Mốc (Breakpoint) | Khoảng Chiều Rộng | Nhóm Thiết Bị (Device Tier) | Vai Trò Giao Diện Thực Tế Trong Trendify |
| :--- | :--- | :--- | :--- |
| **`xs`** *(Gốc)* | `0px` – `639px` | 📱 **`isMobile`** (`< 768px`) | Điện thoại dọc. Thanh điều hướng **Bottom Tab Bar** ở đáy, `<Toaster />` ở `top-center`, Bộ lọc mở bằng **Bottom Sheet**, lưới sản phẩm 2 cột. |
| **`sm`** | `640px` – `767px` | 📱 **`isMobile`** (`< 768px`) | Điện thoại lớn / xoay ngang. Giữ nguyên tương tác cảm ứng của Mobile nhưng thẻ bài viết/sản phẩm rộng rãi hơn. |
| **`md`** | `768px` – `1023px` |  tablet **`isTablet`** (`768px–1023px`) | iPad dọc. Bỏ thanh đáy $\rightarrow$ chuyển sang **Left Icon Rail** (cột dọc bên trái chỉ hiện icon). `<Toaster />` chuyển xuống `bottom-right`. Lưới sản phẩm 3 cột. |
| **`lg`** | `1024px` – `1279px` | 💻 **`isDesktop`** (`>= 1024px`) | iPad ngang / Laptop 13". Bung **Full Left Sidebar** (Icon + Chữ). Chưa hiện cột gợi ý bên phải để ưu tiên không gian cho Feed chính. |
| **`xl`** | `1280px` – `1535px` | 💻 **`isDesktop`** (`>= 1024px`) | Laptop 15" / PC chuẩn. Bung thêm **Right Sidebar** (Xu hướng, Gợi ý người bán). Lưới sản phẩm 4 cột. |
| **`2xl`** | `>= 1536px` | 💻 **`isDesktop`** (`>= 1024px`) | Màn hình rời 24"–27"+. Đủ chỗ ghim cố định thêm **Khung Chat Messenger thu nhỏ** góc phải. Lưới sản phẩm 5–6 cột. |

---

## 4. Quy Tắc Vàng 90 / 10: Khi Nào Dùng Tailwind CSS, Khi Nào Dùng Hook / `<ViewportGate />`?

### 4.1. Tại sao Server Component không gọi được `useBreakpoint()`?
Trong Next.js 16 App Router:
1. Khi trình duyệt gửi HTTP Request đầu tiên lên Server (`GET /vi/marketplace`), gói tin HTTP **không hề chứa chiều rộng cửa sổ (`window.innerWidth`)**. Server hoàn toàn "mù" về kích thước cửa sổ hiện tại của người dùng.
2. Do đó, ở **Server Component** (90% giao diện), mọi việc dàn trang, chia cột, đổi padding/font-size đều dùng **class Tailwind (`md:`, `lg:`, `xl:`)** để trình duyệt tự xử lý bằng CSS ngay ở mili-giây thứ 0 mà không bị chớp nháy hình (Zero Layout Shift).
3. Riêng các **Client Component (`"use client"`)** vẫn chạy nháp 1 vòng trên Server (bước SSR Pre-render) trước khi xuống trình duyệt Hydrate. Nhờ tham số thứ 3 `getServerSnapshot` của `useSyncExternalStore` trả về mặc định ổn định (`DEFAULT_SERVER_BREAKPOINT = "lg"`), Client Component khớp 100% HTML lúc Hydrate rồi tự động đồng bộ sang kích thước thật của thiết bị ngay lập tức mà **không bao giờ văng lỗi Hydration Mismatch**.

### 4.2. Bảng Tra Cứu Nhanh 5 Giây Cho Lập Trình Viên

| Tình huống thực tế khi code | Công cụ bắt buộc dùng | Giải thích ngắn gọn |
| :--- | :--- | :--- |
| Chia cột lưới, đổi khoảng cách, cỡ chữ, bo góc | **Class Tailwind** (`grid-cols-2 xl:grid-cols-4`) | CSS chạy tức thì ở 0ms, không tốn JS, không bao giờ nháy hình. |
| Giấu một chữ/icon tĩnh nhẹ (ví dụ giấu chữ tên menu trên iPad) | **Class Tailwind** (`hidden lg:inline`) | Phần tử nhẹ không gọi API ngầm, giấu bằng CSS nhanh và mượt nhất. |
| Cắt hẳn **Component nặng** (có gọi API `useAppQuery`, mở Socket, giữ State lớn) | **`<ViewportGate up="xl">`** | Ngăn không cho component khởi tạo và gọi API ngầm gây tốn mạng/RAM trên Mobile. |
| Tráo đổi 2 loại Component khác nhau (ví dụ `BottomSheet` trên Mobile ↔ `Modal` trên PC) | **`<ViewportGate only="mobile" fallback={...}>`** | Chỉ gắn đúng 1 loại hộp thoại phù hợp với thiết bị vào cây DOM. |
| Truyền tham số cấu hình bằng số/chuỗi vào prop của JS (`slidesPerView`, `columns`, `position`) | **`useResponsiveValue({ xs: ..., md: ... })`** | Viết gọn như Tailwind, không sinh ra rừng `if/else`. |
| Xử lý logic phức tạp bên trong hàm xử lý sự kiện / custom hook | **`useBreakpoint()`** | Cho phép đọc trực tiếp `{ breakpoint, isMobile, isTablet, isDesktop, isUp, isDown }`. |

---

## 5. Giải Phẫu 4 Hàng Rào Kiến Trúc (4 Governance Guardrails)

Đây là 4 cơ chế bảo vệ giúp dự án giữ nguyên sự sạch sẽ kể cả khi mở rộng lên hàng trăm màn hình:

### 5.1. Hàng Rào 1 — Đồng Bộ Cứng CSS `@theme` ↔ TS `BREAKPOINTS` (`src/constants/breakpoints.ts`)

```ts
export const BREAKPOINTS = { xs: 0, sm: 640, md: 768, lg: 1024, xl: 1280, "2xl": 1536 } as const;

export type TBreakpoint = keyof typeof BREAKPOINTS;
export type TBreakpointThreshold = Exclude<TBreakpoint, "xs">;

export const BREAKPOINT_ORDER_DESC = (Object.keys(BREAKPOINTS) as TBreakpoint[]).sort(
  (a, b) => BREAKPOINTS[b] - BREAKPOINTS[a],
);

export const BREAKPOINT_THRESHOLDS = BREAKPOINT_ORDER_DESC.filter(
  (key): key is TBreakpointThreshold => key !== "xs",
);
```

- **Tự động hóa hoàn toàn**: Cả `BREAKPOINT_ORDER_DESC`, `BREAKPOINT_THRESHOLDS` lẫn bảng cache `BREAKPOINT_STATE_MAP` đều tự sinh ra từ `Object.keys(BREAKPOINTS)`.
- **Khóa hợp đồng bằng Test (`tests/types/breakpoint-tokens.test.ts`)**: Mỗi lần chạy test, Vitest tự đọc file `src/app/globals.css` bóc tách các dòng `--breakpoint-*` để so khớp 1:1 với `BREAKPOINTS`. Lệch 1 con số hoặc thiếu 1 mốc là báo đỏ ngay lập tức!

---

### 5.2. Hàng Rào 2 — Thác Nước Kế Thừa Mobile-First (`resolveResponsiveValue` & `useResponsiveValue`)

```ts
export type TResponsiveValueMap<TValue> = {
  xs: TValue;
} & Partial<Record<TBreakpointThreshold, TValue>>;

export function resolveResponsiveValue<TValue>(
  active: TBreakpoint,
  map: TResponsiveValueMap<TValue>,
): TValue {
  const activeMinWidth = BREAKPOINTS[active];

  for (const bp of BREAKPOINT_ORDER_DESC) {
    if (BREAKPOINTS[bp] <= activeMinWidth && map[bp] !== undefined) {
      return map[bp] as TValue;
    }
  }

  return map.xs;
}
```

- **Tại sao bắt buộc có `xs: TValue`?** Vì mọi màn hình đều rộng `>= 0px`. Khi `xs` luôn tồn tại, hàm cam kết 100% trả về đúng kiểu `TValue` (không bao giờ trả về `undefined` bắt lập trình viên phải kiểm tra null).
- **Kế thừa thông minh**: Khi truyền `{ xs: 2, md: 3, xl: 4 }` mà người dùng đang ở màn Laptop `lg (1024px)`, vòng lặp đi từ lớn về nhỏ sẽ bỏ qua `2xl`, `xl` (vì lớn hơn `1024`), bỏ qua `lg` (vì không khai báo), và bắt trúng `md (768 <= 1024)` $\rightarrow$ trả về `3`!
- **Lưu ý quan trọng `map[bp] !== undefined`**: Kiểm tra `!== undefined` thay vì `Boolean(map[bp])` giúp các giá trị hợp lệ như số `0`, chuỗi rỗng `""`, hoặc `false` không bị bỏ sót nhầm!

---

### 5.3. Hàng Rào 3 — Cổng Chặn Khai Báo `<ViewportGate />` (`src/components/common/viewport-gate/ViewportGate.tsx`)

- Nhờ đánh dấu `"use client"` ngay bên trong `ViewportGate.tsx`, bạn có thể đặt `<ViewportGate />` trực tiếp bên trong các file **Server Component (`page.tsx`, `layout.tsx`)** mà không làm mất tính chất Server Component của trang cha!
- Sử dụng **TypeScript Discriminated Union** ép người dùng chỉ được truyền **đúng 1 quy tắc duy nhất** (`only` HOẶC `up` HOẶC `down` HOẶC `between`), ngăn chặn triệt để lỗi truyền nhầm 2 điều kiện xung đột nhau như `<ViewportGate up="xl" down="md">`.

---

### 5.4. Hàng Rào 4 — Kỷ Luật Tự Động Bằng ESLint (`eslint.config.mjs`)

- Chặn `window.addEventListener("resize", ...)` qua `no-restricted-syntax`.
- Chặn đọc trực tiếp `window.innerWidth`, `window.outerWidth`, và `window.matchMedia` qua `no-restricted-properties` trên toàn bộ mã nguồn tính năng (chỉ cấp quyền ngoại lệ cho 4 file hạ tầng `src/utils/breakpoints.ts`, `src/hooks/useBreakpoints.ts`, `src/utils/theme.ts`, `src/hooks/useTheme.ts` và `tests/**`).

---

## 6. Giải Phẫu Trái Tim Hiệu Năng Trong `src/hooks/useBreakpoints.ts`

Có **2 kỹ thuật cốt lõi của React 19** bên trong `useBreakpoints.ts` và `utils/breakpoints.ts` mà bạn nên nắm vững:

1. **Bảng Cache Bất Biến `BREAKPOINT_STATE_MAP` (`Object.freeze`)**:
   - Trong React 19, `useSyncExternalStore` gọi hàm `getSnapshot()` và so sánh kết quả cũ/mới bằng `Object.is(prev, next)`.
   - Nếu mỗi lần gọi `getSnapshot()` ta lại tạo mới `{ breakpoint: "lg", isMobile: false, ... }`, địa chỉ bộ nhớ mới khác địa chỉ cũ sẽ làm React tưởng dữ liệu thay đổi liên tục và rơi vào **vòng lặp render vô tận (Infinite Loop)**!
   - Nhờ tính sẵn 6 object đóng băng trong `BREAKPOINT_STATE_MAP`, `getBreakpointState("lg")` luôn trả về **cùng một tham chiếu bộ nhớ duy nhất** với tốc độ $O(1)$.
2. **Singleton Listener Pool (Đếm số lượng người nghe `listeners.size`)**:
   - Khi component đầu tiên trên trang gọi `useBreakpoint`, `setupMediaListeners()` mới gắn 5 bộ nghe `matchMedia` vào trình duyệt.
   - Dù trên trang có thêm 100 component khác gọi `useBreakpoint` hay `<ViewportGate />`, tất cả đều xài chung đúng 5 bộ nghe đó (không tốn thêm bộ nhớ).
   - Khi component cuối cùng rời khỏi màn hình (`listeners.size === 0`), hàm dọn dẹp `cleanupMediaListeners()` tự động tháo toàn bộ bộ nghe, chống rò rỉ bộ nhớ (Zero Memory Leak).

---

## 7. Blueprint Thực Chiến: Áp Dụng Trên Các Màn Hình Thật Của Trendify

### Tình huống 1: Bố Cục Trang Chủ Social Feed (Server Component kết hợp `<ViewportGate />`)

```tsx
// src/app/[locale]/(main)/page.tsx — VẪN LÀ SERVER COMPONENT 100%!
import { ViewportGate } from "@/components/common";
import { FeedStream, MiniMessengerDock, SuggestedSellersWidget } from "@/modules/feed";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-7xl gap-6 px-4 py-6">
      {/* Cột chính bài viết: Luôn hiển thị trên mọi thiết bị */}
      <section className="min-w-0 flex-1">
        <FeedStream />
      </section>

      {/* Cột phụ phải: Chỉ mount & gọi API gợi ý khi màn hình >= xl (1280px) */}
      <ViewportGate up="xl">
        <aside className="w-80 shrink-0">
          <SuggestedSellersWidget />
        </aside>
      </ViewportGate>

      {/* Khung Chat nổi: Chỉ mount & mở kết nối khi màn hình >= 2xl (1536px) */}
      <ViewportGate up="2xl">
        <MiniMessengerDock />
      </ViewportGate>
    </main>
  );
}
```

### Tình huống 2: Trang Chợ Marketplace — Tráo Bộ Lọc & Chia Cột Ảo Hóa (`"use client"`)

```tsx
"use client";

import { ViewportGate } from "@/components/common";
import { useResponsiveValue } from "@/hooks/useBreakpoints";

export function MarketplaceCatalog() {
  // Tự động nhận số cột: Mobile=2, Tablet/Laptop=3, Desktop=4, Màn lớn=5 (0 câu lệnh if/else!)
  const columnCount = useResponsiveValue({
    xs: 2,
    md: 3,
    xl: 4,
    "2xl": 5,
  });

  return (
    <div className="flex gap-6">
      {/* Mobile mở khay trượt từ đáy; từ Tablet trở lên hiện cột lọc bên trái */}
      <ViewportGate only="mobile" fallback={<DesktopFilterSidebar />}>
        <MobileFilterBottomSheet />
      </ViewportGate>

      <VirtualizedProductGrid columns={columnCount} />
    </div>
  );
}
```

---

## 8. Quy Trình Bảo Trì Tương Lai: Làm Sao Khi Muốn Thêm Mốc Mới (Ví Dụ `3xl: 1920px`)?

Giả sử 1 năm nữa bạn muốn hỗ trợ thêm màn hình 2K/4K với mốc **`3xl: 1920px`**, toàn bộ việc bạn cần làm chỉ gói gọn trong **đúng 2 dòng code**:

1. **Bước 1**: Mở `src/constants/breakpoints.ts`, thêm `"3xl": 1920` vào `BREAKPOINTS`:
   ```ts
   export const BREAKPOINTS = {
     xs: 0,
     sm: 640,
     md: 768,
     lg: 1024,
     xl: 1280,
     "2xl": 1536,
     "3xl": 1920, // <-- Dòng 1
   } as const;
   ```
2. **Bước 2**: Mở `src/app/globals.css`, thêm `--breakpoint-3xl: 1920px;` vào khối `@theme inline`:
   ```css
   --breakpoint-2xl: 1536px;
   --breakpoint-3xl: 1920px; /* <-- Dòng 2 */
   ```
3. **Bước 3**: Chạy `npx vitest run tests/types/breakpoint-tokens.test.ts` $\rightarrow$ Xanh mượt!
   - Toàn bộ class Tailwind `3xl:...`, kiểu TypeScript `TBreakpoint`, hàm `isUp("3xl")`, `<ViewportGate up="3xl">`, và `useResponsiveValue` trên toàn dự án **lập tức nhận diện `"3xl"` tự động** mà không cần sửa lại bất kỳ màn hình cũ nào!
