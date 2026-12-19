import React from "react";
import { cn } from "@/lib/utils";
import { Spinner } from "./icon";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "accent" | "ink" | "tonal" | "outline" | "ghost" | "aqua" | "danger";
  size?: "sm" | "md" | "lg" | "thumb" | "icon";
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "tonal",
      size = "md",
      loading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      accent:
        "bg-brand-accent text-white hover:bg-brand-accent-hover border border-transparent shadow-[0_1px_2px_rgba(198,23,78,0.22)]",
      ink: "bg-ink text-white hover:bg-[#1e3538] border border-transparent",
      tonal:
        "bg-surface-tonal text-ink hover:bg-surface-tonal-hover border border-transparent",
      outline:
        "bg-surface text-ink border border-hairline hover:bg-canvas",
      ghost:
        "bg-transparent text-ink-muted hover:text-ink hover:bg-surface-tonal border border-transparent",
      aqua:
        "bg-brand-primary-light text-brand-primary-dark border border-brand-primary/50 hover:bg-[#d7eff0]",
      danger:
        "bg-status-error-light text-status-error border border-status-error/30 hover:bg-[#fadbe1]",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-8 px-3 text-[13px] font-medium rounded-[8px]",
      md: "h-10 px-4 text-[14px] font-medium rounded-[10px]",
      lg: "h-12 px-5 text-[15px] font-medium rounded-[12px]",
      thumb: "min-h-[48px] px-5 text-[15px] font-medium rounded-[12px]",
      icon: "h-9 w-9 rounded-full p-0",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-150 active:scale-[0.985] cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary-dark/45 focus-visible:ring-offset-1",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {loading && <Spinner size={15} />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";

/**
 * Semantic state badge — reserved strictly for meaningful operational status,
 * never decorative filler.
 */
export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "aqua" | "baja" | "accent" | "success" | "warning" | "error" | "neutral";
  className?: string;
}) {
  const tones = {
    aqua: "bg-brand-primary-light text-brand-primary-dark border-brand-primary/45",
    baja: "bg-brand-secondary-light text-brand-secondary-dark border-brand-secondary/35",
    accent: "bg-brand-accent-light text-brand-accent border-brand-accent/25",
    success:
      "bg-status-success-light text-status-success-text border-status-success/45",
    warning:
      "bg-status-warning-light text-status-warning-text border-status-warning/75",
    error:
      "bg-status-error-light text-status-error border-status-error/30",
    neutral: "bg-surface-tonal text-ink-muted border-hairline-soft",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-[2px] text-[11px] font-medium rounded-full border leading-4 tabular-nums",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

/**
 * Concentric card container:
 * Outer radius 20px paired with p-4 (16px) -> inner elements use rounded-[6px..8px]
 * Outer radius 20px paired with p-3 (12px) -> inner elements use rounded-[8px]
 */
export function Card({
  children,
  className,
  featured = false,
}: {
  children: React.ReactNode;
  className?: string;
  featured?: boolean;
}) {
  return (
    <div
      className={cn(
        "bg-surface border rounded-[20px] elevation-1",
        featured ? "border-brand-primary" : "border-hairline",
        className
      )}
    >
      {children}
    </div>
  );
}
