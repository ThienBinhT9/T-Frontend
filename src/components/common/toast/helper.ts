import { DEFAULT_ERROR_MESSAGES, isAppApiError } from "@/networking";
import { IAppToastOptions } from "./types";
import { toast } from "sonner";
import React from "react";
import { IToastCardProps, ToastCard } from "./Toaster";

export const TOAST_DURATION = {
  DEFAULT: 4_000,
  ERROR: 5_000,
};

function showToast(props: Omit<IToastCardProps, "onDismiss">) {
  const defaultDuration = props.type === "error" ? TOAST_DURATION.ERROR : TOAST_DURATION.DEFAULT;

  return toast.custom(
    (id) =>
      React.createElement(ToastCard, {
        ...props,
        onDismiss: () => toast.dismiss(id),
      }),
    {
      id: props.id,
      duration: props.type === "loading" ? Infinity : (props.duration ?? defaultDuration),
    },
  );
}

export const appToast = {
  success: (message: string, options?: IAppToastOptions) =>
    showToast({ ...options, type: "success", message }),

  error: (message: string, options?: IAppToastOptions) =>
    showToast({ ...options, type: "error", message }),

  warning: (message: string, options?: IAppToastOptions) =>
    showToast({ ...options, type: "warning", message }),

  info: (message: string, options?: IAppToastOptions) =>
    showToast({ ...options, type: "info", message }),

  loading: (message: string, options?: IAppToastOptions) =>
    showToast({ ...options, type: "loading", message }),

  dismiss: (id?: string | number) => toast.dismiss(id),

  apiError: (error: unknown, options?: IAppToastOptions) => {
    if (isAppApiError(error)) {
      const hasCustomMessage = Boolean(error.message && error.message !== DEFAULT_ERROR_MESSAGES);

      return showToast({
        ...options,
        type: "error",
        message: hasCustomMessage ? error.message : undefined,
        errorCode: error.code,
        id: options?.id ?? `api-error:${error.code}:${error.message}`,
      });
    }

    const customMessage =
      error instanceof Error && error.message !== DEFAULT_ERROR_MESSAGES
        ? error.message
        : undefined;

    return showToast({
      ...options,
      type: "error",
      message: customMessage,
      id: options?.id ?? `api-error:${customMessage ?? "unknown"}`,
    });
  },
};
