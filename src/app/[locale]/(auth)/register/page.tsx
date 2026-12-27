import type { Metadata } from "next";
import { Text, AppLink } from "@/components/common";
import { APP_ROUTES } from "@/config/routes";

export const metadata: Metadata = {
  title: "Đăng ký",
  description: "Tạo tài khoản Trendify mới.",
};

export default function RegisterPage() {
  return (
    <div className="space-y-6 text-center">
      <div className="space-y-2">
        <Text variant="h1">Tạo tài khoản mới</Text>
        <Text variant="subtext" color="muted">
          Trở thành thành viên của cộng đồng Trendify
        </Text>
      </div>

      <div className="text-sm text-muted-foreground">
        Đã có tài khoản?{" "}
        <AppLink
          href={APP_ROUTES.auth.login.buildPath()}
          className="text-primary font-semibold underline"
        >
          Đăng nhập
        </AppLink>
      </div>
    </div>
  );
}
