"use client";

import { Toaster as SonnerToaster } from "sonner";

import { useTheme } from "@/hooks/useTheme";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Heart,
  Info,
  Loader2,
  MessageCircle,
  Plus,
  Repeat2,
  ShoppingBag,
  X,
} from "lucide-react";
import { IAppToastOptions, IToastLeadingMedia, TToastBadge, TToastType } from "./types";
import Image from "next/image";
import { API_ERROR_CODE, TApiErrorCode } from "@/networking";
import { useTranslations } from "next-intl";
import { useBreakpoint } from "@/hooks/useBreakpoints";
import { Text } from "../typography/Text";

function renderStatusIcon(type: TToastType) {
  switch (type) {
    case "success":
      return <Check className="h-[18px] w-[18px] text-[var(--status-success)] shrink-0" />;
    case "error":
      return <AlertCircle className="h-[18px] w-[18px] text-[var(--status-danger)] shrink-0" />;
    case "warning":
      return <AlertTriangle className="h-[18px] w-[18px] text-[var(--status-warning)] shrink-0" />;
    case "info":
      return <Info className="h-[18px] w-[18px] text-[var(--status-info)] shrink-0" />;
    case "loading":
      return <Loader2 className="h-[18px] w-[18px] animate-spin text-muted-foreground shrink-0" />;
  }
}

function renderMediaBadge(badge: TToastBadge) {
  const baseClass =
    "absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full ring-2 ring-card";

  switch (badge) {
    case "like":
    case "error":
      return (
        <span className={`${baseClass} bg-destructive text-destructive-foreground`}>
          {badge === "like" ? (
            <Heart className="h-2 w-2 fill-current" />
          ) : (
            <X className="h-2.5 w-2.5 stroke-[2.5]" />
          )}
        </span>
      );
    case "comment":
      return (
        <span className={`${baseClass} bg-primary text-primary-foreground`}>
          <MessageCircle className="h-2 w-2 fill-current" />
        </span>
      );
    case "follow":
      return (
        <span className={`${baseClass} bg-secondary text-secondary-foreground`}>
          <Plus className="h-2.5 w-2.5 stroke-[2.5]" />
        </span>
      );
    case "repost":
      return (
        <span className={`${baseClass} bg-primary text-primary-foreground`}>
          <Repeat2 className="h-2 w-2" />
        </span>
      );
    case "order":
      return (
        <span className={`${baseClass} bg-primary text-primary-foreground`}>
          <ShoppingBag className="h-2 w-2" />
        </span>
      );
    case "success":
      return (
        <span className={`${baseClass} bg-primary text-primary-foreground`}>
          <Check className="h-2.5 w-2.5 stroke-[2.5]" />
        </span>
      );
  }
}

function renderLeadingMedia(media: IToastLeadingMedia, fallbackAlt: string) {
  const isCircle = (media.shape ?? "circle") === "circle";
  const sizePx = isCircle ? 32 : 36;
  const containerClass = isCircle ? "h-8 w-8 rounded-full" : "h-9 w-9 rounded-lg";

  return (
    <div className={`relative shrink-0 ${isCircle ? "h-8 w-8" : "h-9 w-9"}`}>
      {media.src ? (
        <Image
          src={media.src}
          alt={media.alt ?? fallbackAlt}
          width={sizePx}
          height={sizePx}
          className={`${containerClass} object-cover border border-border`}
        />
      ) : (
        <div
          className={`flex items-center justify-center bg-secondary text-secondary-foreground font-semibold text-xs uppercase ${containerClass}`}
        >
          {(media.fallbackText || fallbackAlt).slice(0, 1)}
        </div>
      )}
      {media.badge && renderMediaBadge(media.badge)}
    </div>
  );
}

export interface IToastCardProps extends IAppToastOptions {
  type: TToastType;
  message?: string;
  errorCode?: TApiErrorCode;
  onDismiss?: () => void;
}

export function ToastCard({
  type,
  message,
  title,
  description,
  media,
  thumbnailUrl,
  action,
  errorCode,
  onDismiss,
}: IToastCardProps) {
  const translations = useTranslations("common.toast");

  const resolveDisplayMessage = () => {
    if (message) return message;

    if (errorCode === API_ERROR_CODE.NETWORK_ERROR) return translations("networkError");
    if (errorCode === API_ERROR_CODE.TIMEOUT_ERROR) return translations("timeoutError");
    if (errorCode === API_ERROR_CODE.RATE_LIMIT) return translations("rateLimitError");

    return translations("defaultError");
  };

  const displayMessage = resolveDisplayMessage();

  return (
    <div className="flex items-center justify-between gap-3 w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-card/95 backdrop-blur-md text-card-foreground border border-border shadow-lg font-sans text-sm">
      {/* 1. VÙNG TRÁI + 2. VÙNG GIỮA */}
      <div className="flex items-center gap-3 min-w-0">
        {media ? renderLeadingMedia(media, title ?? displayMessage) : renderStatusIcon(type)}
        <div className="flex flex-col min-w-0">
          <Text variant="subtext" lineClamp={2} className="text-card-foreground leading-snug">
            {title && <span className="font-semibold text-foreground mr-1">{title}</span>}
            <span className={title ? "text-card-foreground" : "font-medium text-foreground"}>
              {displayMessage}
            </span>
          </Text>
          {description && (
            <Text as="p" variant="caption" color="muted" lineClamp={1} className="leading-relaxed">
              {description}
            </Text>
          )}
        </div>
      </div>
      {/* 3. VÙNG PHẢI (Thumbnail hoặc Action Button) */}
      {thumbnailUrl && (
        <Image
          src={thumbnailUrl}
          alt=""
          width={36}
          height={36}
          className="h-9 w-9 shrink-0 rounded-lg object-cover border border-border"
        />
      )}
      {!thumbnailUrl && action && (
        <button
          type="button"
          onClick={() => {
            action.onClick();
            onDismiss?.();
          }}
          className="px-3 py-1 rounded-full text-xs font-medium bg-secondary text-secondary-foreground hover:opacity-90 transition-opacity shrink-0"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

export function Toaster() {
  const { resolvedTheme } = useTheme();

  const isMobile = useBreakpoint((state) => state.isMobile);

  return (
    <SonnerToaster
      theme={resolvedTheme}
      position={isMobile ? "top-center" : "bottom-right"}
      visibleToasts={3}
      toastOptions={{ unstyled: true, classNames: { toast: "w-full" } }}
    />
  );
}
