import React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dehydrate, HydrationBoundary, useQuery } from "@tanstack/react-query";
import { getQueryClient, makeQueryClient, resetBrowserQueryClient } from "@/config/query";
import { HydrateQueryProvider, QueryProvider } from "@/providers";

function ProfileConsumer({ fetcher }: { fetcher: () => Promise<{ username: string }> }) {
  const { data } = useQuery({
    queryKey: ["profile", "me"],
    queryFn: fetcher,
  });

  return <div data-testid="username">{data?.username ?? "loading"}</div>;
}

describe("Providers / QueryProvider & HydrateQueryProvider", () => {
  afterEach(() => {
    resetBrowserQueryClient();
    vi.unstubAllGlobals();
  });

  it("should provide QueryClient and hydrate prefetched data without refetching on render", () => {
    vi.stubGlobal("window", {});
    const serverClient = makeQueryClient();
    serverClient.setQueryData(["profile", "me"], { username: "dophong" });
    const dehydratedState = dehydrate(serverClient);

    const clientFetcher = vi.fn().mockResolvedValue({ username: "refetched" });

    const html = renderToString(
      <QueryProvider>
        <HydrationBoundary state={dehydratedState}>
          <ProfileConsumer fetcher={clientFetcher} />
        </HydrationBoundary>
      </QueryProvider>,
    );

    expect(html).toContain("dophong");
    expect(clientFetcher).not.toHaveBeenCalled();
  });

  it("should dehydrate state directly from getQueryClient() via HydrateQueryProvider", () => {
    vi.stubGlobal("window", {});
    const client = getQueryClient();
    client.setQueryData(["profile", "me"], { username: "hydrated_via_provider" });

    const clientFetcher = vi.fn().mockResolvedValue({ username: "refetched" });

    const html = renderToString(
      <QueryProvider>
        <HydrateQueryProvider>
          <ProfileConsumer fetcher={clientFetcher} />
        </HydrateQueryProvider>
      </QueryProvider>,
    );

    expect(html).toContain("hydrated_via_provider");
    expect(clientFetcher).not.toHaveBeenCalled();
  });
});
