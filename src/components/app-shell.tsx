"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useServAI } from "@/lib/store";
import { cn } from "@/lib/utils";
import { DEMO_ORG } from "@/lib/seed";
import { ServLogo } from "./serv-logo";
import { TopBar } from "./top-bar";
import { Icon, Spinner } from "./ui/icon";

interface NavItem {
  href: string;
  label: string;
  icon: string;
  count?: number;
  countUrgent?: boolean;
  restrictedFor?: ("founder" | "manager" | "head_barista" | "floor_barista")[];
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { state, currentUser, currentOutlet, isHydrated, logout } = useServAI();

  const isLoginRoute = pathname === "/login";

  useEffect(() => {
    if (!isHydrated) return;
    if (!state.isAuthenticated && !isLoginRoute) {
      router.replace("/login");
    }
  }, [isHydrated, state.isAuthenticated, isLoginRoute, router]);

  // Clean unauthenticated /login route (no sidebar, no top bar, no bottom nav)
  if (isLoginRoute) {
    return <main className="min-h-screen bg-canvas">{children}</main>;
  }

  // Smooth loading gate before auth hydration resolves (prevents shell flash)
  if (!isHydrated || !state.isAuthenticated) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center gap-3">
        <ServLogo size={32} />
        <Spinner size={18} className="text-brand-primary-dark" />
      </div>
    );
  }

  const pendingActions = state.opsMessages.filter(
    (m) => m.actionCardType && m.actionStatus === "pending"
  ).length;
  const pendingInvoices = state.invoices.filter(
    (i) => i.status === "pending_audit"
  ).length;
  const isStaffRole =
    state.activeRole === "head_barista" || state.activeRole === "floor_barista";

  const commandNav: NavItem[] = [
    { href: "/", label: "Overview", icon: "home" },
    {
      href: "/ops/chat",
      label: "@ServAI Chat",
      icon: "chat_bubble",
      count: pendingActions,
      countUrgent: true,
    },
    {
      href: "/inventory",
      label: "Inventory & Audits",
      icon: "inventory_2",
      count: pendingInvoices,
    },
    { href: "/team/roster", label: "Roster & Floor", icon: "calendar_clock" },
    {
      href: "/finance/pnl",
      label: "Live P&L",
      icon: "trending_up",
      restrictedFor: ["manager", "head_barista", "floor_barista"],
    },
  ];

  const staffNav: NavItem[] = [
    { href: "/staff/home", label: "Shift & Punch-In", icon: "schedule" },
    { href: "/staff/count", label: "Voice Count", icon: "mic" },
    { href: "/staff/scan", label: "Scan Bill", icon: "document_scanner" },
    { href: "/staff/pay", label: "My Pay", icon: "account_balance_wallet" },
  ];

  // Single mobile navigation pattern — clean bottom tab bar (zero hamburger menu)
  const mobileTabs: NavItem[] = isStaffRole
    ? [
        { href: "/staff/home", label: "Shift", icon: "schedule" },
        { href: "/staff/count", label: "Count", icon: "mic" },
        { href: "/staff/scan", label: "Scan", icon: "document_scanner" },
        { href: "/staff/pay", label: "Pay", icon: "account_balance_wallet" },
      ]
    : state.activeRole === "founder"
    ? [
        { href: "/", label: "Home", icon: "home" },
        {
          href: "/ops/chat",
          label: "Chat",
          icon: "chat_bubble",
          count: pendingActions,
          countUrgent: true,
        },
        { href: "/inventory", label: "Stock", icon: "inventory_2" },
        { href: "/team/roster", label: "Roster", icon: "calendar_clock" },
        { href: "/finance/pnl", label: "P&L", icon: "trending_up" },
      ]
    : [
        {
          href: "/ops/chat",
          label: "Chat",
          icon: "chat_bubble",
          count: pendingActions,
          countUrgent: true,
        },
        { href: "/inventory", label: "Stock", icon: "inventory_2" },
        { href: "/team/roster", label: "Roster", icon: "calendar_clock" },
        { href: "/staff/count", label: "Count", icon: "mic" },
        { href: "/staff/scan", label: "Scan", icon: "document_scanner" },
      ];

  const handleDesktopSignOut = () => {
    logout();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen flex bg-canvas">
      {/* Desktop fixed quiet left rail */}
      <aside className="hidden md:flex flex-col w-[256px] lg:w-[272px] shrink-0 border-r border-hairline sticky top-0 h-screen bg-canvas">
        <div className="h-14 px-4 flex items-center border-b border-hairline-soft">
          <Link href="/" className="flex items-center gap-2.5">
            <ServLogo size={26} />
            <span className="font-serif text-[22px] font-semibold text-ink tracking-[-0.01em]">
              Serv AI
            </span>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          <div className="px-2">
            <p className="text-[13px] font-medium text-ink">{DEMO_ORG.name}</p>
            <p className="text-[12px] text-ink-muted mt-0.5">
              {currentOutlet.name} · {currentOutlet.posProvider}
            </p>
          </div>

          <div>
            <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-ink-subtle">
              Command
            </p>
            <div className="space-y-0.5">
              {commandNav.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                const locked = item.restrictedFor?.includes(state.activeRole);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "h-9 px-2.5 rounded-[10px] flex items-center justify-between text-[14px] transition-colors",
                      active
                        ? "bg-surface border border-hairline text-ink font-medium elevation-1"
                        : "text-ink-muted hover:text-ink hover:bg-surface-tonal border border-transparent"
                    )}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon
                        name={item.icon}
                        size={18}
                        filled={active}
                        className={
                          active ? "text-brand-primary-dark" : "text-ink-muted"
                        }
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {locked ? (
                      <Icon name="lock" size={14} className="text-ink-subtle" />
                    ) : item.count && item.count > 0 ? (
                      <span
                        className={cn(
                          "min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-medium inline-flex items-center justify-center tabular-nums",
                          item.countUrgent
                            ? "bg-brand-accent text-white"
                            : "bg-status-warning-light text-status-warning-text border border-status-warning/70"
                        )}
                      >
                        {item.count}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-ink-subtle">
              Staff Floor
            </p>
            <div className="space-y-0.5">
              {staffNav.map((item) => {
                const active = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "h-9 px-2.5 rounded-[10px] flex items-center gap-2.5 text-[14px] transition-colors",
                      active
                        ? "bg-surface border border-hairline text-ink font-medium elevation-1"
                        : "text-ink-muted hover:text-ink hover:bg-surface-tonal border border-transparent"
                    )}
                  >
                    <Icon
                      name={item.icon}
                      size={18}
                      filled={active}
                      className={
                        active ? "text-brand-primary-dark" : "text-ink-muted"
                      }
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Signed-in persona footer with Sign out */}
        <div className="p-3 border-t border-hairline-soft flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 px-1.5 min-w-0">
            <div className="h-8 w-8 rounded-full bg-brand-primary-light text-brand-primary-dark border border-brand-primary/55 text-[12px] font-semibold flex items-center justify-center shrink-0">
              {currentUser.avatarInitials}
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-ink truncate">
                {currentUser.fullName}
              </p>
              <p className="text-[12px] text-ink-muted truncate">
                {currentUser.roleLabel}
              </p>
            </div>
          </div>
          <button
            onClick={handleDesktopSignOut}
            className="h-8 w-8 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-tonal cursor-pointer shrink-0"
            title="Sign out"
            aria-label="Sign out"
          >
            <Icon name="logout" size={16} />
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar />
        <main className="flex-1 safe-bottom-pad">{children}</main>
      </div>

      {/* Android-first single mobile navigation bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface/96 backdrop-blur-md border-t border-hairline px-1.5 pt-1 flex items-center justify-around"
        style={{ paddingBottom: "max(6px, env(safe-area-inset-bottom))" }}
        aria-label="Primary mobile navigation"
      >
        {mobileTabs.map((tab) => {
          const active =
            tab.href === "/"
              ? pathname === "/"
              : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "relative flex-1 min-h-[50px] px-1 rounded-[12px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
                active
                  ? "text-brand-primary-dark bg-brand-primary-light/70"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              <Icon name={tab.icon} size={22} filled={active} />
              <span>{tab.label}</span>
              {tab.count && tab.count > 0 && (
                <span className="absolute top-1.5 right-[22%] min-w-[16px] h-4 px-1 rounded-full bg-brand-accent text-white text-[10px] font-medium flex items-center justify-center tabular-nums">
                  {tab.count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
