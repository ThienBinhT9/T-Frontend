import type { Metadata } from "next";
import { Text } from "@/components/common";

export const metadata: Metadata = {
  title: "Đang theo dõi",
  description: "Bảng tin từ những người bạn theo dõi.",
};

export default function FollowingPage() {
  return (
    <div className="container mx-auto max-w-4xl px-4 py-8">
      <Text variant="h1" className="mb-4">
        Đang theo dõi
      </Text>
      <Text variant="subtext" color="muted">
        Bảng tin riêng tư dành cho người dùng đã đăng nhập.
      </Text>
    </div>
  );
}
