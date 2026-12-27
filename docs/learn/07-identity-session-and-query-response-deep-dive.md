# Kiến Trúc Định Danh (`guest_id` + JWT), Vòng Đời Phiên, Chuẩn Hóa Response `IApiSuccess` & Toàn Tập Bắt Lỗi React Query v5.104+

> **Tài liệu thuộc chuyên mục:** `docs/learn/`  
> **Mã chủ đề:** `07-identity-session-and-query-response-deep-dive`  
> **Task:** Tổng hợp toàn diện kiến trúc Định danh 2 tầng (`Anonymous` / `Standard`), xử lý hết hạn phiên (`Redirect` vs `Auth Dialog`), luồng chảy cấu trúc dữ liệu `IApiSuccess<TData>` qua 4 lớp, chuẩn mới `queryOptions()` + `queryClient.query()`, và bản đồ bắt lỗi xuyên suốt toàn bộ dự án Trendify  
> **Liên quan:** [ADR 0003](../adr/0003-http-client-architecture.md), [ADR 0004](../adr/0004-auth-session-architecture.md), [ADR 0005](../adr/0005-react-query-architecture.md), [ADR 0007](../adr/0007-client-state-management-architecture.md), [ADR 0008](../adr/0008-identity-tiers-and-session-lifecycle.md)  
> **Mục tiêu:** Đóng vai trò "Sổ tay tra cứu gốc" giải đáp dứt điểm mọi thắc mắc về luồng chạy ngầm, cấu trúc dữ liệu trong Cache, cách bắt lỗi và lý do đằng sau từng dòng code.

---

## 1. Bản Đồ Toàn Bộ Các File Trong Kiến Trúc Này

```text
src/
├── constants/
│   └── cookies.ts                        # 1. Định nghĩa COOKIE_KEYS.GUEST_ID ("guest_id") & COOKIE_MAX_AGE.GUEST (365 ngày)
├── utils/
│   └── cookies.ts                        # 2. Bộ hàm getGuestId, setGuestId, ensureGuestId tách biệt sạch sẽ khỏi proxy
├── config/
│   ├── routes.ts                         # 3. Singleton routeMatcher biên dịch 1 lần dùng chung cho cả Server Proxy & Browser
│   └── query.ts                          # 4. QueryClient + QueryCache.onError / MutationCache.onError bắn Toast tập trung
├── proxy.ts                              # 5. Tự cấp guest_id 0ms, tự xoay vòng refresh_token, phân quyền route SSR
├── networking/
│   ├── constants.ts                      # 6. Header x-guest-id & chuẩn hóa mã lỗi API_ERROR_CODE
│   ├── refresh.ts                        # 7. getTokens, setTokens, clearTokens (chỉ xóa JWT, giữ nguyên guest_id)
│   └── adapters/
│       ├── server.ts                     # 8. Ưu tiên gửi Bearer <accessToken>; chỉ gửi x-guest-id khi chưa có accessToken
│       └── browser.ts                    # 9. Route-Aware 401 (private -> Redirect + khóa chống bão; public -> Deferred Clear + mở Modal)
├── store/
│   └── system.ts                         # 10. Cờ tối giản duy nhất: isAuthDialogOpen (openAuthDialog / closeAuthDialog idempotent)
├── hooks/
│   └── useAppQuery.ts                    # 11. Hook đọc dữ liệu chuẩn hóa IApiSuccess<TData>, tương thích 100% với queryOptions()
├── app/[locale]/(main)/
│   └── layout.tsx                        # 12. MainLayout: Điểm vàng Prefetch authQueries.me() bằng queryClient.query().catch()
└── modules/auth/
    ├── types/index.ts                    # 13. TUserType = "anonymous" | "standard", IUser, IAuthResponse
    ├── utils.ts                          # 14. Helper getUserType(user) phân loại tập trung
    ├── services/
    │   ├── api.ts                        # 15. authApi.getMe (gắn skipAuthRefresh: true)
    │   ├── queries.ts                    # 16. AUTH_QUERY_KEYS & authQueries.me() bọc queryOptions() (staleTime: Infinity)
    │   └── actions.ts                    # 17. Server Action ("use server") clearSessionCookiesAction() dọn Ghost JWT Cookie
    └── hooks/
        └── useAuthSession.ts             # 18. Bộ 3 hooks Client: useCurrentUser, useRequireAuth, useAuthDialog
```

