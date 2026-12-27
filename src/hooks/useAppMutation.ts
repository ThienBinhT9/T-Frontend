"use client";

import type { UseMutationOptions } from "@tanstack/react-query";
import { useMutation } from "@tanstack/react-query";

import { withAppProcessFunc } from "@/components/common/processing";
import { AppApiError, IApiSuccess } from "@/networking";

export type TAppMutationFn<TData, TVariables = void> = (
  variables: TVariables,
) => Promise<IApiSuccess<TData>>;

export type TAppMutation<TData = unknown, TVariables = void, TContext = unknown> =
  UseMutationOptions<IApiSuccess<TData>, AppApiError, TVariables, TContext> & {
    useAppProcessing?: boolean;
  };

export const useAppMutation = <TData = unknown, TVariables = void, TContext = unknown>({
  mutationFn,
  useAppProcessing = false,
  ...options
}: TAppMutation<TData, TVariables, TContext>) => {
  const executeMutation = (variables: TVariables): Promise<IApiSuccess<TData>> => {
    const fn = mutationFn as TAppMutationFn<TData, TVariables>;

    if (useAppProcessing) {
      return withAppProcessFunc(() => fn(variables));
    }

    return fn(variables);
  };

  return useMutation({
    ...options,
    mutationFn: mutationFn ? executeMutation : undefined,
  });
};
