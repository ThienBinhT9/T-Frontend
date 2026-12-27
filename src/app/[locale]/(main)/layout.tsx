import React from "react";
import { AppLayout } from "@/layouts";
import { getQueryClient } from "@/config/query";
import { getTokens } from "@/networking/refresh";
import { authQueries } from "@/modules/auth/services/query";
import { HydrateQueryProvider } from "@/providers";

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const tokens = await getTokens();

  if (tokens.accessToken) {
    const queryClient = getQueryClient();
    await queryClient.query(authQueries.me()).catch(() => {
      // Bỏ qua lỗi khi prefetch trên Server (VD: 401 token thu hồi) để giữ SSR render bình thường
    });
  }

  return (
    <HydrateQueryProvider>
      <AppLayout>{children}</AppLayout>
    </HydrateQueryProvider>
  );
}
