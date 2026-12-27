# Implementation Plan: TanStack React Query v5 Architecture (`react-query-architecture`)

- **Effort Slug**: `react-query-architecture`
- **Spec**: [`spec.md`](./spec.md)
- **ADR**: [`docs/adr/0005-react-query-architecture.md`](../../docs/adr/0005-react-query-architecture.md)
- **Ngày cập nhật**: 2026-11-08

---

## 1. Global Constraints & Codebase Alignment

- **Tech Stack**: Next.js `16.3.8`, React `19.2.8`, `@tanstack/react-query` `^5.104.2`, TypeScript `5`, `vitest` `5.0.3`.
- **Tuân thủ cấu trúc thư mục sẵn có của dự án (Không tạo `src/lib/`)**:
  - **2-Tier Constants Architecture**:
    - Tier 1 (Global): `src/constants/query-client.ts` chứa `QUERY_CACHE_CONFIG`.
    - Tier 2 (Domain): `src/modules/auth/constants/keys.ts` chứa `AUTH_QUERY_KEYS` (re-export qua `src/modules/auth/constants/index.ts`).
  - **Global Types & Module Augmentation**: `src/types/query-client.ts` chứa `IQueryMeta` và `declare module "@tanstack/react-query"`.
  - **Global Config / Factory**: `src/config/query-client.ts` chứa `makeQueryClient`, `getQueryClient`, `resetBrowserQueryClient` (đồng bộ với `src/config/app.ts`, `src/config/i18n.ts`, `src/config/routes.ts`).
  - **Providers**: `src/providers/QueryProvider.tsx`, `src/providers/HydrateClient.tsx`, và `src/providers/index.ts`.
  - **Domain Services & Hooks (`src/modules/auth/`)**:
    - `src/modules/auth/services/api.ts`: thêm `getMe` vào `authApi` (nhận `options?: Omit<IHttpRequestOptions, "body">` để truyền `signal` từ React Query).
    - `src/modules/auth/services/queries.ts`: định nghĩa `authQueries.me()` dùng `queryOptions()` kết hợp `AUTH_QUERY_KEYS` từ `../constants` và `authApi` từ `./api`.
    - `src/modules/auth/hooks/useCurrentUser.ts`: Client Hook `useCurrentUser` theo chuẩn naming `camelCase` (`useAppRouter.ts`, `useTheme.ts`).
  - **Test Mirroring (`.agents/rules/testing.md`)**:
    - `tests/config/query-client.test.ts` (mirror `src/config/query-client.ts`)
    - `tests/constants/constants.test.ts` (bổ sung kiểm tra `QUERY_CACHE_CONFIG` và `AUTH_QUERY_KEYS`)
    - `tests/networking/adapters/browser.test.ts` (mirror `src/networking/adapters/browser.ts`)
    - `tests/providers/QueryProvider.test.tsx` (mirror `src/providers/QueryProvider.tsx`)
    - `tests/modules/auth/services/queries.test.ts` (mirror `src/modules/auth/services/queries.ts`)
    - `tests/integration/react-query-hydration.test.tsx`

---

## 2. File Structure (Tổng Quan File Tạo Mới & Chỉnh Sửa)

