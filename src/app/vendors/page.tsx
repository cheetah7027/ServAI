"use client";

import React, { useState } from "react";
import { useServAI } from "@/lib/store";
import type { PurchaseOrder } from "@/lib/types";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import { cn, formatINR } from "@/lib/utils";

const STATUS_META: Record<
  PurchaseOrder["status"],
  {
    label: string;
    tone: "warning" | "aqua" | "baja" | "success";
  }
> = {
  draft: { label: "Draft (Needs Approval)", tone: "warning" },
  sent_whatsapp: { label: "Sent on WhatsApp", tone: "aqua" },
  vendor_confirmed: { label: "Vendor Confirmed", tone: "baja" },
  delivered: { label: "Delivered", tone: "success" },
};

export default function VendorsPage() {
  const {
    state,
    currentOutlet,
    addVendor,
    updateDraftPOQty,
    switchPOVendor,
    approveAndSendPO,
    confirmPOVendor,
    markPODelivered,
  } = useServAI();

  const [modalOpen, setModalOpen] = useState(false);
  const [vendorName, setVendorName] = useState("");
  const [vendorPhone, setVendorPhone] = useState("+91 ");
  const [leadTime, setLeadTime] = useState("24");
  const [gstin, setGstin] = useState("");
  const [editingPoId, setEditingPoId] = useState<string | null>(null);
  const [qtyDraft, setQtyDraft] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const canApprove =
    state.activeRole === "founder" || state.activeRole === "manager";
  const hasDeccanDispute = state.invoices.some(
    (i) => i.vendorId === "v-deccan" && i.status !== "verified"
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3800);
  };

  const handleConnectVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorName.trim() || !vendorPhone.trim()) return;
    addVendor({
      name: vendorName,
      whatsappPhone: vendorPhone,
      leadTimeHours: Number.parseInt(leadTime, 10) || 24,
      gstin,
    });
    setModalOpen(false);
    setVendorName("");
    setVendorPhone("+91 ");
    setLeadTime("24");
    setGstin("");
    showToast("Vendor connected via WhatsApp Business.");
  };

  const startEdit = (po: PurchaseOrder) => {
    setEditingPoId(po.id);
    setQtyDraft(String(po.items[0]?.qty ?? 1));
  };

  const saveEdit = (poId: string) => {
    const parsed = Number.parseInt(qtyDraft, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      updateDraftPOQty(poId, parsed);
      showToast("Draft PO quantity and total recalculated.");
    }
    setEditingPoId(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-10 space-y-8 overflow-x-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[30px] md:text-[38px] font-medium leading-tight text-ink">
            Vendors &amp; purchase orders
          </h1>
          <p className="text-[14px] text-ink-muted mt-1">
            {currentOutlet.name} · WhatsApp supplier directory, live price
            checks, and PO tracking.
          </p>
        </div>

        <Button
          variant="accent"
          size="md"
          onClick={() => setModalOpen(true)}
        >
          <Icon name="add" size={18} />
          Connect Vendor via WhatsApp
        </Button>
      </div>

      {toast && (
        <div className="rounded-[12px] bg-status-success-light border border-status-success/45 px-4 py-3 text-[13px] font-medium text-status-success-text flex items-center gap-2 animate-in">
          <Icon name="check_circle" size={18} filled />
          {toast}
        </div>
      )}

      {/* Connected Vendors Directory */}
      <section className="space-y-3">
        <h2 className="font-serif text-[22px] font-medium text-ink">
          Connected vendors
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {state.vendors.map((v) => {
            const disputed = v.id === "v-deccan" && hasDeccanDispute;
            return (
              <Card
                key={v.id}
                className={cn(
                  "p-5 space-y-3 flex flex-col justify-between",
                  disputed && "border-status-warning"
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-serif text-[20px] font-medium text-ink leading-snug">
                        {v.name}
                      </p>
                      <p className="text-[12px] text-ink-muted tabular-nums mt-0.5">
                        {v.whatsappPhone}
                      </p>
                    </div>
                    <Badge tone="success">
                      <span className="h-1.5 w-1.5 rounded-full bg-status-success" />
                      WhatsApp
                    </Badge>
                  </div>

                  <p className="text-[12px] text-ink-muted tabular-nums">
                    Lead time: {v.leadTimeHours}h · GSTIN{" "}
                    <span className="font-mono text-[11px]">{v.gstin}</span>
                  </p>

                  {v.catalogSummary && (
                    <div className="pt-1 flex flex-wrap gap-1.5">
                      {v.catalogSummary.map((line) => (
                        <span
                          key={line}
                          className="text-[12px] px-2.5 py-1 rounded-full bg-canvas border border-hairline-soft text-ink tabular-nums"
                        >
                          {line}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {disputed && (
                  <div className="rounded-[8px] bg-status-warning-light px-3 py-2 text-[12px] font-medium text-status-warning-text flex items-center gap-1.5">
                    <Icon name="warning" size={16} />
                    1 active ₹630 dispute (DD/26-27/4812)
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Purchase Orders Tracker */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-[22px] font-medium text-ink">
            Purchase orders tracker
          </h2>
          <p className="text-[13px] text-ink-muted tabular-nums">
            {state.purchaseOrders.length} orders
          </p>
        </div>

        <div className="space-y-4">
          {state.purchaseOrders.map((po) => {
            const meta = STATUS_META[po.status];
            const firstItem = po.items[0];
            const isOatFromDeccan =
              po.status === "draft" &&
              po.vendorId === "v-deccan" &&
              firstItem?.ingredientId === "ing-oat";
            const oatSavings = isOatFromDeccan ? firstItem.qty * 12 : 0;

            return (
              <Card
                key={po.id}
                className={cn(
                  "p-5 space-y-4",
                  po.status === "draft" && "border-brand-primary"
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[12px] font-medium text-ink-muted">
                        {po.poNo}
                      </span>
                      <h3 className="font-serif text-[20px] font-medium text-ink">
                        {po.vendorName}
                      </h3>
                      <Badge tone={meta.tone}>
                        {po.status === "vendor_confirmed" && po.deliveryEta
                          ? `${meta.label} · ${po.deliveryEta}`
                          : meta.label}
                      </Badge>
                    </div>
                    <p className="text-[12px] text-ink-muted mt-0.5 tabular-nums">
                      {po.vendorPhone}
                      {po.sentAt ? ` · Sent ${po.sentAt}` : ""}
                      {po.confirmedAt ? ` · Confirmed ${po.confirmedAt}` : ""}
                      {po.deliveredAt ? ` · Delivered ${po.deliveredAt}` : ""}
                    </p>
                  </div>

                  <div className="text-right tabular-nums">
                    <p className="text-[12px] text-ink-muted">Order total</p>
                    <p className="font-serif text-[26px] font-medium text-ink leading-tight">
                      {formatINR(po.totalAmount)}
                    </p>
                  </div>
                </div>

                {/* Line item */}
                <div className="rounded-[10px] bg-canvas p-3.5 flex flex-wrap items-center justify-between gap-3 text-[14px]">
                  {firstItem && (
                    <>
                      <div>
                        <p className="font-medium text-ink">{firstItem.name}</p>
                        <p className="text-[12px] text-ink-muted tabular-nums">
                          {formatINR(firstItem.unitPrice)} / {firstItem.unit.replace(/s$/, "")}
                        </p>
                      </div>

                      {editingPoId === po.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            value={qtyDraft}
                            onChange={(e) => setQtyDraft(e.target.value)}
                            className="h-9 w-20 px-2.5 rounded-[8px] border border-hairline bg-surface text-[14px] text-ink tabular-nums"
                          />
                          <Button
                            size="sm"
                            variant="ink"
                            onClick={() => saveEdit(po.id)}
                          >
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingPoId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <p className="font-medium text-ink tabular-nums">
                          {firstItem.qty} {firstItem.unit} ×{" "}
                          {formatINR(firstItem.unitPrice)}
                        </p>
                      )}
                    </>
                  )}
                </div>

                {/* Live AI Price Check badge */}
                {isOatFromDeccan && (
                  <div className="rounded-[10px] bg-brand-primary-light border border-brand-primary/55 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 animate-in">
                    <div className="flex items-center gap-2 text-[13px] text-ink">
                      <Icon
                        name="auto_awesome"
                        size={16}
                        className="text-brand-primary-dark"
                      />
                      <span>
                        <strong className="font-medium">AI Price Check:</strong>{" "}
                        Metro Dry Goods is ₹12/pack cheaper than Deccan Dairy —
                        Save{" "}
                        <strong className="font-semibold text-brand-primary-dark tabular-nums">
                          {formatINR(oatSavings)}
                        </strong>{" "}
                        on {firstItem.qty} packs
                      </span>
                    </div>
                    {canApprove && (
                      <Button
                        size="sm"
                        variant="ink"
                        onClick={() => {
                          switchPOVendor(po.id, "v-metro", 198);
                          showToast(
                            `Switched ${po.poNo} to Metro Dry Goods · Saved ${formatINR(
                              oatSavings
                            )}.`
                          );
                        }}
                      >
                        Switch Vendor
                      </Button>
                    )}
                  </div>
                )}

                {/* Realistic WhatsApp message preview after sending */}
                {po.whatsappPreview && po.status !== "draft" && (
                  <div className="rounded-[10px] bg-status-success-light/65 border border-status-success/40 p-3.5 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-medium text-status-success-text">
                      <span className="flex items-center gap-1">
                        <Icon name="chat_bubble" size={14} />
                        WhatsApp Business Dispatch Preview
                      </span>
                      <span className="tabular-nums">{po.sentAt}</span>
                    </div>
                    <p className="text-[13px] text-ink leading-relaxed">
                      {po.whatsappPreview}
                    </p>
                  </div>
                )}

                {/* Lifecycle Actions */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {po.status === "draft" && canApprove && (
                    <>
                      <Button
                        size="sm"
                        variant="accent"
                        onClick={() => {
                          approveAndSendPO(po.id);
                          showToast(
                            `${po.poNo} sent to ${po.vendorName} on WhatsApp.`
                          );
                        }}
                      >
                        <Icon name="send" size={16} />
                        Approve &amp; Send PO
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => startEdit(po)}
                      >
                        <Icon name="edit" size={16} />
                        Edit
                      </Button>
                    </>
                  )}

                  {po.status === "sent_whatsapp" && canApprove && (
                    <Button
                      size="sm"
                      variant="aqua"
                      onClick={() => {
                        confirmPOVendor(po.id);
                        showToast(
                          `${po.vendorName} confirmed ${po.poNo} · Arriving 7:00 AM.`
                        );
                      }}
                    >
                      <Icon name="check_circle" size={16} />
                      Simulate Vendor Confirmation
                    </Button>
                  )}

                  {po.status === "vendor_confirmed" && canApprove && (
                    <Button
                      size="sm"
                      variant="ink"
                      onClick={() => {
                        markPODelivered(po.id);
                        showToast(
                          `${po.poNo} marked delivered · Stock updated in Inventory.`
                        );
                      }}
                    >
                      <Icon name="inventory_2" size={16} />
                      Mark Delivered
                    </Button>
                  )}

                  {!canApprove && po.status === "draft" && (
                    <p className="text-[12px] text-ink-muted flex items-center gap-1.5">
                      <Icon name="lock" size={14} />
                      Manager or Founder role required to send POs.
                    </p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Connect Vendor Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/40 backdrop-blur-[2px] p-0 sm:p-4">
          <form
            onSubmit={handleConnectVendor}
            className="w-full sm:max-w-md bg-surface rounded-t-[24px] sm:rounded-[24px] border border-hairline p-5 space-y-4 elevation-3 animate-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-[22px] font-medium text-ink">
                Connect vendor via WhatsApp
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-8 w-8 rounded-full flex items-center justify-center text-ink-muted hover:bg-surface-tonal cursor-pointer"
                aria-label="Close"
              >
                <Icon name="close" size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[12px] font-medium text-ink-muted block mb-1">
                  Vendor Name
                </label>
                <input
                  required
                  value={vendorName}
                  onChange={(e) => setVendorName(e.target.value)}
                  placeholder="e.g. Nilgiri Fresh Produce"
                  className="w-full h-11 px-3 rounded-[10px] border border-hairline bg-canvas text-[14px] text-ink"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[12px] font-medium text-ink-muted block mb-1">
                    WhatsApp Number
                  </label>
                  <input
                    required
                    value={vendorPhone}
                    onChange={(e) => setVendorPhone(e.target.value)}
                    placeholder="+91 98450 00000"
                    className="w-full h-11 px-3 rounded-[10px] border border-hairline bg-canvas text-[14px] text-ink tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-medium text-ink-muted block mb-1">
                    Lead Time (hours)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={leadTime}
                    onChange={(e) => setLeadTime(e.target.value)}
                    className="w-full h-11 px-3 rounded-[10px] border border-hairline bg-canvas text-[14px] text-ink tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="text-[12px] font-medium text-ink-muted block mb-1">
                  GSTIN
                </label>
                <input
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value)}
                  placeholder="29ABCDE1234F1Z5"
                  className="w-full h-11 px-3 rounded-[10px] border border-hairline bg-canvas text-[14px] font-mono text-ink"
                />
              </div>
            </div>

            <div className="flex gap-2.5 pt-1">
              <Button type="submit" variant="accent" size="thumb" className="flex-1">
                Connect Vendor
              </Button>
              <Button
                type="button"
                variant="outline"
                size="thumb"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
