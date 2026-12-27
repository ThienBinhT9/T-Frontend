# Kiến Trúc Auth Session, Cookie & Token Refresh (Next.js 16 + Dual-Mode Backend) — Deep Dive

> **Tài liệu thuộc chuyên mục:** `docs/learn/`  
> **Mã chủ đề:** `04-auth-session-architecture-deep-dive`  
> **Task:** Giải thích toàn diện vòng đời của `proxy.ts`, `httpClient` (`serverAdapter` & `browserAdapter`), `refreshSession`, cơ chế `HttpOnly` Cookie và 4 tình huống thực tế của phiên đăng nhập  
> **Sizing:** Kiến trúc & Q&A  
> **Workflow:** `epic-flow.md` (Architecture Deep Dive)  
> **Mục tiêu:** Cung cấp tài liệu tra cứu chuyên sâu bằng cả lời văn liền mạch lẫn phân tích từng dòng code, giúp lập trình viên hiểu rõ 100% đường đi của một request từ Trình duyệt qua Next.js Server sang Backend và ngược lại.

---

## 1. Câu Chuyện Toàn Cảnh Bằng Lời Văn: 4 Tình Huống Của Một Phiên Đăng Nhập

Để nắm trọn vẹn hệ thống xác thực mà không bị rối bởi các hàm nhỏ lẻ, hãy theo dõi hành trình của người dùng qua **4 tình huống thực tế theo dòng thời gian**:

---

### Tình huống 1: Khởi đầu — Khi người dùng bấm nút Đăng nhập

Khi người dùng gõ tài khoản, mật khẩu và bấm nút Đăng nhập, một Server Action trên Next.js sẽ gọi sang Backend để xác thực. Backend trả về một cặp token gồm `accessToken` và `refreshToken` trong phần `data` của JSON Body. Ngay lúc đó, Next.js gọi hàm `setTokens` để lưu cả hai token này xuống trình duyệt của người dùng dưới dạng `HttpOnly Cookie`. Trong đó:
- `access_token` được hẹn giờ sống (`maxAge`) là **2 tiếng 58 phút** (`10680` giây — ngắn hơn 2 phút so với hạn 3 tiếng của JWT để trừ hao lệch múi giờ).
- `refresh_token` được hẹn giờ sống (`maxAge`) là **30 ngày** (`2592000` giây).

Vì là `HttpOnly: true`, code JavaScript trên trình duyệt (`document.cookie`) hoàn toàn không nhìn thấy và không đụng chạm gì được vào hai chiếc cookie này (chống tấn công XSS đánh cắp token); nhưng mỗi khi trình duyệt gửi bất kỳ yêu cầu nào lên server Next.js, trình duyệt sẽ tự động mang theo chúng.

Từ giây phút người dùng có hai chiếc cookie này trong trình duyệt, mọi thao tác của họ trên ứng dụng chỉ xoay quanh hai việc: **một là mở trang web (chạy vào Server Component)**, và **hai là bấm nút tương tác ngay trên màn hình (chạy vào Client Component)**. Đứng canh gác ở ngay cửa ra vào của Next.js chính là file `src/proxy.ts`.

---

### Tình huống 2: Trong 2 tiếng 58 phút đầu tiên (Khi `access_token` vẫn còn hạn)

Trong suốt 2 tiếng 58 phút đầu tiên, trên trình duyệt của người dùng có đủ cả `access_token` lẫn `refresh_token`.

- **Khi người dùng chuyển trang hoặc F5 lại trang web (ví dụ vào trang `/following` là một Server Component):**
  Yêu cầu mở trang này sẽ đi qua cổng `src/proxy.ts` đầu tiên. Hàm `proxy` chạy vào `syncRequestSession`, nhìn vào giỏ cookie thấy đã có sẵn `access_token` rồi nên nó không cần đi xin token mới làm gì cả, cứ thế trả về `newTokens = null`. Tiếp theo, nó chạy xuống `handlePageRoute` để kiểm tra phân quyền: thấy người dùng đã có cookie đăng nhập (`isAuthenticated = true`) nên cho phép đi thẳng vào trang `/following`. Khi code của trang `/following` bắt đầu chạy trên server và gọi hàm `httpClient.get` để lấy dữ liệu bài viết, nó sẽ dùng `serverAdapter`. Hàm `serverAdapter` này mở giỏ cookie ra, lấy chiếc `access_token` đó gắn vào header `Authorization: Bearer <token>` rồi gọi thẳng sang Backend. Backend thấy token hợp lệ thì trả dữ liệu về, Next.js lắp ghép thành trang HTML hoàn chỉnh rồi gửi về trình duyệt cho người dùng xem.