| Thao tác | Đường dẫn File | Mô tả |
| :--- | :--- | :--- |
| ➕ Tạo mới | `src/constants/query-client.ts` | Hằng số `QUERY_CACHE_CONFIG` (`STALE_TIME_MS`, `GC_TIME_MS`). |
| ➕ Tạo mới | `src/types/query-client.ts` | Interface `IQueryMeta` và `declare module "@tanstack/react-query"` (`Register`). |
| ➕ Tạo mới | `src/config/query-client.ts` | Lõi khởi tạo `QueryClient` (`makeQueryClient`, `getQueryClient`, `resetBrowserQueryClient`). |
| ✏️ Chỉnh sửa | `src/networking/adapters/browser.ts` | Nối `getQueryClient().clear()` vào hàm `clearClientSessionState()`. |
| ➕ Tạo mới | `src/providers/QueryProvider.tsx` | Client Component bọc `<QueryClientProvider client={queryClient}>`. |
| ➕ Tạo mới | `src/providers/HydrateClient.tsx` | Server Component tiện ích bọc `<HydrationBoundary state={dehydrate(getQueryClient())}>`. |
| ➕ Tạo mới | `src/providers/index.ts` | Barrel export `QueryProvider` và `HydrateClient`. |
| ✏️ Chỉnh sửa | `src/app/[locale]/layout.tsx` | Bọc `<QueryProvider>` bên trong `<NextIntlClientProvider>`. |
| ✏️ Chỉnh sửa | `src/modules/auth/constants/endpoints.ts` | Thêm `ME: "/auth/me"` vào `AUTH_ENDPOINTS`. |
| ➕ Tạo mới | `src/modules/auth/constants/keys.ts` | Định nghĩa `AUTH_QUERY_KEYS` theo chuẩn Hierarchical Key Factory. |
| ✏️ Chỉnh sửa | `src/modules/auth/constants/index.ts` | Re-export `export * from "./keys"`. |
| ✏️ Chỉnh sửa | `src/modules/auth/services/api.ts` | Thêm `getMe` vào `authApi` (hỗ trợ truyền `options` như `signal`). |
| ➕ Tạo mới | `src/modules/auth/services/queries.ts` | Định nghĩa `authQueries.me()` bằng `queryOptions()`. |
| ➕ Tạo mới | `src/modules/auth/hooks/useCurrentUser.ts` | Client Hook `useCurrentUser` bọc `useQuery(authQueries.me())`. |
| ✏️ Chỉnh sửa | `tests/constants/constants.test.ts` | Bổ sung unit test cho `QUERY_CACHE_CONFIG` (Tier 1) và `AUTH_QUERY_KEYS` (Tier 2). |
| ➕ Tạo mới | `tests/config/query-client.test.ts` | Unit tests cho `src/config/query-client.ts`. |
| ✏️ Chỉnh sửa | `tests/networking/adapters/browser.test.ts` | Bổ sung test kiểm chứng `handleSessionExpired` xóa sạch cache của `getQueryClient()`. |
| ➕ Tạo mới | `tests/providers/QueryProvider.test.tsx` | Unit tests cho `<QueryProvider>` và `<HydrateClient>`. |
| ➕ Tạo mới | `tests/modules/auth/services/queries.test.ts` | Unit tests cho `AUTH_QUERY_KEYS`, `authQueries.me()`, và `useCurrentUser`. |
| ➕ Tạo mới | `tests/integration/react-query-hydration.test.tsx` | Integration test đầu-cuối: Server Prefetch → Hydrate → Client Cache → 401 Clear Cache. |
| ➕ Tạo mới | `docs/learn/05-react-query-architecture-deep-dive.md` | Tài liệu học tập chuyên sâu về 5 Quyết định kiến trúc React Query v5. |
| ➕ Tạo mới | `.scratch/react-query-architecture/verification-checklist.md` | Checklist nghiệm thu cuối cùng. |

---

## 3. Chi Tiết Từng Task (Theo Chu Kỳ TDD)

### Task 01: `QueryClient` Core (`src/constants/`, `src/types/`, `src/config/`) & Kết Nối `browserAdapter`

- **Produces**:
  - `src/constants/query-client.ts`: `QUERY_CACHE_CONFIG`
  - `src/types/query-client.ts`: `IQueryMeta` & `@tanstack/react-query` `Register`
  - `src/config/query-client.ts`: `makeQueryClient()`, `getQueryClient()`, `resetBrowserQueryClient()`
  - `src/networking/adapters/browser.ts`: cập nhật `clearClientSessionState()`

#### TDD Cycle:
- [ ] **Step 1: Write failing test** (`tests/config/query-client.test.ts`, cập nhật `tests/constants/constants.test.ts` & `tests/networking/adapters/browser.test.ts`)
- [ ] **Step 2: Run → verify FAIL** (`./node_modules/.bin/vitest run tests/config/query-client.test.ts`)
- [ ] **Step 3: Write minimal implementation**:

```ts
// src/constants/query-client.ts
export const QUERY_CACHE_CONFIG = {
  STALE_TIME_MS: 60 * 1000,
  GC_TIME_MS: 5 * 60 * 1000,
} as const;
```

```ts
// src/types/query-client.ts
import { AppApiError } from "@/networking";

export interface IQueryMeta extends Record<string, unknown> {
  skipGlobalError?: boolean;
}

declare module "@tanstack/react-query" {
  interface Register {
    defaultError: AppApiError;
    queryMeta: IQueryMeta;
    mutationMeta: IQueryMeta;
  }
}
```

