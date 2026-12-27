import { appToast } from "@/components/common";
import { QUERY_CACHE_CONFIG } from "@/constants/query-client";
import { isUnauthorizedError } from "@/networking";
import {
  defaultShouldDehydrateQuery,
  MutationCache,
  QueryCache,
  QueryClient,
} from "@tanstack/react-query";
import { cache } from "react";

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError(error, query) {
        if (isUnauthorizedError(error) || query.meta?.skipGlobalError) {
          return;
        }

        const isBackgroundRefetchError = query.state.data !== undefined;
        const shouldForceToast = query.meta?.showErrorToast === true;

        if (isBackgroundRefetchError || shouldForceToast) {
          appToast.apiError(error);
        }
      },
    }),

    mutationCache: new MutationCache({
      onError(error, _variables, _context, mutation) {
        if (isUnauthorizedError(error) || mutation.meta?.skipGlobalError) {
          return;
        }

        appToast.apiError(error);
      },
    }),

    defaultOptions: {
      queries: {
        staleTime: QUERY_CACHE_CONFIG.STALE_TIME_MS,
        gcTime: QUERY_CACHE_CONFIG.GC_TIME_MS,
        retry: false,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
      dehydrate: {
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) || query.state.status === "pending",
      },
    },
  });
}

const getServerQueryClient = cache(makeQueryClient);

let browserQueryClient: QueryClient | undefined;

export function getQueryClient(): QueryClient {
  if (typeof window === "undefined") {
    return getServerQueryClient();
  }

  if (!browserQueryClient) {
    browserQueryClient = makeQueryClient();
  }

  return browserQueryClient;
}

export function resetBrowserQueryClient(): void {
  browserQueryClient?.clear();
  browserQueryClient = undefined;
}
