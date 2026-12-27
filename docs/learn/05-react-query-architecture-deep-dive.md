# Kiến Trúc TanStack React Query v5 (Next.js 16 + React 19 App Router) — Deep Dive & Thực Chiến Module Feed

> **Tài liệu thuộc chuyên mục:** `docs/learn/`  
> **Mã chủ đề:** `05-react-query-architecture-deep-dive`  
> **Task:** Giải thích toàn diện kiến trúc `@tanstack/react-query` v5 đang vận hành trong dự án Trendify (`query.ts`, `QueryProvider`, `HydrateQueryProvider`, `global.d.ts`, bộ 3 hooks `useAppQuery` / `useAppMutation` / `useAppInfiniteQuery`) kèm ví dụ thực chiến đầu-cuối cho tính năng **Get Feed**  
> **Sizing:** Kiến trúc & Hướng dẫn thực chiến  
> **Workflow:** `epic-flow.md` (Architecture Deep Dive)  
> **Mục tiêu:** Giúp bạn nắm vững 100% lý do đằng sau từng dòng code đã cấu hình và có sẵn "bản mẫu chuẩn" (Blueprint) để áp dụng ngay khi bắt tay vào code module `feed`, `marketplace`, `profile`.

---

## 1. Bản Đồ Toàn Bộ Các File React Query Đang Có Trong Dự Án

Để không bao giờ bị lạc khi mở project, đây là 9 file tạo nên bộ khung React Query của Trendify và vai trò của từng file:

```
src/
├── constants/
│   └── query-client.ts          # 1. Hằng số thời gian sống của cache (STALE_TIME_MS: 1 phút, GC_TIME_MS: 5 phút)
├── types/
│   └── global.d.ts              # 2. Đăng ký kiểu lỗi mặc định AppApiError & IQueryMeta cho toàn bộ React Query
├── config/
│   └── query.ts                 # 3. Trái tim khởi tạo QueryClient (makeQueryClient, getQueryClient, resetBrowserQueryClient)
├── providers/
│   ├── QueryProvider.tsx        # 4. Client Provider bọc ở Root Layout để cấp phát QueryClient cho toàn app
│   ├── HydrateQueryProvider.tsx # 5. Server Wrapper tự động đóng gói (dehydrate) cache từ Server truyền xuống Client
│   └── index.ts                 # Barrel export cho 2 Provider trên
├── hooks/
│   ├── useAppQuery.ts           # 6. Hook đọc dữ liệu (GET) tích hợp IApiSuccess, AppApiError, select & useAppProcessing
│   ├── useAppMutation.ts        # 7. Hook ghi dữ liệu (POST/PUT/DELETE) tích hợp khóa màn hình loading (useAppProcessing)
│   └── useAppInfinite.ts        # 8. Hook cuộn vô tận (Infinite Scroll) cho Newsfeed / Bình luận / Danh sách sản phẩm
└── networking/adapters/
    └── browser.ts               # 9. Hàm clearClientSessionState() gọi getQueryClient().clear() khi hết hạn phiên (401)
```

---

## 2. Giải Phẫu Từng Thành Phần Đang Dùng Trong Dự Án

### 2.1. Hằng số Cache (`src/constants/query-client.ts`)

```ts
export const QUERY_CACHE_CONFIG = {
  STALE_TIME_MS: 60 * 1000,      // 1 phút (60.000ms)
  GC_TIME_MS: 5 * 60 * 1000,     // 5 phút (300.000ms)
} as const;
```

- **Tại sao `STALE_TIME_MS` là 1 phút (thay vì `0` mặc định của React Query)?**
  - Trong React Query, mặc định `staleTime = 0` có nghĩa là: *"Dữ liệu vừa lấy về xong đã bị coi là cũ ngay lập tức"*.
  - Trong Next.js App Router, khi bạn vừa lấy dữ liệu ở **Server Component** rồi truyền xuống **Client Component** qua `<HydrateQueryProvider>`, nếu `staleTime = 0`, ngay khoảnh khắc Client Component vừa hiển thị lên màn hình, trình duyệt sẽ nghĩ *"Dữ liệu từ Server gửi xuống bị cũ rồi!"* và lập tức bắn thêm 1 lệnh `fetch` gọi lại chính API đó một lần nữa (**Lỗi gọi API kép — Double Fetch**).
  - Đặt `STALE_TIME_MS = 60_000` (1 phút) giúp trình duyệt tin tưởng dữ liệu vừa nhận từ Server trong suốt 60 giây đầu tiên: hiển thị ngay lập tức với **0 cuộc gọi mạng dư thừa**.