---

## 2. Định Danh 2 Tầng: `Anonymous User` (`guest_id`) vs `Standard User` (JWT)

### 2.1. Tại sao dùng Cookie `guest_id` cho khách vãng lai thay vì tạo dòng `users` ảo trong Database?
Ở quy mô ~500,000 MAU của Trendify, lượng khách lướt xem bài viết/sản phẩm mà không đăng ký lớn gấp nhiều lần lượng thành viên.
- Nếu mỗi khách mở web đều gọi `POST /auth/anonymous` tạo 1 dòng trong bảng `users` Postgres + cấp JWT: bảng `users` sẽ phình hàng triệu dòng rác và tốn thêm 1 vòng mạng lúc mới mở trang.
- **Giải pháp của Trendify:** Ngay tại `src/proxy.ts`, hàm `ensureGuestId` tự sinh `crypto.randomUUID()` trong **0.01ms** (0 gọi DB, 0 độ trễ) và lưu vào `HttpOnly` Cookie `guest_id` sống xuyên suốt **365 ngày**. Backend dùng `guest_id` này để ghi Audit Log, chống spam và lưu giỏ hàng tạm trên Redis (`cart:guest:{guestId}`).

### 2.2. Hai câu hỏi kinh điển trong `src/proxy.ts`
1. **Tại sao khi mới sinh `newGuestId`, phải `set` tới 2 lần (cả `request.cookies` lẫn `response.cookies`)?**
   - `request.cookies.set(...)` (bên trong `ensureGuestId`): Bơm `guest_id` xuôi dòng vào **ngay lượt render Server Component đầu tiên** (để `serverAdapter` đọc thấy `guest_id` ngay ở giây thứ 0 mà không bị `undefined`).
   - `setGuestId(newGuestId, response.cookies)`: Trả header `Set-Cookie` ngược về trình duyệt để trình duyệt cất giữ cho toàn bộ các request về sau.
2. **`isPrefetchRequest(request)` dùng để làm gì?**
   - Khi người dùng lướt qua các thẻ `<AppLink>` trên màn hình, Next.js tự động bắn hàng loạt request ngầm (`Purpose: prefetch` hoặc header `next-router-prefetch`) để tải trước trang đích. Bỏ qua việc sinh `guest_id` trên các request prefetch giúp tránh đua tranh ghi đè nhiều `guest_id` khác nhau cùng lúc.

### 2.3. Quy tắc bảo mật thứ tự ưu tiên định danh (FE ↔ BE)
- **Frontend tuyệt đối KHÔNG BAO GIỜ tự gửi `user_id` trần** ở header hay body (`user_id` của thành viên chỉ được trích xuất từ chữ ký số bên trong `access_token`).
- Tại `src/networking/adapters/server.ts`:
  - Nếu có `accessToken` $\rightarrow$ chỉ gắn `Authorization: Bearer <accessToken>` (**không** gắn thêm `x-guest-id`).
  - **Chỉ khi không có `accessToken`** $\rightarrow$ mới đọc cookie `guest_id` gắn vào header `x-guest-id`.
- Khi đăng xuất hoặc hết hạn phiên (`clearTokens()` / `?sessionExpired=true`), hệ thống **chỉ xóa `access_token` và `refresh_token`**, luôn giữ nguyên `guest_id`.

---

## 3. Cấu Trúc Dữ Liệu `IApiSuccess` Qua 4 Lớp & Vai Trò Của `queryOptions()`

