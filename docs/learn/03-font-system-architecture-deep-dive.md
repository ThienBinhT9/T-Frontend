# Kiến Trúc Font System (Next.js 16 + CSS Variables + Tailwind CSS v4) — Deep Dive

> **Tài liệu thuộc chuyên mục:** `docs/learn/`  
> **Mã chủ đề:** `03-font-system-architecture-deep-dive`  
> **Task:** Giải thích chi tiết cơ chế liên kết giữa Next.js Font, className mã hoá trên `<html>`, CSS Variables, `globals.css` và Tailwind CSS v4  
> **Sizing:** Kiến trúc & Q&A  
> **Workflow:** `epic-flow.md` (Post-implementation Architecture Explanation)  
> **Mục tiêu:** Cung cấp tài liệu tra cứu chuyên sâu giúp lập trình viên hiểu tận gốc rễ cơ chế hoạt động của font trong dự án, giải thích vì sao class trên thẻ `<html>` bị băm (hash) mà CSS vẫn dùng được, vai trò của Tailwind CSS v4 và cách mở rộng font local trong tương lai mà không làm ảnh hưởng UI.

---

## 1. Bản Đồ Tổng Thể Luồng Vận Hành (Architecture Data Flow)

Hệ thống Font của Trendify hoạt động như một **dây chuyền sản xuất 5 mắt xích khép kín**:

```
[Mắt xích 1: Build Time — Máy chủ Next.js]
  src/styles/fonts.ts 
  ├── Be_Vietnam_Pro (Sans)
  ├── Plus_Jakarta_Sans (Heading)
  └── JetBrains_Mono (Mono)
       ↓
  Next.js tải sẵn file font .woff2 về server build, tự cắt gọt chữ (Subsetting: latin, vietnamese)
  Next.js sinh ra các đối tượng font chứa:
  - font.variable: Tên class mã hoá chứa CSS Variable (vd: .be_vietnam_pro_...__variable)
  - font.className: Class gán trực tiếp thuộc tính font

[Mắt xích 2: Server Render HTML — Root Layout]
  src/app/[locale]/layout.tsx
  └── Inject `fontVariables` (${fontSans.variable} ${fontHeading.variable} ${fontMono.variable})
       vào thuộc tính `className` của thẻ <html className="...">
       ↓
  HTML gửi về trình duyệt có dạng:
  <html class="be_vietnam_pro_92bdfb1b-... plus_jakarta_sans_69e69965-... jetbrains_mono_7cc887e0-...">

[Mắt xích 3: Trình Duyệt Bóc Tách & Kế Thừa (CSS Inheritance)]
  Trình duyệt nạp các class mã hoá trên thẻ <html>:
  .be_vietnam_pro_92bdfb1b-... { --font-sans: "Be Vietnam Pro", system-ui, sans-serif; }
  .plus_jakarta_sans_69e69965-... { --font-heading: "Plus Jakarta Sans", var(--font-sans), sans-serif; }
  .jetbrains_mono_7cc887e0-... { --font-mono: "JetBrains Mono", monospace; }
       ↓
  *QUY TẮC CỐT LÕI:* Biến CSS (--font-*) đặt ở thẻ cha <html> thì 100% thẻ con cháu
  (body, div, h1, p, span,...) đều tự động kế thừa và đọc được thông qua `var(--font-*)`.

[Mắt xích 4: CSS Tokens & Tailwind CSS v4 Compiler]
  src/app/globals.css
  ├── body { font-family: var(--font-sans); }  --> Toàn trang tự động nhận font mặc định
  └── @theme inline {
        --font-sans: var(--font-sans), system-ui, sans-serif;
        --font-heading: var(--font-heading), var(--font-sans), sans-serif;
        --font-mono: var(--font-mono), monospace;
      }
       ↓
  Tailwind Compiler đọc khối @theme inline và sinh ra 3 class tiện ích:
  - .font-sans    { font-family: var(--font-sans), system-ui, ...; }
  - .font-heading { font-family: var(--font-heading), var(--font-sans), ...; }
  - .font-mono    { font-family: var(--font-mono), monospace; }

[Mắt xích 5: Lập Trình UI (Components)]
  Developer KHÔNG CẦN quan tâm font từ đâu tới, chỉ việc dùng:
  - Primitives: <Heading level={1}>, <Text variant="body">, <Price amount={500000} />
  - Tailwind Classes: className="font-heading font-bold", className="font-mono"
```