- **Tại sao `GC_TIME_MS` (Garbage Collection Time) là 5 phút?**
  - Khi người dùng rời khỏi trang Feed để sang trang Profile (không còn component nào trên màn hình dùng dữ liệu Feed nữa), React Query chưa xóa ngay dữ liệu Feed khỏi RAM mà giữ lại trong **5 phút**.
  - Nếu trong vòng 5 phút đó người dùng bấm nút Back quay lại trang Feed, giao diện hiện ra tức thì từ bộ nhớ RAM; sau 5 phút không dùng tới thì bộ dọn rác (Garbage Collector) mới xóa khỏi RAM để giải phóng bộ nhớ.

---

### 2.2. Đăng ký kiểu toàn cục (`src/types/global.d.ts`)

```ts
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

- **Tác dụng thực tế:**
  1. Bình thường, biến `error` của React Query chỉ có kiểu `Error` chung chung của JavaScript (chỉ có `.message`, không có `.status`, `.code`, `.fieldErrors`). Nhờ khai báo `defaultError: AppApiError` vào `interface Register`, mọi nơi trong dự án khi bạn chấm `error.` sẽ được VS Code gợi ý sẵn `error.status`, `error.code`, `error.fieldErrors`, `error.retryAfterMs` của `httpClient`.
  2. Khai báo `queryMeta` và `mutationMeta` là `IQueryMeta` giúp bạn có thể truyền `meta: { skipGlobalError: true }` vào bất kỳ query/mutation nào muốn tự xử lý lỗi riêng mà không kích hoạt bộ bắt lỗi toàn cục.

---

### 2.3. Trái tim điều phối `QueryClient` (`src/config/query.ts`)

Hãy nhìn vào 3 điểm đắt giá nhất trong file `src/config/query.ts` của bạn:

#### Điểm 1: Tách biệt tuyệt đối giữa Server và Browser trong `getQueryClient()`
```ts
const getServerQueryClient = cache(makeQueryClient);

let browserQueryClient: QueryClient | undefined;

