"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useServAI } from "@/lib/store";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { getDynamicPrepTarget } from "@/components/prep-progress-card";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

export default function StaffHomePage() {
  const { state, currentUser, currentOutlet, togglePrepTask, punchInStaff } =
    useServAI();
  const [selfieModalOpen, setSelfieModalOpen] = useState(false);
  const [simulateDrift, setSimulateDrift] = useState(false);
  const [punching, setPunching] = useState(false);
  const [overrideNote, setOverrideNote] = useState(
    "Inside basement prep room — weak indoor GPS lock"
  );
  const [toast, setToast] = useState<string | null>(null);

  const outletTasks = state.prepTasks.filter(
    (t) => t.outletId === currentOutlet.id
  );
  const completedCount = outletTasks.filter((t) => t.completed).length;

  const targetUser = currentUser;
  const myAttendance = state.attendance.find((a) => a.userId === targetUser.id);
  const isPunchedIn =
    myAttendance?.status === "punched_in" ||
    myAttendance?.status === "flagged_gps";

  const handleConfirmPunch = () => {
    setPunching(true);
    setTimeout(() => {
      const res = punchInStaff(
        targetUser.id,
        simulateDrift,
        simulateDrift ? overrideNote : undefined
      );
      setPunching(false);
      setSelfieModalOpen(false);
      setToast(
        res.queued
          ? "Queued offline. Will auto-sync once Wi-Fi returns."
          : simulateDrift
          ? "Punched in with Manual GPS Override (flagged for Manager)."
          : `Punched in at ${currentOutlet.name}. Selfie and 50m fence verified.`
      );
      setTimeout(() => setToast(null), 4000);
    }, 500);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-5 md:py-10 space-y-6 md:space-y-8 overflow-x-hidden">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[30px] md:text-[36px] font-medium leading-tight text-ink">
            Good morning, {targetUser.firstName}
          </h1>
          <p className="text-[14px] text-ink-muted mt-1">
            {currentOutlet.name} · Verify your shift with a selfie and complete
            station prep.
          </p>
        </div>

        <Badge tone={simulateDrift ? "warning" : "success"}>
          <Icon name="location_on" size={14} />
          {simulateDrift ? "88m drift" : "18m · inside fence"}
        </Badge>
      </div>

      {toast && (
        <div className="rounded-[12px] bg-brand-primary-light border border-brand-primary px-4 py-3 text-[13px] text-ink flex items-center gap-2 animate-in">
          <Icon
            name={state.isOfflineMode ? "wifi_off" : "check_circle"}
            size={18}
            filled
            className={
              state.isOfflineMode
                ? "text-status-warning-text"
                : "text-brand-primary-dark"
            }
          />
          {toast}
        </div>
      )}

      {/* Active Shift Card — outer 20px / p-5 */}
      <Card featured className="p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[12px] font-medium text-ink-muted">
              Today&apos;s shift
            </p>
            <p className="text-[22px] font-serif font-medium text-ink mt-0.5 tabular-nums">
              11:00 AM – 7:00 PM · Cold Bar
            </p>
          </div>
          <Badge
            tone={
              myAttendance?.status === "flagged_gps"
                ? "warning"
                : isPunchedIn
                ? "success"
                : "baja"
            }
          >
            {myAttendance?.status === "flagged_gps"
              ? `GPS flag · ${myAttendance.punchInAt}`
              : isPunchedIn
              ? `Punched in · ${myAttendance?.punchInAt}`
              : "Scheduled"}
          </Badge>
        </div>

        <label className="flex items-center justify-between gap-3 rounded-[10px] bg-canvas px-3.5 py-3 text-[13px] cursor-pointer">
          <span className="flex items-center gap-2 text-ink-muted">
            <Icon
              name="warning"
              size={18}
              className="text-status-warning-text"
            />
            Simulate indoor GPS drift (&gt;50m geofence)
          </span>
          <input
            type="checkbox"
            checked={simulateDrift}
            onChange={(e) => setSimulateDrift(e.target.checked)}
            className="h-4 w-4 accent-[#C6174E] cursor-pointer"
          />
        </label>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <Button
            variant={isPunchedIn ? "tonal" : "accent"}
            size="thumb"
            className="flex-1"
            onClick={() => setSelfieModalOpen(true)}
          >
            <Icon name="photo_camera" size={18} />
            {isPunchedIn
              ? "Re-Verify Selfie Punch-In"
              : simulateDrift
              ? "Override GPS & Punch In"
              : "Selfie Punch In"}
          </Button>
          <Link
            href="/staff/pay"
            className="min-h-[48px] px-5 rounded-[12px] border border-hairline bg-surface text-ink text-[14px] font-medium inline-flex items-center justify-center gap-1.5 hover:bg-canvas transition-colors"
          >
            My Pay
            <Icon name="arrow_forward" size={16} />
          </Link>
        </div>
      </Card>

      {/* Floor shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link href="/staff/count" className="group">
          <Card className="p-5 hover:border-brand-primary transition-colors h-full space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-[10px] bg-brand-accent-light text-brand-accent flex items-center justify-center">
                <Icon name="mic" size={20} />
              </div>
              <p className="text-[15px] font-medium text-ink group-hover:text-brand-primary-dark transition-colors">
                Voice Stock Count
              </p>
            </div>
            <p className="text-[13px] text-ink-muted pt-1">
              Speak chiller counts and stale waste in Hinglish. Under 4 mins.
            </p>
          </Card>
        </Link>

        <Link href="/staff/scan" className="group">
          <Card className="p-5 hover:border-brand-primary transition-colors h-full space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-[10px] bg-brand-secondary-light text-brand-secondary-dark flex items-center justify-center">
                <Icon name="document_scanner" size={20} />
              </div>
              <p className="text-[15px] font-medium text-ink group-hover:text-brand-primary-dark transition-colors">
                Scan Vendor Bill
              </p>
            </div>
            <p className="text-[13px] text-ink-muted pt-1">
              Snap crumpled GST bills to catch pack-size hikes before payout.
            </p>
          </Card>
        </Link>
      </div>

      {/* Station Prep Checklist */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-[22px] font-medium text-ink">
            Station prep checklist
          </h2>
          <span className="text-[13px] font-medium text-brand-primary-dark tabular-nums">
            {completedCount} of {outletTasks.length} done
          </span>
        </div>

        <Card className="divide-y divide-hairline-soft overflow-hidden">
          {outletTasks.map((task) => {
            const dyn = getDynamicPrepTarget(
              task.qtyTarget,
              task.dynamicKey,
              state.rushSimulatedCount
            );
            return (
              <button
                key={task.id}
                onClick={() => togglePrepTask(task.id)}
                className="w-full px-5 py-3.5 flex items-center gap-3.5 text-left cursor-pointer group min-h-[54px] hover:bg-canvas/70 transition-colors"
              >
                <Icon
                  name={task.completed ? "check_circle" : "radio_button_unchecked"}
                  size={20}
                  filled={task.completed}
                  className={
                    task.completed
                      ? "text-status-success-text"
                      : "text-hairline group-hover:text-brand-primary-dark"
                  }
                />
                <div className="flex-1 min-w-0">
                  <p
                    className={cn(
                      "text-[14px] leading-snug transition-colors",
                      task.completed
                        ? "line-through text-ink-subtle"
                        : "text-ink font-medium"
                    )}
                  >
                    {task.title}
                  </p>
                  <p className="text-[12px] text-ink-muted mt-0.5">
                    {task.station}
                    {dyn.note ? ` · ${dyn.note}` : ""}
                  </p>
                </div>
                <span
                  className={cn(
                    "text-[12px] font-medium tabular-nums shrink-0 px-2.5 py-1 rounded-full",
                    dyn.rushed
                      ? "bg-brand-accent-light text-brand-accent"
                      : "text-ink-muted"
                  )}
                >
                  {dyn.label}
                </span>
              </button>
            );
          })}
        </Card>
      </section>

      {/* Selfie modal — outer 24px / p-4 (16px) -> inner 8px */}
      {selfieModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/40 backdrop-blur-[2px] p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-surface rounded-t-[24px] sm:rounded-[24px] border border-hairline p-4 space-y-4 elevation-3 animate-in">
            <div className="px-1 flex items-center justify-between">
              <h3 className="font-serif text-[22px] font-medium text-ink">
                Selfie verification
              </h3>
              <button
                onClick={() => setSelfieModalOpen(false)}
                className="h-8 w-8 rounded-full flex items-center justify-center text-ink-muted hover:bg-surface-tonal cursor-pointer"
              >
                <Icon name="close" size={18} />
              </button>
            </div>

            <div className="relative h-56 rounded-[8px] bg-ink overflow-hidden flex flex-col items-center justify-center text-white">
              <div className="h-24 w-24 rounded-full border-2 border-dashed border-brand-primary flex items-center justify-center bg-white/5">
                <span className="font-serif text-[28px] text-brand-primary">
                  {targetUser.avatarInitials}
                </span>
              </div>
              <p className="text-[11px] font-mono text-white/80 mt-3 tabular-nums">
                {currentOutlet.lat.toFixed(4)}°N, {currentOutlet.lng.toFixed(4)}°E
              </p>
              <div className="absolute top-3 left-3">
                <Badge tone={simulateDrift ? "warning" : "success"}>
                  <Icon name="verified_user" size={14} />
                  {simulateDrift ? "88m drift" : "18m · verified"}
                </Badge>
              </div>
            </div>

            {simulateDrift && (
              <div className="px-1 space-y-1.5">
                <label className="text-[12px] font-medium text-ink">
                  Manual GPS override note
                </label>
                <input
                  value={overrideNote}
                  onChange={(e) => setOverrideNote(e.target.value)}
                  className="w-full h-10 px-3 rounded-[8px] border border-hairline bg-canvas text-[13px] text-ink"
                />
              </div>
            )}

            <Button
              variant="accent"
              size="thumb"
              loading={punching}
              className="w-full"
              onClick={handleConfirmPunch}
            >
              {!punching && <Icon name="check_circle" size={18} />}
              {punching
                ? "Verifying selfie…"
                : simulateDrift
                ? "Confirm Override Punch-In"
                : "Capture Selfie & Punch In"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
