"use client";

import React, { useState } from "react";
import { useServAI } from "@/lib/store";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import { cn, formatINR } from "@/lib/utils";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export default function TeamRosterPage() {
  const {
    state,
    currentOutlet,
    decideSalaryAdvance,
    decideShiftSwap,
    decideGpsOverride,
    optimizeRosterWithAI,
  } = useServAI();
  const [optimizing, setOptimizing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const canApprove =
    state.activeRole === "founder" || state.activeRole === "manager";

  const staffMap = new Map<
    string,
    {
      userName: string;
      roleTitle: string;
      shifts: Record<string, (typeof state.shifts)[0]>;
    }
  >();
  state.shifts.forEach((s) => {
    const entry = staffMap.get(s.userId) ?? {
      userName: s.userName,
      roleTitle: s.roleTitle,
      shifts: {},
    };
    entry.shifts[s.day] = s;
    staffMap.set(s.userId, entry);
  });
  const staffRows = Array.from(staffMap.values());

  const totalWeeklyHours = state.shifts.reduce((sum, s) => sum + s.hours, 0);

  const kiranOverride = state.attendance.find((a) => a.id === "att-3");
  const priyaAdvance = state.salaryAdvances.find((a) => a.id === "adv-2");
  const otherAdvances = state.salaryAdvances.filter((a) => a.id !== "adv-2");

  const pendingGpsCount =
    kiranOverride && (kiranOverride.gpsDecision ?? "pending") === "pending"
      ? 1
      : 0;
  const pendingCount =
    pendingGpsCount +
    state.shiftSwaps.filter((s) => s.status === "pending").length +
    state.salaryAdvances.filter((a) => a.status === "pending").length;

  const rushHours = [
    { hour: "7a", load: 35, headcount: 2 },
    { hour: "9a", load: 72, headcount: 3 },
    { hour: "11a", load: 88, headcount: 4 },
    { hour: "1p", load: 96, headcount: 4 },
    { hour: "3p", load: 54, headcount: 3 },
    { hour: "5p", load: 82, headcount: 3 },
    { hour: "7p", load: 64, headcount: 2 },
  ];

  const handleAutoFill = () => {
    setOptimizing(true);
    setTimeout(() => {
      optimizeRosterWithAI();
      setOptimizing(false);
      setToast("AI Roster optimized • Projected labor 19.2% → 18.4%");
      setTimeout(() => setToast(null), 4000);
    }, 520);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[30px] md:text-[38px] font-medium leading-tight text-ink">
            Roster &amp; floor attendance
          </h1>
          <p className="text-[14px] text-ink-muted mt-1">
            {currentOutlet.name} · Demand-matched schedule, GPS attendance, and
            manager approval queue.
          </p>
        </div>

        <div className="flex items-center gap-6 tabular-nums">
          <div className="text-right">
            <p className="text-[12px] text-ink-muted">Projected labor</p>
            <div className="flex items-center justify-end gap-1.5 mt-0.5">
              <p className="font-serif text-[26px] font-medium text-brand-primary-dark leading-tight">
                {currentOutlet.laborCostPct.toFixed(1)}%
              </p>
              {state.rosterOptimized && (
                <Badge tone="success">AI optimized</Badge>
              )}
            </div>
          </div>
          <div className="h-9 w-px bg-hairline-soft" />
          <div className="text-right">
            <p className="text-[12px] text-ink-muted">Weekly hours</p>
            <p className="font-serif text-[26px] font-medium text-ink leading-tight">
              {totalWeeklyHours}h
            </p>
          </div>
        </div>
      </div>

      {toast && (
        <div className="rounded-[12px] bg-status-success-light border border-status-success/45 px-4 py-3 text-[13px] font-medium text-status-success-text flex items-center gap-2 animate-in">
          <Icon name="check_circle" size={18} filled />
          {toast}
        </div>
      )}

      {/* Live Floor Strip */}
      <section className="space-y-3">
        <h2 className="font-serif text-[22px] font-medium text-ink">
          Live floor
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {state.attendance.map((att) => (
            <Card
              key={att.id}
              className={cn(
                "p-4 space-y-1.5",
                att.status === "flagged_gps"
                  ? "border-status-warning bg-status-warning-light/25"
                  : att.status === "punched_in"
                  ? "border-brand-primary/60"
                  : "border-hairline-soft"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[14px] font-medium text-ink truncate">
                  {att.userName}
                </p>
                <Badge
                  tone={
                    att.status === "flagged_gps"
                      ? "warning"
                      : att.status === "punched_in"
                      ? "success"
                      : "neutral"
                  }
                >
                  {att.status === "flagged_gps"
                    ? "GPS flag"
                    : att.status === "punched_in"
                    ? "On floor"
                    : "Later"}
                </Badge>
              </div>
              <p className="text-[12px] text-ink-muted tabular-nums">
                {att.station}
                {att.punchInAt ? ` · In ${att.punchInAt}` : ""}
              </p>
              <p className="text-[12px] text-ink-subtle flex items-center gap-1 tabular-nums">
                <Icon name="location_on" size={14} />
                {att.distanceM}m
                {att.gpsOverride ? " · Override" : ""}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Pending Approvals Section — directly below Live Floor (Story 06/08) */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-[22px] font-medium text-ink">
            Pending Approvals
          </h2>
          <span className="text-[13px] font-medium text-brand-accent tabular-nums">
            {pendingCount} pending
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          {/* 1) Kiran Verma — Indoor GPS Override */}
          {kiranOverride && (
            <Card
              className={cn(
                "p-4 flex flex-col justify-between gap-3",
                (kiranOverride.gpsDecision ?? "pending") === "pending" &&
                  "border-status-warning"
              )}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[14px] font-medium text-ink">
                    Kiran Verma — Indoor GPS Override
                  </p>
                  <Badge
                    tone={
                      kiranOverride.gpsDecision === "approved"
                        ? "success"
                        : kiranOverride.gpsDecision === "flagged"
                        ? "error"
                        : "warning"
                    }
                  >
                    {kiranOverride.gpsDecision ?? "pending"}
                  </Badge>
                </div>
                <p className="text-[12px] text-ink-muted tabular-nums">
                  {kiranOverride.distanceM}m • {kiranOverride.punchInAt} · Bakery
                </p>
                {kiranOverride.gpsOverrideNote && (
                  <p className="text-[12px] text-ink-subtle leading-snug">
                    {kiranOverride.gpsOverrideNote}
                  </p>
                )}
              </div>

              {(kiranOverride.gpsDecision ?? "pending") === "pending" &&
                canApprove && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="accent"
                      onClick={() => decideGpsOverride(kiranOverride.id, true)}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => decideGpsOverride(kiranOverride.id, false)}
                    >
                      Flag
                    </Button>
                  </div>
                )}
            </Card>
          )}

          {/* 2) Priya Shetty — Mid-Month Salary Advance */}
          {priyaAdvance && (
            <Card
              className={cn(
                "p-4 flex flex-col justify-between gap-3",
                priyaAdvance.status === "pending" && "border-brand-primary"
              )}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[14px] font-medium text-ink">
                    Priya Shetty — Mid-Month Salary Advance
                  </p>
                  <Badge
                    tone={
                      priyaAdvance.status === "approved"
                        ? "success"
                        : priyaAdvance.status === "rejected"
                        ? "neutral"
                        : "warning"
                    }
                  >
                    {priyaAdvance.status}
                  </Badge>
                </div>
                <p className="text-[12px] text-ink-muted tabular-nums">
                  {formatINR(priyaAdvance.amount)} • {priyaAdvance.reason}
                </p>
                <p className="text-[12px] text-ink-subtle">
                  Updates Priya&apos;s My Pay balance &amp; khata history
                  automatically.
                </p>
              </div>

              {priyaAdvance.status === "pending" && canApprove && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={() => {
                      decideSalaryAdvance(priyaAdvance.id, true);
                      setToast(
                        "Approved ₹1,500 advance • Logged to Priya's Salary Khata."
                      );
                      setTimeout(() => setToast(null), 4000);
                    }}
                  >
                    Approve &amp; Log to Khata
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => decideSalaryAdvance(priyaAdvance.id, false)}
                  >
                    Decline
                  </Button>
                </div>
              )}
            </Card>
          )}

          {/* 3) Priya Shetty — Shift Swap Request */}
          {state.shiftSwaps.slice(0, 1).map((sw) => (
            <Card
              key={sw.id}
              className={cn(
                "p-4 flex flex-col justify-between gap-3",
                sw.status === "pending" && "border-brand-secondary/60"
              )}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[14px] font-medium text-ink">
                    {sw.requesterName} — Shift Swap Request
                  </p>
                  <Badge
                    tone={
                      sw.status === "approved"
                        ? "success"
                        : sw.status === "rejected"
                        ? "neutral"
                        : "baja"
                    }
                  >
                    {sw.status}
                  </Badge>
                </div>
                <p className="text-[12px] text-ink-muted tabular-nums">
                  Thu Cold Bar with {sw.targetName.split(" ")[0]} · {sw.shiftDate}
                </p>
                <p className="text-[12px] text-ink-subtle">
                  Overtime compliant under 48h weekly cap.
                </p>
              </div>

              {sw.status === "pending" && canApprove && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={() => {
                      decideShiftSwap(sw.id, true);
                      setToast(
                        `Approved shift swap: ${sw.requesterName} ⇄ ${sw.targetName}.`
                      );
                      setTimeout(() => setToast(null), 4000);
                    }}
                  >
                    Approve Swap
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => decideShiftSwap(sw.id, false)}
                  >
                    Decline
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>

        {!canApprove && (
          <p className="text-[12px] text-ink-muted flex items-center gap-1.5">
            <Icon name="lock" size={14} />
            Manager or Founder role required to approve requests.
          </p>
        )}
      </section>

      {/* AI Demand-Matched Weekly Schedule */}
      <Card className="p-5 space-y-4 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-[22px] font-medium text-ink">
              Weekly schedule
            </h2>
            <p className="text-[13px] text-ink-muted">
              Aqua cells mark peak-rush coverage optimized by Serv AI.
            </p>
          </div>

          <Button
            variant="accent"
            size="md"
            loading={optimizing}
            onClick={handleAutoFill}
            disabled={!canApprove}
          >
            {!optimizing && <Icon name="auto_awesome" size={18} />}
            {state.rosterOptimized ? "Re-Optimize with AI" : "Auto-Fill with AI"}
          </Button>
        </div>

        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-hairline-soft text-[12px] text-ink-muted">
              <th className="py-2.5 pr-4 font-medium">Team member</th>
              {DAYS.map((d) => (
                <th key={d} className="py-2.5 px-2 font-medium text-center">
                  {d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline-soft text-[13px]">
            {staffRows.map((row) => (
              <tr key={row.userName}>
                <td className="py-3 pr-4">
                  <p className="font-medium text-ink">{row.userName}</p>
                  <p className="text-[12px] text-ink-muted">{row.roleTitle}</p>
                </td>
                {DAYS.map((day) => {
                  const s = row.shifts[day];
                  const isOff = !s || s.shiftLabel === "OFF";
                  return (
                    <td key={day} className="py-2 px-1.5 text-center">
                      <div
                        className={cn(
                          "rounded-[8px] px-2 py-2 border text-[12px] leading-tight tabular-nums transition-colors",
                          isOff
                            ? "bg-canvas border-hairline-soft text-ink-subtle"
                            : s.isPeakSuggested
                            ? "bg-brand-primary-light border-brand-primary text-brand-primary-dark font-medium"
                            : "bg-surface border-hairline text-ink"
                        )}
                      >
                        <div>{s?.shiftLabel ?? "OFF"}</div>
                        {!isOff && (
                          <div className="text-[11px] opacity-80 mt-0.5 truncate">
                            {s.station}
                          </div>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* Bottom: Rush demand + Advance History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-4">
          <div>
            <h3 className="font-serif text-[20px] font-medium text-ink">
              Saturday rush demand
            </h3>
            <p className="text-[13px] text-ink-muted">
              POS &amp; Swiggy load vs scheduled baristas
            </p>
          </div>
          <div className="h-44 flex items-end justify-between gap-2.5 pt-4 px-1">
            {rushHours.map((rh) => (
              <div
                key={rh.hour}
                className="flex-1 flex flex-col items-center gap-1.5"
              >
                <span className="text-[11px] font-medium text-ink-muted tabular-nums">
                  {rh.headcount}
                </span>
                <div className="w-full h-28 flex items-end">
                  <div
                    className={cn(
                      "w-full rounded-t-[6px] transition-all duration-300",
                      rh.load >= 85
                        ? "bg-brand-accent"
                        : rh.load >= 70
                        ? "bg-brand-primary"
                        : "bg-brand-secondary/55"
                    )}
                    style={{ height: `${rh.load}%` }}
                  />
                </div>
                <span className="text-[12px] text-ink-muted tabular-nums">
                  {rh.hour}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <h3 className="font-serif text-[20px] font-medium text-ink">
            Recent advance ledger
          </h3>
          <div className="divide-y divide-hairline-soft">
            {otherAdvances.map((adv) => (
              <div
                key={adv.id}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-[14px] font-medium text-ink tabular-nums">
                    {adv.userName} · {formatINR(adv.amount)}
                  </p>
                  <p className="text-[12px] text-ink-muted">
                    {adv.reason} · {adv.createdAt}
                  </p>
                </div>
                <Badge
                  tone={
                    adv.status === "approved"
                      ? "success"
                      : adv.status === "rejected"
                      ? "neutral"
                      : "warning"
                  }
                >
                  {adv.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
