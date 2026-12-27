import React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mutationOptions } from "@tanstack/react-query";
import * as processingModule from "@/components/common/processing";
import { getQueryClient, resetBrowserQueryClient } from "@/config/query";
import { useAppQuery } from "@/hooks/useAppQuery";
import { useAppMutation } from "@/hooks/useAppMutation";
import { normalizeSuccess } from "@/networking";
import { QueryProvider } from "@/providers";

describe("Hooks / useAppQuery & useAppMutation", () => {
  afterEach(() => {
    resetBrowserQueryClient();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("should support data transformation via select in useAppQuery", () => {
    vi.stubGlobal("window", {});
    const queryClient = getQueryClient();
    queryClient.setQueryData(
      ["users", "profile"],
      normalizeSuccess<{ username: string }>(200, { data: { username: "trendify_dev" } }),
    );

    let selectedUsername: string | undefined;

    function TestQueryComponent() {
      const { data } = useAppQuery<{ username: string }, string>({
        queryKey: ["users", "profile"],
        queryFn: async () =>
          normalizeSuccess<{ username: string }>(200, { data: { username: "trendify_dev" } }),
        select: (response) => response.data.username,
      });

      selectedUsername = data;
      return <div>{data}</div>;
    }

    const html = renderToString(
      <QueryProvider>
        <TestQueryComponent />
      </QueryProvider>,
    );

    expect(selectedUsername).toBe("trendify_dev");
    expect(html).toContain("trendify_dev");
  });

  it("should invoke withAppProcessFunc when useAppProcessing is true in useAppMutation", async () => {
    vi.stubGlobal("window", {});
    const spy = vi.spyOn(processingModule, "withAppProcessFunc");
    let mutateAsyncFn: ((variables: { title: string }) => Promise<unknown>) | undefined;

    function TestMutationComponent() {
      const { mutateAsync } = useAppMutation<{ id: string }, { title: string }>({
        useAppProcessing: true,
        mutationFn: async (variables) =>
          normalizeSuccess<{ id: string }>(201, { data: { id: `post_${variables.title}` } }),
      });

      mutateAsyncFn = mutateAsync;
      return <div>Mutation Ready</div>;
    }

    renderToString(
      <QueryProvider>
        <TestMutationComponent />
      </QueryProvider>,
    );

    expect(mutateAsyncFn).toBeDefined();
    await mutateAsyncFn!({ title: "hello" });

    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("should seamlessly accept TanStack mutationOptions() inside useAppMutation", async () => {
    vi.stubGlobal("window", {});
    const createPostOptions = () =>
      mutationOptions({
        mutationKey: ["posts", "create"] as const,
        mutationFn: async (variables: { title: string }) =>
          normalizeSuccess<{ id: string }>(201, { data: { id: `opt_${variables.title}` } }),
      });

    let mutateAsyncFn: ((variables: { title: string }) => Promise<{ data: { id: string } }>) | undefined;

    function TestMutationOptionsComponent() {
      const { mutateAsync } = useAppMutation({
        ...createPostOptions(),
        useAppProcessing: true,
      });

      mutateAsyncFn = mutateAsync;
      return <div>Mutation Options Ready</div>;
    }

    renderToString(
      <QueryProvider>
        <TestMutationOptionsComponent />
      </QueryProvider>,
    );

    const res = await mutateAsyncFn!({ title: "clean" });
    expect(res.data.id).toBe("opt_clean");
  });
});
