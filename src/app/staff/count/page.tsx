"use client";

import React, { useState } from "react";
import { useServAI } from "@/lib/store";
import type { ParsedCountItem, StorageZone } from "@/lib/types";
import {
  parseHinglishVoiceInput,
  SAMPLE_HINGLISH_UTTERANCE,
  EXTRA_SAMPLE_UTTERANCES,
} from "@/lib/hinglish-parser";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import { cn, formatINR } from "@/lib/utils";

const ZONES: StorageZone[] = [
  "Walk-in Chiller",
  "Dry Store",
  "Espresso Bar",
  "Bakery Display",
];

export default function VoiceStockCountPage() {
  const { state, currentOutlet, commitVoiceCount } = useServAI();
  const [zone, setZone] = useState<StorageZone>("Walk-in Chiller");
  const [isListening, setIsListening] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [parsedItems, setParsedItems] = useState<ParsedCountItem[]>([]);
  const [commitBanner, setCommitBanner] = useState<string | null>(null);

  const runSimulation = (utterance: string) => {
    setIsListening(true);
    setCommitBanner(null);
    setTranscript("");
    setTimeout(() => {
      setTranscript(utterance);
      const parsed = parseHinglishVoiceInput(utterance, state.ingredients);
      setParsedItems(parsed);
      setIsListening(false);
    }, 1050);
  };

  const handleParseTyped = () => {
    if (!transcript.trim()) return;
    setParsedItems(parseHinglishVoiceInput(transcript, state.ingredients));
    setCommitBanner(null);
  };

  const updateQty = (id: string, delta: number) => {
    setParsedItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, qty: Math.max(0, +(item.qty + delta).toFixed(1)) }
          : item
      )
    );
  };

  const toggleWaste = (id: string) => {
    setParsedItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              isWaste: !item.isWaste,
              wasteReason: !item.isWaste ? "Logged via voice count" : undefined,
            }
          : item
      )
    );
  };

  const confirmUnit = (id: string, unit: string) => {
    setParsedItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              unitLabel: unit,
              needsUnitConfirmation: false,
              confidence: 96,
            }
          : item
      )
    );
  };

  const removeItem = (id: string) => {
    setParsedItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleConfirmCount = () => {
    if (parsedItems.length === 0) return;
    setCommitting(true);
    setTimeout(() => {
      const result = commitVoiceCount(zone, parsedItems);
      setCommitting(false);
      setCommitBanner(
        result.queued
          ? `Offline: ${parsedItems.length} item(s) queued for ${zone}. Tap Sync in the top bar once connected.`
          : `Updated ${currentOutlet.name} · ${zone} (${parsedItems.length} item${
              parsedItems.length > 1 ? "s" : ""
            })${
              result.wasteCost > 0
                ? ` · ${formatINR(result.wasteCost)} logged to waste.`
                : "."
            }`
      );
      setParsedItems([]);
    }, 420);
  };

  const zoneBalances = state.balances.filter(
    (b) => b.outletId === currentOutlet.id && b.storageZone === zone
  );

  return (
    <div className="max-w-3xl mx-auto px-4 py-5 md:py-10 space-y-6 md:space-y-8 overflow-x-hidden">
      <div>
        <h1 className="font-serif text-[30px] md:text-[36px] font-medium leading-tight text-ink">
          Voice stock count
        </h1>
        <p className="text-[14px] text-ink-muted mt-1">
          Speak counts and waste in Hindi, English, Hinglish, Kannada, or Tamil.
        </p>
      </div>

      {/* Storage Zone Pills */}
      <div className="flex flex-wrap gap-2">
        {ZONES.map((z) => (
          <button
            key={z}
            onClick={() => setZone(z)}
            className={cn(
              "min-h-[40px] px-4 rounded-full text-[13px] font-medium transition-colors cursor-pointer border",
              zone === z
                ? "bg-ink text-white border-ink"
                : "bg-surface text-ink-muted border-hairline hover:text-ink hover:border-brand-primary"
            )}
          >
            {z}
          </button>
        ))}
      </div>

      {commitBanner && (
        <div className="rounded-[12px] bg-status-success-light border border-status-success/45 px-4 py-3 text-[13px] text-status-success-text flex items-center gap-2 animate-in">
          <Icon
            name={state.isOfflineMode ? "wifi_off" : "check_circle"}
            size={18}
            filled
          />
          {commitBanner}
        </div>
      )}

      {/* Enlarged Voice Recorder Feature — outer 24px / p-4 */}
      <Card className="rounded-[24px] p-5 md:p-6 space-y-6 elevation-2">
        <div className="flex flex-col items-center text-center py-4 space-y-4">
          <button
            onClick={() => runSimulation(SAMPLE_HINGLISH_UTTERANCE)}
            disabled={isListening}
            className={cn(
              "h-24 w-24 rounded-full bg-brand-accent hover:bg-brand-accent-hover text-white flex items-center justify-center cursor-pointer transition-all active:scale-95",
              isListening && "mic-pulse"
            )}
            aria-label="Tap to speak voice count"
          >
            {isListening ? (
              <div className="flex items-center gap-1 h-7">
                {[0, 120, 240, 360, 480].map((delay) => (
                  <span
                    key={delay}
                    className="w-1 h-full rounded-full bg-white wave-bar"
                    style={{ animationDelay: `${delay}ms` }}
                  />
                ))}
              </div>
            ) : (
              <Icon name="mic" size={32} />
            )}
          </button>

          <div>
            <p className="font-serif text-[20px] font-medium text-ink">
              {isListening
                ? "Listening and parsing SKUs…"
                : "Tap microphone to count"}
            </p>
            <p className="text-[13px] text-ink-muted mt-0.5">
              Or trigger the Hinglish chiller sample below
            </p>
          </div>

          <Button
            variant="aqua"
            size="thumb"
            onClick={() => runSimulation(SAMPLE_HINGLISH_UTTERANCE)}
            disabled={isListening}
          >
            <Icon name="auto_awesome" size={18} />
            Simulate Hinglish Voice Input
          </Button>
        </div>

        {/* Live transcript input */}
        <div className="pt-4 border-t border-hairline-soft space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-[12px] font-medium text-ink-muted">
              Transcript
            </label>
            <div className="flex gap-1.5">
              {EXTRA_SAMPLE_UTTERANCES.slice(1).map((u, idx) => (
                <button
                  key={idx}
                  onClick={() => runSimulation(u)}
                  disabled={isListening}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-surface-tonal hover:bg-brand-primary-light text-ink-muted hover:text-brand-primary-dark cursor-pointer transition-colors"
                >
                  Sample {idx + 2}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <input
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder='e.g. "Chiller mein 18 litre regular milk, 9 packet oat milk, aur 2 croissant stale waste"'
              className="flex-1 h-11 px-3.5 rounded-[10px] border border-hairline bg-canvas text-[14px] text-ink placeholder:text-ink-subtle"
            />
            <Button
              variant="ink"
              size="md"
              className="h-11"
              onClick={handleParseTyped}
              disabled={!transcript.trim()}
            >
              Parse
            </Button>
          </div>
        </div>
      </Card>

      {/* Parsed Editable Cards */}
      {parsedItems.length > 0 && (
        <section className="space-y-3 animate-in">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-[22px] font-medium text-ink">
              Review parsed items
            </h2>
            <span className="text-[13px] text-ink-muted tabular-nums">
              {parsedItems.length} item{parsedItems.length > 1 ? "s" : ""}
            </span>
          </div>

          <div className="space-y-3">
            {parsedItems.map((item) => (
              <Card
                key={item.id}
                className={cn(
                  "p-4 space-y-3",
                  item.needsUnitConfirmation
                    ? "border-status-warning bg-status-warning-light/25"
                    : item.isWaste
                    ? "border-status-error/40"
                    : "border-hairline"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[15px] font-medium text-ink">
                        {item.ingredientName}
                      </p>
                      <Badge tone={item.isWaste ? "error" : "aqua"}>
                        {item.isWaste ? "Waste" : "Stock"}
                      </Badge>
                      {item.needsUnitConfirmation && (
                        <Badge tone="warning">
                          <Icon name="warning" size={14} />
                          Confirm unit
                        </Badge>
                      )}
                    </div>
                    <p className="text-[12px] text-ink-muted mt-0.5 tabular-nums">
                      &ldquo;{item.rawFragment}&rdquo; · {item.confidence}% match
                    </p>
                  </div>

                  <button
                    onClick={() => removeItem(item.id)}
                    className="h-8 w-8 rounded-full flex items-center justify-center text-ink-muted hover:text-status-error hover:bg-status-error-light cursor-pointer"
                    aria-label="Remove item"
                  >
                    <Icon name="delete" size={18} />
                  </button>
                </div>

                {item.needsUnitConfirmation && (
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="text-status-warning-text font-medium">
                      Map &ldquo;{item.unitLabel}&rdquo; to:
                    </span>
                    {["pack (1L)", "case (12L)"].map((u) => (
                      <button
                        key={u}
                        onClick={() => confirmUnit(item.id, u.split(" ")[0])}
                        className="px-2.5 py-1 rounded-full bg-surface border border-status-warning text-ink text-[12px] font-medium cursor-pointer hover:bg-status-warning-light"
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateQty(item.id, -1)}
                      className="h-10 w-10 rounded-[10px] border border-hairline bg-canvas flex items-center justify-center text-ink hover:bg-surface-tonal cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Icon name="remove" size={18} />
                    </button>
                    <div className="min-w-[84px] text-center tabular-nums">
                      <span className="font-serif text-[20px] font-medium text-ink">
                        {item.qty}
                      </span>
                      <span className="text-[12px] text-ink-muted ml-1">
                        {item.unitLabel}
                      </span>
                    </div>
                    <button
                      onClick={() => updateQty(item.id, 1)}
                      className="h-10 w-10 rounded-[10px] border border-hairline bg-canvas flex items-center justify-center text-ink hover:bg-surface-tonal cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Icon name="add" size={18} />
                    </button>
                  </div>

                  <button
                    onClick={() => toggleWaste(item.id)}
                    className={cn(
                      "min-h-[40px] px-3.5 rounded-full text-[13px] font-medium border cursor-pointer transition-colors",
                      item.isWaste
                        ? "bg-status-error-light border-status-error/35 text-status-error"
                        : "bg-canvas border-hairline text-ink-muted hover:text-ink"
                    )}
                  >
                    {item.isWaste ? "Logged as waste" : "Mark as waste"}
                  </button>
                </div>
              </Card>
            ))}
          </div>

          <Button
            variant="accent"
            size="thumb"
            loading={committing}
            className="w-full"
            onClick={handleConfirmCount}
          >
            {!committing && <Icon name="check_circle" size={18} />}
            {state.isOfflineMode
              ? `Queue ${parsedItems.length} item(s) offline`
              : `Confirm & update ${zone}`}
          </Button>
        </section>
      )}

      {/* Current On-Hand Reference */}
      <section className="space-y-3">
        <h2 className="font-serif text-[22px] font-medium text-ink">
          Current {zone} stock
        </h2>
        <Card className="divide-y divide-hairline-soft overflow-hidden">
          {zoneBalances.map((b) => {
            const ing = state.ingredients.find((i) => i.id === b.ingredientId);
            if (!ing) return null;
            const low = b.onHandQty < ing.parLevel * 0.5;
            return (
              <div
                key={`${b.outletId}-${b.ingredientId}`}
                className="px-5 py-3 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-[14px] font-medium text-ink">{ing.name}</p>
                  <p className="text-[12px] text-ink-muted tabular-nums">
                    Par {ing.parLevel} {ing.defaultPackUnit} · {b.lastCountedAt}
                  </p>
                </div>
                <span
                  className={cn(
                    "font-serif text-[17px] font-medium tabular-nums",
                    low ? "text-status-error" : "text-ink"
                  )}
                >
                  {b.onHandQty} {ing.defaultPackUnit}
                </span>
              </div>
            );
          })}
          {zoneBalances.length === 0 && (
            <p className="px-5 py-4 text-[13px] text-ink-muted">
              No items mapped to {zone} yet.
            </p>
          )}
        </Card>
      </section>
    </div>
  );
}
