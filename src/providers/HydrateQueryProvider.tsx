import { getQueryClient } from "@/config/query";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

export interface IHydrateQueryProps {
  children: React.ReactNode;
}

export function HydrateQueryProvider({ children }: IHydrateQueryProps) {
  const queryClient = getQueryClient();

  return <HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>;
}