- **Khi người dùng đang đứng yên trên trang và bấm nút gọi API ở một Client Component (ví dụ "Tải thêm bình luận"):**
  Lúc này `httpClient.get` sẽ chạy bằng `browserAdapter` ngay trên trình duyệt. Trình duyệt gọi về đường dẫn `/api/v1/comments` của chính Next.js. Điều thú vị ở đây là: ở cuối file `src/proxy.ts`, chúng ta đã cài một điều kiện lọc (`matcher`) bảo rằng *"chỉ khi nào gọi `/api/v1/*` mà bị mất `access_token` và còn `refresh_token` thì mới cần chạy vào `proxy.ts`"*. Vì hiện tại trình duyệt vẫn đang còn `access_token`, nên cuộc gọi `/api/v1/comments` này **bỏ qua `proxy.ts` hoàn toàn**, đi thẳng qua cấu hình `rewrites` trong `next.config.ts` để phóng một mạch sang Backend kèm theo chiếc cookie `access_token`. Backend nhận được cookie, trả về danh sách bình luận cho `browserAdapter`, và giao diện hiển thị ngay lập tức mà không tốn một mili-giây nào ở tầng trung gian.

---

### Tình huống 3: Khi bước sang tiếng thứ 3 (Lúc `access_token` hết hạn và tự biến mất)

Sau 2 tiếng 58 phút, vì hết thời gian `maxAge` đã hẹn, trình duyệt tự động xoá sổ chiếc `access_token` đi. Lúc này trong trình duyệt chỉ còn lại duy nhất chiếc `refresh_token` (vốn sống tới 30 ngày). Người dùng vẫn đang lướt web bình thường và hoàn toàn không hề biết `access_token` của mình đã bốc hơi.

Giả sử đúng lúc này người dùng **bấm chuyển sang một trang mới (Server Component)** hoặc **bấm nút gọi `/api/v1/comments` (Client Component)**. Cả hai hành động này đều gửi yêu cầu lên Next.js trong tình trạng **thiếu `access_token` nhưng vẫn còn `refresh_token`**, nên cả hai đều bị cổng `src/proxy.ts` chặn lại xử lý ngay từ đầu.

Bên trong `src/proxy.ts`, hàm `syncRequestSession` kiểm tra thấy không còn `access_token` nhưng vẫn còn `refresh_token` (và không phải là lệnh prefetch ngầm của thẻ `<Link>`), nó liền mang chiếc `refresh_token` đó gọi hàm `refreshSession` sang Backend để xin cấp lại một cặp token mới. Ở đây sẽ rẽ ra **hai ngả** tùy thuộc vào việc chiếc `refresh_token` đó còn dùng được hay không:

#### Ngả 3A — Đổi token mới thành công:
Backend kiểm tra thấy `refresh_token` vẫn hợp lệ, liền trả về cho `proxy.ts` một cặp token mới tinh (`newTokens`). Nhận được cặp token mới, `proxy.ts` lập tức làm **hai việc** rất khéo léo:
1. **Việc đầu tiên (cho chiều đi):** Ngay trong hàm `syncRequestSession`, nó gọi `await setTokens(newTokens, request.cookies)` để nhét luôn cặp token mới này vào `request.cookies` (tức là giỏ hàng của chuyến đi hiện tại), rồi thông qua `NextResponse.next({ request })`, nó bảo Next.js hãy cho chuyến xe này đi tiếp. Nhờ vậy, nếu đang mở trang Server Component thì `serverAdapter` phía sau mở giỏ ra là thấy ngay `access_token` mới để gọi Backend; còn nếu đang gọi `/api/v1/comments` từ Client Component thì lệnh `rewrites` sang Backend cũng mang theo luôn chiếc `access_token` mới vừa được nhét vào đó.
2. **Việc thứ hai (cho chiều về):** Ngay trước dòng `return response` cuối file `proxy.ts`, vì biến `newTokens` có dữ liệu, nó gọi thêm `await setTokens(newTokens, response.cookies)`. Dòng này giống như một lời dặn trước với Next.js rằng: *"Lát nữa khi Server Component render xong hoặc khi Backend trả danh sách bình luận về, nhớ dán kèm cái header `Set-Cookie` chứa cặp token mới này vào kết quả cuối cùng nhé"*. Thế là khi kết quả về tới trình duyệt, người dùng vừa nhận được dữ liệu bình thường mà không bị gián đoạn, đồng thời trình duyệt cũng âm thầm lưu lại cặp token mới để dùng cho 2 tiếng 55 phút tiếp theo.

