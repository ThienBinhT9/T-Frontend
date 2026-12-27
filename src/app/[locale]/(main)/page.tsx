import { getTranslations } from "next-intl/server";
import { LanguageSwitcher, Text, AppLink } from "@/components/common";
import { routing, type TLocale } from "@/config/i18n";
import { APP_ROUTES } from "@/config/routes";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  Badge,
  ThemeToggle,
  ThemeSegmentedToggle,
} from "@/components/ui";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

interface IHomePageProps {
  params: Promise<{ locale: string }>;
}

export default async function HomePage({ params }: IHomePageProps) {
  const { locale } = await params;
  const currentLocale = locale as TLocale;

  const t = await getTranslations("common");

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground transition-colors duration-200">
      {/* Header bar */}
      <header className="w-full border-b border-border bg-card/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl font-bold tracking-tight text-primary">
              {t("appName")}
            </span>
            <Badge variant="secondary" className="font-mono text-[11px]">
              Design System OKLCH
            </Badge>
          </div>

          <div className="flex items-center gap-4">
            <nav className="hidden sm:flex items-center gap-6 text-sm text-muted-foreground">
              <AppLink
                href={APP_ROUTES.feed.home.buildPath()}
                className="text-foreground font-semibold"
              >
                {t("nav.home")}
              </AppLink>
              <AppLink
                href={APP_ROUTES.feed.following.buildPath()}
                className="hover:text-foreground transition-colors"
              >
                Following
              </AppLink>
            </nav>

            <LanguageSwitcher currentLocale={currentLocale} />
            <ThemeToggle showLabel={false} />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-12 flex flex-col items-center gap-12">
        {/* Hero Section */}
        <section className="text-center flex flex-col items-center gap-4 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
            <span>Palette: Nordic Sage & Deep Moss</span>
            <span className="font-mono font-bold uppercase">(Hue 145)</span>
          </div>

          <Text variant="display">
            {currentLocale === "vi"
              ? "Design System & Theme Engine Chuẩn SSR"
              : "SSR-First Design System & Theme Engine"}
          </Text>

          <Text variant="body-lg" color="muted" align="center">
            {currentLocale === "vi"
              ? "Hệ thống màu OKLCH tương thích 100% shadcn/ui, triệt tiêu 0ms FOUC bằng Cookie-First SSR, chuẩn công thái học ngón tay cái 44px và rào chắn quản trị 20 lập trình viên."
              : "OKLCH color system 100% compatible with shadcn/ui, zero-FOUC cookie-first SSR theme engine, 44px ergonomic touch targets and 20-dev governance guardrails."}
          </Text>

          <div className="pt-2">
            <ThemeSegmentedToggle />
          </div>
        </section>

        {/* Vertical-Slice Showcase: Feed & Marketplace */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
          <Text variant="h2" className="sr-only">
            {currentLocale === "vi"
              ? "Trình diễn phân mảnh Feed & Marketplace"
              : "Feed & Marketplace Vertical-Slice Showcase"}
          </Text>

          {/* Feed Post Card (Social Slice) */}
          <Card className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground font-bold flex items-center justify-center text-sm shadow-xs">
                    TP
                  </div>
                  <div>
                    <CardTitle className="text-base">Trendify Engineering</CardTitle>
                    <CardDescription>@trendify · Vừa xong</CardDescription>
                  </div>
                </div>
                <Badge variant="secondary">Thảo luận</Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-3">
              <Text variant="subtext" className="leading-relaxed">
                Chúng tôi vừa hoàn thiện kiến trúc Design Tokens với không gian màu{" "}
                <Text as="strong" variant="subtext" weight="semibold">
                  OKLCH
                </Text>{" "}
                và palette Nordic Sage độc quyền. Độ tương phản nút CTA đạt tỷ lệ{" "}
                <Text as="strong" variant="subtext" weight="semibold">
                  6.1:1 AAA
                </Text>{" "}
                siêu sắc nét!
              </Text>
              <div className="rounded-xl border border-border bg-muted/60 p-4 text-xs font-mono text-muted-foreground space-y-1">
                <div>🎨 Brand Default: oklch(0.42 0.095 145)</div>
                <div>🌿 Sage Pastel: oklch(0.91 0.045 145)</div>
                <div>⚡ Zero-FOUC Cookie-First SSR: Active</div>
              </div>
            </CardContent>

            <CardFooter className="flex items-center justify-between border-t border-border pt-4">
              <Text variant="caption" color="muted">
                128 lượt thích · 42 bình luận
              </Text>
              <Button size="sm" variant="outline">
                Tương tác
              </Button>
            </CardFooter>
          </Card>

          {/* Marketplace Product Card (E-Commerce Slice) */}
          <Card className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between">
                <Badge variant="default">Chính hãng</Badge>
                <Text variant="caption" color="muted" font="mono">
                  Mã: TRD-145
                </Text>
              </div>
              <CardTitle className="text-xl pt-2">iPhone 16 Pro Max 256GB</CardTitle>
              <CardDescription>Màu Titan Sa Mạc · Bảo hành 12 tháng Apple VN</CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="flex items-baseline gap-2">
                <Text as="span" variant="h1" font="mono" tabular>
                  34.990.000 ₫
                </Text>
                <Text
                  as="span"
                  variant="caption"
                  color="muted"
                  font="mono"
                  tabular
                  strikethrough
                >
                  36.990.000 ₫
                </Text>
              </div>
              <Text variant="caption" color="muted">
                Giao hàng hoả tốc 2 giờ tại TP.HCM & Hà Nội. Miễn phí đổi trả trong 30 ngày.
              </Text>
            </CardContent>

            <CardFooter className="flex items-center gap-3 border-t border-border pt-4">
              <Button size="md" variant="secondary" className="flex-1">
                Thêm giỏ hàng
              </Button>
              <Button size="md" variant="primary" className="flex-1">
                Mua ngay
              </Button>
            </CardFooter>
          </Card>
        </section>

        {/* Enterprise Multi-Font Architecture Showcase */}
        <section className="w-full max-w-4xl rounded-2xl border border-border bg-card/60 backdrop-blur-xs p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <Text variant="h2">
                {currentLocale === "vi"
                  ? "Kiến Trúc Multi-Font Thực Chiến"
                  : "Multi-Font Architecture Showcase"}
              </Text>
              <Text variant="subtext" color="muted">
                {currentLocale === "vi"
                  ? "Tách biệt Font Vật Lý khỏi Semantic Tokens — Thử nghiệm trực quan 3 vai trò font"
                  : "Decoupled Physical Fonts from Semantic Tokens — Live visual test of 3 font roles"}
              </Text>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-xs">
                Zero CLS
              </Badge>
              <Badge variant="secondary" className="font-mono text-xs">
                Next.js 16 + TW v4
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* 1. Heading Role (Plus Jakarta Sans) */}
            <div className="rounded-xl border border-border bg-muted/40 p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-1">
                <Text variant="overline" color="muted" font="mono">
                  Vai trò: --font-heading
                </Text>
                <Text variant="h3" weight="bold">
                  Plus Jakarta Sans
                </Text>
                <Text variant="caption" color="muted">
                  Dáng chữ hình học hiện đại, sắc sảo, dùng cho tiêu đề H1-H6, Hero và Banner thương hiệu.
                </Text>
              </div>
              <div className="pt-2 border-t border-border/60">
                <Text as="span" variant="h3" color="brand" weight="bold">
                  Aa Bb Cc Gg 123
                </Text>
              </div>
            </div>

            {/* 2. Sans Role (Be Vietnam Pro) */}
            <div className="rounded-xl border border-border bg-muted/40 p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-1">
                <Text variant="overline" color="muted" font="mono">
                  Vai trò: --font-sans
                </Text>
                <Text variant="h3" weight="bold">
                  Be Vietnam Pro
                </Text>
                <Text variant="caption" color="muted">
                  Thiết kế chuyên biệt cho tiếng Việt, cân bằng hoàn hảo các dấu thanh, dấu mũ phức tạp.
                </Text>
              </div>
              <div className="pt-2 border-t border-border/60">
                <Text variant="caption" weight="medium" className="leading-relaxed">
                  Phở tái nạm gầu, bánh cuốn nóng giòn: ắ, ằ, ẳ, ẵ, ặ, ế, ề, ể, ễ, ệ, ố, ồ, ổ, ỗ, ộ, ứ, ờ, ở, ỡ, ợ.
                </Text>
              </div>
            </div>

            {/* 3. Mono Role (JetBrains Mono & Tabular Numbers) */}
            <div className="rounded-xl border border-border bg-muted/40 p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-1">
                <Text variant="overline" color="muted" font="mono">
                  Vai trò: --font-mono
                </Text>
                <Text variant="h3" weight="bold">
                  JetBrains Mono
                </Text>
                <Text variant="caption" color="muted">
                  Căn chỉnh số liệu đều tăm tắp với tiện ích tabular-nums, triệt tiêu giật layout khi số biến động.
                </Text>
              </div>
              <div className="pt-2 border-t border-border/60 flex flex-col gap-1 text-xs">
                <div className="flex justify-between items-center">
                  <Text variant="caption" color="muted">
                    Mã đơn:
                  </Text>
                  <Text variant="caption" font="mono" weight="medium" tabular>
                    #TRD-98241
                  </Text>
                </div>
                <div className="flex justify-between items-center">
                  <Text variant="caption" color="muted">
                    Giá tiền:
                  </Text>
                  <Text
                    as="span"
                    variant="caption"
                    color="brand"
                    font="mono"
                    weight="semibold"
                    tabular
                  >
                    1.250.000 ₫
                  </Text>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground bg-card">
        Trendify Platform © 2026 — Next.js 16 + React 19 + Nordic Sage Tokens
      </footer>
    </div>
  );
}
