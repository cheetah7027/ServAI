"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useServAI } from "@/lib/store";
import type { OutletId, UserRole } from "@/lib/types";
import { DEMO_ORG } from "@/lib/seed";
import { ServLogo } from "@/components/serv-logo";
import { Icon, Spinner } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

const ROLE_CARDS: {
  role: UserRole;
  name: string;
  title: string;
  initials: string;
  summary: string;
  homeRoute: string;
  accent: "pink" | "aqua" | "baja" | "neutral";
}[] = [
  {
    role: "founder",
    name: "Kabir Malhotra",
    title: "Founder / Owner",
    initials: "KM",
    summary: "Full multi-outlet P&L, margin leaks, PO approvals & Q&A",
    homeRoute: "/",
    accent: "pink",
  },
  {
    role: "manager",
    name: "Meera Nair",
    title: "Store Manager",
    initials: "MN",
    summary: "@ServAI ops chat, transfers, invoice holds & AI roster",
    homeRoute: "/ops/chat",
    accent: "aqua",
  },
  {
    role: "head_barista",
    name: "Raju Gowda",
    title: "Head Barista",
    initials: "RG",
    summary: "Hinglish voice stock counts, bill scan & morning prep",
    homeRoute: "/staff/home",
    accent: "baja",
  },
  {
    role: "floor_barista",
    name: "Priya Shetty",
    title: "Floor Barista",
    initials: "PS",
    summary: "Selfie punch-in, shift swaps & live salary khata",
    homeRoute: "/staff/home",
    accent: "neutral",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { state, loginAsRole, setOutlet } = useServAI();
  const [selectedOutlet, setSelectedOutlet] = useState<OutletId>(
    state.activeOutletId
  );
  const [busyRole, setBusyRole] = useState<UserRole | null>(null);

  const handleLogin = (role: UserRole, destination: string) => {
    if (busyRole) return;
    setBusyRole(role);
    setOutlet(selectedOutlet);
    setTimeout(() => {
      loginAsRole(role);
      router.replace(destination);
    }, 360);
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-between px-4 py-10 md:py-16">
      <div className="w-full max-w-[460px] mx-auto space-y-7">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-[16px] bg-surface border border-hairline elevation-1">
            <ServLogo size={32} />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-serif text-[34px] md:text-[40px] font-medium leading-none tracking-[-0.015em] text-ink">
              Sign in to Serv AI
            </h1>
            <p className="text-[14px] text-ink-muted">
              {DEMO_ORG.name} · {DEMO_ORG.city} Back-of-House workspace
            </p>
          </div>
        </div>

        {/* Outlet Selection */}
        <div className="space-y-2">
          <label className="text-[12px] font-medium text-ink-muted block px-1">
            Select outlet
          </label>
          <div className="grid grid-cols-3 gap-2 bg-toggle-track p-1 rounded-[14px]">
            {state.outlets.map((o) => {
              const active = selectedOutlet === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSelectedOutlet(o.id)}
                  className={cn(
                    "h-9 px-2 rounded-[10px] text-[12px] font-medium transition-all cursor-pointer truncate",
                    active
                      ? "bg-surface text-ink shadow-[0_1px_2px_rgba(20,36,38,0.08)]"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  {o.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Role-based login cards — outer 20px / p-2 -> inner controls cleanly aligned */}
        <div className="space-y-2.5">
          <p className="text-[12px] font-medium text-ink-muted px-1">
            Choose account role to continue
          </p>

          <div className="space-y-2.5">
            {ROLE_CARDS.map((card) => {
              const isBusy = busyRole === card.role;
              return (
                <button
                  key={card.role}
                  type="button"
                  disabled={busyRole !== null}
                  onClick={() => handleLogin(card.role, card.homeRoute)}
                  className={cn(
                    "w-full text-left rounded-[16px] bg-surface border border-hairline p-4 flex items-center gap-3.5 elevation-1 transition-all cursor-pointer group active:scale-[0.99] disabled:opacity-60",
                    card.accent === "pink"
                      ? "hover:border-brand-accent"
                      : "hover:border-brand-primary"
                  )}
                >
                  <div
                    className={cn(
                      "h-11 w-11 rounded-[12px] flex items-center justify-center text-[13px] font-semibold shrink-0 border",
                      card.accent === "pink" &&
                        "bg-brand-accent-light text-brand-accent border-brand-accent/25",
                      card.accent === "aqua" &&
                        "bg-brand-primary-light text-brand-primary-dark border-brand-primary/45",
                      card.accent === "baja" &&
                        "bg-brand-secondary-light text-brand-secondary-dark border-brand-secondary/35",
                      card.accent === "neutral" &&
                        "bg-surface-tonal text-ink border-hairline"
                    )}
                  >
                    {card.initials}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[15px] font-medium text-ink truncate">
                        {card.name}
                      </span>
                      <span className="text-[12px] text-ink-muted shrink-0">
                        {card.title}
                      </span>
                    </div>
                    <p className="text-[12px] text-ink-muted mt-0.5 leading-snug">
                      {card.summary}
                    </p>
                  </div>

                  <div className="shrink-0 text-ink-muted group-hover:text-ink transition-colors">
                    {isBusy ? (
                      <Spinner size={18} className="text-brand-accent" />
                    ) : (
                      <Icon name="arrow_forward" size={18} />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <footer className="pt-10 text-center text-[12px] text-ink-muted">
        Role permissions are enforced across screens · Sign out anytime to
        switch accounts.
      </footer>
    </div>
  );
}
