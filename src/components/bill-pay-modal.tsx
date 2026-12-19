"use client";

import React, { useEffect, useState } from "react";
import type { InvoiceRecord } from "@/lib/types";
import { useServAI } from "@/lib/store";
import { Button, Badge } from "./ui/primitives";
import { Icon, Spinner } from "./ui/icon";
import { formatINR } from "@/lib/utils";

export function BillPayModal({
  invoice,
  onClose,
}: {
  invoice: InvoiceRecord;
  onClose: () => void;
}) {
  const { payInvoiceBill } = useServAI();
  const [stage, setStage] = useState<"confirm" | "processing" | "done">(
    "confirm"
  );
  const [utr, setUtr] = useState<string>("");

  const netPayable =
    invoice.status === "catalog_updated"
      ? invoice.billedTotal
      : invoice.billedTotal - invoice.holdAmount;

  useEffect(() => {
    if (invoice.status === "paid" && invoice.utrRef) {
      setUtr(invoice.utrRef);
      setStage("done");
    }
  }, [invoice.status, invoice.utrRef]);

  const handleConfirmPay = () => {
    setStage("processing");
    setTimeout(() => {
      const res = payInvoiceBill(invoice.id);
      setUtr(res.utrRef);
      setStage("done");
    }, 950);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/40 backdrop-blur-[2px] p-0 sm:p-4">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative w-full sm:max-w-md bg-surface rounded-t-[24px] sm:rounded-[24px] border border-hairline p-5 space-y-4 elevation-3 animate-in">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif text-[22px] font-medium text-ink">
              {stage === "done"
                ? "Payment settled"
                : "Pay approved bill"}
            </h3>
            <p className="text-[12px] text-ink-muted">
              {invoice.vendorName} ·{" "}
              <span className="font-mono text-[11px]">{invoice.invoiceNo}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-full flex items-center justify-center text-ink-muted hover:bg-surface-tonal cursor-pointer"
            aria-label="Close"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        {stage === "processing" ? (
          <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
            <Spinner size={28} className="text-brand-accent" />
            <p className="text-[14px] font-medium text-ink">
              Settling {formatINR(netPayable)} via UPI / RazorpayX…
            </p>
            <p className="text-[12px] text-ink-muted font-mono">
              {invoice.vendorUpiId}
            </p>
          </div>
        ) : stage === "done" ? (
          <div className="space-y-4">
            <div className="rounded-[12px] bg-status-success-light border border-status-success/45 p-4 flex items-center gap-3">
              <Icon
                name="check_circle"
                size={24}
                filled
                className="text-status-success-text"
              />
              <div>
                <p className="text-[14px] font-medium text-status-success-text">
                  Paid · Synced to Tally
                </p>
                <p className="text-[12px] text-ink-muted tabular-nums">
                  {formatINR(netPayable)} settled to{" "}
                  <span className="font-mono">{invoice.vendorUpiId}</span>
                </p>
              </div>
            </div>

            <div className="rounded-[10px] bg-canvas p-3.5 space-y-2 text-[13px] tabular-nums">
              <div className="flex justify-between">
                <span className="text-ink-muted">UTR Reference</span>
                <span className="font-mono font-medium text-ink">{utr}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Outlet Split</span>
                <span className="text-ink font-medium">
                  {invoice.outletSplit}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">GL Code</span>
                <span className="text-ink">
                  {invoice.extractedItems[0]?.glCode ?? "GL 5100 · Dairy"}
                </span>
              </div>
            </div>

            <Button variant="ink" size="thumb" className="w-full" onClick={onClose}>
              Done
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-[12px] bg-canvas p-4 space-y-2 text-[13px] tabular-nums">
              <div className="flex justify-between">
                <span className="text-ink-muted">Billed Total</span>
                <span className="text-ink">
                  {formatINR(invoice.billedTotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Held Variance</span>
                <span className="text-status-error">
                  -{formatINR(
                    invoice.status === "catalog_updated" ? 0 : invoice.holdAmount
                  )}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-hairline-soft text-[15px] font-semibold text-ink">
                <span>Net Payable</span>
                <span>{formatINR(netPayable)}</span>
              </div>
            </div>

            <div className="rounded-[10px] border border-hairline-soft px-3.5 py-2.5 flex items-center justify-between text-[13px]">
              <span className="text-ink-muted">Vendor UPI ID</span>
              <span className="font-mono font-medium text-ink">
                {invoice.vendorUpiId}
              </span>
            </div>

            <div className="flex items-center justify-between text-[12px] text-ink-muted px-0.5">
              <span>{invoice.outletSplit}</span>
              <Badge tone="aqua">GST {invoice.gstRatePct}%</Badge>
            </div>

            <Button
              variant="accent"
              size="thumb"
              className="w-full"
              onClick={handleConfirmPay}
            >
              <Icon name="account_balance_wallet" size={18} />
              Confirm &amp; Pay {formatINR(netPayable)}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
