"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useServAI } from "@/lib/store";
import { answerServAIQuery } from "@/lib/ai-engine";
import type { OutletId } from "@/lib/types";
import { Button, Card } from "@/components/ui/primitives";
import { Icon, Spinner } from "@/components/ui/icon";
import { cn, downloadCSV, formatINR } from "@/lib/utils";

export default function FounderPnLPage() {
  const { state, simulateSaturdaySwiggyRush, resolveInvoiceHold } = useServAI();
  const [scope, setScope] = useState<OutletId | "all">("all");
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [simulatingRush, setSimulatingRush] = useState(false);
  const [qaHistory, setQaHistory] = useState<
    { q: string; a: string; followUp?: "transfer" | "po" | "invoice" }[]
  >([
    {
      q: "Why did Indiranagar food cost jump 2.4% this week?",
      a: "Deccan Dairy invoice DD/26-27/4812 billed 9 × 750ml Oat Milk at the 1L price (₹210, +33.3% unit cost, ₹630 variance). Combined with 2.5 packs of unmeasured oat milk variance and logged dairy/bakery waste, food cost rose to 31.8%.",
      followUp: "invoice",
    },
  ]);

  if (state.activeRole !== "founder") {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center space-y-4">
        <div className="h-12 w-12 rounded-[14px] bg-brand-secondary-light text-brand-secondary-dark flex items-center justify-center mx-auto">
          <Icon name="lock" size={22} />
        </div>
        <h1 className="font-serif text-[28px] font-medium text-ink">
          Founder-only Live P&amp;L
        </h1>
        <p className="text-[14px] text-ink-muted leading-relaxed">
          Multi-outlet isolation hides chain-wide net profit and salaries from{" "}
          {state.activeRole.replace("_", " ")} accounts.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-2.5">
          <Link href="/login">
            <Button variant="accent" size="md">
              Sign in as Founder
            </Button>
          </Link>
          <Link href="/ops/chat">
            <Button variant="outline" size="md">
              Back to Chat
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const scopedOutlets =
    scope === "all"
      ? state.outlets
      : state.outlets.filter((o) => o.id === scope);
  const totalSales = scopedOutlets.reduce((s, o) => s + o.todaySales, 0);
  const avgFoodCost =
    scopedOutlets.reduce((s, o) => s + o.foodCostPct, 0) / scopedOutlets.length;
  const avgLaborCost =
    scopedOutlets.reduce((s, o) => s + o.laborCostPct, 0) /
    scopedOutlets.length;
  const totalWaste = state.wasteLogs
    .filter((w) => scope === "all" || w.outletId === scope)
    .reduce((s, w) => s + w.costImpact, 0);
  const pendingInvoice = state.invoices.find(
    (i) => i.status === "pending_audit"
  );

  const leakFeed = [
    {
      id: "leak-1",
      title: "Deccan Dairy pack-size shrinkage (750ml billed as 1L)",
      meta: "Indiranagar · DD/26-27/4812 · +33.3% oat milk cost",
      impact: pendingInvoice ? 630 : 0,
      actionHref: "/inventory",
      actionLabel: pendingInvoice ? "Hold ₹630" : "Resolved",
    },
    {
      id: "leak-2",
      title: "Unmeasured oat milk variance",
      meta: "Indiranagar · 2.5 packs missing vs POS depletion",
      impact: 525,
      actionHref: "/inventory",
      actionLabel: "Inspect",
    },
    {
      id: "leak-3",
      title: "Logged bakery & dairy waste",
      meta: `${state.wasteLogs.length} voice-logged waste events`,
      impact: totalWaste,
      actionHref: "/staff/count",
      actionLabel: "Logs",
    },
  ];

  const handleRush = () => {
    setSimulatingRush(true);
    setTimeout(() => {
      simulateSaturdaySwiggyRush();
      setSimulatingRush(false);
    }, 520);
  };

  const handleAsk = (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = question.trim();
    if (!q || asking) return;
    setQuestion("");
    setAsking(true);
    setTimeout(() => {
      const reply = answerServAIQuery(q, state, scope);
      setQaHistory((prev) => [
        { q, a: reply.answer, followUp: reply.followUpType },
        ...prev,
      ]);
      setAsking(false);
    }, 480);
  };

  const handleExportTally = () => {
    downloadCSV(
      "serv-ai-tallyprime-gl-export.csv",
      [
        "InvoiceNo",
        "Date",
        "Vendor",
        "GLCode",
        "BaseAmountINR",
        "CGST_INR",
        "SGST_INR",
        "GSTRatePct",
        "OutletSplit",
        "BilledTotalINR",
        "HeldVarianceINR",
        "NetPayableINR",
        "Status",
        "UTRRef",
      ],
      state.invoices.map((inv) => {
        const base = inv.billedTotal / (1 + inv.gstRatePct / 100);
        const halfGst = (inv.billedTotal - base) / 2;
        const held = inv.status === "catalog_updated" ? 0 : inv.holdAmount;
        return [
          inv.invoiceNo,
          inv.billedDate,
          inv.vendorName,
          inv.extractedItems[0]?.glCode ?? "GL 5100 · Dairy & Alt-Milk",
          base.toFixed(2),
          halfGst.toFixed(2),
          halfGst.toFixed(2),
          inv.gstRatePct,
          inv.outletSplit,
          inv.billedTotal,
          held,
          inv.billedTotal - held,
          inv.status,
          inv.utrRef ?? "",
        ];
      })
    );
  };

  const handleExportPayroll = () => {
    downloadCSV(
      "serv-ai-payroll-export.csv",
      ["Name", "Role", "MonthlySalary", "DaysWorked", "OvertimeHours", "AdvancesTaken"],
      state.users
        .filter((u) => u.monthlySalary > 0)
        .map((u) => [
          u.fullName,
          u.roleLabel,
          u.monthlySalary,
          u.daysWorked ?? 15,
          u.overtimeHours ?? 0,
          u.advancesTaken ?? 0,
        ])
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-10 space-y-8 pb-32">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[32px] md:text-[40px] font-medium leading-tight text-ink">
            Live P&amp;L &amp; margin leaks
          </h1>
          <p className="text-[14px] text-ink-muted mt-1">
            Real-time COGS, labor, and rupee leaks without waiting 40 days for
            Tally.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="accent"
            size="md"
            loading={simulatingRush}
            onClick={handleRush}
          >
            {!simulatingRush && <Icon name="bolt" size={18} />}
            Simulate Saturday Swiggy Rush
            {state.rushSimulatedCount > 0 && ` (${state.rushSimulatedCount}x)`}
          </Button>
          <Button variant="outline" size="md" onClick={handleExportTally}>
            <Icon name="download" size={16} />
            Tally CSV
          </Button>
          <Button variant="tonal" size="md" onClick={handleExportPayroll}>
            <Icon name="download" size={16} />
            Payroll CSV
          </Button>
        </div>
      </div>

      {/* Outlet scope */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setScope("all")}
          className={cn(
            "h-9 px-4 rounded-full text-[13px] font-medium cursor-pointer transition-colors",
            scope === "all"
              ? "bg-ink text-white"
              : "bg-surface border border-hairline text-ink-muted hover:text-ink"
          )}
        >
          All 3 outlets
        </button>
        {state.outlets.map((o) => (
          <button
            key={o.id}
            onClick={() => setScope(o.id)}
            className={cn(
              "h-9 px-4 rounded-full text-[13px] font-medium cursor-pointer transition-colors",
              scope === o.id
                ? "bg-ink text-white"
                : "bg-surface border border-hairline text-ink-muted hover:text-ink"
            )}
          >
            {o.name}
          </button>
        ))}
      </div>

      {/* 3 KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card featured className="p-6 space-y-1.5">
          <p className="text-[13px] font-medium text-ink-muted">Live sales</p>
          <p className="font-serif text-[42px] font-medium leading-none text-ink tabular-nums pt-1">
            {formatINR(totalSales)}
          </p>
          <p className="text-[12px] text-status-success-text font-medium pt-1 tabular-nums">
            +14.2% vs last week
          </p>
        </Card>

        <Card className="p-6 space-y-1.5">
          <p className="text-[13px] font-medium text-ink-muted">Food cost</p>
          <p
            className={cn(
              "font-serif text-[42px] font-medium leading-none tabular-nums pt-1",
              avgFoodCost > 30 ? "text-status-error" : "text-ink"
            )}
          >
            {avgFoodCost.toFixed(1)}%
          </p>
          <p className="text-[12px] text-ink-muted pt-1 tabular-nums">
            Target 29.0%
          </p>
        </Card>

        <Card className="p-6 space-y-1.5">
          <p className="text-[13px] font-medium text-ink-muted">Labor cost</p>
          <p className="font-serif text-[42px] font-medium leading-none text-ink tabular-nums pt-1">
            {avgLaborCost.toFixed(1)}%
          </p>
          <p className="text-[12px] text-ink-muted pt-1 tabular-nums">
            Target ≤20.0%
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-[24px] font-medium text-ink">
              Ranked margin-leak feed
            </h2>
            <span className="text-[13px] font-medium text-status-error tabular-nums">
              {formatINR(leakFeed.reduce((s, l) => s + l.impact, 0))} recoverable
            </span>
          </div>

          <Card className="divide-y divide-hairline-soft">
            {leakFeed.map((leak, idx) => (
              <div
                key={leak.id}
                className="px-5 py-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span className="h-6 w-6 rounded-full bg-surface-tonal text-[12px] font-medium text-ink flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-ink">
                      {leak.title}
                    </p>
                    <p className="text-[12px] text-ink-muted mt-0.5">
                      {leak.meta}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={cn(
                      "text-[15px] font-semibold tabular-nums",
                      leak.impact > 0
                        ? "text-status-error"
                        : "text-status-success-text"
                    )}
                  >
                    {leak.impact > 0 ? `-${formatINR(leak.impact)}` : "₹0"}
                  </span>
                  {leak.id === "leak-1" && pendingInvoice ? (
                    <Button
                      size="sm"
                      variant="accent"
                      onClick={() => resolveInvoiceHold(pendingInvoice.id)}
                    >
                      Hold ₹630
                    </Button>
                  ) : (
                    <Link
                      href={leak.actionHref}
                      className="h-8 px-3 rounded-full bg-surface-tonal hover:bg-brand-primary-light text-[12px] font-medium text-ink inline-flex items-center gap-1 transition-colors"
                    >
                      {leak.actionLabel}
                      <Icon name="arrow_forward" size={14} />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </Card>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <h2 className="font-serif text-[24px] font-medium text-ink">
            Ask Serv AI
          </h2>

          {asking && (
            <Card className="p-4 space-y-2 animate-in">
              <div className="flex items-center gap-2 text-[12px] font-medium text-ink-muted">
                <Spinner size={13} className="text-brand-primary-dark" />
                Cross-checking POS, bills &amp; waste logs…
              </div>
              <div className="h-3.5 w-full rounded-full skeleton" />
              <div className="h-3.5 w-2/3 rounded-full skeleton" />
            </Card>
          )}

          <div className="space-y-3">
            {qaHistory.map((item, i) => (
              <Card key={i} className="p-4 space-y-2 animate-in">
                <p className="text-[13px] font-medium text-ink">{item.q}</p>
                <p className="text-[13px] text-ink-muted leading-relaxed">
                  {item.a}
                </p>
                {item.followUp && (
                  <Link
                    href={item.followUp === "invoice" ? "/inventory" : "/ops/chat"}
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-primary-dark hover:underline pt-0.5"
                  >
                    {item.followUp === "invoice"
                      ? "Resolve invoice variance"
                      : "Open action card"}
                    <Icon name="arrow_forward" size={14} />
                  </Link>
                )}
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Sticky Ask Serv AI Bar */}
      <div className="fixed bottom-16 md:bottom-4 left-0 right-0 md:left-[264px] lg:left-[276px] z-20 px-4 pointer-events-none">
        <div className="max-w-3xl mx-auto pointer-events-auto">
          <form
            onSubmit={handleAsk}
            className="rounded-[24px] bg-surface border border-hairline p-2 pl-4 flex items-center gap-2 elevation-3 focus-within:border-brand-primary-dark"
          >
            <Icon
              name="auto_awesome"
              size={18}
              className="text-brand-primary-dark"
            />
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder='Ask Serv AI: "Why did Indiranagar food cost jump 2.4%?"'
              className="flex-1 bg-transparent text-[14px] text-ink placeholder:text-ink-subtle outline-none min-h-[36px]"
            />
            <button
              type="submit"
              disabled={!question.trim() || asking}
              className="h-9 w-9 rounded-full bg-brand-accent text-white hover:bg-brand-accent-hover disabled:opacity-40 flex items-center justify-center shrink-0 cursor-pointer transition-all active:scale-95"
              aria-label="Ask Serv AI"
            >
              {asking ? (
                <Spinner size={15} />
              ) : (
                <Icon name="arrow_upward" size={18} />
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