### 3.1. Tại sao kho Cache của React Query lưu `IApiSuccess<TData>` 100% thay vì chỉ lưu ruột `data`?
Trong `src/networking/types.ts`, mọi kết quả thành công từ `httpClient` đều có dạng chuẩn:
```ts
export interface IApiSuccess<TData = unknown> {
  status: number;
  message: string;
  data: TData;
  meta: IApiMeta | null; // { page, limit, total, totalPages, nextCursor }
}
```
Việc giữ nguyên cả hộp `IApiSuccess<TData>` trong kho Cache của React Query giải quyết **2 bài toán sống còn**:
1. **Bảo toàn `meta` cho Phân trang & Infinite Scroll:** Nếu chỉ lưu mỗi ruột `data` (`IPost[]`), bạn sẽ mất trắng `meta.totalPages` (để vẽ thanh phân trang) và `meta.nextCursor` (để `useAppInfiniteQuery` tải trang tiếp theo khi cuộn Newsfeed).
2. **Dùng chung 1 Cache linh hoạt nhờ `select`:** Component nào chỉ cần ruột thì truyền `select: (res) => res.data`; Component nào cần cả danh sách lẫn tổng số bản ghi (`res.meta.total`) thì đọc thẳng mà không phải tạo 2 query trùng lặp.

---

### 3.2. Minh họa trực tiếp cấu trúc JSON thực tế ở từng lớp (Ví dụ với `me` & `login`)

#### Lớp 1 — Tầng gọi API (`src/modules/auth/services/api.ts`)
`authApi.getMe()` trả về Promise chứa hộp `IApiSuccess<IUser>`:
```json
{
  "status": 200,
  "message": "OK",
  "meta": null,
  "data": { "id": "u_1", "email": "a@trendify.vn", "username": "phong", "fullName": "Phong" }
}
```

#### Lớp 2 — Kho Cache `["auth", "me"]` trong React Query (`src/modules/auth/services/queries.ts`)
`authQueries.me()` return nguyên kết quả từ Lớp 1, nên **bên trong RAM của `QueryClient` lưu nguyên hộp trên** (còn nếu là khách chưa đăng nhập thì ô nhớ này là `undefined`).

#### Lớp 3 — Hook giao diện `useCurrentUser()` (`src/modules/auth/hooks/useAuthSession.ts`)
Nhờ `select: (res) => res.data`, dữ liệu trả ra cho Header / Sidebar được bóc vỏ gọn gàng chỉ còn ruột `IUser` (hoặc `null` nếu chưa login):
```json
{ "id": "u_1", "email": "a@trendify.vn", "username": "phong", "fullName": "Phong" }
```

#### Lớp 4 — Cập nhật Cache trực tiếp sau khi Login mà KHÔNG gọi `normalizeSuccess` bên ngoài
API `authApi.login()` trả về `response` có kiểu `IApiSuccess<IAuthResponse>`, trong đó `response.data` lồng cả token lẫn `user`:
```json
{
  "status": 200,
  "message": "Login OK",
  "meta": null,
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "user": { "id": "u_1", "email": "a@trendify.vn", "username": "phong", "fullName": "Phong" }
  }
}
```
Để cập nhật sang kho Cache `["auth", "me"]` (vốn đòi `data` phải trực tiếp là `IUser`, không chứa token) mà **không bao giờ phải import `normalizeSuccess` ra ngoài tầng `networking`**, trong `handleLoginSuccess` ta viết:
```ts
const nextMeData: IApiSuccess<IUser> = {
  ...response,             // giữ nguyên status, message, meta thật từ Backend
  data: response.data.user // đưa user ra nằm trực tiếp ở trường data, loại bỏ token khỏi RAM!
};
queryClient.setQueryData(authQueries.me().queryKey, nextMeData);
```

---

