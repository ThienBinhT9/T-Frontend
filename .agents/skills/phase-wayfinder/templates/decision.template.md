# Decision `NN`: `<Tiêu Đề Quyết Định Kiến Trúc>`

- **Ngày chốt:** `YYYY-MM-DD`
- **Trạng thái:** `Locked`
- **Thuộc bản đồ:** `` `./00-map.md` ``
- **Nâng cấp thành ADR toàn cục:** `Có (docs/adr/00XX-...) | Không (cục bộ trong Epic)`

---

## 1. Context & Problem (Bối Cảnh & Nút Thắt)

`<Mô tả vấn đề kiến trúc/nghiệp vụ dựa trên dữ kiện thật từ recon.md và quy mô ~500,000 MAU của Trendify>`

---

## 2. Options Considered (Các Phương Án Đã Đặt Lên Bàn Cân)

### Option A: `<Tên phương án A>`
- **Cơ chế:** `<Mô tả cách hoạt động>`
- **Ưu điểm:** `<Điểm mạnh>`
- **Nhược điểm / Rủi ro:** `<Điểm yếu / chi phí bảo trì>`

### Option B: `<Tên phương án B>`
- **Cơ chế:** `<Mô tả cách hoạt động>`
- **Ưu điểm:** `<Điểm mạnh>`
- **Nhược điểm / Rủi ro:** `<Điểm yếu / chi phí bảo trì>`

---

## 3. Recommendation & Chosen Decision (Phương Án Đã Chốt)

- **Lựa chọn của dự án:** **`<Option X>`**
- **Lý do cốt lõi (Rationale):** `<Giải thích dựa trên RSC/Client boundary Next.js 16, Zustand 4-gate, bảo mật phiên guest_id/JWT và DX>`

---

## 4. Consequences & Guardrails (Hệ Quả & Ràng Buộc Thực Thi)

- **Tác động tích cực:** `<Những gì trở nên đơn giản, nhanh hoặc an toàn hơn>`
- **Đánh đổi chấp nhận (`Trade-offs`):** `<Giới hạn đã biết và cách kiểm soát>`
- **Ràng buộc bắt buộc cho `phase-spec` & `phase-implement`:**
  - `<Quy tắc cụ thể mà code phải tuân theo>`