```ts
// src/config/query-client.ts
import { cache } from "react";
import {
  defaultShouldDehydrateQuery,
  isServer,
  MutationCache,
  QueryCache,
  QueryClient,
} from "@tanstack/react-query";
import { QUERY_CACHE_CONFIG } from "@/constants/query-client";
import { isUnauthorizedError } from "@/networking";
import "@/types/query-client";

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError(error, query) {
        if (isUnauthorizedError(error) || query.meta?.skipGlobalError) {
          return;
        }
      },
    }),
    mutationCache: new MutationCache({
      onError(error, _variables, _context, mutation) {
        if (isUnauthorizedError(error) || mutation.meta?.skipGlobalError) {
          return;
        }
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: QUERY_CACHE_CONFIG.STALE_TIME_MS,
        gcTime: QUERY_CACHE_CONFIG.GC_TIME_MS,
        retry: false,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
      dehydrate: {
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) || query.state.status === "pending",
      },
    },
  });
}

const getServerQueryClient = cache(makeQueryClient);

let browserQueryClient: QueryClient | undefined;

export function getQueryClient(): QueryClient {
  if (isServer) {
    return getServerQueryClient();
  }

  if (!browserQueryClient) {
    browserQueryClient = makeQueryClient();
  }

  return browserQueryClient;
}

export function resetBrowserQueryClient(): void {
  browserQueryClient?.clear();
  browserQueryClient = undefined;
}
```

```ts
// Cập nhật clearClientSessionState() trong src/networking/adapters/browser.ts:
import { getQueryClient } from "@/config/query-client";

function clearClientSessionState(): void {
  getQueryClient().clear();
}
```

- [ ] **Step 4: Run → verify PASS** (`./node_modules/.bin/tsc --noEmit && ./node_modules/.bin/vitest run`)
- [ ] **Step 5: Commit**

---

### Task 02: `<QueryProvider>`, `<HydrateClient>` (`src/providers/`) & Tích Hợp Root Layout

- **Consumes**: `getQueryClient()` từ `@/config/query-client`.
- **Produces**:
  - `QueryProvider` (`src/providers/QueryProvider.tsx`)
  - `HydrateClient` (`src/providers/HydrateClient.tsx`)
  - `src/providers/index.ts`

#### TDD Cycle:
- [ ] **Step 1: Write failing test** (`tests/providers/QueryProvider.test.tsx`)
- [ ] **Step 2: Run → verify FAIL** (`./node_modules/.bin/vitest run tests/providers/QueryProvider.test.tsx`)
- [ ] **Step 3: Write minimal implementation**:

```tsx
// src/providers/QueryProvider.tsx
"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { getQueryClient } from "@/config/query-client";

export interface IQueryProviderProps {
  children: React.ReactNode;
}

export function QueryProvider({ children }: IQueryProviderProps) {
  const queryClient = getQueryClient();

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
```

```tsx
// src/providers/HydrateClient.tsx
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient } from "@/config/query-client";

export interface IHydrateClientProps {
  children: React.ReactNode;
}

export function HydrateClient({ children }: IHydrateClientProps) {
  const queryClient = getQueryClient();

  return <HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>;
}
```

```ts
// src/providers/index.ts
export * from "./QueryProvider";
export * from "./HydrateClient";
```

```tsx
// Cập nhật src/app/[locale]/layout.tsx:
<NextIntlClientProvider locale={currentParams.locale}>
  <QueryProvider>{children}</QueryProvider>
</NextIntlClientProvider>
```

- [ ] **Step 4: Run → verify PASS** (`./node_modules/.bin/tsc --noEmit && ./node_modules/.bin/vitest run`)
- [ ] **Step 5: Commit**

---

### Task 03: Chuẩn Hóa `AUTH_QUERY_KEYS`, `authQueries` & Hook `useCurrentUser` (`src/modules/auth/`)

