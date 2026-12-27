# Wayfinder Architecture Map — `<effort-slug>`

- **Trạng thái:** `Gate 1 Pending Approval | Gate 1 Approved`
- **Báo cáo trinh sát gốc:** `` `../recon.md` ``
- **ADRs phát sinh / cập nhật:** `` `docs/adr/00XX-<slug>.md` `` (hoặc `Không có`)

---

## 1. Tầm Nhìn & Ranh Giới Hệ Thống (North Star & Non-Goals)

- **Mục tiêu cốt lõi:** `<Mô tả ngắn gọn giá trị mang lại cho người dùng Trendify (~500k MAU)>`
- **In-Scope (Trong phạm vi `Trendify Client App`):**
  - `<Hạng mục 1>`
- **Out-of-Scope / Non-Goals (Loại trừ dứt khoát, bao gồm Seller Center):**
  - `<Hạng mục ngoài phạm vi>`

---

## 2. Sơ Đồ Kiến Trúc & Luồng Trạng Thái (Mermaid Diagrams)

```mermaid
sequenceDiagram
    participant U as Browser (Leaf Client)
    participant RSC as Next.js 16 RSC / Server Action
    participant NET as httpClient (Adapter)
    participant API as Backend Service

    U->>RSC: Điều hướng / Gửi Action (Zod v4 validated)
    RSC->>NET: httpClient (Bearer JWT hoặc x-guest-id)
    NET->>API: HTTP Request
    API-->>NET: Typed Response
    NET-->>RSC: Chuẩn hóa dữ liệu / AppApiError
    RSC-->>U: Stream HTML / unwrapServerAction
```

---

## 3. Sổ Đăng Ký Quyết Định Đã Khóa (`Locked Decisions`)

| Mã | Chủ đề kiến trúc | Phương án đã chốt | Hồ sơ chi tiết |
|---|---|---|---|
| `D-01` | `<Ranh giới Module & Contracts>` | `<Tóm tắt 1 dòng>` | `` `./01-decision-<slug>.md` `` |
| `D-02` | `<Identity, Route Tier & State>` | `<Tóm tắt 1 dòng>` | `` `./02-decision-<slug>.md` `` |

---

## 4. Kết Quả Nhánh Thử Nghiệm `/spike` (Nếu Có)

- **Giả thuyết kiểm chứng:** `<Mô tả hoặc ghi "Không cần spike">`
- **Kết luận thực nghiệm & Số liệu:** `<Kết quả đo đạc; xác nhận đã dọn sạch branch/code nháp>`

---

## 5. Lộ Trình Các Mũi Giáp Công (`Strategic Tracks`)

1. **Track 1 — Shared Contracts & Core Transport:** `<Schema Zod v4, Route Descriptor, API/Actions>`
2. **Track 2 — Domain Modules & UI Islands:** `<RSC Pages, Leaf Client Components, i18n vi/en>`
3. **Track 3 — Hardening & Integration:** `<Edge-cases 401/429, Hydration safety, E2E/Contract tests>`

---

## 6. Quản Trị Sương Mù Chiến Tranh (`Fog of War`)

| Ẩn số chủ động hoãn lại | Lý do chưa chốt ngay | Thời điểm mở khóa (`Unblock Trigger`) |
|---|---|---|
| `<Chi tiết hạ nguồn 1>` | `<Phụ thuộc kết quả vận hành Track 1>` | `<Trước khi lập JIT Micro-Plan cho Wave tương ứng>` |
