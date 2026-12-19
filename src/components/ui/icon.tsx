import React from "react";
import { cn } from "@/lib/utils";

export interface IconProps {
  name: string;
  size?: 14 | 16 | 18 | 20 | 22 | 24 | 28 | 32;
  filled?: boolean;
  className?: string;
}

/**
 * Consistent Google Material Symbols Rounded wrapper.
 * Uses optical alignment adjustments and fixed stroke weight (400).
 */
export function Icon({
  name,
  size = 18,
  filled = false,
  className,
}: IconProps) {
  return (
    <span
      className={cn(
        "material-symbols-rounded select-none shrink-0 leading-none inline-flex items-center justify-center align-middle",
        className
      )}
      style={{
        fontSize: `${size}px`,
        width: `${size}px`,
        height: `${size}px`,
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' 400, 'GRAD' 0, 'opsz' ${Math.max(
          20,
          Math.min(48, size)
        )}`,
      }}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}

export function Spinner({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full border-2 border-current border-r-transparent spinner shrink-0",
        className
      )}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}
