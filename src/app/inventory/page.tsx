"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useServAI } from "@/lib/store";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { DemandForecastCard } from "@/components/demand-forecast";
import { PrepProgressCard } from "@/components/prep-progress-card";
import { Icon } from "@/components/ui/icon";
import { cn, computeRecipeMargin, formatINR } from "@/lib/utils";

type InvTab = "stock" | "variance" | "invoices" | "recipes";

export default function InventoryPage() {
  const {
    state,
    currentOutlet,
    resolveInvoiceHold,
    resolveInvoiceUpdateCatalog,
    updateIngredientCost,
  } = useServAI();
  const [tab, setTab] = useState<InvTab>("stock");

  const outletBalances = state.balances.filter(
    (b) => b.outletId === currentOutlet.id
  );
  const pendingInvoices = state.invoices.filter(
    (i) => i.status === "pending_audit"
  ).length;
  const canEditCatalog =
    state.activeRole === "founder" || state.activeRole === "manager";

  const oatComparison = state.outlets.map((o) => ({
    outlet: o.name,
    qty:
      state.balances.find(
        (b) => b.outletId === o.id && b.ingredientId === "ing-oat"
      )?.onHandQty ?? 0,
  }));

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[30px] md:text-[38px] font-medium leading-tight text-ink">
            Inventory &amp; margin auditor
          </h1>
          <p className="text-[14px] text-ink-muted mt-1">
            {currentOutlet.name} · Stock health, theoretical variance, GST bill
            holds, and live recipe margins.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/vendors">
            <Button variant="outline" size="md">
              <Icon name="local_shipping" size={18} />
              Vendors &amp; POs
            </Button>
          </Link>
          <Link href="/staff/scan">
            <Button variant="accent" size="md">
              <Icon name="document_scanner" size={18} />
              Scan New Bill
            </Button>
          </Link>
        </div>
      </div>

      {/* Demand Forecast linked with Saturday Swiggy Rush */}
      <DemandForecastCard compact />

      {/* Real-time Morning Prep Progress */}
      <PrepProgressCard />

      {/* Cross-outlet Oat Milk strip */}
      <div className="rounded-[16px] bg-surface border border-hairline px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[12px] font-medium text-ink-muted">
            Oat Milk 1L Pack across outlets (par 12)
          </p>
          <div className="flex flex-wrap items-center gap-6 tabular-nums">
            {oatComparison.map((o) => (
              <div key={o.outlet} className="flex items-baseline gap-1.5">
                <span className="text-[14px] text-ink-muted">{o.outlet}</span>
                <span
                  className={cn(
                    "font-serif text-[20px] font-medium",
                    o.qty <= 5
                      ? "text-status-error"
                      : o.qty >= 18
                      ? "text-brand-primary-dark"
                      : "text-ink"
                  )}
                >
                  {o.qty}
                </span>
              </div>
            ))}
          </div>
        </div>
        <Link
          href="/ops/chat"
          className="text-[13px] font-medium text-brand-primary-dark hover:underline inline-flex items-center gap-1"
        >
          Transfer action card
          <Icon name="arrow_forward" size={16} />
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-hairline-soft pb-3">
        {(
          [
            { id: "stock", label: "Stock Health" },
            { id: "variance", label: "Variance (>5%)" },
            {
              id: "invoices",
              label: `Invoice Audits${pendingInvoices ? ` (${pendingInvoices})` : ""}`,
            },
            { id: "recipes", label: "Recipe Margins" },
          ] as { id: InvTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "h-9 px-4 rounded-full text-[13px] font-medium transition-colors cursor-pointer",
              tab === t.id
                ? "bg-ink text-white"
                : "bg-surface border border-hairline text-ink-muted hover:text-ink"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "stock" && (
        <Card className="overflow-x-auto animate-in">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-hairline-soft text-[12px] text-ink-muted bg-canvas/70">
                <th className="py-3 px-5 font-medium">Ingredient</th>
                <th className="py-3 px-4 font-medium">Zone</th>
                <th className="py-3 px-4 font-medium text-right">On Hand</th>
                <th className="py-3 px-4 font-medium text-right">Par</th>
                <th className="py-3 px-4 font-medium text-right">Unit Cost</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-5 font-medium text-right">Counted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline-soft text-[14px]">
              {outletBalances.map((b) => {
                const ing = state.ingredients.find((i) => i.id === b.ingredientId);
                if (!ing) return null;
                const pct = (b.onHandQty / ing.parLevel) * 100;
                const status =
                  pct <= 35 ? "critical" : pct <= 65 ? "low" : "healthy";
                return (
                  <tr key={b.ingredientId} className="hover:bg-canvas/50">
                    <td className="py-3.5 px-5">
                      <p className="font-medium text-ink">{ing.name}</p>
                      <p className="text-[11px] font-mono text-ink-subtle">
                        {ing.sku}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-[13px] text-ink-muted">
                      {b.storageZone}
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-ink tabular-nums">
                      {b.onHandQty} {ing.defaultPackUnit}
                    </td>
                    <td className="py-3.5 px-4 text-right text-ink-muted tabular-nums">
                      {ing.parLevel} {ing.defaultPackUnit}
                    </td>
                    <td className="py-3.5 px-4 text-right text-ink tabular-nums">
                      {formatINR(ing.currentPackCost)}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge
                        tone={
                          status === "critical"
                            ? "error"
                            : status === "low"
                            ? "warning"
                            : "success"
                        }
                      >
                        {status === "critical"
                          ? "Stockout risk"
                          : status === "low"
                          ? "Below par"
                          : "Healthy"}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-5 text-right text-[12px] text-ink-muted tabular-nums">
                      {b.lastCountedAt}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {tab === "variance" && (
        <div className="space-y-6 animate-in">
          <Card className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-hairline-soft text-[12px] text-ink-muted bg-canvas/70">
                  <th className="py-3 px-5 font-medium">Ingredient</th>
                  <th className="py-3 px-4 font-medium text-right">
                    Theoretical
                  </th>
                  <th className="py-3 px-4 font-medium text-right">Actual</th>
                  <th className="py-3 px-4 font-medium text-right">Gap %</th>
                  <th className="py-3 px-4 font-medium text-right">Impact</th>
                  <th className="py-3 px-5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline-soft text-[14px]">
                {outletBalances.map((b) => {
                  const ing = state.ingredients.find(
                    (i) => i.id === b.ingredientId
                  );
                  if (!ing) return null;
                  const diff = b.onHandQty - b.theoreticalQty;
                  const gapPct =
                    b.theoreticalQty > 0 ? (diff / b.theoreticalQty) * 100 : 0;
                  const anomaly = Math.abs(gapPct) > 5;
                  return (
                    <tr key={b.ingredientId} className="hover:bg-canvas/50">
                      <td className="py-3.5 px-5 font-medium text-ink">
                        {ing.name}
                      </td>
                      <td className="py-3.5 px-4 text-right text-ink-muted tabular-nums">
                        {b.theoreticalQty} {ing.defaultPackUnit}
                      </td>
                      <td className="py-3.5 px-4 text-right text-ink tabular-nums">
                        {b.onHandQty} {ing.defaultPackUnit}
                      </td>
                      <td
                        className={cn(
                          "py-3.5 px-4 text-right font-medium tabular-nums",
                          anomaly
                            ? "text-status-error"
                            : "text-status-success-text"
                        )}
                      >
                        {gapPct > 0 ? "+" : ""}
                        {gapPct.toFixed(1)}%
                      </td>
                      <td className="py-3.5 px-4 text-right text-ink tabular-nums">
                        {formatINR(Math.round(diff * ing.currentPackCost))}
                      </td>
                      <td className="py-3.5 px-5">
                        {anomaly ? (
                          <Badge tone="error">
                            <Icon name="warning" size={14} />
                            Investigate
                          </Badge>
                        ) : (
                          <Badge tone="success">Within 5%</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          <section className="space-y-3">
            <h2 className="font-serif text-[22px] font-medium text-ink">
              Recent waste logs
            </h2>
            <Card className="divide-y divide-hairline-soft">
              {state.wasteLogs.slice(0, 6).map((w) => (
                <div
                  key={w.id}
                  className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-[14px]"
                >
                  <div>
                    <span className="font-medium text-ink tabular-nums">
                      {w.qty} {w.unitLabel} {w.ingredientName}
                    </span>
                    <span className="text-ink-muted"> · {w.reason}</span>
                    <p className="text-[12px] text-ink-muted tabular-nums">
                      {w.userName} · {w.createdAt}
                    </p>
                  </div>
                  <span className="font-medium text-status-error tabular-nums">
                    -{formatINR(w.costImpact)}
                  </span>
                </div>
              ))}
            </Card>
          </section>
        </div>
      )}

      {tab === "invoices" && (
        <div className="space-y-4 animate-in">
          {state.invoices.map((inv) => (
            <Card
              key={inv.id}
              className={cn(
                "p-5 space-y-4",
                inv.status === "pending_audit" && "border-status-warning"
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif text-[20px] font-medium text-ink">
                      {inv.vendorName}
                    </h3>
                    <span className="font-mono text-[12px] text-ink-muted">
                      {inv.invoiceNo}
                    </span>
                    <Badge
                      tone={
                        inv.status === "pending_audit"
                          ? "warning"
                          : inv.status === "flagged_hold"
                          ? "error"
                          : inv.status === "catalog_updated"
                          ? "baja"
                          : "success"
                      }
                    >
                      {inv.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <p className="text-[13px] text-ink-muted mt-1 tabular-nums">
                    {inv.billedDate} · Billed {formatINR(inv.billedTotal)} vs
                    expected {formatINR(inv.expectedTotal)}
                  </p>
                </div>

                {inv.holdAmount > 0 && (
                  <div className="text-right tabular-nums">
                    <p className="text-[12px] text-ink-muted">Variance</p>
                    <p className="font-serif text-[24px] font-semibold text-status-error leading-tight">
                      +{formatINR(inv.holdAmount)}
                    </p>
                  </div>
                )}
              </div>

              {inv.notes && (
                <p className="text-[13px] text-ink-muted bg-canvas rounded-[10px] p-3.5">
                  {inv.notes}
                </p>
              )}

              <div className="divide-y divide-hairline-soft">
                {inv.extractedItems.map((li) => (
                  <div
                    key={li.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-[14px] py-2.5"
                  >
                    <div>
                      <span className="font-medium text-ink">{li.name}</span>
                      {li.flagReason && (
                        <p className="text-[12px] text-status-error mt-0.5">
                          {li.flagReason}
                        </p>
                      )}
                    </div>
                    <span className="text-ink tabular-nums">
                      {li.billedQty} × {li.billedPackSize}
                      {li.billedPackUnit} @ {formatINR(li.billedUnitPrice)}
                    </span>
                  </div>
                ))}
              </div>

              {inv.status === "pending_audit" && canEditCatalog && (
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <Button
                    variant="accent"
                    size="md"
                    onClick={() => resolveInvoiceHold(inv.id)}
                  >
                    <Icon name="gpp_maybe" size={18} />
                    Flag Vendor &amp; Hold {formatINR(inv.holdAmount)}
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => resolveInvoiceUpdateCatalog(inv.id)}
                  >
                    Update Catalog &amp; Recalculate
                  </Button>
                </div>
              )}

              {inv.status !== "pending_audit" && inv.status !== "verified" && (
                <p className="text-[13px] text-status-success-text flex items-center gap-1.5">
                  <Icon name="check_circle" size={16} filled />
                  Resolved and synced with @ServAI Ops Chat and recipe BOMs.
                </p>
              )}
            </Card>
          ))}
        </div>
      )}

      {tab === "recipes" && (
        <div className="space-y-6 animate-in">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {state.recipes.map((recipe) => {
              const stats = computeRecipeMargin(recipe, state.ingredients);
              return (
                <Card
                  key={recipe.id}
                  featured={recipe.id === "rec-iced-oat"}
                  className="p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-mono text-ink-subtle">
                          {recipe.posItemId}
                        </p>
                        <h3 className="font-serif text-[22px] font-medium text-ink leading-snug mt-0.5">
                          {recipe.name}
                        </h3>
                      </div>
                      <span className="text-[15px] font-medium text-ink tabular-nums">
                        {formatINR(recipe.sellingPrice)}
                      </span>
                    </div>

                    <div className="mt-4 flex items-baseline justify-between">
                      <div>
                        <p className="text-[12px] text-ink-muted">
                          Gross margin
                        </p>
                        <p
                          className={cn(
                            "font-serif text-[36px] font-medium leading-none mt-1 tabular-nums",
                            stats.isBelowTarget
                              ? "text-status-error"
                              : "text-brand-primary-dark"
                          )}
                        >
                          {stats.marginPct.toFixed(1)}%
                        </p>
                      </div>
                      <Badge
                        tone={stats.isBelowTarget ? "error" : "success"}
                      >
                        Target {recipe.targetMarginPct}%
                      </Badge>
                    </div>

                    <div className="mt-4 pt-3 border-t border-hairline-soft space-y-1.5 text-[13px] tabular-nums">
                      {stats.breakdown.map((b) => (
                        <div
                          key={b.ingredientId}
                          className="flex items-center justify-between text-ink-muted"
                        >
                          <span>
                            {b.name} ({b.qty}
                            {b.baseUnit})
                          </span>
                          <span className="text-ink">
                            {formatINR(b.cost, 2)}
                          </span>
                        </div>
                      ))}
                      <div className="flex items-center justify-between text-ink-muted">
                        <span>Cup &amp; prep overhead</span>
                        <span className="text-ink">
                          {formatINR(recipe.overheadCost, 2)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-hairline-soft font-medium text-ink">
                        <span>Total COGS</span>
                        <span>{formatINR(stats.cogs, 2)}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {canEditCatalog && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-hairline-soft">
              <p className="text-[13px] text-ink-muted">
                Test instant BOM recalculation on Oat Milk unit cost:
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateIngredientCost("ing-oat", 210, 1000)}
                >
                  Reset 1L @ ₹210
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => updateIngredientCost("ing-oat", 210, 750)}
                >
                  Apply 750ml @ ₹210 (+33%)
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
