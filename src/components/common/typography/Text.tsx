import type React from "react";
import { cn } from "@/components/ui/utils";

export type TTextVariant =
  | "display"
  | "h1"
  | "h2"
  | "h3"
  | "subheading"
  | "body-lg"
  | "body"
  | "subtext"
  | "caption"
  | "overline";

export type TTextWeight = "regular" | "medium" | "semibold" | "bold";

export type TTextColor =
  | "default"
  | "muted"
  | "brand"
  | "danger"
  | "success"
  | "warning"
  | "info"
  | "inherit";

export type TTextAlign = "left" | "center" | "right";

export type TTextFont = "sans" | "heading" | "mono";

export type TTextLineClamp = 1 | 2 | 3 | 4;

export type TTextElement =
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "p"
  | "span"
  | "div"
  | "label"
  | "strong"
  | "em";

type TInternalTextElementProps = Omit<React.HTMLAttributes<HTMLElement>, "color"> & {
  htmlFor?: string;
  ref?: React.Ref<HTMLElement>;
};

export interface ITextProps extends TInternalTextElementProps {
  as?: TTextElement;
  variant?: TTextVariant;
  weight?: TTextWeight;
  color?: TTextColor;
  align?: TTextAlign;
  font?: TTextFont;
  lineClamp?: TTextLineClamp;
  truncate?: boolean;
  tabular?: boolean;
  strikethrough?: boolean;
  children: React.ReactNode;
}

const DEFAULT_ELEMENT_MAP: Record<TTextVariant, TTextElement> = {
  display: "h1",
  h1: "h1",
  h2: "h2",
  h3: "h3",
  subheading: "h4",
  "body-lg": "p",
  body: "p",
  subtext: "p",
  caption: "span",
  overline: "span",
};

const VARIANT_STYLES: Record<TTextVariant, string> = {
  display: "font-heading text-typo-display font-bold tracking-tight",
  h1: "font-heading text-typo-h1 font-bold tracking-tight",
  h2: "font-heading text-typo-h2 font-semibold tracking-tight",
  h3: "font-heading text-typo-h3 font-semibold tracking-tight",
  subheading: "font-sans text-typo-subheading font-semibold",
  "body-lg": "font-sans text-typo-body-lg font-normal",
  body: "font-sans text-typo-body font-normal",
  subtext: "font-sans text-typo-subtext font-normal",
  caption: "font-sans text-typo-caption font-normal",
  overline: "font-sans text-typo-overline font-semibold uppercase tracking-wider",
};

const WEIGHT_STYLES: Record<TTextWeight, string> = {
  regular: "font-normal",
  medium: "font-medium",
  semibold: "font-semibold",
  bold: "font-bold",
};

const COLOR_STYLES: Record<TTextColor, string> = {
  default: "text-foreground",
  muted: "text-muted-foreground",
  brand: "text-brand",
  danger: "text-status-danger",
  success: "text-status-success",
  warning: "text-status-warning",
  info: "text-status-info",
  inherit: "text-inherit",
};

const ALIGN_STYLES: Record<TTextAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

const FONT_STYLES: Record<TTextFont, string> = {
  sans: "font-sans",
  heading: "font-heading",
  mono: "font-mono",
};

const LINE_CLAMP_STYLES: Record<TTextLineClamp, string> = {
  1: "line-clamp-1",
  2: "line-clamp-2",
  3: "line-clamp-3",
  4: "line-clamp-4",
};

export function Text({
  as,
  variant = "body",
  weight,
  color = "default",
  align,
  font,
  lineClamp,
  truncate = false,
  tabular = false,
  strikethrough = false,
  className,
  ref,
  children,
  ...props
}: ITextProps) {
  const Component = (as ??
    DEFAULT_ELEMENT_MAP[variant]) as React.ElementType<TInternalTextElementProps>;
  return (
    <Component
      ref={ref}
      className={cn(
        VARIANT_STYLES[variant],
        COLOR_STYLES[color],
        weight && WEIGHT_STYLES[weight],
        align && ALIGN_STYLES[align],
        font && FONT_STYLES[font],
        lineClamp && LINE_CLAMP_STYLES[lineClamp],
        truncate && "truncate",
        tabular && "tabular-nums",
        strikethrough && "line-through",
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
