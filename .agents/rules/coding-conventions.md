# Coding Conventions, TypeScript & Environment Config

Quy chuẩn đặt tên, giới hạn kích thước file, thứ tự import và quản lý hằng số/biến môi trường cho dự án Trendify (Next.js 16 + React 19 + TypeScript Strict).
Tham chiếu: `tsconfig.json`, `eslint.config.mjs`, [modular-architecture.md](./modular-architecture.md) và [networking-and-query.md](./networking-and-query.md).

---

## 1. Giới Hạn Kích Thước File (File Size Limits)

| Loại file | Giới hạn tối đa | Hành động bắt buộc khi vượt ngưỡng |
|---|---|---|
| React Component (`.tsx`) | `≤ 200 dòng` | Tách sub-components lá hoặc trích xuất custom hooks |
| Utility / Helper / Store (`.ts`) | `≤ 150 dòng` | Tách thành các file nhỏ theo đơn trách nhiệm |
| Service file (`api.ts`, `schema.ts`, `query.ts`) | `≤ 250 dòng` | Nhóm và tách theo cụm endpoint/nghiệp vụ liên quan |
| Type definition file (`types/*.ts`) | Không giới hạn cứng | Phân vùng rõ ràng bằng comment heading nếu dài |

---

## 2. Quy Ước Đặt Tên (Naming Conventions)

### 2.1. TypeScript Types & Constants

| Thành phần | Quy tắc | Ví dụ thực tế trong dự án |
|---|---|---|
| Interface | Tiền tố `I` + `PascalCase` | `IUser`, `ILoginRequest`, `IFeedStore` |
| Type Alias | Tiền tố `T` + `PascalCase` | `TAppHref`, `TLocale`, `TRouteAccess`, `TUserType` |
| Enum | Tiền tố `E` + `PascalCase` (member `UPPER_SNAKE_CASE`) | `ELocale.VI`, `ETheme.DARK` |
| Zod Inferred DTO | Không tiền tố, `PascalCase` | `LoginInput`, `RegisterInput` |
| Exported Constant | `UPPER_SNAKE_CASE` (`as const` cho object/tuple) | `COOKIE_KEYS`, `API_ERROR_CODE`, `ROUTER_REDIRECTS`, `UPLOAD_LIMITS` |
| Biến / Hằng cục bộ | `camelCase` | `const maxAttempts = retries + 1` |

### 2.2. Components, Hooks, Files & Thư Mục

| Thành phần | Quy tắc định danh | Ví dụ thực tế trong dự án |
|---|---|---|
| React Component | `PascalCase` (Page RSC thêm hậu tố `Page`) | `AppLink`, `Text`, `ThemeToggle`, `LoginPage` |
| Custom Hook | `camelCase`, bắt đầu bằng `use` | `useAppQuery`, `useTheme`, `useBreakpoints`, `useStoreHydrated` |
| Base UI Atom (`src/components/ui/`) | File `kebab-case.tsx` | `button.tsx`, `card.tsx`, `badge.tsx`, `theme-toggle.tsx` |
| App Primitive & Module Component | File `PascalCase.tsx` | `AppLink.tsx`, `Text.tsx`, `ThemeScript.tsx`, `ViewportGate.tsx` |
| File Hook / Service / Utility / Type | File `camelCase.ts` | `useAppQuery.ts`, `cookies.ts`, `routes.ts`, `createStore.ts` |
| Tên thư mục (Directory) | `kebab-case` | `language-switcher/`, `theme-script/`, `viewport-gate/` |

---

## 3. Thứ Tự Import 4 Nhóm Chuẩn (Import Order)

Sử dụng path alias `@/*` trỏ tới `./src/*` và `@<module>/*` cho nội bộ cùng module (khi gọi sang module khác bắt buộc đi qua `@/modules/<otherModule>` theo [modular-architecture.md](./modular-architecture.md)):

```typescript
// 1. External packages
import { z } from "zod";

// 2. Shared app-level (@/*)
import { AppLink, Text } from "@/components/common";
import { cn } from "@/components/ui/utils";
import { useAppQuery } from "@/hooks/useAppQuery";

// 3. Module-level (nội bộ cùng module @<module>/* hoặc qua cổng công khai module khác)
import { settingsQueries } from "@settings/services/query";
import type { ISettingField } from "@settings/types";

// 4. Relative imports (cùng thư mục con, nếu cần)
import { SettingsSection } from "./SettingsSection";
```

---

## 4. Hằng Số, Biến Môi Trường (`src/config/env.ts`) & Vệ Sinh Lỗi

1. **Không Magic Numbers / Strings:** Giá trị lặp lại `> 1 lần` phải đưa vào `src/constants/` hoặc `src/modules/<module>/constants/`. Cấu hình chung đặt tại `src/config/app.ts`.
2. **Quản lý tập trung Biến Môi Trường (`src/config/env.ts`):**
   - **CẤM** đọc `process.env.*` rải rác trong `src/modules/**` hoặc `src/components/**` — luôn truy cập qua đối tượng `env` export từ `src/config/env.ts`.
   - Phân biệt nghiêm ngặt biến `NEXT_PUBLIC_*` (nhúng xuống bundle trình duyệt) và biến nội bộ Server (`API_URL`).
3. **Không dùng `any` / Không nuốt lỗi câm:**
   - Cấm `catch (error: any)` hoặc tắt kiểm tra bằng `@ts-ignore`, `eslint-disable`. Nếu `catch` fallback an toàn không ném lại lỗi, bắt buộc ghi chú thích ngắn giải thích lý do.
   - Quy chuẩn chuẩn hóa lỗi API qua `isAppApiError(error)` xem chi tiết tại [networking-and-query.md](./networking-and-query.md).
