"use client";

import React, { useState } from "react";
import type { OpsMessage } from "@/lib/types";
import { useServAI } from "@/lib/store";
import { cn, formatINR } from "@/lib/utils";
import { Badge, Button } from "./ui/primitives";
import { BillPayModal } from "./bill-pay-modal";
import { Icon } from "./ui/icon";

export function ActionCard({ message }: { message: OpsMessage }) {
  const {
    state,
    approveOpsAction,
    rejectOpsAction,
    editOpsActionQty,
    resolveInvoiceUpdateCatalog,
  } = useServAI();
  const [editing, setEditing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [busyAction, setBusyAction] = useState<"approve" | "reject" | null>(
    null
  );

  const payload = message.actionCardPayload;
  const type = message.actionCardType;
  const status = message.actionStatus ?? "pending";
  const canApprove =
    state.activeRole === "founder" || state.activeRole === "manager";

  const initialQty =
    type === "inter_outlet_transfer"
      ? payload?.transferQty ?? 10
      : payload?.items?.[0]?.qty ?? 5;
  const [qtyDraft, setQtyDraft] = useState(String(initialQty));

  if (!type || !payload) return null;

  const isPO = type === "whatsapp_po";
  const isTransfer = type === "inter_outlet_transfer";
  const isInvoice = type === "invoice_variance";
  const linkedInvoice = isInvoice
    ? state.invoices.find((i) => i.id === payload.invoiceId)
    : undefined;
  const linkedNetPayable = linkedInvoice
    ? linkedInvoice.status === "catalog_updated"
      ? linkedInvoice.billedTotal
      : linkedInvoice.billedTotal - linkedInvoice.holdAmount
    : 7790;

  const handleSaveEdit = () => {
    const parsed = Number.parseInt(qtyDraft, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      editOpsActionQty(message.id, parsed);
    }
    setEditing(false);
  };

  const handleApprove = () => {
    setBusyAction("approve");
    setTimeout(() => {
      approveOpsAction(message.id);
      setBusyAction(null);
    }, 320);
  };

  const handleReject = () => {
    setBusyAction("reject");
    setTimeout(() => {
      rejectOpsAction(message.id);
      setBusyAction(null);
    }, 240);
  };

  return (
    /* Outer radius 20px, p-3 (12px) -> inner surface rounded-[8px] */
    <div
      className={cn(
        "mt-2.5 rounded-[20px] border bg-surface p-3 space-y-3 elevation-1 animate-in transition-colors",
        status === "pending" && isInvoice
          ? "border-status-warning"
          : status === "pending" && isTransfer
          ? "border-brand-secondary/55"
          : status === "pending"
          ? "border-brand-primary"
          : "border-hairline-soft bg-canvas/70"
      )}
    >
      {/* Header */}
      <div className="px-1 pt-0.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              "h-8 w-8 rounded-[8px] flex items-center justify-center shrink-0",
              isPO && "bg-brand-primary-light text-brand-primary-dark",
              isTransfer && "bg-brand-secondary-light text-brand-secondary-dark",
              isInvoice && "bg-status-warning-light text-status-warning-text"
            )}
          >
            <Icon
              name={isPO ? "send" : isTransfer ? "swap_horiz" : "warning"}
              size={18}
            />
          </div>
          <div>
            <p className="text-[14px] font-medium text-ink leading-snug">
              {isPO && "Draft WhatsApp Purchase Order"}
              {isTransfer && "Inter-Outlet Oat Milk Transfer"}
              {isInvoice && "Deccan Dairy Bill Discrepancy"}
            </p>
            <p className="text-[12px] text-ink-muted">
              {isPO && (
                <>
                  {payload.vendorName} ·{" "}
                  <span className="font-mono text-[11px]">{payload.poId}</span>
                </>
              )}
              {isTransfer &&
                `Koramangala → Indiranagar · Pickup ${payload.pickupDeadline}`}
              {isInvoice && (
                <>
                  <span className="font-mono text-[11px]">
                    {payload.invoiceNo}
                  </span>{" "}
                  · 750ml billed at 1L rate
                </>
              )}
            </p>
          </div>
        </div>

        <Badge
          tone={
            status === "approved"
              ? "success"
              : status === "rejected"
              ? "neutral"
              : status === "edited"
              ? "baja"
              : isInvoice
              ? "warning"
              : "aqua"
          }
        >
          {status === "pending"
            ? "Needs approval"
            : status === "approved"
            ? "Approved"
            : status === "edited"
            ? "Updated"
            : "Dismissed"}
        </Badge>
      </div>

      {/* Concentric inner panel: r_inner = 20 - 12 = 8px */}
      <div className="rounded-[8px] bg-canvas p-3 text-[13px] space-y-1">
        {isPO && payload.items && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-ink font-medium">
              {payload.items[0].name}
            </span>
            <span className="text-ink tabular-nums">
              {payload.items[0].qty} {payload.items[0].unit} ·{" "}
              <strong className="font-semibold">
                {formatINR(payload.totalAmount ?? 0)}
              </strong>
            </span>
          </div>
        )}
        {isTransfer && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-ink font-medium">
              {payload.ingredientName}
            </span>
            <span className="text-ink font-semibold tabular-nums">
              {payload.transferQty} {payload.transferUnit}
            </span>
          </div>
        )}
        {isInvoice && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-ink font-medium">Recommended payout hold</span>
            <span className="text-status-error font-semibold tabular-nums">
              Hold {formatINR(payload.holdAmount ?? 630)}
            </span>
          </div>
        )}
        {payload.impactSummary && (
          <p className="text-[12px] text-ink-muted leading-relaxed">
            {payload.impactSummary}
          </p>
        )}
      </div>

      {/* Inline quantity edit */}
      {editing && status === "pending" && !isInvoice && (
        <div className="px-1 flex items-center gap-2 animate-in">
          <input
            type="number"
            min={1}
            value={qtyDraft}
            onChange={(e) => setQtyDraft(e.target.value)}
            className="h-9 w-24 px-3 rounded-[8px] border border-hairline bg-surface text-[13px] text-ink tabular-nums"
          />
          <Button size="sm" variant="ink" onClick={handleSaveEdit}>
            Save qty
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </div>
      )}

      {/* Actions */}
      {status === "pending" ? (
        canApprove ? (
          <div className="px-1 pb-0.5 flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="accent"
              loading={busyAction === "approve"}
              disabled={busyAction !== null}
              className="min-h-[40px] sm:min-h-[34px] pl-3.5 pr-4"
              onClick={handleApprove}
            >
              {busyAction !== "approve" && <Icon name="check_circle" size={16} />}
              {isPO && "Approve & Send PO"}
              {isTransfer && "Approve Transfer"}
              {isInvoice &&
                `Flag & Hold ${formatINR(payload.holdAmount ?? 630)}`}
            </Button>

            {isInvoice && payload.invoiceId ? (
              <Button
                size="sm"
                variant="outline"
                disabled={busyAction !== null}
                className="min-h-[40px] sm:min-h-[34px]"
                onClick={() => resolveInvoiceUpdateCatalog(payload.invoiceId!)}
              >
                Update Catalog
              </Button>
            ) : (
              <Button
                size="sm"
                variant="tonal"
                disabled={busyAction !== null}
                className="min-h-[40px] sm:min-h-[34px]"
                onClick={() => setEditing((v) => !v)}
              >
                <Icon name="edit" size={16} />
                Edit
              </Button>
            )}

            <Button
              size="sm"
              variant="ghost"
              loading={busyAction === "reject"}
              disabled={busyAction !== null}
              className="min-h-[40px] sm:min-h-[34px] ml-auto"
              onClick={handleReject}
            >
              Dismiss
            </Button>
          </div>
        ) : (
          <p className="px-1 pb-0.5 text-[12px] text-ink-muted flex items-center gap-1.5">
            <Icon name="lock" size={14} className="text-ink-subtle" />
            Manager or Founder role required to approve.
          </p>
        )
      ) : (
        <div className="px-1 pb-0.5 flex flex-wrap items-center justify-between gap-2.5">
          <p className="text-[12px] text-status-success-text flex items-center gap-1.5">
            <Icon name="check_circle" size={16} filled />
            {message.resolutionNote}
          </p>

          {isInvoice &&
            linkedInvoice &&
            linkedInvoice.status !== "paid" &&
            canApprove && (
              <Button
                size="sm"
                variant="accent"
                onClick={() => setPaying(true)}
              >
                <Icon name="account_balance_wallet" size={16} />
                Pay {formatINR(linkedNetPayable)} via UPI / RazorpayX
              </Button>
            )}
        </div>
      )}

      {paying && linkedInvoice && (
        <BillPayModal
          invoice={linkedInvoice}
          onClose={() => setPaying(false)}
        />
      )}
    </div>
  );
}