---

## 2. Giải Phẫu Thắc Mắc 1: Thẻ `<html>` Có Class Mã Hoá Loằng Ngoằng, Vậy `globals.css` Lấy Kiểu Gì?

### Hiện tượng bạn thấy trong DevTools:

```css
.jetbrains_mono_7cc887e0-module__Zy3IxG__variable {
    --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
}
.plus_jakarta_sans_69e69965-module__0gCxSG__variable {
    --font-heading: "Plus Jakarta Sans", var(--font-sans), system-ui, sans-serif;
}
.be_vietnam_pro_92bdfb1b-module__bpkhyG__variable {
    --font-sans: "Be Vietnam Pro", system-ui, -apple-system, sans-serif;
}
```

### Bản chất kỹ thuật đằng sau:
1. **Class mã hoá chỉ là cái vỏ bọc:** Next.js sinh ra tên class dài ngoằng dạng CSS Module (`.be_vietnam_pro_92bdfb1b-...`) chỉ để đảm bảo tên selector không bị trùng lặp với bất kỳ thư viện nào khác trên trang.
2. **Thứ được chuyển giao là Biến CSS (Custom Property):** Hãy nhìn vào bên trong dấu ngoặc nhọn `{ ... }`. Thứ được khởi tạo là:
   - `--font-sans`
   - `--font-heading`
   - `--font-mono`
3. **Cơ chế lan truyền (CSS Cascade & Inheritance):**
   - Khi gắn các class này vào thẻ `<html>`, thẻ `<html>` chính thức sở hữu 3 biến CSS trên.
   - Theo tiêu chuẩn W3C, biến CSS khai báo tại phần tử gốc (`<html>` hoặc `:root`) có phạm vi truy cập **toàn cục (global scope)**. Mọi thẻ con trong trang đều nhìn thấy 3 biến này.

👉 **KẾT LUẬN:** `globals.css` **KHÔNG HỀ BIẾT VÀ KHÔNG CẦN BIẾT** tên class mã hoá dài ngoằng kia là gì!  
Nó chỉ cần gọi `var(--font-sans)` hoặc `var(--font-heading)`. Trình duyệt sẽ tự động tra ngược cây DOM lên thẻ `<html>` để lấy giá trị font thực tế ra sử dụng!

---

## 3. Giải Phẫu Thắc Mắc 2: `styles/fonts.ts` (`next/font`) Hơn Gì So Với `@import` Trong CSS?

Nhiều lập trình viên quen với cách viết truyền thống:
```css
/* Cách cũ truyền thống trong CSS */
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700&display=swap');
```

Dưới đây là bảng so sánh vì sao kiến trúc chuẩn Enterprise của Next.js **cấm tuyệt đối** cách viết trên:

| Tiêu chí kỹ thuật | Viết `@import` trực tiếp trong CSS | Dùng `next/font` tại `styles/fonts.ts` |
| :--- | :--- | :--- |
| **Độ trễ mạng (Network Waterfall)** | **Rất chậm (3-4 chặng):** Tải HTML -> Tải CSS -> Trình duyệt phát hiện `@import` -> Gửi request sang Google Fonts -> Đợi Google trả về CSS -> Trình duyệt gửi request tiếp theo để tải file font `.woff2`. Gây ra hiện tượng chữ bị biến mất tạm thời (FOIT - Flash of Invisible Text). | **Cực nhanh (0ms ngoại vi):** Next.js tải font về máy chủ ngay lúc **Build Time**. Font được lưu cùng domain với web (`/_next/static/media/`), tự host (Self-hosted). Trình duyệt không tốn dù chỉ 1 mili-giây kết nối sang máy chủ Google. |
| **Tự động Preload** | Không có. Font chỉ được tải sau khi CSS đã nạp và parse xong. | Tự động chèn thẻ `<link rel="preload">` vào thẻ `<head>` của HTML. Font được tải ngay từ giây đầu tiên song song với HTML. |
| **Dung lượng file (Subsetting)** | **Nặng (300KB - 500KB):** Tải toàn bộ font chứa hàng chục nghìn ký tự (tiếng Hy Lạp, Cyrillic, Ả Rập, v.v.) mà trang web không bao giờ dùng tới. | **Siêu nhẹ (~30KB):** Thuộc tính `subsets: ["latin", "vietnamese"]` giúp Next.js tự động cắt xén (glyph subsetting), chỉ giữ lại bảng chữ cái tiếng Việt và tiếng Anh. |
| **Hiện tượng giật trang (CLS - Cumulative Layout Shift)** | **Bị giật nảy màn hình (FOUT):** Khi font Google chưa về kịp, trình duyệt hiển thị font mặc định (Arial). Khi font Google nạp xong, chữ Be Vietnam Pro bung ra to hơn Arial làm cả trang web giật nảy xuống -> Điểm Core Web Vitals của Google bị đỏ lòm! | **Zero CLS tuyệt đối:** Next.js tự động tính toán các thông số quang học (`size-adjust`, `ascent-override`, `descent-override`) cho font dự phòng. Font Arial dự phòng sẽ được "nở ra/co lại" vừa khít 100% với Be Vietnam Pro. Khi font chính nạp xong, nó đè lên mà giao diện không giật dù chỉ 1 pixel. |
| **Tuân thủ quyền riêng tư (GDPR)** | Vi phạm GDPR tại thị trường Châu Âu do gửi địa chỉ IP của người dùng tới máy chủ Google khi tải font. | Tuân thủ 100% GDPR vì toàn bộ font được phục vụ trực tiếp từ máy chủ nội bộ dự án. |

---

## 4. Giải Phẫu Thắc Mắc 3: Vai Trò Của Tailwind CSS v4 Là Gì?

### Nếu không có Tailwind:
Lập trình viên muốn áp dụng font heading cho thẻ `<h1>` sẽ phải tự viết CSS thủ công:
```tsx
// Không có Tailwind: Code thủ công, dễ gõ sai chính tả tên biến
<h1 style={{ fontFamily: "var(--font-heading)" }}>Tiêu đề trang</h1>
<p style={{ fontFamily: "var(--font-sans)" }}>Nội dung văn bản</p>
<span style={{ fontFamily: "var(--font-mono)" }}>Mã đơn: 99821</span>
```