### 3.3. Tại sao BẮT BUỘC nên dùng `queryOptions()` trong mọi file `queries.ts`?
Ở runtime, `queryOptions(obj)` chỉ trả lại nguyên xi `obj` (tốn **0ms hiệu năng**), nhưng ở lúc viết code nó gắn nhãn kiểu ẩn (`DataTag`) vào `authQueries.me().queryKey`:
- Khi gọi `queryClient.getQueryData(authQueries.me().queryKey)` $\rightarrow$ tự động suy ra kiểu `IApiSuccess<IUser> | undefined` (không bị rơi về `unknown`).
- Khi gọi `queryClient.setQueryData(authQueries.me().queryKey, saiDuLieu)` $\rightarrow$ **IDE gạch đỏ cảnh báo ngay lập tức** nếu truyền nhầm cấu trúc (ví dụ truyền nhầm `IAuthResponse` chưa bóc `user`)!
- Trong `src/hooks/useAppQuery.ts`, `TAppQuery` kế thừa trực tiếp `UseQueryOptions<IApiSuccess<TData>, AppApiError, TSelected, TQueryKey>` để tương thích 100% với mọi `queryOptions()` trong toàn dự án.

### 3.4. Chuẩn mới trên `@tanstack/react-query` v5.104+: Dùng `queryClient.query()` thay cho `prefetchQuery()`
Từ bản `v5.104+`, TanStack đã đánh dấu `@deprecated` (gạch ngang) cho cả `prefetchQuery`, `fetchQuery` và `ensureQueryData`, gom tất cả về **1 hàm chuẩn duy nhất là `queryClient.query(options)`**:
- Muốn lấy dữ liệu & để lỗi tự văng ra: `const res = await queryClient.query(xxxQueries.detail(id));`
- Muốn Prefetch trên Server mà không làm sập SSR khi lỗi (thay thế `prefetchQuery` cũ):
  ```tsx
  await queryClient.query(authQueries.me()).catch(() => {
    // Bỏ qua lỗi khi prefetch trên Server để giữ SSR render bình thường
  });
  ```

---

## 4. Bản Đồ Bắt Lỗi (`throw` / `catch` / `onError`) Toàn Bộ Dự Án

### 4.1. Hiểu đúng bản chất của `QueryCache.onError` trong `src/config/query.ts`
Bên trong ruột thư viện React Query, luồng xử lý lỗi chạy theo đúng 2 bước sau:
```ts
try {
  return await queryFn();
} catch (error) {
  queryCache.config.onError?.(error, query); // Bước 1: Chỉ đi ngang qua onError để thông báo (bắn Toast)
  throw error;                               // Bước 2: VẪN NÉM TIẾP (re-throw) lỗi ra ngoài!
}
```
$\Rightarrow$ **`onError` trong `config/query.ts` KHÔNG nuốt lỗi dừng lại!** Nó chỉ kiểm tra lỗi để bật `appToast.apiError(error)` (bỏ qua nếu `401`), sau đó lỗi vẫn văng tiếp ra cho nơi nào gọi nó.

### 4.2. Bảng Phân Loại: Chỗ Nào Đã Tự Catch, Chỗ Nào Phải Tự Catch?

| Cách gọi trong dự án | Khi API lỗi có làm crash app không? | Có cần tự viết `try-catch` / `.catch()` không? | Lý do |
| :--- | :--- | :--- | :--- |
| **`useAppQuery` / `useCurrentUser` / `refetch()`** | ❌ **Không crash** | **Không cần** | Bản thân Hook `useQuery` đã bọc sẵn `.catch()` nội bộ, cất lỗi vào biến `error` (`isError = true`). |
| **`useAppInfiniteQuery` / `fetchNextPage()`** | ❌ **Không crash** | **Không cần** | Đã tự catch nội bộ giống `useAppQuery`. |
| **`mutate(payload, { onSuccess })` của `useAppMutation`** | ❌ **Không crash** | **Không cần** | Đã tự catch nội bộ và tự bắn Toast lỗi qua `MutationCache.onError`. |
| **`await mutateAsync(payload)` của `useAppMutation`** | ⚠️ **Có throw** | **Phải `try-catch`** | Cố tình trả về Promise thô cho dev tự điều khiển luồng `async/await` *(ưu tiên dùng `mutate` thường sẽ nhàn hơn)*. |
| **`await queryClient.query(...)` ở Server (`layout.tsx`, `page.tsx`)** | ⚠️ **Có throw** | **Tuỳ mục đích trang SSR** | Nếu muốn lỗi nhảy sang trang `error.tsx` thì để tự throw; nếu muốn lờ lỗi đi để vẫn render trang (như `MainLayout`) thì gắn `.catch(...)`. |