export function getQueryClient(): QueryClient {
  if (typeof window === "undefined") {
    return getServerQueryClient();
  }

  if (!browserQueryClient) {
    browserQueryClient = makeQueryClient();
  }

  return browserQueryClient;
}
```
- **Ở trên Trình duyệt (`typeof window !== "undefined"`):** Mỗi người dùng mở web trên máy tính/điện thoại cá nhân của họ, nên ta lưu vào biến `browserQueryClient` để giữ **1 kho cache duy nhất** xuyên suốt lúc họ chuyển qua lại giữa các trang.
- **Ở trên Server Next.js (`typeof window === "undefined"`):** Một con server Node.js phục vụ hàng nghìn người dùng cùng lúc. Nếu dùng chung biến `browserQueryClient` trên Server, dữ liệu bài viết/tin nhắn riêng tư của **User A** vừa prefetch xong sẽ nằm trong biến đó và bị trả nhầm sang trang của **User B** (**rò rỉ dữ liệu nghiêm trọng**).
- Hàm `cache(makeQueryClient)` của React 19 giải quyết triệt để việc này: với mỗi một lượt HTTP request mở trang của 1 người dùng, `getServerQueryClient()` tạo ra **đúng 1 `QueryClient` riêng cho lượt request đó**. Nếu trong cùng trang đó có cả `Layout` và `Page` cùng gọi `getQueryClient()`, chúng vẫn lấy được cùng một `QueryClient` của request đó để dùng chung cache; và ngay khi trả HTML về trình duyệt xong, `QueryClient` trên Server tự động bị hủy sạch.

#### Điểm 2: Tắt Retry kép (`retry: false`) để đồng bộ với `httpClient`
```ts
queries: {
  staleTime: QUERY_CACHE_CONFIG.STALE_TIME_MS,
  gcTime: QUERY_CACHE_CONFIG.GC_TIME_MS,
  retry: false,
  refetchOnWindowFocus: false,
},
mutations: {
  retry: false,
},
```
- Bên trong `src/networking/http.ts`, mỗi khi gọi API đọc dữ liệu (`GET`) gặp lỗi mạng hoặc lỗi Server (`500, 502, 503, 504`), `httpClient` đã tự động thử lại (**Smart Retry**) tối đa **2 lần** (tổng cộng 3 lần gọi).
- Nếu không tắt `retry: false` ở React Query (mặc định React Query sẽ tự thử lại thêm 3 lần nữa), thì 1 lần API bị lỗi sẽ bị nhân lên thành $3 \times 4 = 12$ lần gọi liên tiếp dội vào Backend!

#### Điểm 3: Hỗ trợ Streaming `<Suspense>` của React 19
```ts
dehydrate: {
  shouldDehydrateQuery: (query) =>
    defaultShouldDehydrateQuery(query) || query.state.status === "pending",
},
```
- Mặc định, React Query chỉ đóng gói (`dehydrate`) những query đã chạy xong (`status === "success"`).
- Việc thêm `|| query.state.status === "pending"` cho phép bạn kích hoạt `prefetchQuery` ở Server Component mà **không cần `await`** — Next.js 16 sẽ gửi khung giao diện (Skeleton) xuống trình duyệt ngay lập tức, còn dữ liệu đang tải (`pending`) sẽ được truyền nối tiếp (stream) xuống trình duyệt ngay khi Backend trả kết quả.

---

### 2.4. Hai Provider kết nối Server & Client (`src/providers/`)

1. **`<QueryProvider>` (`src/providers/QueryProvider.tsx`)**:
   - Đặt một lần duy nhất ở `src/app/[locale]/layout.tsx`.
   - Mọi Client Component trong ứng dụng nhờ đó đều có thể gọi `useAppQuery`, `useAppMutation`, `useAppInfiniteQuery`.
2. **`<HydrateQueryProvider>` (`src/providers/HydrateQueryProvider.tsx`)**:
   ```tsx
   export function HydrateQueryProvider({ children }: IHydrateQueryProps) {
     const queryClient = getQueryClient();

     return <HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>;
   }
   ```
   - Là "cây cầu vận chuyển dữ liệu" từ Server Component sang Client Component.
   - Ở bất kỳ `page.tsx` (Server Component) nào bạn có gọi `prefetchQuery`, bạn chỉ cần lấy `<HydrateQueryProvider>` bọc ngoài Client Component con là toàn bộ dữ liệu vừa lấy trên Server sẽ tự động chảy thẳng vào kho cache của trình duyệt.

---

### 2.5. Bộ 3 Custom Hooks (`src/hooks/useApp*.ts`)

Thay vì ở các component phải `import { useQuery } from "@tanstack/react-query"` rồi tự khai báo lại kiểu dữ liệu `IApiSuccess<...>` và `AppApiError`, dự án đã chuẩn bị sẵn 3 hook tại `src/hooks/`:

| Hook | Khi nào sử dụng | Đặc điểm nổi bật |
| :--- | :--- | :--- |
| **`useAppQuery`** | Đọc dữ liệu chuẩn (`GET` chi tiết bài viết, thông tin cá nhân, cài đặt, danh sách phân trang `page=1,2,3`). | - Tự động hiểu dữ liệu gốc từ `httpClient` là `IApiSuccess<TData>` và lỗi là `AppApiError`.<br>- Hỗ trợ `select: (res) => res.data` để bóc tách hoặc biến đổi dữ liệu ngay khi lấy ra từ cache. |
| **`useAppInfiniteQuery`** | Đọc danh sách cuộn vô tận (`GET` Newsfeed, danh sách bình luận, chợ sản phẩm lướt xuống tải thêm). | - Tự động đóng gói các trang vào `data.pages` (mỗi phần tử là `IApiSuccess<TData>` chứa cả `data` lẫn `meta.nextCursor`). |
| **`useAppMutation`** | Thay đổi dữ liệu (`POST`, `PUT`, `PATCH`, `DELETE`: Đăng bài, Like, Bình luận, Đăng nhập, Mua hàng). | - Có cờ **`useAppProcessing: true`**: khi bật lên, lúc gọi API sẽ tự động hiện màn hình khóa loading `<Progressing />` (`withAppProcessFunc`) để chống bấm đúp, và tự tắt ngay khi API chạy xong. |

---

## 3. Ví Dụ Thực Chiến Toàn Diện: Triển Khai Tính Năng "Get Feed" (`src/modules/feed/`)

Giả sử ngày mai bạn bắt tay vào làm tính năng **Newsfeed (Bảng tin)** trong `src/modules/feed/`. Dưới đây là cách viết code chuẩn từ A đến Z theo đúng kiến trúc hiện tại của dự án cho cả **3 kịch bản thực tế**:
1. **Kịch bản A**: Tải Feed bằng **Server Prefetch + `useAppQuery`** (Phân trang hoặc lấy danh sách bài viết có sẵn ngay từ SSR để SEO).
2. **Kịch bản B**: Lướt Feed cuộn vô tận (**Infinite Scroll**) bằng **`useAppInfiniteQuery`** (Tải thêm bài viết khi cuộn xuống đáy).
3. **Kịch bản C**: Đăng bài viết mới / Bấm thả tim bài viết bằng **`useAppMutation`** rồi tự động làm mới Feed.

---

### Bước 1: Khai báo Endpoints & Types cho Module Feed

#### 1. `src/modules/feed/constants/endpoints.ts`
```ts
export const FEED_ENDPOINTS = {
  LIST: "/posts",
  DETAIL: (postId: string) => `/posts/${postId}`,
  CREATE: "/posts",
  LIKE: (postId: string) => `/posts/${postId}/like`,
} as const;
```

#### 2. `src/modules/feed/types/index.ts`
```ts
export interface IPost {
  id: string;
  content: string;
  author: {
    id: string;
    username: string;
    fullName: string;
    avatarUrl?: string | null;
  };
  likesCount: number;
  isLiked: boolean;
  createdAt: string;
}

