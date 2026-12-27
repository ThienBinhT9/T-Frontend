# Ticket 01: Prototype Chọn Adapter Server / Browser An Toàn Với Bundle Browser

- **Blocked by**: None
- **Parallel with**: Ticket 02
- **Blocks**: Ticket 04
- **Effort**: Small

## 1. Mục tiêu
Kiểm chứng trên Next.js 16 cách để `httpClient` (dùng chung ở RSC và Client Component) chọn adapter `server` / `browser` mà **không** kéo `next/headers` hay `credentials.ts` vào bundle của browser.

## 2. Việc cần làm
1. Đọc tài liệu Next 16 trong `node_modules/next/dist/docs/` về `server-only`, `client-only`, và bundling Server / Client.
2. Dựng code throwaway (branch tạm hoặc `.scratch/auth-session-architecture/prototype/`), thử lần lượt:
   - **Cách 1**: `http.ts` chọn adapter bằng `typeof window` + `import()` động `./adapters/server`.
   - **Cách 2**: điều kiện export / alias khác nhau cho server và client (nếu Next 16 hỗ trợ).
   - **Dự phòng**: inject client vào service (`createXxxApi(http)`).
3. Với mỗi cách: dùng `httpClient` trong 1 Server Component và 1 Client Component, chạy `next build`, kiểm tra không có lỗi và bundle của browser không chứa `next/headers`.
4. Ghi kết quả và cách được chọn vào `02-decision-http-client-model.md` (mục "Kết quả prototype").

## 3. Tiêu chí nghiệm thu
- [ ] Có kết luận rõ cách được chọn, kèm bằng chứng `next build` thành công.
- [ ] Code throwaway đã được xóa khỏi `src/`.