### 4.3. Tại sao đặt Prefetch `me` ở `MainLayout` và gắn `skipAuthRefresh: true` cho `getMe`?
1. **Tại sao ở `MainLayout` (`src/app/[locale]/(main)/layout.tsx`)?**
   - Đặt ở `RootLayout` thì thừa cho nhóm `(auth)` (`/login`, `/register`).
   - Đặt ở từng `page.tsx` lẻ thì lặp code ở hàng chục trang và thiếu dữ liệu cho `AppLayout` (Header, Sidebar).
   - Đặt ở `MainLayout` bọc vừa khít 100% các trang chính, chạy 1 lần lúc mở web/F5, chuyển qua lại giữa các trang con không phải gọi lại.
2. **Tại sao `authApi.getMe` cần `skipAuthRefresh: true`?**
   - `MainLayout` bọc cả trang `public` (như trang chủ `/`). Nếu token vừa bị thu hồi phía Backend khiến `/auth/me` trả `401`, nhờ `skipAuthRefresh: true`, `serverAdapter` chỉ throw lỗi để `.catch()` ở `MainLayout` bắt êm ái (coi như khách vãng lai), chứ **không tự tiện ép redirect người dùng khỏi trang chủ sang `/login`**.

---

## 5. Giải Phẫu Bộ 3 Hooks Phiên Đăng Nhập & Quản Trị Bộ Nhớ

### 5.1. `useCurrentUser()` và công tắc `enabled: false`
- **Ý nghĩa của `enabled: false`:** Tắt chế độ *tự động bắn API `/auth/me` lúc Component mount trên trình duyệt* (vì Server `MainLayout` đã làm hộ bước này rồi), giúp khách vãng lai mở web tốn **0 request** và không bao giờ dính lỗi đỏ `401` trong F12 Network.
- **Tại sao `enabled: false` mà khi Login / Logout toàn bộ Header & Sidebar vẫn tự động đổi giao diện ngay?**
  - Vì `enabled: false` chỉ tắt việc *gọi mạng*, còn cơ chế **Đăng ký lắng nghe ô nhớ (Pub/Sub Observer)** vào khóa `["auth", "me"]` vẫn hoạt động 100%! Hễ ô nhớ `["auth", "me"]` được ghi mới (`setQueryData`) hoặc bị xóa (`resetQueries`), mọi Component gọi `useCurrentUser()` đều được thông báo re-render tức thì.
- **2 lưu ý vàng khi code các màn hình tiếp theo:**
  1. **Ở trang `/login` riêng:** Khi `authApi.login` thành công, hãy gọi `queryClient.setQueryData(authQueries.me().queryKey, { ...res, data: res.data.user })` trước khi `router.push("/")` để trang chủ có sẵn `user` ngay trong 0ms (phòng trường hợp `/` đã được Next.js prefetch từ lúc chưa login).
  2. **Ở trang `/settings` (Sửa Avatar / Tên):** Lệnh `invalidateQueries` sẽ bỏ qua các query có `enabled: false`. Muốn tải lại `me` mới sau khi sửa hồ sơ, hãy gọi **`refetch()`** (lấy từ `const { refetch } = useCurrentUser()`) hoặc `setQueryData` trực tiếp!