export interface IFeedFilterParams {
  tab?: "for-you" | "following";
  cursor?: string | null;
  limit?: number;
}

export interface ICreatePostRequest {
  content: string;
}
```

---

### Bước 2: Viết Hàm Gọi API (`src/modules/feed/services/api.ts`)

Ở tầng `api.ts`, bạn chỉ gọi `httpClient` thuần túy (nhớ nhận thêm `options` để truyền được `signal` hủy request của React Query):

```ts
import { httpClient, IHttpRequestOptions } from "@/networking";
import { FEED_ENDPOINTS } from "../constants/endpoints";
import { ICreatePostRequest, IFeedFilterParams, IPost } from "../types";

export const feedApi = {
  getPosts: (params?: IFeedFilterParams, options?: Omit<IHttpRequestOptions, "body" | "params">) =>
    httpClient.get<IPost[]>(FEED_ENDPOINTS.LIST, {
      ...options,
      params: {
        tab: params?.tab,
        cursor: params?.cursor,
        limit: params?.limit,
      },
    }),

  getPostDetail: (postId: string, options?: Omit<IHttpRequestOptions, "body">) =>
    httpClient.get<IPost>(FEED_ENDPOINTS.DETAIL(postId), options),

  createPost: (payload: ICreatePostRequest) =>
    httpClient.post<IPost>(FEED_ENDPOINTS.CREATE, {
      body: payload,
    }),

  toggleLike: (postId: string) =>
    httpClient.post<{ isLiked: boolean; likesCount: number }>(FEED_ENDPOINTS.LIKE(postId)),
};
```

---

### Bước 3: Định Nghĩa Bộ Khóa `FEED_QUERY_KEYS` & `feedQueries` (`src/modules/feed/services/queries.ts`)

Đây là nơi chuẩn hóa Query Keys theo cấu trúc phân cấp từ tổng quát đến chi tiết để sau này dễ dàng xóa/làm mới cache:

```ts
import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { IFeedFilterParams } from "../types";
import { feedApi } from "./api";

export const FEED_QUERY_KEYS = {
  all: ["feed"] as const,
  lists: () => [...FEED_QUERY_KEYS.all, "list"] as const,
  list: (filters?: IFeedFilterParams) => [...FEED_QUERY_KEYS.lists(), filters ?? {}] as const,
  infinite: (tab: "for-you" | "following" = "for-you") =>
    [...FEED_QUERY_KEYS.lists(), "infinite", tab] as const,
  details: () => [...FEED_QUERY_KEYS.all, "detail"] as const,
  detail: (postId: string) => [...FEED_QUERY_KEYS.details(), postId] as const,
} as const;

