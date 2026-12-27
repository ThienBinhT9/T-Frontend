import React from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { API_ERROR_CODE, AppApiError, DEFAULT_ERROR_MESSAGES } from "@/networking";

const { customMock, dismissMock, sonnerToasterSpy, mockIsMobile } = vi.hoisted(() => ({
  customMock: vi.fn((renderFn: (id: string | number) => React.ReactElement, options?: unknown) => {
    void renderFn("mock-toast-id");
    void options;
    return "mock-toast-id";
  }),
  dismissMock: vi.fn(),
  sonnerToasterSpy: vi.fn(),
  mockIsMobile: { value: false },
}));

vi.mock("sonner", () => ({
  toast: {
    custom: customMock,
    dismiss: dismissMock,
  },
  Toaster: (props: Record<string, unknown>) => {
    sonnerToasterSpy(props);
    return <div data-testid="sonner-toaster" data-theme={String(props.theme)} />;
  },
}));

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    const dictionary: Record<string, string> = {
      networkError: "Không thể kết nối máy chủ. Vui lòng kiểm tra lại đường truyền mạng.",
      timeoutError: "Yêu cầu phản hồi quá thời gian chờ. Vui lòng thử lại.",
      rateLimitError: "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.",
      defaultError: "Đã có lỗi xảy ra. Vui lòng thử lại sau.",
    };
    return dictionary[key] ?? key;
  },
}));

vi.mock("@/hooks/useTheme", () => ({
  useTheme: () => ({ resolvedTheme: "dark" }),
}));

vi.mock("@/hooks/useBreakpoints", () => ({
  useBreakpoint: (selector?: (state: { isMobile: boolean }) => unknown) => {
    const state = { isMobile: mockIsMobile.value };
    return selector ? selector(state) : state;
  },
}));

import { appToast, TOAST_DURATION, ToastCard, Toaster } from "@/components/common";

