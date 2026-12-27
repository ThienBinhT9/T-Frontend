# Ticket 04: Auth Client Hooks (`useAuthDialog` State Matrix) & End-to-End Integration

- **Blocked by:** Ticket 02, Ticket 03
- **Blocks:** None
- **Spec:** [`../spec.md`](../spec.md)
- **User Stories:** US-01, US-02, US-03, US-04, US-05

---

## Vertical Slice Scope

1. **Client Hooks (`src/modules/auth/hooks/useAuthSession.ts` & `index.ts`):**
   - `"use client"` (không re-export tại `src/modules/auth/index.ts`):
   - `useCurrentUser()`: dùng `useQuery(authQueries.me())`, trả kèm `user`, `userType = getUserType(user)` và `isAuthenticated = userType === "standard"`.
   - `useRequireAuth()`: kiểm tra đồng bộ `getUserType(user) === "standard"`:
     - Nếu đã là `"standard"` $\rightarrow$ chạy ngay callback truyền vào (VD: `() => router.push("/following")` hoặc `() => likeMutation.mutate()`) và trả `true`.
     - Nếu là `"anonymous"` $\rightarrow$ lưu tạm callback đang chờ (nếu có) để sau khi đăng nhập thành công trên Modal tự động thực thi tiếp (VD: tự nhảy sang mục Sidebar `/following` vừa bấm!), đồng thời gọi `openAuthDialog()` trong 0ms (0 gọi mạng) và trả `false`.
     - *(Quy ước cho UI Sidebar sau này: Nhóm tính năng chính như Following/Tin nhắn/Tạo bài vẫn hiện & bọc `useRequireAuth`; Nhóm quản trị nội bộ như Settings/Insights/Logout ẩn khi `!isAuthenticated`).*
   - **`useAuthDialog()`** *(gom trọn toàn bộ xử lý Modal tại 1 chỗ duy nhất)*:
     - Đọc `isOpen = useSystemStore((s) => s.isAuthDialogOpen)` và `currentUser` từ `SESSION_USER_QUERY_KEY`.
     - Tính `isSessionExpired = getUserType(currentUser) === "standard"`.
     - `handleLoginSuccess(nextUser: IUser)`:
       - Nếu `getUserType(prevUser) === "standard" && prevUser.id !== nextUser.id` $\rightarrow$ xóa sạch cache + Zustand của `prevUser`, đặt `me = nextUser`, `router.refresh()`.
       - Ngược lại (cùng `standard` user hoặc từ `anonymous` đăng nhập lên) $\rightarrow$ đóng Dialog, đặt `me = nextUser`, `invalidateQueries` (trừ `me`), `router.refresh()`.
     - `handleDismiss()` (có khóa chống double-click `isDismissing`):
       - Nếu `getUserType(prevUser) === "standard"` $\rightarrow$ xóa sạch cache + Zustand, đặt `me = null`, gọi `clearSessionCookiesAction()` (bọc `try/catch` mềm khi offline), `router.refresh()`.
       - Ngược lại (`anonymous`) $\rightarrow$ **chỉ `closeAuthDialog()`** (không xóa gì cả).
2. **End-to-End Integration Tests (`tests/integration/identity-and-session-lifecycle.test.tsx`):**
   - Kiểm thử xuyên tất cả các tầng (không mock nội bộ) cho trọn vẹn 5 User Stories US-01 $\rightarrow$ US-05 + kiểm tra toàn bộ `tsc --noEmit`, `eslint`, `vitest run`.

---

## Definition of Done
- [x] `npx vitest run tests/integration/identity-and-session-lifecycle.test.tsx` — 100% PASS
- [x] `npx vitest run` — toàn bộ test suite PASS (0 regressions)
- [x] `npx tsc --noEmit` — 0 errors
- [x] `npm run lint` — 0 errors
