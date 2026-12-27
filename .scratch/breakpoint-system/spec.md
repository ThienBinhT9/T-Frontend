# Đặc Tả Kỹ Thuật (Specification): Hệ Thống Breakpoint & Responsive Viewport (`breakpoint-system`)

## 1. Problem Statement (Vấn đề từ góc nhìn User & Developer)
Trong nền tảng lai **Social Media + Marketplace** quy mô lớn như **Trendify**, giao diện phải thích ứng mượt mà từ màn hình điện thoại nhỏ (`< 640px`), iPad (`768px`), Laptop (`1024px`) đến màn hình Desktop rộng (`1280px` – `1536px+`).

Nếu không có một hệ thống Breakpoint chuẩn hóa ở tầng kiến trúc:
1. **Rủi ro lệch pha giữa CSS và JS (Split-Brain Viewport)**: Các màn hình dùng class Tailwind (`md:`, `lg:`, `xl:`) trong khi logic JS tự kiểm tra số cứng `window.innerWidth < 768` hoặc `<= 768` dẫn đến sai lệch 1px ở các ranh giới thiết bị.
2. **Sụt giảm hiệu năng ("Resize Storm" Re-renders)**: Gắn `window.addEventListener("resize")` ở nhiều component gây ra hàng chục lần re-render mỗi giây khi người dùng kéo giãn cửa sổ hoặc xoay màn hình iPad.
3. **Thiếu công cụ chuẩn cho Behavioral Responsive UI**: Các component cần thay đổi prop theo thiết bị (như `<Toaster position={isMobile ? "top-center" : "bottom-right"} />`, chuyển đổi giữa `<BottomSheetDrawer>` và `<DialogModal>`, hoặc ngắt mount các widget nặng gọi API ngầm trên Mobile) chưa có hook dùng chung an toàn với SSR Hydration của Next.js 16.

---

## 2. Solution (Giải pháp kiến trúc)
Xây dựng kiến trúc **2-Tier Responsive Breakpoint System** đồng bộ 100% với Tailwind CSS v4 và React 19:
1. **Single Source of Truth (`src/constants/breakpoints.ts` & `src/utils/breakpoints.ts`)**:
   - Định nghĩa 6 vùng kích thước chuẩn Tailwind CSS v4:
     - `xs`: `0px` (`< 640px`)
     - `sm`: `640px`
     - `md`: `768px`
     - `lg`: `1024px`
     - `xl`: `1280px`
     - `2xl`: `1536px`
   - Định nghĩa 3 cờ thiết bị ngữ nghĩa (Semantic Device Tiers):
     - `isMobile`: `< 768px` (`xs`, `sm`)
     - `isTablet`: `768px – 1023px` (`md`)
     - `isDesktop`: `>= 1024px` (`lg`, `xl`, `2xl`)
   - Cung cấp các hàm kiểm tra ngưỡng trực quan: `isUp(bp)`, `isDown(bp)`, `isBetween(minBp, maxBp)`.
2. **Singleton `matchMedia` External Store (`src/hooks/useBreakpoint.ts`)**:
   - Sử dụng `useSyncExternalStore` của React 19 kết hợp **1 bộ `window.matchMedia` listener duy nhất ở cấp module** (tương tự `src/hooks/useTheme.ts`).
   - Chỉ kích hoạt cập nhật khi chiều rộng màn hình thực sự vượt qua ngưỡng điểm gãy (0 re-render khi kéo chuột trong cùng một vùng).
   - Hỗ trợ cả 2 cách gọi:
     - Gọi đầy đủ: `const { breakpoint, isMobile, isTablet, isDesktop, isUp, isDown } = useBreakpoint();`
     - Gọi qua Selector chống re-render thừa: `const isMobile = useBreakpoint((s) => s.isMobile);`
   - An toàn tuyệt đối với Next.js 16 SSR & Hydration thông qua `getServerSnapshot()` cố định (`DEFAULT_SERVER_BREAKPOINT = "lg"`).
3. **Ứng dụng thực tế vào `<Toaster />` (`src/components/common/toast/Toaster.tsx`)**:
   - Nâng cấp `<Toaster />` dùng `useBreakpoint((s) => s.isMobile)` để tự động hiển thị ở `"top-center"` trên Mobile (tránh Bottom Navigation Bar và bàn phím ảo) và `"bottom-right"` trên Tablet/Desktop.

---