export const feedQueries = {
  // 1. Dùng cho phân trang thường hoặc lấy danh sách cố định
  list: (filters?: IFeedFilterParams) =>
    queryOptions({
      queryKey: FEED_QUERY_KEYS.list(filters),
      queryFn: ({ signal }) => feedApi.getPosts(filters, { signal }),
    }),

  // 2. Dùng cho trang chi tiết 1 bài viết
  detail: (postId: string) =>
    queryOptions({
      queryKey: FEED_QUERY_KEYS.detail(postId),
      queryFn: ({ signal }) => feedApi.getPostDetail(postId, { signal }),
    }),

  // 3. Dùng cho Newsfeed cuộn vô tận (Infinite Scroll)
  infinite: (tab: "for-you" | "following" = "for-you") =>
    infiniteQueryOptions({
      queryKey: FEED_QUERY_KEYS.infinite(tab),
      initialPageParam: null as string | null,
      queryFn: ({ pageParam, signal }) =>
        feedApi.getPosts({ tab, cursor: pageParam, limit: 20 }, { signal }),
      getNextPageParam: (lastPage) => lastPage.meta?.nextCursor ?? undefined,
    }),
};
```

> 💡 **Tại sao tổ chức `FEED_QUERY_KEYS` theo hình cây `["feed", "list", filters]` lại lợi hại?**
> - Khi người dùng vừa đăng 1 bài viết mới, bạn chỉ cần gọi đúng 1 lệnh:
>   `queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEYS.lists() })`
> - Vì `["feed", "list"]` là tiền tố cha của cả `list(filters)` lẫn `infinite("for-you")` và `infinite("following")`, chỉ 1 lệnh đó sẽ tự động làm mới toàn bộ các danh sách Feed mà **không hề làm ảnh hưởng** tới cache của các trang chi tiết `["feed", "detail", postId]`!

---

### Bước 4: Cách Sử Dụng Thực Tế Ở Server Component & Client Component

#### Kịch bản A: Prefetch trên Server + Đọc bằng `useAppQuery` trên Client (Có `select`)

**1. Tại Server Component (`src/app/[locale]/(main)/following/page.tsx`)**:
```tsx
import { getQueryClient } from "@/config/query";
import { HydrateQueryProvider } from "@/providers";
import { feedQueries } from "@/modules/feed/services/queries";
import { FollowingFeedClient } from "@/modules/feed/components/FollowingFeedClient";

export default async function FollowingPage() {
  const queryClient = getQueryClient();

  // Prefetch sẵn danh sách bài viết ngay trên Server
  await queryClient.prefetchQuery(feedQueries.list({ tab: "following", limit: 20 }));

  return (
    <HydrateQueryProvider>
      <FollowingFeedClient />
    </HydrateQueryProvider>
  );
}
```

**2. Tại Client Component (`src/modules/feed/components/FollowingFeedClient.tsx`)**:
```tsx
"use client";

import { useAppQuery } from "@/hooks/useAppQuery";
import { feedQueries } from "../services/queries";

export function FollowingFeedClient() {
  // Gọi trực tiếp useAppQuery từ src/hooks!
  // Nhờ đã prefetch ở Server và staleTime = 60s, lần đầu mở trang sẽ lấy thẳng từ cache (0 gọi lại API)
  const { data: posts, isLoading, error } = useAppQuery({
    ...feedQueries.list({ tab: "following", limit: 20 }),
    select: (response) => response.data, // Bóc thẳng mảng IPost[] ra khỏi IApiSuccess
  });

  if (isLoading) return <div>Đang tải bảng tin...</div>;
  if (error) return <div>Lỗi tải bảng tin: {error.message} (Mã: {error.code})</div>;

  return (
    <div className="flex flex-col gap-4">
      {posts?.map((post) => (
        <article key={post.id} className="p-4 rounded-lg bg-surface-card border border-border-default">
          <p className="font-medium text-foreground">@{post.author.username}</p>
          <p className="text-foreground">{post.content}</p>
        </article>
      ))}
    </div>
  );
}
```

---

#### Kịch bản B: Cuộn Vô Tận (Infinite Scroll) Bằng `useAppInfiniteQuery`

Khi làm bảng tin chính cho phép người dùng cuộn xuống đáy để tải tiếp trang sau dựa theo `nextCursor` trong `IApiMeta`:

```tsx
"use client";

import { useAppInfiniteQuery } from "@/hooks/useAppInfinite";
import { feedQueries } from "../services/queries";
import { IPost } from "../types";

