import React from "react";

export interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return <div className="flex min-h-screen flex-col">{children}</div>;
}