## 3. User Stories
- **US-01 (Developer — Token Consistency)**: Là một lập trình viên, tôi muốn import `BREAKPOINTS` từ `@/constants/breakpoints` ở cả Server Component và Client Component để mọi mốc kích thước (`sm: 640`, `md: 768`, `lg: 1024`, `xl: 1280`, `2xl: 1536`) khớp tuyệt đối với Tailwind CSS v4.
- **US-02 (Developer — Full Breakpoint State)**: Là một lập trình viên xây dựng màn hình Social/Marketplace, tôi muốn gọi `useBreakpoint()` để lấy ngay `{ breakpoint, isMobile, isTablet, isDesktop, isUp, isDown, isBetween }` giúp điều chỉnh số cột hoặc ngắt mount các widget nặng không cần thiết trên Mobile.
- **US-03 (Developer — Granular Selector Optimization)**: Là một lập trình viên xây dựng các component toàn cục ở Root Layout, tôi muốn truyền selector `useBreakpoint((s) => s.isMobile)` để component chỉ re-render đúng 1 lần khi vượt qua mốc `768px`, hoàn toàn không bị re-render khi cửa sổ thay đổi giữa `lg`, `xl`, `2xl`.
- **US-04 (End User — Mobile & Desktop Toast UX)**: Là người dùng trên điện thoại (`< 768px`), tôi muốn thông báo Toast xuất hiện ở `top-center` để không che thanh điều hướng dưới đáy màn hình; và khi dùng trên iPad/PC (`>= 768px`), Toast xuất hiện ở góc `bottom-right`.

---

## 4. Implementation Decisions

### 4.1. Cấu trúc File
| File | Trách nhiệm |
| :--- | :--- |
| `src/constants/breakpoints.ts` | Hằng số `BREAKPOINTS`, `BREAKPOINT_ORDER`, `MEDIA_QUERIES`, và `DEFAULT_SERVER_BREAKPOINT = "lg"`. Không có `"use client"`, dùng được ở mọi nơi. |
| `src/utils/breakpoints.ts` | Types (`TBreakpoint`, `IBreakpointState`, `TBreakpointSelector`) và các pure functions (`createBreakpointState`, `resolveActiveBreakpoint`). |
| `src/hooks/useBreakpoint.ts` | Client Hook (`"use client"`) quản lý Singleton `matchMedia` Store với `useSyncExternalStore`, hỗ trợ function overloads cho cả dạng mặc định và dạng có selector. |
| `src/components/common/toast/Toaster.tsx` | Tích hợp `useBreakpoint((s) => s.isMobile)` để truyền `position={isMobile ? "top-center" : "bottom-right"}` vào `SonnerToaster`. |

### 4.2. Interfaces & Contracts
```ts
// src/constants/breakpoints.ts
export const BREAKPOINTS = {
  xs: 0,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
} as const;

export type TBreakpoint = keyof typeof BREAKPOINTS;

// src/utils/breakpoints.ts
export interface IBreakpointState {
  breakpoint: TBreakpoint;
  isMobile: boolean;   // < 768px (xs, sm)
  isTablet: boolean;   // 768px - 1023px (md)
  isDesktop: boolean;  // >= 1024px (lg, xl, 2xl)
  isUp: (bp: TBreakpoint) => boolean;
  isDown: (bp: Exclude<TBreakpoint, "xs">) => boolean;
  isBetween: (minBp: TBreakpoint, maxBp: Exclude<TBreakpoint, "xs">) => boolean;
}
```

---

## 5. Testing Decisions
- **Unit Tests cho Constants & Pure Utils (`tests/utils/breakpoints.test.ts`)**:
  - Kiểm tra khớp giá trị `BREAKPOINTS` (`0, 640, 768, 1024, 1280, 1536`).
  - Kiểm tra `createBreakpointState` tại tất cả 6 vùng (`xs`, `sm`, `md`, `lg`, `xl`, `2xl`) cho các cờ `isMobile`, `isTablet`, `isDesktop` và các hàm `isUp`, `isDown`, `isBetween`.
- **Unit Tests cho `useBreakpoint` Hook (`tests/hooks/use-breakpoint.test.tsx`)**:
  - Kiểm tra SSR fallback (`getServerSnapshot` trả về trạng thái mặc định `"lg"` / `isDesktop: true`, `isMobile: false` khi chạy `renderToString` trên Server).
  - Kiểm tra Client `matchMedia` resolution ở các kích thước màn hình khác nhau và cơ chế deduplicate listener (Singleton Store).
  - Kiểm tra Selector overload `useBreakpoint((s) => s.isMobile)`.
- **Cập nhật Unit Test cho `<Toaster />` (`tests/components/ui/toast.test.tsx`)**:
  - Kiểm tra `<Toaster />` render `position="bottom-right"` trên Desktop/Tablet và `position="top-center"` trên Mobile (`< 768px`).
