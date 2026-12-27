import * as React from "react";
import { cn } from "@/components/ui/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive";
  size?: "sm" | "md" | "lg" | "icon";
}

const variantStyles: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-primary text-primary-foreground hover:opacity-90 active:scale-[0.98] shadow-xs",
  secondary:
    "bg-secondary text-secondary-foreground hover:opacity-90 active:scale-[0.98]",
  outline:
    "border border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground active:scale-[0.98]",
  ghost:
    "text-foreground hover:bg-accent hover:text-accent-foreground active:scale-[0.98]",
  destructive:
    "bg-destructive text-destructive-foreground hover:opacity-90 active:scale-[0.98] shadow-xs",
};

const sizeStyles: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "min-h-9 px-3 py-1.5 text-xs rounded-md",
  md: "min-h-11 px-4 py-2 text-sm rounded-lg", // 44px minimum touch target (WCAG 2.2 AA)
  lg: "min-h-12 px-6 py-3 text-base rounded-xl",
  icon: "min-h-11 min-w-11 p-2 rounded-lg flex items-center justify-center",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        className={cn(
          "inline-flex items-center justify-center font-medium cursor-pointer select-none",
          "transition-all duration-150 motion-reduce:transition-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed",
          variantStyles[variant],
          sizeStyles[size],
          className,
        )}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";
