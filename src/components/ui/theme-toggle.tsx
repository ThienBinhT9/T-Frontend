"use client";

import * as React from "react";
import { Sun, Moon, Laptop } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/components/ui/utils";

export interface ThemeToggleProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  showLabel?: boolean;
}

/**
 * Nút chuyển đổi Theme dạng nút bấm tròn / icon (chuẩn 44x44px touch target)
 * Tự động xoay vòng: light -> dark -> system -> light
 */
export function ThemeToggle({ className, showLabel = false, ...props }: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme } = useTheme();

  const cycleTheme = React.useCallback(() => {
    if (theme === "light") {
      setTheme("dark");
    } else if (theme === "dark") {
      setTheme("system");
    } else {
      setTheme("light");
    }
  }, [theme, setTheme]);

  return (
    <button
      type="button"
      suppressHydrationWarning
      onClick={cycleTheme}
      aria-label={`Chuyển đổi giao diện (Hiện tại: ${theme})`}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card text-card-foreground shadow-xs cursor-pointer select-none",
        "min-h-11 min-w-11 px-3 py-2 text-sm font-medium",
        "transition-all duration-150 motion-reduce:transition-none",
        "hover:bg-accent hover:text-accent-foreground active:scale-[0.97]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
      {...props}
    >
      {theme === "system" ? (
        <Laptop className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
      ) : resolvedTheme === "dark" ? (
        <Moon className="h-5 w-5 text-primary" aria-hidden="true" />
      ) : (
        <Sun className="h-5 w-5 text-amber-500" aria-hidden="true" />
      )}

      {showLabel && (
        <span className="capitalize text-xs font-semibold">
          {theme === "system" ? "Hệ thống" : theme === "dark" ? "Tối" : "Sáng"}
        </span>
      )}
    </button>
  );
}

/**
 * Segmented Control chọn trực tiếp 3 chế độ: Sáng, Tối, Hệ thống
 */
export function ThemeSegmentedToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="group"
      aria-label="Chọn chế độ giao diện"
      className={cn(
        "inline-flex items-center rounded-xl border border-border bg-muted p-1 gap-1",
        className,
      )}
    >
      <button
        type="button"
        suppressHydrationWarning
        onClick={() => setTheme("light")}
        aria-pressed={theme === "light"}
        className={cn(
          "inline-flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-all",
          theme === "light"
            ? "bg-card text-card-foreground shadow-xs font-semibold"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <Sun className="h-3.5 w-3.5 text-amber-500" />
        Sáng
      </button>

      <button
        type="button"
        suppressHydrationWarning
        onClick={() => setTheme("dark")}
        aria-pressed={theme === "dark"}
        className={cn(
          "inline-flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-all",
          theme === "dark"
            ? "bg-card text-card-foreground shadow-xs font-semibold"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <Moon className="h-3.5 w-3.5 text-primary" />
        Tối
      </button>

      <button
        type="button"
        suppressHydrationWarning
        onClick={() => setTheme("system")}
        aria-pressed={theme === "system"}
        className={cn(
          "inline-flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-all",
          theme === "system"
            ? "bg-card text-card-foreground shadow-xs font-semibold"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <Laptop className="h-3.5 w-3.5" />
        Hệ thống
      </button>
    </div>
  );
}
