"use client";

import { getQueryClient } from "@/config/query";
import { QueryClientProvider } from "@tanstack/react-query";

export interface IQueryProviderProps {
  children: React.ReactNode;
}

export function QueryProvider({ children }: IQueryProviderProps) {
  const queryClient = getQueryClient();

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