### Khi có Tailwind CSS v4:
Trong [src/app/globals.css](file:///Users/dophong/Documents/Coding/trendify/src/app/globals.css):
```css
@theme inline {
  --font-sans: var(--font-sans), system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --font-heading: var(--font-heading), var(--font-sans), sans-serif;
  --font-mono: var(--font-mono), ui-monospace, SFMono-Regular, Menlo, monospace;
}
```

Trình biên dịch của Tailwind CSS v4 sẽ đọc khối `@theme inline` và **tự động phát sinh ra các Class Tiện Ích (Utility Classes)** tương ứng:
- Gõ class `font-sans` ➔ sinh CSS: `font-family: var(--font-sans), ...;`
- Gõ class `font-heading` ➔ sinh CSS: `font-family: var(--font-heading), ...;`
- Gõ class `font-mono` ➔ sinh CSS: `font-family: var(--font-mono), ...;`

Nhờ đó, lập trình viên có thể viết code JSX cực kỳ thanh thoát và chuẩn Design System:
```tsx
<h1 className="font-heading text-2xl font-bold">Tiêu đề trang</h1>
<p className="font-sans text-base text-muted">Nội dung bài viết</p>
<span className="font-mono text-sm">SKU: 99821</span>
```

---

## 5. Mở Rộng: Cách Thay Đổi Sang Font Nội Bộ (Local Font `.woff2`) Trong Tương Lai

Đây là **ưu điểm lớn nhất** của kiến trúc tách rời (Decoupled Font Adapter Pattern).

Nếu mai sau nhãn hàng Trendify mua một font độc quyền (ví dụ `SVN-Averta`, `Futura`, `Mont`, v.v.) không có trên Google Fonts, bạn **chỉ cần làm đúng 2 bước** và **HOÀN TOÀN KHÔNG PHẢI SỬA BẤT KỲ FILE UI NÀO**:

### Bước 1: Copy file font `.woff2` vào thư mục chuẩn bị sẵn
Thư mục dự án đã có sẵn tại [src/assets/fonts/](file:///Users/dophong/Documents/Coding/trendify/src/assets/fonts/):
```
src/assets/fonts/
├── svn-averta-regular.woff2
└── svn-averta-bold.woff2
```

### Bước 2: Đổi cấu hình trong [src/styles/fonts.ts](file:///Users/dophong/Documents/Coding/trendify/src/styles/fonts.ts)
Thay vì dùng `next/font/google`, đổi sang dùng `next/font/local`:

```typescript
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local"; // 👈 1. Import localFont

export const fontSans = Be_Vietnam_Pro({ ... });

/**
 * Thay thế Font Heading bằng Font Local
 */
export const fontHeading = localFont({
  src: [
    {
      path: "../assets/fonts/svn-averta-regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../assets/fonts/svn-averta-bold.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-heading", // 👈 2. GIỮ NGUYÊN TÊN BIẾN NÀY ĐỂ KHÔNG PHÁ VỠ GIAO DIỆN
  display: "swap",
  preload: true,
  fallback: ["var(--font-sans)", "system-ui", "sans-serif"],
});

export const fontMono = JetBrains_Mono({ ... });

export const fontVariables = `${fontSans.variable} ${fontHeading.variable} ${fontMono.variable}`;
```

### Tại sao toàn bộ UI không bị ảnh hưởng?
Bởi vì:
1. `src/app/[locale]/layout.tsx` vẫn nhận `fontVariables` để đưa lên thẻ `<html>`.
2. `src/app/globals.css` vẫn đọc `--font-heading: var(--font-heading)`.
3. Tailwind class `font-heading` vẫn trỏ tới biến đó.
4. Mọi thẻ `<Heading>` hay thẻ tiêu đề trên toàn bộ dự án sẽ **tự động đổi sang font chữ mới trong vòng 1 giây**, không cần tìm kiếm và thay thế (Find & Replace) trong hàng trăm file `.tsx`.

---

## 6. Bảng Tra Cứu Quy Chuẩn Dành Cho Developer Trong Dự Án

| Trường hợp sử dụng | Cách làm đúng chuẩn Trendify | Hành vi bị nghiêm cấm |
| :--- | :--- | :--- |
| **Tiêu đề Section / Hero / Modal Title** | Dùng component `<Heading level={1}>` hoặc class `font-heading` | Cấm gõ `font-family: 'Plus Jakarta Sans'` thô vào CSS |
| **Văn bản mô tả, đoạn văn, nút bấm** | Dùng component `<Text variant="body">` hoặc class `font-sans` | Cấm viết `@import` font từ Google Fonts trong file CSS |
| **Giá tiền, mã giảm giá, SKU, bảng số liệu** | Dùng component `<Price amount={...} />` hoặc class `font-mono tabular-nums` | Cấm dùng font Sans để render giá tiền khi cần căn lề dọc |
| **Cần thêm hoặc đổi font chữ mới** | Mở file `src/styles/fonts.ts` để cấu hình tập trung | Cấm `import { ... } from "next/font/google"` rải rác trong các component con (ESLint sẽ chặn) |
