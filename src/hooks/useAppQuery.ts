"use client";

import type { QueryFunctionContext, QueryKey, UseQueryOptions } from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";

import { withAppProcessFunc } from "@/components/common/processing";
import { AppApiError, IApiSuccess } from "@/networking";

export type TAppQueryFn<TData, TQueryKey extends QueryKey = QueryKey> = (
  context: QueryFunctionContext<TQueryKey>,
) => Promise<IApiSuccess<TData>>;

export type TAppQuery<
  TData = unknown,
  TSelected = IApiSuccess<TData>,
  TQueryKey extends QueryKey = QueryKey,
> = UseQueryOptions<IApiSuccess<TData>, AppApiError, TSelected, TQueryKey> & {
  useAppProcessing?: boolean;
};

export const useAppQuery = <
  TData = unknown,
  TSelected = IApiSuccess<TData>,
  TQueryKey extends QueryKey = QueryKey,
>({
  queryFn,
  useAppProcessing = false,
  ...options
}: TAppQuery<TData, TSelected, TQueryKey>) => {
  const executeQuery = (context: QueryFunctionContext<TQueryKey>): Promise<IApiSuccess<TData>> => {
    const fn = queryFn as TAppQueryFn<TData, TQueryKey>;

    if (useAppProcessing) {
      return withAppProcessFunc(() => fn(context));
    }

    return fn(context);
  };

  return useQuery({
    ...options,
    queryFn: queryFn ? executeQuery : undefined,
  });
};
