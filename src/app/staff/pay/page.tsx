"use client";

import React, { useState } from "react";
import { useServAI } from "@/lib/store";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import { cn, formatINR } from "@/lib/utils";

export default function StaffPayPage() {
  const { state, currentUser, requestSalaryAdvance, requestShiftSwap } =
    useServAI();
  const [tab, setTab] = useState<"pay" | "swaps">("pay");
  const [advAmount, setAdvAmount] = useState("1500");
  const [advReason, setAdvReason] = useState("Hostel rent advance");
  const [swapDate, setSwapDate] = useState("Tue, 22 Dec");
  const [swapWindow, setSwapWindow] = useState("11:00 AM – 7:00 PM");
  const [swapTarget, setSwapTarget] = useState("Raju Gowda");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const profile = currentUser;

  if (profile.role === "founder") {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-3">
        <div className="h-12 w-12 rounded-[14px] bg-brand-primary-light text-brand-primary-dark flex items-center justify-center mx-auto">
          <Icon name="account_balance_wallet" size={22} />
        </div>
        <h1 className="font-serif text-[26px] font-medium text-ink">
          Staff Salary Khata
        </h1>
        <p className="text-[14px] text-ink-muted leading-relaxed">
          Founder accounts don&apos;t log shift wages. Switch to{" "}
          <strong className="text-ink font-medium">Priya Shetty</strong> in the
          bottom-left Demo Mode switcher to preview live accrued pay and advance
          history.
        </p>
      </div>
    );
  }

  const daysWorked = profile.daysWorked ?? 14;
  const overtimeHrs = profile.overtimeHours ?? 4.5;
  const advancesTaken = profile.advancesTaken ?? 2000;
  const monthlySalary = profile.monthlySalary || 18000;
  const dailyRate = monthlySalary / 26;
  const baseEarned = Math.round(dailyRate * daysWorked);
  const overtimePay = Math.round(overtimeHrs * (profile.hourlyRate || 115));
  const netPayable = baseEarned + overtimePay - advancesTaken;

  const myAdvances = state.salaryAdvances.filter(
    (a) => a.userId === profile.id
  );
  const mySwaps = state.shiftSwaps.filter(
    (s) => s.requesterId === profile.id || state.activeRole === "founder"
  );

  const handleAdvanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number.parseInt(advAmount, 10);
    if (!Number.isFinite(amt) || amt <= 0) return;
    setSubmitting(true);
    setTimeout(() => {
      requestSalaryAdvance(profile.id, amt, advReason || "Personal need");
      setSubmitting(false);
      setToast(`Advance request for ${formatINR(amt)} sent to Manager.`);
      setTimeout(() => setToast(null), 3500);
    }, 360);
  };

  const handleSwapSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setTimeout(() => {
      requestShiftSwap(profile.id, swapTarget, swapDate, swapWindow);
      setSubmitting(false);
      setToast(`Swap request sent to ${swapTarget} and Manager.`);
      setTimeout(() => setToast(null), 3500);
    }, 360);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-5 md:py-10 space-y-6 md:space-y-8 overflow-x-hidden">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[30px] md:text-[36px] font-medium leading-tight text-ink">
            My pay &amp; shift swaps
          </h1>
          <p className="text-[14px] text-ink-muted mt-1">
            {profile.fullName} · Live accrued salary, overtime, and mid-month
            advances.
          </p>
        </div>

        <div className="inline-flex bg-toggle-track p-1 rounded-full">
          {(
            [
              { id: "pay", label: "My Pay" },
              { id: "swaps", label: "Shift Swaps" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "h-8 px-4 rounded-full text-[13px] font-medium transition-all cursor-pointer",
                tab === t.id
                  ? "bg-surface text-ink shadow-[0_1px_2px_rgba(20,36,38,0.08)]"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div className="rounded-[12px] bg-status-success-light border border-status-success/45 px-4 py-3 text-[13px] text-status-success-text flex items-center gap-2 animate-in">
          <Icon name="check_circle" size={18} filled />
          {toast}
        </div>
      )}

      {tab === "pay" ? (
        <div className="space-y-6">
          <Card featured className="p-6 space-y-6">
            <div>
              <p className="text-[12px] font-medium text-ink-muted">
                Net accrued · Dec 1–19
              </p>
              <p className="font-serif text-[46px] font-medium leading-none text-ink mt-2 tabular-nums">
                {formatINR(netPayable)}
              </p>
              <p className="text-[13px] text-ink-muted mt-2 tabular-nums">
                Base salary {formatINR(monthlySalary)}/month · Paid on the 1st
                via UPI/NEFT
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-hairline-soft tabular-nums">
              <div>
                <p className="text-[12px] text-ink-muted">Days worked</p>
                <p className="font-serif text-[20px] font-medium text-ink mt-0.5">
                  {daysWorked}
                </p>
                <p className="text-[12px] text-ink-muted">
                  +{formatINR(baseEarned)}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-ink-muted">Overtime</p>
                <p className="font-serif text-[20px] font-medium text-brand-primary-dark mt-0.5">
                  {overtimeHrs}h
                </p>
                <p className="text-[12px] text-ink-muted">
                  +{formatINR(overtimePay)}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-ink-muted">Advances</p>
                <p className="font-serif text-[20px] font-medium text-status-error mt-0.5">
                  -{formatINR(advancesTaken)}
                </p>
                <p className="text-[12px] text-ink-muted">Mid-month</p>
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-4">
            <h2 className="font-serif text-[22px] font-medium text-ink">
              Request salary advance
            </h2>
            <form onSubmit={handleAdvanceSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[12px] font-medium text-ink-muted block mb-1">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    min={100}
                    max={Math.max(500, Math.round(netPayable * 0.6))}
                    value={advAmount}
                    onChange={(e) => setAdvAmount(e.target.value)}
                    className="w-full h-11 px-3 rounded-[10px] border border-hairline bg-canvas text-[14px] text-ink tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-medium text-ink-muted block mb-1">
                    Reason
                  </label>
                  <input
                    value={advReason}
                    onChange={(e) => setAdvReason(e.target.value)}
                    className="w-full h-11 px-3 rounded-[10px] border border-hairline bg-canvas text-[14px] text-ink"
                  />
                </div>
              </div>
              <Button
                variant="accent"
                size="thumb"
                loading={submitting}
                type="submit"
                className="w-full sm:w-auto"
              >
                {!submitting && <Icon name="add" size={18} />}
                Submit Advance Request
              </Button>
            </form>
          </Card>

          <section className="space-y-3">
            <h3 className="font-serif text-[20px] font-medium text-ink">
              Advance history
            </h3>
            <Card className="divide-y divide-hairline-soft">
              {myAdvances.map((adv) => (
                <div
                  key={adv.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-[14px] font-medium text-ink tabular-nums">
                      {formatINR(adv.amount)} · {adv.reason}
                    </p>
                    <p className="text-[12px] text-ink-muted">{adv.createdAt}</p>
                  </div>
                  <Badge
                    tone={
                      adv.status === "approved"
                        ? "success"
                        : adv.status === "rejected"
                        ? "error"
                        : "warning"
                    }
                  >
                    {adv.status}
                  </Badge>
                </div>
              ))}
              {myAdvances.length === 0 && (
                <p className="px-5 py-4 text-[13px] text-ink-muted">
                  No advance requests recorded yet.
                </p>
              )}
            </Card>
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          <Card className="p-5 space-y-4">
            <h2 className="font-serif text-[22px] font-medium text-ink">
              Propose peer shift swap
            </h2>
            <p className="text-[13px] text-ink-muted -mt-2">
              Only overtime-compliant teammates are listed below.
            </p>
            <form onSubmit={handleSwapSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[12px] font-medium text-ink-muted block mb-1">
                    Shift date
                  </label>
                  <input
                    value={swapDate}
                    onChange={(e) => setSwapDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-[10px] border border-hairline bg-canvas text-[14px] text-ink"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-medium text-ink-muted block mb-1">
                    Window
                  </label>
                  <input
                    value={swapWindow}
                    onChange={(e) => setSwapWindow(e.target.value)}
                    className="w-full h-11 px-3 rounded-[10px] border border-hairline bg-canvas text-[14px] text-ink tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-medium text-ink-muted block mb-1">
                    Swap with
                  </label>
                  <select
                    value={swapTarget}
                    onChange={(e) => setSwapTarget(e.target.value)}
                    className="w-full h-11 px-3 rounded-[10px] border border-hairline bg-canvas text-[14px] text-ink"
                  >
                    <option value="Raju Gowda">Raju Gowda</option>
                    <option value="Kiran Verma">Kiran Verma</option>
                  </select>
                </div>
              </div>
              <Button
                variant="accent"
                size="thumb"
                loading={submitting}
                type="submit"
              >
                {!submitting && <Icon name="swap_horiz" size={18} />}
                Send Swap Request
              </Button>
            </form>
          </Card>

          <section className="space-y-3">
            <h3 className="font-serif text-[20px] font-medium text-ink">
              Swap requests
            </h3>
            <Card className="divide-y divide-hairline-soft">
              {mySwaps.map((sw) => (
                <div
                  key={sw.id}
                  className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      name="schedule"
                      size={18}
                      className="text-brand-secondary"
                    />
                    <div>
                      <p className="text-[14px] font-medium text-ink">
                        {sw.requesterName} ⇄ {sw.targetName}
                      </p>
                      <p className="text-[12px] text-ink-muted tabular-nums">
                        {sw.shiftDate} · {sw.shiftWindow}
                      </p>
                    </div>
                  </div>
                  <Badge
                    tone={
                      sw.status === "approved"
                        ? "success"
                        : sw.status === "rejected"
                        ? "error"
                        : "warning"
                    }
                  >
                    {sw.status}
                  </Badge>
                </div>
              ))}
            </Card>
          </section>
        </div>
      )}
    </div>
  );
}