- **Consumes**: `httpClient`, `IHttpRequestOptions` từ `@/networking`, `queryOptions` & `useQuery` từ `@tanstack/react-query`.
- **Produces**:
  - `AUTH_ENDPOINTS.ME = "/auth/me"` (`src/modules/auth/constants/endpoints.ts`)
  - `AUTH_QUERY_KEYS` (`src/modules/auth/constants/keys.ts` & re-export tại `src/modules/auth/constants/index.ts`)
  - `authApi.getMe()` (`src/modules/auth/services/api.ts`)
  - `authQueries` (`src/modules/auth/services/queries.ts`)
  - `useCurrentUser` (`src/modules/auth/hooks/useCurrentUser.ts`)

#### TDD Cycle:
- [ ] **Step 1: Write failing test** (`tests/modules/auth/services/queries.test.ts`)
- [ ] **Step 2: Run → verify FAIL** (`./node_modules/.bin/vitest run tests/modules/auth/services/queries.test.ts`)
- [ ] **Step 3: Write minimal implementation**:

```ts
// src/modules/auth/constants/endpoints.ts
export const AUTH_ENDPOINTS = {
  LOGIN: "/auth/login",
  REGISTER: "/auth/register",
  LOGOUT: "/auth/logout",
  REFRESH: "/auth/refresh",
  ME: "/auth/me",
} as const;
```

```ts
// src/modules/auth/constants/keys.ts
export const AUTH_QUERY_KEYS = {
  all: ["auth"] as const,
  me: () => [...AUTH_QUERY_KEYS.all, "me"] as const,
} as const;
```

```ts
// src/modules/auth/constants/index.ts
export * from "./endpoints";
export * from "./storage";
export * from "./auth";
export * from "./keys";
```

```ts
// src/modules/auth/services/api.ts
import { httpClient, IHttpRequestOptions } from "@/networking";
import { AUTH_ENDPOINTS } from "../constants";
import { IAuthResponse, ILoginRequest, ILogoutRequest, IRegisterRequest, IUser } from "../types";

export const authApi = {
  login: (payload: ILoginRequest) =>
    httpClient.post<IAuthResponse>(AUTH_ENDPOINTS.LOGIN, {
      body: payload,
      skipAuthRefresh: true,
    }),
  register: (payload: IRegisterRequest) =>
    httpClient.post<IAuthResponse>(AUTH_ENDPOINTS.REGISTER, {
      body: payload,
      skipAuthRefresh: true,
    }),
  logout: (payload: ILogoutRequest) =>
    httpClient.post<null>(AUTH_ENDPOINTS.LOGOUT, {
      body: payload,
      skipAuthRefresh: true,
    }),
  getMe: (options?: Omit<IHttpRequestOptions, "body">) =>
    httpClient.get<IUser>(AUTH_ENDPOINTS.ME, options),
};
```

```ts
// src/modules/auth/services/queries.ts
import { queryOptions } from "@tanstack/react-query";
import { AUTH_QUERY_KEYS } from "../constants";
import { authApi } from "./api";

export const authQueries = {
  me: () =>
    queryOptions({
      queryKey: AUTH_QUERY_KEYS.me(),
      queryFn: async ({ signal }) => {
        const response = await authApi.getMe({ signal });
        return response.data;
      },
    }),
};
```

```ts
// src/modules/auth/hooks/useCurrentUser.ts
"use client";

import { useQuery } from "@tanstack/react-query";
import { authQueries } from "../services/queries";

export interface IUseCurrentUserOptions {
  enabled?: boolean;
}

export function useCurrentUser(options?: IUseCurrentUserOptions) {
  return useQuery({
    ...authQueries.me(),
    ...options,
  });
}
```

- [ ] **Step 4: Run → verify PASS** (`./node_modules/.bin/tsc --noEmit && ./node_modules/.bin/vitest run`)
- [ ] **Step 5: Commit**

---

### Task 04: End-to-End Integration Test, Tài Liệu `docs/learn/` & Verification Checklist

#### TDD Cycle:
- [ ] **Step 1: Write integration test** (`tests/integration/react-query-hydration.test.tsx`)
- [ ] **Step 2: Run → verify PASS** (`./node_modules/.bin/vitest run tests/integration/react-query-hydration.test.tsx`)
- [ ] **Step 3: Write `docs/learn/05-react-query-architecture-deep-dive.md` & `.scratch/react-query-architecture/verification-checklist.md`**
- [ ] **Step 4: Run Full Quality Gate** (`./node_modules/.bin/tsc --noEmit && ./node_modules/.bin/eslint && ./node_modules/.bin/vitest run`)
- [ ] **Step 5: Commit**