### 5.2. `useRequireAuth()` — Người gác cổng 0ms cho trang `public`
- Khi đã đăng nhập (`isAuthenticated === true`): thực thi ngay hàm `onAuthenticated?.()` truyền vào.
- Khi chưa đăng nhập (`Anonymous`): cất hành động vào biến tạm `pendingAuthAction`, bật `openAuthDialog()` ngay tại chỗ trong **0ms** (không điều hướng mù làm mất trang đang xem). Ngay khi đăng nhập xong trong Modal, `handleLoginSuccess` tự động chạy tiếp `pendingAuthAction` (ví dụ tự nhảy sang `/following` khi bấm từ Sidebar); nếu bấm Đóng Modal thì xóa sạch `pendingAuthAction = null`.

### 5.3. Phân xử Redirect `/login` vs Mở Modal (`browserAdapter` & `useAuthDialog`)
1. **Trên trang `private` (hoặc route lạ chưa khai báo — fail-closed) gặp `401`:**
   - Khóa cờ chống bão `isRedirectingToLogin = true` (nếu 5 API cùng nổ `401` một lúc thì chỉ redirect đúng 1 lần duy nhất).
   - Xóa sạch React Query + toàn bộ Zustand stores (`resetAllSessionStores()`), chuyển hướng sang `/${locale}/login?callbackUrl=...&sessionExpired=true`.
2. **Trên trang `public` gặp `401`:**
   - **Deferred Clear:** Giữ nguyên dữ liệu nền và bản nháp đang gõ dở trong Zustand, chỉ bật `openAuthDialog()`.
   - Bên trong `useAuthDialog()`, dựa vào `currentUser.isAuthenticated` để phân nhánh:
     - **Login lại đúng tài khoản cũ `A`:** Giữ nguyên nháp Zustand, cập nhật `me`, `invalidateQueries()`, `router.refresh()`.
     - **Login sang tài khoản khác `B`:** Xóa sạch toàn bộ cache & nháp của `A` trước, gán `me = B`, `router.refresh()`.
     - **Đang hết hạn phiên (`Standard`) mà bấm Đóng (`X`):** Xóa sạch state client + gọi Server Action `clearSessionCookiesAction()` xóa Ghost JWT Cookie + `router.refresh()`.
     - **Đang là khách (`Anonymous`) mà bấm Đóng (`X`):** Chỉ đóng Modal và xóa `pendingAuthAction`, giữ nguyên mọi thứ.

### 5.4. Phân biệt dứt điểm `invalidateQueries()` vs `resetQueries()` vs `clear()`

| Hàm | Chuyện gì xảy ra trên UI? | Có báo Component đang mở tự re-render ngay không? | Khi nào dùng? |
| :--- | :--- | :--- | :--- |
| **`queryClient.invalidateQueries()`** | **Giữ nguyên data cũ** trên màn hình trong lúc âm thầm tải data mới về đè lên | Có (sau khi API mới trả về) | Sau khi thêm/sửa/xóa hoặc vừa Login lại xong muốn làm mới dữ liệu mượt mà |
| **`queryClient.resetQueries()`** | **Đưa data về `undefined`** ngay lập tức | **Có ngay lập tức** | Khi đang đứng yên trên trang hiện tại và muốn ép Header / Sidebar xóa ngay dữ liệu cũ |
| **`queryClient.clear()`** | Quét sạch 100% Query & Mutation khỏi kho RAM | **Không** (chỉ dọn Map trong RAM, không phát loa re-render) | Dọn sạch 100% RAM khi Logout / đổi tài khoản / trước khi redirect trang |

> 💡 **Tại sao trong `clearSessionState()` ta gọi liền nhau cả `resetQueries()` rồi mới `clear()`?**  
> Vì người dùng đang đứng nguyên trên trang `public` (không tải lại trang bằng `window.location.assign`): `resetQueries()` chịu trách nhiệm **phát tín hiệu bắt Header/Sidebar xóa Avatar vẽ lại về khách ngay lập tức**, còn `clear()` chịu trách nhiệm **dọn sạch 100% bộ nhớ RAM** ngay sau đó!
