"use client";

import React from "react";
import Link from "next/link";
import { useServAI } from "@/lib/store";
import { Card, Badge } from "./ui/primitives";
import { Icon } from "./ui/icon";
import { cn } from "@/lib/utils";

export function getDynamicPrepTarget(
  baseTarget: string,
  dynamicKey: "toasties" | "hot_milk_base" | "cold_brew" | undefined,
  rushCount: number
): { label: string; note?: string; rushed: boolean } {
  if (!dynamicKey) return { label: baseTarget, rushed: false };
  if (dynamicKey === "toasties") {
    const qty = 25 + (rushCount > 0 ? 17 + (rushCount - 1) * 12 : 0);
    return {
      label: `${qty} portions`,
      note:
        rushCount > 0
          ? `Truffle Mushroom Toasties — ${qty} portions · Swiggy 12:30 PM rush (25 → ${qty})`
          : "Baseline 25 portions · Forecast surges at 12:30 PM",
      rushed: rushCount > 0,
    };
  }
  if (dynamicKey === "hot_milk_base") {
    const litres = +(18 * (1 + 0.2 + rushCount * 0.12)).toFixed(1);
    return {
      label: `${litres} L`,
      note:
        rushCount > 0
          ? `Hot Latte Milk Base — ${litres} L · Rain +20% & Swiggy rush (${rushCount}x)`
          : "Rain boost +20% applied",
      rushed: rushCount > 0,
    };
  }
  // cold_brew
  const cbQty = rushCount > 0 ? +(4 + rushCount * 1.5).toFixed(1) : 4;
  return {
    label: `${cbQty} L`,
    note:
      rushCount > 0
        ? `Batch Cold Brew — ${cbQty} L · Adjusted for Swiggy rush`
        : "Batch Cold Brew — 4 L · Rain dip -35% (6 L → 4 L)",
    rushed: rushCount > 0,
  };
}

export function PrepProgressCard() {
  const { state, currentOutlet } = useServAI();
  const tasks = state.prepTasks.filter((t) => t.outletId === currentOutlet.id);
  const doneCount = tasks.filter((t) => t.completed).length;
  const total = tasks.length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  return (
    <Card
      className={cn(
        "p-5 space-y-4",
        state.rushSimulatedCount > 0 && "border-brand-accent/45"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-[20px] font-medium text-ink tabular-nums">
              Today&apos;s Prep Progress ({doneCount} of {total} done)
            </h2>
            {state.rushSimulatedCount > 0 && (
              <Badge tone="accent">
                <Icon name="bolt" size={14} />
                Rush adjusted
              </Badge>
            )}
          </div>
          <p className="text-[12px] text-ink-muted mt-0.5">
            {currentOutlet.name} · Synced live with Staff Floor &amp; Demand
            Forecast
          </p>
        </div>

        <Link
          href="/staff/home"
          className="text-[13px] font-medium text-brand-primary-dark hover:underline inline-flex items-center gap-1"
        >
          Open prep sheet
          <Icon name="arrow_forward" size={14} />
        </Link>
      </div>

      <div className="space-y-1.5">
        <div className="h-2 w-full rounded-full bg-surface-tonal overflow-hidden">
          <div
            className="h-full rounded-full bg-brand-primary-dark transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex justify-between text-[12px] text-ink-muted tabular-nums">
          <span>{pct}% complete</span>
          <span>{total - doneCount} remaining</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {tasks
          .filter((t) => t.dynamicKey)
          .map((t) => {
            const dyn = getDynamicPrepTarget(
              t.qtyTarget,
              t.dynamicKey,
              state.rushSimulatedCount
            );
            return (
              <div
                key={t.id}
                className={cn(
                  "rounded-[10px] border p-3 space-y-1",
                  dyn.rushed
                    ? "bg-brand-accent-light/25 border-brand-accent/30"
                    : "bg-canvas border-hairline-soft"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] font-medium text-ink truncate">
                    {t.title.replace(/^Portion /, "")}
                  </p>
                  <span className="text-[10px] text-ink-subtle shrink-0">
                    {t.station}
                  </span>
                </div>
                <p className="font-serif text-[19px] font-medium text-ink tabular-nums">
                  {dyn.label}
                </p>
                {dyn.note && (
                  <p className="text-[11px] text-ink-muted leading-snug">
                    {dyn.note}
                  </p>
                )}
              </div>
            );
          })}
      </div>
    </Card>
  );
}
