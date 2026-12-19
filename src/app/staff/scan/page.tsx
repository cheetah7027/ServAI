"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { useServAI } from "@/lib/store";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import { cn, computeRecipeMargin, formatINR } from "@/lib/utils";

export default function InvoiceScanPage() {
  const {
    state,
    resolveInvoiceHold,
    resolveInvoiceUpdateCatalog,
  } = useServAI();
  const [scanState, setScanState] = useState<"idle" | "scanning" | "parsed">(
    "idle"
  );
  const [progress, setProgress] = useState(0);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const invoice = state.invoices.find((i) => i.id === "inv-dd-4812")!;
  const icedOat = state.recipes.find((r) => r.id === "rec-iced-oat")!;
  const currentMargin = computeRecipeMargin(icedOat, state.ingredients);

  const simulatedIngredients = state.ingredients.map((i) =>
    i.id === "ing-oat"
      ? { ...i, defaultPackSize: 750, currentPackCost: 210 }
      : i
  );
  const simulatedMargin = computeRecipeMargin(icedOat, simulatedIngredients);

  const triggerScan = (label?: string) => {
    if (label) setUploadedFileName(label);
    setActionToast(null);
    setScanState("scanning");
    setProgress(18);
    setTimeout(() => setProgress(54), 450);
    setTimeout(() => setProgress(88), 1050);
    setTimeout(() => {
      setProgress(100);
      setScanState("parsed");
    }, 1500);
  };

  const handleHold = () => {
    resolveInvoiceHold(invoice.id);
    setActionToast(
      `Flagged Deccan Dairy and placed ${formatINR(
        invoice.holdAmount
      )} on hold pending credit note.`
    );
  };

  const handleUpdateCatalog = () => {
    resolveInvoiceUpdateCatalog(invoice.id);
    setActionToast(
      "Catalog updated to 750ml Oat Milk at ₹210. Recipe margins recalculated."
    );
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-5 md:py-10 space-y-6 md:space-y-8 overflow-x-hidden">
      <div>
        <h1 className="font-serif text-[30px] md:text-[36px] font-medium leading-tight text-ink">
          Scan vendor GST bill
        </h1>
        <p className="text-[14px] text-ink-muted mt-1">
          Catches pack-size shrinkage and rate hikes before payout. Fields under
          85% OCR confidence are flagged for review.
        </p>
      </div>

      {/* Viewfinder — outer 24px / p-4 (16px) -> inner 8px */}
      <Card className="rounded-[24px] p-4 space-y-4 elevation-2">
        <div className="relative h-56 rounded-[8px] bg-ink overflow-hidden flex items-center justify-center">
          <div className="absolute inset-5 pointer-events-none">
            <div className="absolute top-0 left-0 h-6 w-6 border-t-2 border-l-2 border-brand-primary rounded-tl-[6px]" />
            <div className="absolute top-0 right-0 h-6 w-6 border-t-2 border-r-2 border-brand-primary rounded-tr-[6px]" />
            <div className="absolute bottom-0 left-0 h-6 w-6 border-b-2 border-l-2 border-brand-primary rounded-bl-[6px]" />
            <div className="absolute bottom-0 right-0 h-6 w-6 border-b-2 border-r-2 border-brand-primary rounded-br-[6px]" />
          </div>

          {scanState === "scanning" && (
            <div className="absolute left-5 right-5 top-5 h-0.5 bg-brand-primary shadow-[0_0_12px_#85CED1] scan-beam" />
          )}

          <div className="text-center px-6 space-y-2 relative z-10">
            <div className="h-12 w-12 rounded-full bg-white/10 text-brand-primary flex items-center justify-center mx-auto">
              <Icon
                name={scanState === "scanning" ? "auto_awesome" : "description"}
                size={24}
              />
            </div>
            <p className="text-[14px] font-medium text-white">
              {scanState === "idle" && "Align thermal or paper GST bill inside"}
              {scanState === "scanning" && "Reading thermal bill and matching SKUs…"}
              {scanState === "parsed" && (
                <>
                  Parsed{" "}
                  <span className="font-mono text-[13px]">
                    {invoice.invoiceNo}
                  </span>{" "}
                  ({uploadedFileName ?? "Sample bill"})
                </>
              )}
            </p>
          </div>
        </div>

        {/* OCR Progress Bar */}
        {scanState === "scanning" && (
          <div className="px-1 space-y-1.5 animate-in">
            <div className="h-1.5 w-full rounded-full bg-surface-tonal overflow-hidden">
              <div
                className="h-full bg-brand-primary-dark rounded-full transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-[12px] text-ink-muted tabular-nums">
              {progress < 50
                ? "Enhancing crumpled crease contrast…"
                : progress < 85
                ? "Extracting line items & GST rates…"
                : "Comparing pack sizes against catalog…"}
            </p>
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*,application/pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) triggerScan(f.name);
          }}
        />

        <div className="flex flex-col sm:flex-row gap-2.5">
          <Button
            variant="accent"
            size="thumb"
            loading={scanState === "scanning"}
            className="flex-1"
            onClick={() => triggerScan("deccan-dairy-bill.jpg")}
          >
            {scanState !== "scanning" && <Icon name="photo_camera" size={18} />}
            {scanState === "scanning"
              ? "Scanning bill…"
              : "Scan Sample Deccan Dairy Bill"}
          </Button>
          <Button
            variant="outline"
            size="thumb"
            onClick={() => fileRef.current?.click()}
            disabled={scanState === "scanning"}
          >
            <Icon name="upload" size={18} />
            Upload Photo
          </Button>
        </div>
      </Card>

      {actionToast && (
        <div className="rounded-[12px] bg-brand-primary-light border border-brand-primary px-4 py-3 text-[13px] text-ink flex items-center justify-between gap-3 animate-in">
          <span className="flex items-center gap-2">
            <Icon
              name="check_circle"
              size={18}
              filled
              className="text-brand-primary-dark"
            />
            {actionToast}
          </span>
          <Link
            href="/inventory"
            className="text-[13px] font-medium text-brand-primary-dark underline shrink-0"
          >
            Audit Queue
          </Link>
        </div>
      )}

      {scanState === "parsed" && (
        <div className="space-y-5 animate-in">
          {/* Margin leak summary */}
          <Card className="p-4 border-status-warning bg-status-warning-light/40 space-y-3">
            <div className="px-1 flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Icon
                  name="gpp_maybe"
                  size={22}
                  className="text-status-warning-text"
                />
                <div>
                  <p className="text-[15px] font-medium text-ink">
                    Pack-size mismatch flagged (+33.3% unit cost)
                  </p>
                  <p className="text-[12px] text-ink-muted">
                    {invoice.vendorName} ·{" "}
                    <span className="font-mono text-[11px]">
                      {invoice.invoiceNo}
                    </span>
                  </p>
                </div>
              </div>
              <Badge tone="error">Hold {formatINR(invoice.holdAmount)}</Badge>
            </div>

            <div className="rounded-[8px] bg-surface p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-medium text-ink">
                  Iced Oat Latte margin impact (₹260)
                </p>
                <p className="text-[12px] text-ink-muted mt-0.5 tabular-nums">
                  Oat milk ₹0.21/ml → ₹0.28/ml (+₹14.00/cup) · ~59% net after
                  waste &amp; Swiggy
                </p>
              </div>
              <div className="flex items-center gap-2 font-serif tabular-nums">
                <span className="text-[18px] text-ink-muted">
                  {currentMargin.marginPct.toFixed(1)}%
                </span>
                <Icon
                  name="arrow_forward"
                  size={18}
                  className="text-status-error"
                />
                <span className="text-[22px] font-semibold text-status-error">
                  {simulatedMargin.marginPct.toFixed(1)}%
                </span>
              </div>
            </div>
          </Card>

          {/* Line items */}
          <Card className="p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif text-[22px] font-medium text-ink">
                Extracted line items
              </h2>
              <p className="text-[13px] text-ink-muted tabular-nums">
                Billed {formatINR(invoice.billedTotal)} vs expected{" "}
                {formatINR(invoice.expectedTotal)}
              </p>
            </div>

            <div className="divide-y divide-hairline-soft">
              {invoice.extractedItems.map((li) => (
                <div
                  key={li.id}
                  className={cn(
                    "py-3.5 space-y-1.5",
                    li.flagged && "bg-status-warning-light/30 -mx-5 px-5"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-medium text-ink">
                        {li.name}
                      </span>
                      {li.confidence < 85 && (
                        <Badge tone="warning">
                          <Icon name="warning" size={14} />
                          {li.confidence}% OCR · Verify
                        </Badge>
                      )}
                    </div>
                    <span className="text-[14px] text-ink tabular-nums">
                      {li.billedQty} ×{" "}
                      <span
                        className={cn(
                          li.flagged &&
                            "px-1.5 py-0.5 rounded bg-status-warning text-ink font-semibold"
                        )}
                      >
                        {li.billedPackSize}
                        {li.billedPackUnit}
                      </span>{" "}
                      @ {formatINR(li.billedUnitPrice)}
                    </span>
                  </div>
                  {li.flagReason && (
                    <p className="text-[12px] text-status-error">
                      {li.flagReason}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
              {invoice.status === "pending_audit" ? (
                <>
                  <Button
                    variant="accent"
                    size="thumb"
                    className="flex-1"
                    onClick={handleHold}
                  >
                    <Icon name="gpp_maybe" size={18} />
                    Flag Vendor &amp; Hold {formatINR(invoice.holdAmount)}
                  </Button>
                  <Button
                    variant="outline"
                    size="thumb"
                    className="flex-1"
                    onClick={handleUpdateCatalog}
                  >
                    Update Catalog &amp; Recalculate
                  </Button>
                </>
              ) : (
                <div className="w-full rounded-[10px] bg-status-success-light border border-status-success/45 px-4 py-3 text-[13px] text-status-success-text flex items-center gap-2">
                  <Icon name="check_circle" size={18} filled />
                  Resolved as{" "}
                  <strong className="font-semibold">
                    {invoice.status === "flagged_hold"
                      ? `Flagged & ${formatINR(invoice.holdAmount)} held`
                      : "Catalog Updated"}
                  </strong>
                  .
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