#### Ngả 3B — Đổi token mới thất bại (vì `refresh_token` cũng đã hết hạn 30 ngày hoặc bị thu hồi):
Khi `refreshSession` gọi lên Backend mà Backend trả về lỗi `401` (báo rằng `refresh_token` này cũng hết giá trị rồi), khối `catch` trong `syncRequestSession` sẽ bắt được lỗi đó. Nó lập tức gọi `await clearTokens(request.cookies)` để dọn sạch chiếc `refresh_token` hỏng khỏi giỏ hàng hiện tại, và trả về cờ `shouldClearCookies = true`.
- Nếu lúc đó người dùng đang **mở một trang yêu cầu đăng nhập (như `/following`)**, hàm `handlePageRoute` chạy tiếp ngay sau đó sẽ thấy giỏ `request.cookies` đã trống trơn (`isAuthenticated = false`), nên nó tạo ngay một lệnh chuyển hướng (`redirect`) đưa người dùng về trang `/login` kèm theo `callbackUrl` là trang đang đứng.
- Còn nếu lúc đó người dùng đang **bấm nút gọi `/api/v1/comments` ở Client Component**, hàm `handleApiRoute` thấy cờ `isExpired` (`shouldClearCookies`) là `true`, nó sẽ không cho đi tiếp sang Backend nữa mà trả về ngay một cục JSON lỗi `401 Unauthorized` ngay tại cổng.

Ở cả hai trường hợp trên, trước khi `proxy.ts` kết thúc ở dòng `return response`, nó thấy `shouldClearCookies = true` nên gọi `await clearTokens(response.cookies)` để gắn lệnh xoá sạch cookie hỏng vào kết quả trả về cho trình duyệt. Nếu là mở trang thì trình duyệt tự xoá cookie rồi nhảy sang `/login`; còn nếu là gọi API từ Client Component thì trình duyệt xoá cookie xong, hàm `browserAdapter` đang chờ ở dòng `await fetch` nhận được mã lỗi `401` sẽ kích hoạt `onUnauthorized` (`handleSessionExpired`) để chuyển trang về `/login`.

---

### Tình huống 4 (1% đặc biệt): Khi `access_token` vẫn còn hạn trên trình duyệt, nhưng Admin ở Backend vừa bấm khoá tài khoản

Hãy hình dung người dùng vừa mới đăng nhập được 10 phút, tức là chiếc `access_token` trên trình duyệt vẫn còn sống hơn 2 tiếng rưỡi nữa. Nhưng đúng lúc này, ở phía Backend, Admin vừa bấm nút khoá tài khoản hoặc thu hồi toàn bộ phiên đăng nhập của người dùng đó (hoặc người dùng bấm *"Đăng xuất khỏi mọi thiết bị"* trên điện thoại).

Khi người dùng bấm mở trang hoặc bấm nút gọi API trên giao diện, vì trên trình duyệt vẫn đang có chiếc `access_token` chưa hết hạn, nên ở cổng vào, `proxy.ts` (hoặc bộ lọc `matcher`) thấy vẫn còn `access_token` thì đinh ninh là người dùng vẫn hợp lệ, không cần refresh gì cả và cho đi thẳng vào trong để gọi Backend.

Nhưng khi `serverAdapter` (ở Server Component) hoặc `browserAdapter` (ở Client Component) cầm chiếc `access_token` đó gửi sang tới nơi cho Backend, Backend kiểm tra thấy tài khoản đã bị khoá nên trả thẳng kết quả **`401 Unauthorized`** về cho `serverAdapter` hoặc `browserAdapter`.

