export type TPrimitiveSageKey =
  | "50"
  | "100"
  | "200"
  | "300"
  | "400"
  | "500"
  | "600"
  | "700"
  | "800"
  | "900"
  | "950";

export type TPrimitiveNeutralKey =
  | "0"
  | "50"
  | "100"
  | "200"
  | "300"
  | "400"
  | "500"
  | "600"
  | "700"
  | "800"
  | "900"
  | "950";

/**
 * Standard CSS Variables của shadcn/ui
 */
export type TShadcnVariable =
  | "background"
  | "foreground"
  | "card"
  | "card-foreground"
  | "popover"
  | "popover-foreground"
  | "primary"
  | "primary-foreground"
  | "secondary"
  | "secondary-foreground"
  | "muted"
  | "muted-foreground"
  | "accent"
  | "accent-foreground"
  | "destructive"
  | "destructive-foreground"
  | "border"
  | "input"
  | "ring"
  | "radius";

/**
 * Semantic Tokens đặc thù của Trendify
 */
export type TBrandToken =
  | "brand-default"
  | "brand-hover"
  | "brand-active"
  | "brand-on"
  | "brand-pastel"
  | "brand-pastel-foreground";

export type TSurfaceToken = "surface-canvas" | "surface-card" | "surface-subtle";

export type TBorderToken = "border-default" | "border-subtle" | "border-brand";

export type TRingToken = "ring-brand" | "ring-offset";

export type TStatusToken =
  | "status-success"
  | "status-success-bg"
  | "status-danger"
  | "status-danger-bg"
  | "status-warning"
  | "status-warning-bg"
  | "status-info"
  | "status-info-bg";

export type TSemanticColor =
  | TShadcnVariable
  | TBrandToken
  | TSurfaceToken
  | TBorderToken
  | TRingToken
  | TStatusToken;

export type TFontToken = "font-sans" | "font-heading" | "font-mono";

/**
 * Dictionary ánh xạ từ tên Token sang tên biến CSS tương ứng
 */
export const DESIGN_TOKENS = {
  SHADCN: {
    BACKGROUND: "var(--background)",
    FOREGROUND: "var(--foreground)",
    CARD: "var(--card)",
    CARD_FOREGROUND: "var(--card-foreground)",
    POPOVER: "var(--popover)",
    POPOVER_FOREGROUND: "var(--popover-foreground)",
    PRIMARY: "var(--primary)",
    PRIMARY_FOREGROUND: "var(--primary-foreground)",
    SECONDARY: "var(--secondary)",
    SECONDARY_FOREGROUND: "var(--secondary-foreground)",
    MUTED: "var(--muted)",
    MUTED_FOREGROUND: "var(--muted-foreground)",
    ACCENT: "var(--accent)",
    ACCENT_FOREGROUND: "var(--accent-foreground)",
    DESTRUCTIVE: "var(--destructive)",
    DESTRUCTIVE_FOREGROUND: "var(--destructive-foreground)",
    BORDER: "var(--border)",
    INPUT: "var(--input)",
    RING: "var(--ring)",
    RADIUS: "var(--radius)",
  },
  BRAND: {
    DEFAULT: "var(--brand-default)",
    HOVER: "var(--brand-hover)",
    ACTIVE: "var(--brand-active)",
    ON: "var(--brand-on)",
    PASTEL: "var(--brand-pastel)",
    PASTEL_FOREGROUND: "var(--brand-pastel-foreground)",
  },
  SURFACE: {
    CANVAS: "var(--surface-canvas)",
    CARD: "var(--surface-card)",
    SUBTLE: "var(--surface-subtle)",
  },
  BORDER: {
    DEFAULT: "var(--border-default)",
    SUBTLE: "var(--border-subtle)",
    BRAND: "var(--border-brand)",
  },
  RING: {
    BRAND: "var(--ring-brand)",
    OFFSET: "var(--ring-offset)",
  },
  FONTS: {
    SANS: "var(--font-sans)",
    HEADING: "var(--font-heading)",
    MONO: "var(--font-mono)",
  },
} as const;
