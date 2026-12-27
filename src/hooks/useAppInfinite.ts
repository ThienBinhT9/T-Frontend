"use client";

import type {
  InfiniteData,
  QueryFunctionContext,
  QueryKey,
  UseInfiniteQueryOptions,
} from "@tanstack/react-query";
import { useInfiniteQuery } from "@tanstack/react-query";

import { withAppProcessFunc } from "@/components/common/processing";
import { AppApiError, IApiSuccess } from "@/networking";

export type TAppInfiniteQueryFn<
  TData,
  TQueryKey extends QueryKey = QueryKey,
  TPageParam = unknown,
> = (context: QueryFunctionContext<TQueryKey, TPageParam>) => Promise<IApiSuccess<TData>>;

export type TAppInfiniteQuery<
  TData = unknown,
  TQueryKey extends QueryKey = QueryKey,
  TPageParam = unknown,
> = {
  queryFn: TAppInfiniteQueryFn<TData, TQueryKey, TPageParam>;
  useAppProcessing?: boolean;
} & Omit<
  UseInfiniteQueryOptions<
    IApiSuccess<TData>,
    AppApiError,
    InfiniteData<IApiSuccess<TData>, TPageParam>,
    TQueryKey,
    TPageParam
  >,
  "queryFn"
>;

export const useAppInfiniteQuery = <
  TData = unknown,
  TQueryKey extends QueryKey = QueryKey,
  TPageParam = unknown,
>({
  queryFn,
  useAppProcessing = false,
  ...options
}: TAppInfiniteQuery<TData, TQueryKey, TPageParam>) => {
  const executeQuery = (
    context: QueryFunctionContext<TQueryKey, TPageParam>,
  ): Promise<IApiSuccess<TData>> => {
    if (useAppProcessing) {
      return withAppProcessFunc(() => queryFn(context));
    }

    return queryFn(context);
  };

  return useInfiniteQuery({
    ...options,
    queryFn: executeQuery,
  });
};
