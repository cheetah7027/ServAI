"use client";

import React from "react";
import Link from "next/link";
import { useServAI } from "@/lib/store";
import { Badge, Card } from "./ui/primitives";
import { Icon } from "./ui/icon";
import { cn } from "@/lib/utils";

export function DemandForecastCard({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { state } = useServAI();
  const rushCount = state.rushSimulatedCount;
  const indOat =
    state.balances.find(
      (b) => b.outletId === "indiranagar" && b.ingredientId === "ing-oat"
    )?.onHandQty ?? 0;
  const indBeans =
    state.balances.find(
      (b) => b.outletId === "indiranagar" && b.ingredientId === "ing-beans"
    )?.onHandQty ?? 0;

  const isOatRisk = indOat <= 5;
  const isRushActive = rushCount > 0;

  const items = [
    {
      name: "Hot Latte",
      qty: 165 + rushCount * 24,
      unit: "cups",
      signal: isRushActive
        ? `+20% rain boost · +${rushCount * 24} Swiggy spike`
        : "+20% rain boost",
      tone: "aqua" as const,
      ingredientAlert:
        isRushActive && indBeans < 3
          ? `Beans down to ${indBeans.toFixed(1)} kg`
          : undefined,
    },
    {
      name: "Iced Oat Latte",
      qty: 118 + rushCount * 38,
      unit: "cups",
      signal: isOatRisk
        ? "Stockout risk at Indiranagar"
        : `Covered (${indOat} packs on hand)`,
      tone: isOatRisk ? ("error" as const) : ("success" as const),
      ingredientAlert: isOatRisk
        ? `Only ${indOat} Oat Milk packs left`
        : isRushActive
        ? `Oat Milk spiked (+${rushCount * 2} packs used)`
        : undefined,
    },
    {
      name: "Cold Brew Concentrate",
      qty: +(4 + rushCount * 1.5).toFixed(1),
      unit: "L",
      signal: isRushActive ? `Rain dip offset by rush` : "-35% rain dip",
      tone: "baja" as const,
      ingredientAlert: undefined,
    },
    {
      name: "Truffle Mushroom Toasties",
      qty: 42 + rushCount * 16,
      unit: "portions",
      signal: isRushActive
        ? `Swiggy lunch spike (+${rushCount * 16} live)`
        : "Swiggy lunch spike at 12:30 PM",
      tone: "warning" as const,
      ingredientAlert: isRushActive
        ? "Truffle Mushroom Mix high velocity"
        : undefined,
    },
  ];

  return (
    <Card className={cn("p-5 space-y-4", isRushActive && "border-brand-accent/60")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-[21px] font-medium text-ink">
              Today&apos;s Demand Forecast
            </h2>
            {isRushActive && (
              <Badge tone="accent">
                <Icon name="bolt" size={14} />
                Swiggy Rush {rushCount}x
              </Badge>
            )}
          </div>
          <p className="text-[12px] text-ink-muted mt-0.5">
            Dine-In · Swiggy/Zomato · Bengaluru drizzle (21°C, 78% rain chance)
          </p>
        </div>

        {!compact && (
          <Link
            href="/inventory"
            className="text-[13px] font-medium text-brand-primary-dark hover:underline inline-flex items-center gap-1"
          >
            Check stock
            <Icon name="arrow_forward" size={14} />
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {items.map((item) => (
          <div
            key={item.name}
            className={cn(
              "rounded-[12px] border p-3.5 space-y-2 transition-colors",
              item.tone === "error"
                ? "bg-status-error-light/35 border-status-error/35"
                : isRushActive
                ? "bg-brand-accent-light/20 border-brand-accent/25"
                : "bg-canvas border-hairline-soft"
            )}
          >
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[13px] font-medium text-ink leading-snug">
                {item.name}
              </p>
            </div>
            <p className="font-serif text-[28px] font-medium leading-none text-ink tabular-nums">
              {item.qty}{" "}
              <span className="text-[14px] font-sans font-normal text-ink-muted">
                {item.unit}
              </span>
            </p>
            <p
              className={cn(
                "text-[12px] leading-snug",
                item.tone === "error"
                  ? "text-status-error font-medium"
                  : item.tone === "success"
                  ? "text-status-success-text"
                  : "text-ink-muted"
              )}
            >
              {item.signal}
            </p>
            {item.ingredientAlert && (
              <p className="text-[11px] font-medium text-status-error flex items-center gap-1 pt-0.5">
                <Icon name="warning" size={14} />
                {item.ingredientAlert}
              </p>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}
