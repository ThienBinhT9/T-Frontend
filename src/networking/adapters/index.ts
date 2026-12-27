import { IHttpAdapter } from "../types";

let cachedDefaultAdapterPromise: Promise<IHttpAdapter> | null = null;

export function resolveDefaultAdapter(): Promise<IHttpAdapter> {
  if (!cachedDefaultAdapterPromise) {
    cachedDefaultAdapterPromise =
      typeof window === "undefined"
        ? import("./server").then((m) => m.serverAdapter)
        : import("./browser").then((m) => m.browserAdapter);
  }
  return cachedDefaultAdapterPromise;
}
