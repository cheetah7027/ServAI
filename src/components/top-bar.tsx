"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useServAI } from "@/lib/store";
import type { OutletId, UserRole } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ServLogo } from "./serv-logo";
import { Icon, Spinner } from "./ui/icon";
import { Button } from "./ui/primitives";

const MOBILE_PERSONAS: {
  role: UserRole;
  name: string;
  title: string;
  initials: string;
  route: string;
}[] = [
  { role: "founder", name: "Kabir Malhotra", title: "Founder", initials: "KM", route: "/" },
  { role: "manager", name: "Meera Nair", title: "Store Manager", initials: "MN", route: "/team/roster" },
  { role: "floor_barista", name: "Priya Shetty", title: "Floor Barista", initials: "PS", route: "/staff/home" },
];

export function TopBar() {
  const router = useRouter();
  const {
    state,
    currentUser,
    currentOutlet,
    setOutlet,
    loginAsRole,
    toggleOfflineMode,
    syncOfflineQueue,
    resetDemoData,
    logout,
  } = useServAI();
  const [syncing, setSyncing] = useState(false);
  const [syncFlash, setSyncFlash] = useState<string | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);

  const handleSync = () => {
    setSyncing(true);
    setTimeout(() => {
      const synced = syncOfflineQueue();
      setSyncing(false);
      setSyncFlash(
        synced > 0 ? `Synced ${synced} record${synced > 1 ? "s" : ""}` : "Synced"
      );
      setTimeout(() => setSyncFlash(null), 2400);
    }, 550);
  };

  const handleSignOut = () => {
    setProfileOpen(false);
    logout();
    router.replace("/login");
  };

  const handleReset = () => {
    setProfileOpen(false);
    resetDemoData();
    router.replace("/login");
  };

  const handleSwitchRole = (role: UserRole, route: string) => {
    setProfileOpen(false);
    loginAsRole(role);
    router.push(route);
  };

  const isStaff =
    state.activeRole === "head_barista" || state.activeRole === "floor_barista";

  return (
    <>
      <header className="sticky top-0 z-30 shrink-0 h-14 bg-canvas/95 backdrop-blur-md border-b border-hairline-soft px-3.5 md:px-6 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href={isStaff ? "/staff/home" : "/"}
            className="flex md:hidden items-center gap-2 shrink-0"
          >
            <ServLogo size={24} />
            <span className="font-serif text-[20px] font-semibold text-ink leading-none tracking-[-0.01em]">
              Serv AI
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-2 text-[13px] text-ink-muted">
            <span className="font-medium text-ink">{currentOutlet.label}</span>
            <span>·</span>
            <span>{currentOutlet.posProvider} connected</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
          {syncFlash && (
            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-status-success-light border border-status-success/45 text-status-success-text text-[11px] font-medium animate-in">
              <Icon name="check_circle" size={14} filled />
              {syncFlash}
            </span>
          )}

          <div className="relative flex items-center">
            <Icon
              name="location_on"
              size={16}
              className="text-brand-primary-dark pointer-events-none absolute left-2.5"
            />
            <select
              value={state.activeOutletId}
              onChange={(e) => setOutlet(e.target.value as OutletId)}
              aria-label="Active outlet"
              className="appearance-none h-9 pl-7 pr-6 rounded-full bg-surface border border-hairline text-[12px] font-medium text-ink cursor-pointer hover:border-brand-primary transition-colors max-w-[126px] truncate"
            >
              {state.outlets.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
            <Icon
              name="keyboard_arrow_down"
              size={16}
              className="text-ink-muted pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2"
            />
          </div>

          {state.offlineQueue.length > 0 ? (
            <button
              onClick={handleSync}
              disabled={syncing}
              className="h-9 px-2.5 rounded-full bg-status-warning-light border border-status-warning text-status-warning-text text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer tabular-nums"
              aria-label="Sync queued records"
            >
              {syncing ? <Spinner size={14} /> : <Icon name="sync" size={16} />}
              <span>{syncing ? "…" : state.offlineQueue.length}</span>
            </button>
          ) : (
            <button
              onClick={toggleOfflineMode}
              className={cn(
                "h-9 px-2.5 rounded-full border text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors",
                state.isOfflineMode
                  ? "bg-status-warning-light border-status-warning text-status-warning-text"
                  : "bg-surface border-hairline text-ink-muted hover:text-ink"
              )}
              title="Toggle offline simulation"
              aria-label="Toggle offline mode"
            >
              <Icon
                name={state.isOfflineMode ? "wifi_off" : "wifi"}
                size={16}
                className={
                  state.isOfflineMode
                    ? "text-status-warning-text"
                    : "text-status-success-text"
                }
              />
              <span className="hidden sm:inline">
                {state.isOfflineMode ? "Offline" : "Online"}
              </span>
            </button>
          )}

          {/* Mobile avatar -> opens clean Role Switcher & Account sheet */}
          <button
            onClick={() => setProfileOpen(true)}
            className="h-9 w-9 rounded-full bg-brand-primary-light border border-brand-primary/55 text-brand-primary-dark text-[12px] font-semibold flex items-center justify-center cursor-pointer shrink-0 md:hidden"
            aria-label="Account and demo role switcher"
          >
            {currentUser.avatarInitials}
          </button>

          <button
            onClick={handleSignOut}
            className="hidden md:inline-flex h-9 px-3 rounded-full border border-hairline bg-surface hover:bg-surface-tonal text-[12px] font-medium text-ink-muted hover:text-ink items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Icon name="logout" size={16} />
            Sign out
          </button>
        </div>
      </header>

      {/* Mobile clean Demo Role Switcher bottom sheet */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex items-end justify-center bg-ink/35 backdrop-blur-[2px]">
          <div
            className="fixed inset-0"
            onClick={() => setProfileOpen(false)}
          />
          <div className="relative w-full bg-surface rounded-t-[24px] border-t border-hairline p-5 space-y-4 elevation-3 animate-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <p className="font-serif text-[20px] font-medium text-ink">
                  Switch persona
                </p>
                <span className="px-2 py-0.5 rounded-full bg-surface-tonal text-[10px] font-medium text-ink-muted border border-hairline-soft">
                  Demo Mode
                </span>
              </div>
              <button
                onClick={() => setProfileOpen(false)}
                className="h-8 w-8 rounded-full flex items-center justify-center text-ink-muted hover:bg-surface-tonal"
                aria-label="Close"
              >
                <Icon name="close" size={18} />
              </button>
            </div>

            <div className="space-y-2">
              {MOBILE_PERSONAS.map((p) => {
                const selected = state.activeRole === p.role;
                return (
                  <button
                    key={p.role}
                    onClick={() => handleSwitchRole(p.role, p.route)}
                    className={cn(
                      "w-full p-3 rounded-[12px] border flex items-center justify-between gap-3 text-left cursor-pointer",
                      selected
                        ? "bg-brand-primary-light/65 border-brand-primary"
                        : "bg-canvas border-hairline-soft"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 rounded-full bg-surface border border-hairline text-[12px] font-semibold text-ink flex items-center justify-center shrink-0">
                        {p.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[14px] font-medium text-ink truncate">
                          {p.name}
                        </p>
                        <p className="text-[12px] text-ink-muted">{p.title}</p>
                      </div>
                    </div>
                    {selected && (
                      <Icon
                        name="check_circle"
                        size={18}
                        filled
                        className="text-brand-primary-dark"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button variant="outline" size="md" onClick={handleReset}>
                Reset Demo
              </Button>
              <Button variant="tonal" size="md" onClick={handleSignOut}>
                Sign out
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
