import { describe, expect, it } from "vitest";
import { API_ERROR_CODE } from "@/networking/constants";
import {
  AppApiError,
  isAppApiError,
  isRateLimitError,
  isStepUpRequiredError,
  isUnauthorizedError,
  normalizeError,
  normalizeSuccess,
  runServerAction,
  unwrapServerAction,
} from "@/networking/response";

describe("Networking / Response Normalizer (normalizeSuccess & normalizeError)", () => {
  describe("normalizeSuccess", () => {
    it("should normalize unwrapped BE payload into fixed IApiSuccess structure", () => {
      const result = normalizeSuccess<{ id: string; name: string }>(200, {
        id: "u-1",
        name: "Phong",
      });

      expect(result).toEqual({
        status: 200,
        message: "Success",
        data: { id: "u-1", name: "Phong" },
        meta: null,
      });
    });

    it("should normalize wrapped BE payload with partial meta and strip extra fields", () => {
      const result = normalizeSuccess<Array<{ id: number }>>(200, {
        statusCode: 200,
        serverTime: 123456,
        message: "Lấy danh sách thành công",
        data: [{ id: 1 }],
        meta: { page: 2, limit: 10 },
      });

      expect(result).toEqual({
        status: 200,
        message: "Lấy danh sách thành công",
        data: [{ id: 1 }],
        meta: {
          page: 2,
          limit: 10,
          total: 0,
          totalPages: 0,
          nextCursor: null,
        },
      });
    });

    it("should normalize 204 empty payload into fixed IApiSuccess structure with data: null", () => {
      const result = normalizeSuccess(204, null);

      expect(result).toEqual({
        status: 204,
        message: "Success",
        data: null,
        meta: null,
      });
    });
  });

  describe("normalizeError", () => {
    it("should normalize HTTP 422 response into invariant AppApiError format", () => {
      const error = normalizeError({
        status: 422,
        requestId: "req-123",
        payload: {
          code: API_ERROR_CODE.VALIDATION_ERROR,
          message: "Dữ liệu không hợp lệ",
          fieldErrors: { email: ["Email đã tồn tại"] },
          extraBackendGarbage: "ignored",
        },
      });

      expect(error).toBeInstanceOf(AppApiError);
      expect(isAppApiError(error)).toBe(true);
      expect(error.status).toBe(422);
      expect(error.code).toBe(API_ERROR_CODE.VALIDATION_ERROR);
      expect(error.message).toBe("Dữ liệu không hợp lệ");
      expect(error.fieldErrors).toEqual({ email: ["Email đã tồn tại"] });
      expect(error.requestId).toBe("req-123");
      expect(error.retryAfterMs).toBeNull();
      expect(error.isRetryable).toBe(false);
    });

    it("should fill default non-undefined values when BE returns empty error payload", () => {
      const error = normalizeError({
        status: 500,
        payload: null,
      });

      expect(error.status).toBe(500);
      expect(error.code).toBe(API_ERROR_CODE.SERVER_ERROR);
      expect(error.message).toBe("Something went wrong!");
      expect(error.fieldErrors).toEqual({});
      expect(error.requestId).toBe("");
      expect(error.retryAfterMs).toBeNull();
      expect(error.isRetryable).toBe(true);
    });

    it("should parse Retry-After header (seconds) on HTTP 429 and mark as rate limit error", () => {
      const error = normalizeError({
        status: 429,
        retryAfterHeader: "30",
        payload: { message: "Too many requests" },
      });

      expect(isRateLimitError(error)).toBe(true);
      expect(error.code).toBe(API_ERROR_CODE.RATE_LIMIT);
      expect(error.retryAfterMs).toBe(30_000);
      expect(error.isRetryable).toBe(false);
    });

    it("should detect STEP_UP_REQUIRED and UNAUTHORIZED errors", () => {
      const stepUp = normalizeError({
        status: 403,
        payload: { code: API_ERROR_CODE.STEP_UP_REQUIRED },
      });
      const unauth = normalizeError({ status: 401 });

      expect(isStepUpRequiredError(stepUp)).toBe(true);
      expect(isUnauthorizedError(unauth)).toBe(true);
    });
  });

  describe("runServerAction & unwrapServerAction", () => {
    it("should return IApiSuccess directly on success and normalize void return to null data", async () => {
      const successRes = await runServerAction(async () =>
        normalizeSuccess(200, { data: { id: "u_1" } }),
      );
      expect(successRes).toEqual({
        status: 200,
        message: "Success",
        data: { id: "u_1" },
        meta: null,
      });

      const voidRes = await runServerAction(async () => {
        // void return (e.g. logoutAction)
      });
      expect(voidRes).toEqual({
        status: 200,
        message: "Success",
        data: null,
        meta: null,
      });

      await expect(unwrapServerAction(Promise.resolve(successRes))).resolves.toEqual(successRes);
    });

    it("should serialize AppApiError into a plain object preserving message & fieldErrors and reconstruct AppApiError in unwrapServerAction", async () => {
      const serialized = await runServerAction<{ id: string }>(async () => {
        throw new AppApiError({
          status: 422,
          code: API_ERROR_CODE.VALIDATION_ERROR,
          message: "Sai định dạng email",
          fieldErrors: { email: ["Email không hợp lệ"] },
          requestId: "req_action_1",
        });
      });

      // Must be a plain object (NOT an Error class instance) so Next.js Flight Serializer accepts it
      expect(serialized instanceof Error).toBe(false);
      expect(Object.getPrototypeOf(serialized)).toBe(Object.prototype);
      expect(serialized).toMatchObject({
        status: 422,
        code: API_ERROR_CODE.VALIDATION_ERROR,
        message: "Sai định dạng email",
        fieldErrors: { email: ["Email không hợp lệ"] },
        requestId: "req_action_1",
      });

      await expect(unwrapServerAction(Promise.resolve(serialized))).rejects.toMatchObject({
        name: "AppApiError",
        status: 422,
        code: API_ERROR_CODE.VALIDATION_ERROR,
        message: "Sai định dạng email",
        fieldErrors: { email: ["Email không hợp lệ"] },
      });
    });
  });
});
