"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useServAI } from "@/lib/store";
import { ActionCard } from "@/components/action-card";
import { DemandForecastCard } from "@/components/demand-forecast";
import { PrepProgressCard } from "@/components/prep-progress-card";
import { Button } from "@/components/ui/primitives";
import { Icon, Spinner } from "@/components/ui/icon";
import { cn, formatINR } from "@/lib/utils";

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const FALLBACK_DICTATION =
  "Why did Indiranagar food cost jump 2.4% this week?";

export default function HomePage() {
  const router = useRouter();
  const { state, sendOpsChatMessage } = useServAI();
  const [mode, setMode] = useState<"pnl" | "ops">("pnl");
  const [query, setQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (fallbackTimerRef.current) window.clearTimeout(fallbackTimerRef.current);
    };
  }, []);

  const stopDictation = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (fallbackTimerRef.current) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    setListening(false);
  };

  const runFallbackDictation = () => {
    setListening(true);
    let idx = 0;
    const step = () => {
      idx += 4;
      if (idx >= FALLBACK_DICTATION.length) {
        setQuery(FALLBACK_DICTATION);
        setListening(false);
        fallbackTimerRef.current = null;
        return;
      }
      setQuery(FALLBACK_DICTATION.slice(0, idx));
      fallbackTimerRef.current = window.setTimeout(step, 55);
    };
    fallbackTimerRef.current = window.setTimeout(step, 180);
  };

  const toggleDictation = () => {
    if (listening) {
      stopDictation();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      runFallbackDictation();
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = "en-IN";
      rec.interimResults = true;
      rec.continuous = false;

      let heardAnything = false;
      rec.onresult = (event) => {
        heardAnything = true;
        const transcript = Array.from(event.results)
          .map((r) => r[0].transcript)
          .join(" ")
          .trim();
        if (transcript) setQuery(transcript);
      };
      rec.onerror = () => {
        recognitionRef.current = null;
        if (!heardAnything) {
          runFallbackDictation();
        } else {
          setListening(false);
        }
      };
      rec.onend = () => {
        recognitionRef.current = null;
        setListening(false);
      };

      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      runFallbackDictation();
    }
  };

  const totalSales = state.outlets.reduce((s, o) => s + o.todaySales, 0);
  const avgFoodCost =
    state.outlets.reduce((s, o) => s + o.foodCostPct, 0) / state.outlets.length;
  const avgLaborCost =
    state.outlets.reduce((s, o) => s + o.laborCostPct, 0) /
    state.outlets.length;
  const pendingInv = state.invoices.find((i) => i.status === "pending_audit");
  const recoverable =
    (pendingInv?.holdAmount ?? 0) +
    525 +
    state.wasteLogs.reduce((s, w) => s + w.costImpact, 0);

  const featuredTransfer = state.opsMessages.find(
    (m) => m.actionCardType === "inter_outlet_transfer"
  );
  const pendingCount = state.opsMessages.filter(
    (m) => m.actionCardType && m.actionStatus === "pending"
  ).length;

  const indOat =
    state.balances.find(
      (b) => b.outletId === "indiranagar" && b.ingredientId === "ing-oat"
    )?.onHandQty ?? 0;
  const korOat =
    state.balances.find(
      (b) => b.outletId === "koramangala" && b.ingredientId === "ing-oat"
    )?.onHandQty ?? 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q || submitting) return;
    setSubmitting(true);
    setTimeout(() => {
      sendOpsChatMessage(q);
      router.push("/ops/chat");
    }, 320);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-8 md:py-14 space-y-10">
      {/* Focused, specific editorial header — zero italics, balanced wrap */}
      <section className="max-w-[700px] mx-auto text-center space-y-4">
        <h1 className="font-serif text-[34px] md:text-[46px] font-medium leading-[1.08] tracking-[-0.02em] text-ink">
          Your AI operations manager.
        </h1>
        <p className="text-[15px] md:text-[16px] text-ink-muted max-w-[540px] mx-auto leading-relaxed">
          Connected to your POS. Watching stock, deliveries, prep, and shifts
          across every outlet.
        </p>

        <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
          <Link href="/ops/chat">
            <Button variant="accent" size="lg" className="pl-5 pr-5">
              Review {pendingCount > 0 ? `${pendingCount} open` : "ops"} actions
              <Icon name="arrow_forward" size={18} />
            </Button>
          </Link>
          <Link href="/staff/count">
            <Button variant="outline" size="lg">
              <Icon name="mic" size={18} />
              Try Voice Count
            </Button>
          </Link>
        </div>
      </section>

      {/* Enlarged AI Composer — concentric outer 24px / p-3 (12px) -> inner 12px */}
      <section className="max-w-[720px] mx-auto">
        <form
          onSubmit={handleSubmit}
          className="rounded-[24px] bg-surface border border-hairline p-3 elevation-2 focus-within:border-brand-primary-dark transition-colors space-y-3"
        >
          <textarea
            rows={2}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder={
              mode === "pnl"
                ? 'Why did Indiranagar food cost jump 2.4% this week?'
                : "Can Indiranagar survive Saturday lunch without transferring oat milk?"
            }
            className="w-full resize-none bg-transparent px-2 pt-1.5 text-[15px] text-ink placeholder:text-ink-subtle outline-none leading-relaxed"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-0.5">
            <div className="inline-flex items-center bg-toggle-track p-1 rounded-full">
              <button
                type="button"
                onClick={() => setMode("pnl")}
                className={cn(
                  "h-8 px-3 rounded-full text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-all",
                  mode === "pnl"
                    ? "bg-surface text-ink shadow-[0_1px_2px_rgba(20,36,38,0.08)]"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                <Icon name="search" size={16} />
                Ask P&amp;L
              </button>
              <button
                type="button"
                onClick={() => setMode("ops")}
                className={cn(
                  "h-8 px-3 rounded-full text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-all",
                  mode === "ops"
                    ? "bg-surface text-ink shadow-[0_1px_2px_rgba(20,36,38,0.08)]"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                <Icon name="auto_awesome" size={16} />
                @ServAI Ops
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {listening && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-status-error-light text-status-error text-[11px] font-medium animate-in">
                  <span className="h-2 w-2 rounded-full bg-status-error animate-pulse" />
                  Listening...
                </span>
              )}
              <button
                type="button"
                onClick={toggleDictation}
                title={listening ? "Stop listening" : "Dictate question"}
                aria-label={listening ? "Stop listening" : "Dictate question"}
                className={cn(
                  "h-9 w-9 rounded-full flex items-center justify-center cursor-pointer transition-all",
                  listening
                    ? "bg-status-error text-white mic-pulse"
                    : "text-ink-muted hover:text-ink hover:bg-surface-tonal"
                )}
              >
                <Icon name={listening ? "stop" : "mic"} size={18} />
              </button>
              <Link
                href="/staff/scan"
                className="h-9 w-9 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-tonal transition-colors"
                aria-label="Quick scan GST bill"
                title="Quick scan GST bill"
              >
                <Icon name="document_scanner" size={18} />
              </Link>
              <button
                type="submit"
                disabled={!query.trim() || submitting}
                className="h-9 w-9 rounded-full bg-brand-accent text-white hover:bg-brand-accent-hover disabled:opacity-45 flex items-center justify-center cursor-pointer transition-all active:scale-95"
                aria-label="Ask Serv AI"
              >
                {submitting ? (
                  <Spinner size={15} />
                ) : (
                  <Icon name="arrow_upward" size={18} />
                )}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Show the actual product: live interactive operations workbench */}
      <section className="rounded-[28px] bg-surface border border-hairline p-4 md:p-6 elevation-2 space-y-6">
        {/* Live metrics grouped cleanly with spacing (no nested box borders) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pb-6 border-b border-hairline-soft">
          <div>
            <p className="text-[12px] font-medium text-ink-muted">
              Live Sales · 3 outlets
            </p>
            <p className="font-serif text-[28px] md:text-[32px] font-medium text-ink leading-tight mt-1 tabular-nums">
              {formatINR(totalSales)}
            </p>
          </div>
          <div>
            <p className="text-[12px] font-medium text-ink-muted">
              Avg Food Cost
            </p>
            <p
              className={cn(
                "font-serif text-[28px] md:text-[32px] font-medium leading-tight mt-1 tabular-nums",
                avgFoodCost > 30 ? "text-status-error" : "text-ink"
              )}
            >
              {avgFoodCost.toFixed(1)}%
            </p>
          </div>
          <div>
            <p className="text-[12px] font-medium text-ink-muted">
              Avg Labor Cost
            </p>
            <p className="font-serif text-[28px] md:text-[32px] font-medium text-ink leading-tight mt-1 tabular-nums">
              {avgLaborCost.toFixed(1)}%
            </p>
          </div>
          <div>
            <p className="text-[12px] font-medium text-ink-muted">
              Recoverable Leaks
            </p>
            <p className="font-serif text-[28px] md:text-[32px] font-medium text-brand-accent leading-tight mt-1 tabular-nums">
              {formatINR(recoverable)}
            </p>
          </div>
        </div>

        {/* Live Action Card beside Outlet Watchlist */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-serif text-[20px] font-medium text-ink">
                Live approval card
              </h2>
              <Link
                href="/ops/chat"
                className="text-[13px] font-medium text-brand-primary-dark hover:underline inline-flex items-center gap-1"
              >
                Open thread
                <Icon name="arrow_forward" size={14} />
              </Link>
            </div>
            {featuredTransfer && <ActionCard message={featuredTransfer} />}
          </div>

          <div className="lg:col-span-5 lg:pl-6 lg:border-l lg:border-hairline-soft space-y-4">
            <h2 className="font-serif text-[20px] font-medium text-ink">
              Needs attention today
            </h2>
            <div className="divide-y divide-hairline-soft">
              <Link
                href="/inventory"
                className="py-3 first:pt-0 flex items-center justify-between gap-3 group"
              >
                <div>
                  <p className="text-[14px] font-medium text-ink group-hover:text-brand-primary-dark transition-colors">
                    Oat Milk stock imbalance
                  </p>
                  <p className="text-[12px] text-ink-muted tabular-nums">
                    Indiranagar {indOat} packs · Koramangala {korOat} packs
                  </p>
                </div>
                <Icon
                  name="arrow_forward"
                  size={16}
                  className="text-ink-muted group-hover:text-brand-primary-dark"
                />
              </Link>

              <Link
                href="/staff/scan"
                className="py-3 flex items-center justify-between gap-3 group"
              >
                <div>
                  <p className="text-[14px] font-medium text-ink group-hover:text-brand-primary-dark transition-colors">
                    Deccan Dairy pack mismatch
                  </p>
                  <p className="text-[12px] text-ink-muted tabular-nums">
                    {pendingInv
                      ? `750ml billed at 1L price · Hold ${formatINR(
                          pendingInv.holdAmount
                        )}`
                      : "Resolved and reconciled"}
                  </p>
                </div>
                <Icon
                  name="arrow_forward"
                  size={16}
                  className="text-ink-muted group-hover:text-brand-primary-dark"
                />
              </Link>

              <Link
                href="/staff/pay"
                className="py-3 last:pb-0 flex items-center justify-between gap-3 group"
              >
                <div>
                  <p className="text-[14px] font-medium text-ink group-hover:text-brand-primary-dark transition-colors">
                    Priya Shetty&apos;s salary khata
                  </p>
                  <p className="text-[12px] text-ink-muted tabular-nums">
                    14 days · 4.5 hrs OT · ₹2,000 advance taken
                  </p>
                </div>
                <Icon
                  name="arrow_forward"
                  size={16}
                  className="text-ink-muted group-hover:text-brand-primary-dark"
                />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Item-Level Demand Forecast (Story 02/08) */}
      <DemandForecastCard />

      {/* Dynamic Prep Progress Summary */}
      <PrepProgressCard />
    </div>
  );
}