Lúc này, cả `serverAdapter` lẫn `browserAdapter` đều nhận được lỗi `401` ở phần nhận kết quả và nhảy vào hàm `handleSessionExpired` để đưa người dùng về trang `/login`. Nhưng rắc rối kỹ thuật nằm ở chỗ: tại thời điểm đó, cả hai thằng này đều **bất lực không thể tự tay xoá được hai chiếc `HttpOnly` cookie** đang nằm trên trình duyệt:
- Trình duyệt cấm JavaScript (`browserAdapter`) xoá `HttpOnly` cookie.
- Next.js cấm Server Component (`serverAdapter`) sửa/xoá cookie trong lúc đang render trang HTML.

Nếu chúng nó chỉ đơn thuần chuyển hướng người dùng về `/login`, thì khi trình duyệt gọi lên trang `/login`, trình duyệt vẫn gửi kèm hai chiếc cookie cũ đó lên. Lúc đó, hàm `handlePageRoute` trong `proxy.ts` thấy người dùng vẫn mang theo cookie đăng nhập (`isAuthenticated = true`) mà lại đòi vào trang `/login` (vốn là trang `guest` chỉ dành cho người chưa đăng nhập), `proxy.ts` sẽ lập tức đá ngược người dùng về trang chủ (`/`). Về trang chủ gọi API lại bị Backend mắng `401`, lại đá về `/login`, rồi `proxy.ts` lại đá về trang chủ — tạo thành **vòng lặp chuyển hướng vô tận (`ERR_TOO_MANY_REDIRECTS`)** làm sập trình duyệt!

Chính vì vậy, khi `serverAdapter` hoặc `browserAdapter` bị dính lỗi `401` trực tiếp từ Backend như thế này, lúc chuyển hướng về trang đăng nhập, chúng nó đính kèm thêm một tín hiệu nhỏ trên địa chỉ là `/login?sessionExpired=true`. Khi trình duyệt đi vào `/login?sessionExpired=true`, ngay ở dòng đầu tiên của hàm `syncRequestSession` trong `src/proxy.ts`, nó nhìn thấy cái cờ `sessionExpired=true` này thì hiểu ngay: *"À, hai cái cookie mà trình duyệt đang gửi lên thực ra đã bị Backend từ chối `401` rồi!"*. Thế là `proxy.ts` lập tức gọi `clearTokens` xoá sạch hai cookie đó ở cả chiều đi (`request.cookies`) lẫn chiều về (`response.cookies`), giúp người dùng vào được trang `/login` êm đẹp mà không bao giờ bị đá ngược trở lại.

---

## 2. Giải Phẫu Sâu: Vòng Đời Của `proxy.ts` vs `httpClient`

Một trong những câu hỏi dễ gây nhầm lẫn nhất là: **`proxy.ts` chạy mấy lần trong một request? Biến `response` trong `proxy.ts` có phải là kết quả từ Backend trả về không?**

### 2.1. Bản chất của `src/proxy.ts` ("Nhân viên Lễ tân" ở cửa vào)
- Code trong `src/proxy.ts` **CHỈ CHẠY ĐÚNG 1 LẦN DUY NHẤT ở cửa vào** (trước khi chạm tới Server Component hoặc trước khi Rewrite sang Backend).
- Khi gọi `return NextResponse.next({ request })` trong `handleApiRoute`, lúc đó **Backend chưa hề được gọi**. Biến `response` tại thời điểm đó chỉ là một **Tờ phiếu chỉ thị rỗng ruột (`body: null`)** gửi cho Next.js Server Engine:

```js
// Giá trị thực tế của biến `response` ngay tại dòng `return response` trong proxy.ts
// khi vừa refreshSession thành công:
NextResponse {
  status: 200,
  body: null, // <--- CHƯA HỀ CÓ DATA CỦA BACKEND!
  headers: {
    "x-middleware-next": "1", // <--- Cờ báo cho Next.js: "Cho phép đi tiếp!"
    "x-middleware-request-cookie": "access_token=TOKEN_MOI; refresh_token=REFRESH_MOI",
    "set-cookie": [
      "access_token=TOKEN_MOI; Path=/; Max-Age=10500; HttpOnly; SameSite=lax",
      "refresh_token=REFRESH_MOI; Path=/; Max-Age=2592000; HttpOnly; SameSite=lax"
    ]
  }
}
```

### 2.2. Ai nhận giá trị `return response` của `proxy.ts`?
Chính là **Lõi của Next.js Server Engine**. Bên trong Next.js Server Engine, nó xử lý tờ phiếu `response` đó theo quy trình 5 bước:

