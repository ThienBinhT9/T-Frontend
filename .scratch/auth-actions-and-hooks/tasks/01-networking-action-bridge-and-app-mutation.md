# Ticket 01: Cầu Nối Server Action (`runServerAction` / `unwrapServerAction`) & Tương Thích `mutationOptions()`

- **Blocked by:** None
- **Parallel with:** Ticket 02
- **Blocks:** Ticket 03
- **Spec:** [`../spec.md`](../spec.md)
- **User Stories:** US-01, US-04

---

## Vertical Slice Scope

1. **Server Action Serialization Bridge (`src/networking/response.ts` & `src/networking/index.ts`):**
   - Bổ sung `runServerAction<TData>(fn)` trả về `Promise<IApiSuccess<TData> | IApiError>` (khi lỗi trả plain object `{ ...appError, message: appError.message }`).
   - Bổ sung `unwrapServerAction<TData>(actionPromise)` kiểm tra `"code" in result` để khôi phục `throw new AppApiError(result)` ở phía Client.
   - Export cả 2 hàm qua `src/networking/index.ts`.
2. **Hỗ trợ `mutationOptions()` trong `src/hooks/useAppMutation.ts`:**
   - Đồng bộ `TAppMutation` kế thừa `UseMutationOptions<IApiSuccess<TData>, AppApiError, TVariables, TContext> & { useAppProcessing?: boolean }` (giữ nguyên cấu trúc `TAppMutationFn` & `executeMutation` hiện tại của dự án).
3. **Acceptance Tests:**
   - Cập nhật `tests/networking/response.test.ts`: kiểm tra `runServerAction` bảo toàn `status`, `code`, `message`, `fieldErrors` thành plain object (không phải instance `Error`) và `unwrapServerAction` khôi phục đúng `AppApiError`.
   - Cập nhật `tests/hooks/use-app-query.test.tsx`: kiểm tra `useAppMutation` kết hợp trực tiếp với `mutationOptions()` của `@tanstack/react-query`.

---

## Definition of Done
- [x] `npx vitest run tests/networking/response.test.ts tests/hooks/use-app-query.test.tsx` — 100% PASS
- [x] `npx tsc --noEmit` — 0 errors
- [x] `npm run lint` — 0 errors