describe("Components / Common / Toast", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsMobile.value = false;
  });

  describe("appToast helper", () => {
    it("should trigger success, warning, info, error, and loading toasts with expected durations", () => {
      appToast.success("Đã lưu bài viết");
      expect(customMock).toHaveBeenLastCalledWith(expect.any(Function), {
        id: undefined,
        duration: TOAST_DURATION.DEFAULT,
      });

      appToast.warning("Cảnh báo phiên đăng nhập");
      expect(customMock).toHaveBeenLastCalledWith(expect.any(Function), {
        id: undefined,
        duration: TOAST_DURATION.DEFAULT,
      });

      appToast.info("Có bản cập nhật mới", { id: "update-toast", duration: 6000 });
      expect(customMock).toHaveBeenLastCalledWith(expect.any(Function), {
        id: "update-toast",
        duration: 6000,
      });

      appToast.error("Không thể xóa sản phẩm");
      expect(customMock).toHaveBeenLastCalledWith(expect.any(Function), {
        id: undefined,
        duration: TOAST_DURATION.ERROR,
      });

      appToast.loading("Đang tải ảnh lên...");
      expect(customMock).toHaveBeenLastCalledWith(expect.any(Function), {
        id: undefined,
        duration: Infinity,
      });
    });

    it("should delegate appToast.dismiss to sonner toast.dismiss", () => {
      appToast.dismiss("toast-1");
      expect(dismissMock).toHaveBeenCalledWith("toast-1");
    });

    it("should format AppApiError with custom server message and deterministic deduplication id", () => {
      const apiErr = new AppApiError({
        message: "Sản phẩm đã hết hàng trong kho",
        status: 400,
        code: API_ERROR_CODE.VALIDATION_ERROR,
      });

      appToast.apiError(apiErr);

      expect(customMock).toHaveBeenCalledWith(expect.any(Function), {
        id: `api-error:${API_ERROR_CODE.VALIDATION_ERROR}:Sản phẩm đã hết hàng trong kho`,
        duration: TOAST_DURATION.ERROR,
      });

      const renderFn = customMock.mock.calls[0]?.[0];
      const element = renderFn?.("id-1");
      const html = renderToString(element);
      expect(html).toContain("Sản phẩm đã hết hàng trong kho");
    });

    it("should fall back to localized messages when AppApiError uses DEFAULT_ERROR_MESSAGES", () => {
      const rateLimitErr = new AppApiError({
        message: DEFAULT_ERROR_MESSAGES,
        status: 429,
        code: API_ERROR_CODE.RATE_LIMIT,
      });

      appToast.apiError(rateLimitErr);

      const renderFn = customMock.mock.calls[0]?.[0];
      const html = renderToString(renderFn("id-rate-limit"));
      expect(html).toContain("Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.");
    });

    it("should handle generic unknown errors gracefully in appToast.apiError", () => {
      appToast.apiError(new Error("Lỗi bất ngờ từ client"));
      const renderFn1 = customMock.mock.calls[0]?.[0];
      expect(renderToString(renderFn1("id-generic-1"))).toContain("Lỗi bất ngờ từ client");

      appToast.apiError("plain-string-error");
      const renderFn2 = customMock.mock.calls[1]?.[0];
      expect(renderToString(renderFn2("id-generic-2"))).toContain(
        "Đã có lỗi xảy ra. Vui lòng thử lại sau.",
      );
    });
  });

  describe("<ToastCard /> unified 4-pattern rendering", () => {
    it("renders Pattern 1 (Compact Status) & Pattern 2 (Status + Action)", () => {
      const onAction = vi.fn();
      const html = renderToString(
        <ToastCard
          type="success"
          message="Đã xóa sản phẩm khỏi giỏ hàng"
          action={{ label: "Hoàn tác", onClick: onAction }}
        />,
      );

      expect(html).toContain("Đã xóa sản phẩm khỏi giỏ hàng");
      expect(html).toContain("Hoàn tác");
    });

    it("renders Pattern 3 (Marketplace Rich Media) with rounded product image, title, description, and action", () => {
      const html = renderToString(
        <ToastCard
          type="success"
          title="Áo khoác Denim Vintage"
          message="đã thêm vào giỏ hàng"
          description="Size L · Xanh cổ điển · 450.000₫"
          media={{
            src: "https://example.com/denim.jpg",
            shape: "rounded",
            badge: "order",
          }}
          action={{ label: "Xem giỏ", onClick: () => {} }}
        />,
      );

      expect(html).toContain("Áo khoác Denim Vintage");
      expect(html).toContain("đã thêm vào giỏ hàng");
      expect(html).toContain("Size L · Xanh cổ điển · 450.000₫");
      expect(html).toContain("Xem giỏ");
      expect(html).toContain("rounded-lg");
    });

    it("renders Pattern 4 (Social Activity) with circular avatar fallback, micro-badge, and right thumbnail", () => {
      const html = renderToString(
        <ToastCard
          type="info"
          title="minh.anh"
          message="đã thích bài viết của bạn"
          media={{
            fallbackText: "minh.anh",
            shape: "circle",
            badge: "like",
          }}
          thumbnailUrl="https://example.com/post-thumb.jpg"
        />,
      );

      expect(html).toContain("minh.anh");
      expect(html).toContain("đã thích bài viết của bạn");
      expect(html).toContain("rounded-full");
    });

    it("resolves networkError and timeoutError codes via next-intl translations", () => {
      const networkHtml = renderToString(
        <ToastCard type="error" errorCode={API_ERROR_CODE.NETWORK_ERROR} />,
      );
      expect(networkHtml).toContain(
        "Không thể kết nối máy chủ. Vui lòng kiểm tra lại đường truyền mạng.",
      );

      const timeoutHtml = renderToString(
        <ToastCard type="error" errorCode={API_ERROR_CODE.TIMEOUT_ERROR} />,
      );
      expect(timeoutHtml).toContain("Yêu cầu phản hồi quá thời gian chờ. Vui lòng thử lại.");
    });
  });

  describe("<Toaster /> host component", () => {
    it("renders SonnerToaster at bottom-right on Desktop/Tablet and top-center on Mobile", () => {
      mockIsMobile.value = false;
      const desktopHtml = renderToString(<Toaster />);
      expect(desktopHtml).toContain('data-theme="dark"');
      expect(sonnerToasterSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          theme: "dark",
          position: "bottom-right",
          visibleToasts: 3,
        }),
      );

      mockIsMobile.value = true;
      renderToString(<Toaster />);
      expect(sonnerToasterSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          theme: "dark",
          position: "top-center",
          visibleToasts: 3,
        }),
      );
    });
  });
});