export function InfiniteFeedList({ tab = "for-you" }: { tab?: "for-you" | "following" }) {
  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useAppInfiniteQuery<IPost[], ReturnType<typeof feedQueries.infinite>["queryKey"], string | null>({
    ...feedQueries.infinite(tab),
  });

  // Gộp mảng bài viết từ tất cả các trang đã tải (data.pages[i].data)
  const allPosts = data?.pages.flatMap((page) => page.data) ?? [];

  if (isLoading) return <div>Đang tải bảng tin...</div>;

  return (
    <div className="flex flex-col gap-4">
      {allPosts.map((post) => (
        <article key={post.id} className="p-4 rounded-lg bg-surface-card">
          <p className="font-bold">@{post.author.username}</p>
          <p>{post.content}</p>
        </article>
      ))}

      {hasNextPage && (
        <button
          type="button"
          disabled={isFetchingNextPage}
          onClick={() => fetchNextPage()}
          className="py-2 px-4 rounded-md bg-brand text-brand-on"
        >
          {isFetchingNextPage ? "Đang tải thêm..." : "Xem thêm bài viết"}
        </button>
      )}
    </div>
  );
}
```

---

#### Kịch bản C: Đăng Bài Viết Mới Bằng `useAppMutation` (Bật khóa màn hình `useAppProcessing: true`)

Khi người dùng bấm nút **"Đăng bài"**, bạn muốn:
1. Hiện lớp phủ loading `<Progressing />` giữa màn hình để khóa thao tác cho tới khi đăng xong (`useAppProcessing: true`).
2. Sau khi đăng thành công (`onSuccess`), tự động báo cho React Query làm mới lại danh sách Feed để bài viết mới hiện lên ngay lập tức.

```tsx
"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAppMutation } from "@/hooks/useAppMutation";
import { feedApi } from "../services/api";
import { FEED_QUERY_KEYS } from "../services/queries";
import { ICreatePostRequest, IPost } from "../types";

export function CreatePostBox() {
  const [content, setContent] = useState("");
  const queryClient = useQueryClient();

  const { mutate: submitPost, isPending, error } = useAppMutation<IPost, ICreatePostRequest>({
    useAppProcessing: true, // Tự động bật/tắt màn hình loading <Progressing />
    mutationFn: (payload) => feedApi.createPost(payload),
    onSuccess: () => {
      setContent("");
      // Làm mới toàn bộ các danh sách Feed đang có trong cache!
      queryClient.invalidateQueries({ queryKey: FEED_QUERY_KEYS.lists() });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    submitPost({ content });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Bạn đang nghĩ gì?"
        className="p-3 rounded-lg border border-border-default bg-surface-canvas"
      />
      {error && (
        <p className="text-sm text-status-danger">
          {error.fieldErrors.content?.[0] ?? error.message}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="self-end px-4 py-2 rounded-md bg-brand text-brand-on"
      >
        Đăng bài
      </button>
    </form>
  );
}
```

---

## 4. Bảng Quy Tắc Bỏ Túi Khi Làm Việc Với React Query Trong Trendify

| Tình huống | Nên làm gì? |
| :--- | :--- |
| **Gọi API ở Client Component** | Luôn dùng `useAppQuery`, `useAppInfiniteQuery`, `useAppMutation` từ `@/hooks/*` kết hợp với `<module>Queries` trong `services/queries.ts`. |
| **Chỉ muốn lấy thẳng `data` bên trong `IApiSuccess<TData>`** | Truyền `select: (res) => res.data` vào `useAppQuery`. |
| **Muốn hiện loading khóa toàn màn hình khi bấm nút Submit** | Truyền `useAppProcessing: true` vào `useAppMutation` (tránh bật trên `useAppQuery` để không làm gián đoạn lúc React Query tự động refetch ngầm). |
| **Chưa có đủ điều kiện để chạy Query (ví dụ chưa có `postId`)** | Truyền `enabled: Boolean(postId)` vào `useAppQuery` (không trả về `null` trong `queryFn`). |
| **Sau khi Thêm / Sửa / Xóa dữ liệu thành công** | Trong `onSuccess` của `useAppMutation`, gọi `queryClient.invalidateQueries({ queryKey: ... })` theo đúng nhánh key trong `<MODULE>_QUERY_KEYS`. |