```ts
// Mô phỏng bộ máy bên trong Next.js Server Engine:
async function nextJsServerEngine(browserRequest) {
  // Bước 1: Gọi hàm proxy() và nhận tờ phiếu chỉ thị
  const proxyResponse = await proxy(browserRequest);

  // Bước 2: Nếu KHÔNG có cờ "x-middleware-next" (ví dụ trả 401 hoặc Redirect 307):
  // -> Chặn ngay tại cửa! Trả thẳng về trình duyệt, không gọi Backend hay Page nữa.
  if (!proxyResponse.headers.has("x-middleware-next")) {
    return sendToBrowser(proxyResponse);
  }

  // Bước 3: Nếu có cờ "x-middleware-next": "1":
  // -> Lấy cookie mới trong "x-middleware-request-cookie" để gọi sang Backend (hoặc render Page)
  const backendResponse = await callBackendOrRenderPage(browserRequest, {
    cookie: proxyResponse.headers.get("x-middleware-request-cookie"),
  });

  // Bước 4: Copy header "set-cookie" mà proxy.ts đã dặn sẵn dán vào kết quả của Backend/Page
  const cookiesToSave = proxyResponse.headers.get("set-cookie");
  if (cookiesToSave) {
    backendResponse.headers.append("set-cookie", cookiesToSave);
  }

  // Bước 5: Trả kết quả cuối cùng (vừa có Data của BE + vừa có Set-Cookie mới) về Trình duyệt!
  return sendToBrowser(backendResponse);
}
```

### 2.3. Sơ đồ ghép nối Vòng đời của `httpClient` và `proxy.ts`

```
TRÌNH DUYỆT (browserAdapter)        CỔNG NEXT.JS (proxy.ts)              BACKEND SERVER
────────────────────────────        ───────────────────────              ──────────────
1. Gọi httpClient.get("/posts")
   Bắt đầu: await fetch("/api/v1/posts")
   (Tạm dừng đợi ở dòng await fetch...)
          │
          ├────────────────────────► 2. proxy.ts CHẠY (Chỉ chạy 1 lần ở cửa vào!)
          │                             - Nếu mất access_token:
          │                               Gọi refreshSession() ─────────► Đổi token mới
          │                                                    ◄───────── Trả { accessToken, refreshToken }
          │                             - Gắn token mới vào request.cookies (cho bước 3)
          │                             - Dặn sẵn Set-Cookie vào response.cookies (cho bước 4)
          │                             - Kết thúc proxy.ts! Cho đi tiếp ──┐
          │                                                                │
          │                                                                ▼
          │                                                      3. Next.js Rewrite chuyển request
          │                                                         (đã có token mới) sang Backend:
          │                                                         GET /api/v1/posts
          │                                                                │
          │                          4. Next.js tự động dán                ▼
          │                             Set-Cookie (đã dặn ở bước 2) ◄── Trả kết quả JSON (/posts)
          │                             vào kết quả của Backend
          │                                    │
          ◄────────────────────────────────────┘
5. Dòng `await fetch()` nhận được kết quả!
   - Trình duyệt tự lưu Set-Cookie mới vào ổ cứng.
   - Code chạy tiếp xuống dưới `await fetch()`:
     + Nếu 200 OK -> Trả data cho Component hiển thị!
     + Nếu 401    -> Chạy `adapter.onUnauthorized()` (đá về /login?sessionExpired=true)
```

---

## 3. Bảng Tóm Tắt Toàn Bộ 8 Kịch Bản Thực Tế

