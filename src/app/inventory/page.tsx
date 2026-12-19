"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useServAI } from "@/lib/store";
import type { InvoiceRecord } from "@/lib/types";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { DemandForecastCard } from "@/components/demand-forecast";
import { PrepProgressCard } from "@/components/prep-progress-card";
import { BillPayModal } from "@/components/bill-pay-modal";
import { Icon } from "@/components/ui/icon";
import { cn, computeRecipeMargin, formatINR } from "@/lib/utils";

type InvTab = "stock" | "variance" | "invoices" | "recipes";

const GL_CODES = [
  "GL 5100 · Dairy & Alt-Milk",
  "GL 5120 · Coffee Beans",
  "GL 5200 · Bakery",
  "GL 5220 · Syrups & Dry",
];

const OUTLET_SPLITS = [
  "Indiranagar 100%",
  "Split 60% Indiranagar / 40% Koramangala",
  "Split 50% Indiranagar / 30% Koramangala / 20% HSR",
];

export default function InventoryPage() {
  const {
    state,
    currentOutlet,
    resolveInvoiceHold,
    resolveInvoiceUpdateCatalog,
    updateIngredientCost,
    updateInvoiceLineGL,
    updateInvoiceMeta,
  } = useServAI();
  const [tab, setTab] = useState<InvTab>("stock");
  const [payingInvoice, setPayingInvoice] = useState<InvoiceRecord | null>(null);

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
          {state.invoices.map((inv) => {
            const baseAmt = inv.billedTotal / (1 + inv.gstRatePct / 100);
            const halfGst = (inv.billedTotal - baseAmt) / 2;
            const effectiveHold =
              inv.status === "catalog_updated" ? 0 : inv.holdAmount;
            const netPayable = inv.billedTotal - effectiveHold;
            const readyToPay =
              inv.status === "flagged_hold" ||
              inv.status === "catalog_updated" ||
              inv.status === "verified";

            return (
              <Card
                key={inv.id}
                className={cn(
                  "p-5 space-y-4",
                  inv.status === "pending_audit" && "border-status-warning",
                  inv.status === "paid" && "border-status-success/60"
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
                          inv.status === "paid"
                            ? "success"
                            : inv.status === "pending_audit"
                            ? "warning"
                            : inv.status === "flagged_hold"
                            ? "error"
                            : inv.status === "catalog_updated"
                            ? "baja"
                            : "aqua"
                        }
                      >
                        {inv.status === "paid" ? (
                          <>
                            <span className="h-1.5 w-1.5 rounded-full bg-status-success" />
                            Paid · Synced to Tally
                          </>
                        ) : readyToPay ? (
                          "Pending Payout"
                        ) : (
                          "Needs Audit"
                        )}
                      </Badge>
                    </div>
                    <p className="text-[13px] text-ink-muted mt-1 tabular-nums">
                      {inv.billedDate} · UPI{" "}
                      <span className="font-mono text-[11px]">
                        {inv.vendorUpiId}
                      </span>
                      {inv.utrRef && (
                        <>
                          {" "}
                          · UTR{" "}
                          <span className="font-mono text-[11px]">
                            {inv.utrRef}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="text-right tabular-nums">
                    <p className="text-[12px] text-ink-muted">Billed total</p>
                    <p className="font-serif text-[26px] font-medium text-ink leading-tight">
                      {formatINR(inv.billedTotal)}
                    </p>
                  </div>
                </div>

                {inv.notes && (
                  <p className="text-[13px] text-ink-muted bg-canvas rounded-[10px] p-3.5">
                    {inv.notes}
                  </p>
                )}

                {/* Tax & Multi-Outlet Split Breakdown */}
                <div className="rounded-[12px] bg-canvas border border-hairline-soft p-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <div className="md:col-span-6 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px] tabular-nums">
                    <span>
                      <span className="text-ink-muted">Base:</span>{" "}
                      <strong className="font-medium text-ink">
                        {formatINR(baseAmt, 2)}
                      </strong>
                    </span>
                    <span>
                      <span className="text-ink-muted">
                        CGST {inv.gstRatePct / 2}%:
                      </span>{" "}
                      <strong className="font-medium text-ink">
                        {formatINR(halfGst, 2)}
                      </strong>
                    </span>
                    <span>
                      <span className="text-ink-muted">
                        SGST {inv.gstRatePct / 2}%:
                      </span>{" "}
                      <strong className="font-medium text-ink">
                        {formatINR(halfGst, 2)}
                      </strong>
                    </span>
                  </div>

                  <div className="md:col-span-6 flex flex-wrap items-center md:justify-end gap-2">
                    <select
                      aria-label="GST rate"
                      value={inv.gstRatePct}
                      onChange={(e) =>
                        updateInvoiceMeta(inv.id, {
                          gstRatePct: Number(e.target.value) as 5 | 18,
                        })
                      }
                      className="h-8 px-2.5 rounded-full border border-hairline bg-surface text-[12px] font-medium text-ink cursor-pointer"
                    >
                      <option value={5}>GST 5%</option>
                      <option value={18}>GST 18%</option>
                    </select>
                    <select
                      aria-label="Outlet split"
                      value={inv.outletSplit}
                      onChange={(e) =>
                        updateInvoiceMeta(inv.id, {
                          outletSplit: e.target.value,
                        })
                      }
                      className="h-8 px-2.5 rounded-full border border-hairline bg-surface text-[12px] font-medium text-ink cursor-pointer max-w-full"
                    >
                      {OUTLET_SPLITS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Line items with editable GL / Tally Ledger Codes */}
                <div className="divide-y divide-hairline-soft">
                  {inv.extractedItems.map((li) => (
                    <div
                      key={li.id}
                      className="flex flex-wrap items-center justify-between gap-2.5 text-[14px] py-3"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-ink">{li.name}</span>
                          <select
                            aria-label="Assign GL ledger code"
                            value={li.glCode}
                            onChange={(e) =>
                              updateInvoiceLineGL(inv.id, li.id, e.target.value)
                            }
                            className="h-7 px-2.5 rounded-full bg-brand-primary-light border border-brand-primary/45 text-brand-primary-dark text-[11px] font-medium cursor-pointer"
                          >
                            {GL_CODES.map((code) => (
                              <option key={code} value={code}>
                                {code}
                              </option>
                            ))}
                          </select>
                        </div>
                        {li.flagReason && (
                          <p className="text-[12px] text-status-error">
                            {li.flagReason}
                          </p>
                        )}
                      </div>
                      <span className="text-ink tabular-nums shrink-0">
                        {li.billedQty} × {li.billedPackSize}
                        {li.billedPackUnit} @ {formatINR(li.billedUnitPrice)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Net Payable Calculation + 1-Tap Bill Pay */}
                <div className="rounded-[12px] bg-canvas border border-hairline-soft px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-[13px] text-ink-muted tabular-nums">
                    Billed{" "}
                    <strong className="text-ink font-medium">
                      {formatINR(inv.billedTotal)}
                    </strong>{" "}
                    − Held Variance{" "}
                    <strong className="text-status-error font-medium">
                      {formatINR(effectiveHold)}
                    </strong>{" "}
                    ={" "}
                    <strong className="text-ink font-semibold">
                      Net Payable {formatINR(netPayable)}
                    </strong>
                  </div>

                  {inv.status === "pending_audit" && canEditCatalog && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="accent"
                        size="sm"
                        onClick={() => resolveInvoiceHold(inv.id)}
                      >
                        <Icon name="gpp_maybe" size={16} />
                        Flag &amp; Hold {formatINR(inv.holdAmount)}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => resolveInvoiceUpdateCatalog(inv.id)}
                      >
                        Update Catalog
                      </Button>
                    </div>
                  )}

                  {readyToPay && canEditCatalog && (
                    <Button
                      variant="accent"
                      size="sm"
                      onClick={() => setPayingInvoice(inv)}
                    >
                      <Icon name="account_balance_wallet" size={16} />
                      Pay {formatINR(netPayable)} via UPI / RazorpayX
                    </Button>
                  )}

                  {inv.status === "paid" && (
                    <span className="text-[12px] font-medium text-status-success-text flex items-center gap-1.5 tabular-nums">
                      <Icon name="check_circle" size={16} filled />
                      Paid {inv.paidAt} · {inv.utrRef}
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {payingInvoice && (
        <BillPayModal
          invoice={
            state.invoices.find((i) => i.id === payingInvoice.id) ??
            payingInvoice
          }
          onClose={() => setPayingInvoice(null)}
        />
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
