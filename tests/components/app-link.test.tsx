import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";

import { NextIntlClientProvider } from "next-intl";

vi.mock("next/navigation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/navigation")>();
  return {
    ...actual,
    useRouter: () => ({
      prefetch: vi.fn(),
      push: vi.fn(),
      replace: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
      refresh: vi.fn(),
    }),
  };
});

import { AppLink, ExternalLink } from "@/components/common";
import { TAppHref } from "@/types/routes";

describe("Navigation Governance: AppLink & ExternalLink", () => {
  it("nên render AppLink với đúng href và text content", () => {
    const html = renderToString(
      <NextIntlClientProvider locale="vi" messages={{}}>
        <AppLink href={"/login" as TAppHref} className="custom-link">
          Đăng nhập
        </AppLink>
      </NextIntlClientProvider>,
    );

    expect(html).toContain('href="/vi/login"');
    expect(html).toContain("custom-link");
    expect(html).toContain("Đăng nhập");
  });

  it("nên render ExternalLink với target=_blank và rel=noopener noreferrer tự động", () => {
    const html = renderToString(
      <ExternalLink href="https://google.com">Google</ExternalLink>,
    );

    expect(html).toContain('href="https://google.com"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Google");
  });

  it("nên cho phép tuỳ biến rel trong ExternalLink nếu cần", () => {
    const html = renderToString(
      <ExternalLink href="https://example.com" rel="nofollow">
        Example
      </ExternalLink>,
    );

    expect(html).toContain('rel="nofollow"');
  });
});