| Mã | Ngữ cảnh | Trạng thái Cookie trên Browser | Có vào `proxy.ts` không? | Ai gọi `refreshSession`? | Kết quả cuối cùng |
| :- | :--- | :--- | :--- | :--- | :--- |
| **A1** | Mở trang (RSC) — Còn hạn | Còn `AT` + `RT` | Có (không refresh) | Không cần | Vào trang + `serverAdapter` gọi BE `200 OK` |
| **A2** | Mở trang (RSC) — Hết `AT` | Mất `AT`, còn `RT` | **Có** | `proxy.ts` | Lưu `AT` mới vào `request` & `response` + Vào trang `200 OK` |
| **A3** | Mở trang (RSC) — Hết cả `RT` | Mất `AT`, `RT` hết hạn | **Có** | `proxy.ts` (bị `401`) | `proxy.ts` xoá cookie + Redirect `/login?callbackUrl=...` |
| **A4** | Mở trang (RSC) — Admin khoá | Còn `AT` + `RT` | Có (không refresh) | Không | `serverAdapter` bị `401` $\rightarrow$ Redirect `/login?sessionExpired=true` để `proxy.ts` xoá cookie |
| **B1** | Client API — Còn hạn | Còn `AT` + `RT` | **Không** (Đi thẳng Rewrite) | Không cần | Backend trả `200 OK` thẳng về `browserAdapter` |
| **B2** | Client API — Hết `AT` | Mất `AT`, còn `RT` | **Có** (Nhờ matcher `/api/v1`) | `proxy.ts` | `proxy.ts` lấy `AT` mới $\rightarrow$ Rewrite sang BE `200 OK` + trả `Set-Cookie` mới |
| **B3** | Client API — Hết cả `RT` | Mất `AT`, `RT` hết hạn | **Có** | `proxy.ts` (bị `401`) | `proxy.ts` chặn tại cửa trả `401` + xoá cookie $\rightarrow$ `browserAdapter` đá về `/login` |
| **B4** | Client API — Admin khoá | Còn `AT` + `RT` | **Không** (Đi thẳng Rewrite) | Không | BE trả `401` $\rightarrow$ `browserAdapter` đá về `/login?sessionExpired=true` để `proxy.ts` xoá cookie |

---

## 4. Các Quyết Định Thiết Kế Quan Trọng Cần Nhớ (FAQ)

### 4.1. Tại sao nhận `{ accessToken, refreshToken }` từ JSON Body của Backend rồi gọi `setTokens()` trên Next.js, thay vì để Backend tự gắn `Set-Cookie`?
1. **Vì `proxy.ts` và Server Action chạy trên Node.js (Server-to-Server):** Khi `proxy.ts` gọi `/auth/refresh` lên Backend, người gọi là Node.js chứ không phải trình duyệt. Nếu Backend không trả token trong JSON Body mà chỉ trả header `Set-Cookie`, `proxy.ts` sẽ phải cắt chuỗi thủ công từ header `Set-Cookie` mới lấy được `accessToken` nhét vào `request.cookies` cho Server Component chạy phía sau. Trả về qua JSON Body giúp `refreshSession()` lấy thẳng `data.accessToken` và gọi `setTokens()` cho cả `request.cookies` lẫn `response.cookies` cực kỳ sạch sẽ.
2. **Dùng chung Backend cho cả Web và Mobile App:** Mobile App (React Native / iOS / Android) không dùng Cookie trình duyệt mà đọc thẳng `data.accessToken` từ JSON Body để lưu vào `SecureStore` / `Keychain`.

### 4.2. Tại sao viết chung hàm Cookie của Client và Server trong cùng 1 file `src/utils/cookies.ts` mà không bị lỗi `next/headers`?
- File `src/utils/cookies.ts` không có `"use client"`, nên nó là một module tiện ích trung lập.
- Trong hàm `getServerCookieStore()`, lệnh `const { cookies } = await import("next/headers")` được bọc bên trong điều kiện `if (typeof window === "undefined")`. Khi Next.js đóng gói code cho trình duyệt (Client Bundle), trình biên dịch thấy `typeof window === "undefined"` là `false` nên tự động loại bỏ (Dead-Code Elimination) nhánh `import("next/headers")`, giúp Client Component gọi `getClientCookie` / `setClientCookie` an toàn tuyệt đối.

### 4.3. Tại sao `setServerCookie` dùng cú pháp `store.set({ name, value, ...COOKIE_OPTIONS, ...options })`?
- Trong Next.js (`@edge-runtime/cookies`), `request.cookies.set` chỉ nhận `(key, value)` hoặc `({ name, value, ... })` (không nhận tham số thứ 3 là `options`), trong khi `response.cookies.set` và `(await cookies()).set` nhận cả 2 kiểu.
- Việc truyền một Object duy nhất `{ name, value, ...COOKIE_OPTIONS, ...options }` giúp hàm `setServerCookie` tương thích 100% với cả 3 loại `cookieStore` (`request.cookies`, `response.cookies`, và `await cookies()`) thông qua kiểu `TCookieStore = Pick<NextRequest["cookies"] | NextResponse["cookies"], "get" | "set" | "delete">`.
