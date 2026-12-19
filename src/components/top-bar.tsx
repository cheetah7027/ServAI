"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useServAI } from "@/lib/store";
import type { OutletId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ServLogo } from "./serv-logo";
import { Icon, Spinner } from "./ui/icon";
import { Button } from "./ui/primitives";

export function TopBar() {
  const router = useRouter();
  const {
    state,
    currentUser,
    currentOutlet,
    setOutlet,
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

  return (
    <>
      <header className="sticky top-0 z-30 h-14 bg-canvas/95 backdrop-blur-md border-b border-hairline-soft px-3.5 md:px-6 flex items-center justify-between gap-2">
        {/* Left: Clean app brand on mobile (no hamburger menu!), quiet outlet status on desktop */}
        <div className="flex items-center gap-2 min-w-0">
          <Link href="/" className="flex md:hidden items-center gap-2 shrink-0">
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

        {/* Right: Outlet switcher + Online/Offline sync + Account avatar */}
        <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
          {syncFlash && (
            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-status-success-light border border-status-success/45 text-status-success-text text-[11px] font-medium animate-in">
              <Icon name="check_circle" size={14} filled />
              {syncFlash}
            </span>
          )}

          {/* Outlet Selector */}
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
              className="appearance-none h-9 pl-7 pr-6 rounded-full bg-surface border border-hairline text-[12px] font-medium text-ink cursor-pointer hover:border-brand-primary transition-colors max-w-[132px] truncate"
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

          {/* Offline / Sync Toggle */}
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

          {/* Account Avatar button (replaces hamburger + debug role pills) */}
          <button
            onClick={() => setProfileOpen(true)}
            className="h-9 w-9 rounded-full bg-brand-primary-light border border-brand-primary/55 text-brand-primary-dark text-[12px] font-semibold flex items-center justify-center cursor-pointer hover:bg-[#d7eff0] transition-colors shrink-0 md:hidden"
            aria-label="Account menu"
          >
            {currentUser.avatarInitials}
          </button>

          {/* Desktop subtle Sign out */}
          <button
            onClick={handleSignOut}
            className="hidden md:inline-flex h-9 px-3 rounded-full border border-hairline bg-surface hover:bg-surface-tonal text-[12px] font-medium text-ink-muted hover:text-ink items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Icon name="logout" size={16} />
            Sign out
          </button>
        </div>
      </header>

      {/* Mobile clean Account Sheet */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex items-end justify-center bg-ink/35 backdrop-blur-[2px]">
          <div
            className="fixed inset-0"
            onClick={() => setProfileOpen(false)}
          />
          <div className="relative w-full bg-surface rounded-t-[24px] border-t border-hairline p-5 space-y-5 elevation-3 animate-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-full bg-brand-primary-light border border-brand-primary/55 text-brand-primary-dark text-[14px] font-semibold flex items-center justify-center">
                  {currentUser.avatarInitials}
                </div>
                <div>
                  <p className="text-[15px] font-medium text-ink">
                    {currentUser.fullName}
                  </p>
                  <p className="text-[12px] text-ink-muted">
                    {currentUser.roleLabel} · {currentOutlet.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setProfileOpen(false)}
                className="h-8 w-8 rounded-full flex items-center justify-center text-ink-muted hover:bg-surface-tonal"
                aria-label="Close account menu"
              >
                <Icon name="close" size={18} />
              </button>
            </div>

            <div className="space-y-2">
              <Button
                variant="accent"
                size="thumb"
                className="w-full"
                onClick={handleSignOut}
              >
                <Icon name="logout" size={18} />
                Sign out / Switch role
              </Button>
              <Button
                variant="tonal"
                size="thumb"
                className="w-full"
                onClick={handleReset}
              >
                <Icon name="restart_alt" size={18} />
                Reset demo data
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
