import { AppApiError } from "@/networking";

export interface IQueryMeta extends Record<string, unknown> {
  skipGlobalError?: boolean;
  showErrorToast?: boolean;
}

declare module "@tanstack/react-query" {
  interface Register {
    defaultError: AppApiError;
    queryMeta: IQueryMeta;
    mutationMeta: IQueryMeta;
  }
}
