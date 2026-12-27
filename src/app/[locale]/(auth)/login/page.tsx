import type { Metadata } from "next";
import { Text, AppLink } from "@/components/common";
import { APP_ROUTES } from "@/config/routes";

export const metadata: Metadata = {
  title: "Đăng nhập",
  description: "Đăng nhập vào tài khoản Trendify.",
};

export default function LoginPage() {
  return (
    <div className="space-y-6 text-center">
      <div className="space-y-2">
        <Text variant="h1">Chào mừng trở lại</Text>
        <Text variant="subtext" color="muted">
          Đăng nhập để tiếp tục trải nghiệm Trendify
        </Text>
      </div>

      <div className="text-sm text-muted-foreground">
        Chưa có tài khoản?{" "}
        <AppLink
          href={APP_ROUTES.auth.register.buildPath()}
          className="text-primary font-semibold underline"
        >
          Đăng ký ngay
        </AppLink>
      </div>
    </div>
  );
}
