"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useServAI } from "@/lib/store";
import type { UserRole } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DEMO_ORG } from "@/lib/seed";
import { ServLogo } from "./serv-logo";
import { TopBar } from "./top-bar";
import { SidebarInstallCard } from "./pwa-register";
import { Icon, Spinner } from "./ui/icon";

interface NavItem {
  href: string;
  label: string;
  icon: string;
  count?: number;
  countUrgent?: boolean;
}

const DEMO_PERSONAS: {
  role: UserRole;
  name: string;
  title: string;
  initials: string;
  defaultRoute: string;
  scopeNote: string;
}[] = [
  {
    role: "founder",
    name: "Kabir Malhotra",
    title: "Founder",
    initials: "KM",
    defaultRoute: "/",
    scopeNote: "COMMAND + Multi-outlet P&L",
  },
  {
    role: "manager",
    name: "Meera Nair",
    title: "Store Manager",
    initials: "MN",
    defaultRoute: "/team/roster",
    scopeNote: "Indiranagar Ops + Roster approvals",
  },
  {
    role: "floor_barista",
    name: "Priya Shetty",
    title: "Floor Barista",
    initials: "PS",
    defaultRoute: "/staff/home",
    scopeNote: "Staff Floor + My Pay",
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { state, currentUser, currentOutlet, isHydrated, loginAsRole, logout } =
    useServAI();
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isLoginRoute = pathname === "/login";

  useEffect(() => {
    if (!isHydrated) return;
    if (!state.isAuthenticated && !isLoginRoute) {
      router.replace("/login");
    }
  }, [isHydrated, state.isAuthenticated, isLoginRoute, router]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setRoleMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  if (isLoginRoute) {
    return <main className="min-h-screen bg-canvas">{children}</main>;
  }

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
  const draftPOs = state.purchaseOrders.filter(
    (p) => p.status === "draft"
  ).length;
  const isStaffRole =
    state.activeRole === "head_barista" || state.activeRole === "floor_barista";
  const isFounder = state.activeRole === "founder";

  // Dynamic role-scoped navigation
  const commandNav: NavItem[] = isFounder
    ? [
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
        {
          href: "/vendors",
          label: "Vendors & POs",
          icon: "local_shipping",
          count: draftPOs,
        },
        { href: "/team/roster", label: "Roster & Floor", icon: "calendar_clock" },
        { href: "/finance/pnl", label: "Live P&L", icon: "trending_up" },
      ]
    : [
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
        {
          href: "/vendors",
          label: "Vendors & POs",
          icon: "local_shipping",
          count: draftPOs,
        },
        { href: "/team/roster", label: "Roster & Floor", icon: "calendar_clock" },
      ];

  const staffNav: NavItem[] = [
    { href: "/staff/home", label: "Shift & Punch-In", icon: "schedule" },
    { href: "/staff/count", label: "Voice Count", icon: "mic" },
    { href: "/staff/scan", label: "Scan Bill", icon: "document_scanner" },
    { href: "/staff/pay", label: "My Pay", icon: "account_balance_wallet" },
  ];

  // Fixed mobile bottom tab bar — 4 thumb-friendly icons for Staff Floor: Home | Count | Scan | My Pay
  const mobileTabs: NavItem[] = isStaffRole
    ? [
        { href: "/staff/home", label: "Home", icon: "home" },
        { href: "/staff/count", label: "Count", icon: "mic" },
        { href: "/staff/scan", label: "Scan", icon: "document_scanner" },
        { href: "/staff/pay", label: "My Pay", icon: "account_balance_wallet" },
      ]
    : isFounder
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

  const handleSwitchPersona = (role: UserRole, defaultRoute: string) => {
    setRoleMenuOpen(false);
    loginAsRole(role);
    // Navigate smoothly so context matches role immediately
    if (role === "floor_barista" && !pathname.startsWith("/staff")) {
      router.push(defaultRoute);
    } else if (role === "manager" && pathname.startsWith("/finance")) {
      router.push("/team/roster");
    } else if (role === "founder" && pathname.startsWith("/staff/pay")) {
      router.push("/");
    }
  };

  const handleDesktopSignOut = () => {
    setRoleMenuOpen(false);
    logout();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen md:h-dvh md:overflow-hidden bg-canvas">
      {/* Desktop locked left rail (never scrolls with page content) */}
      <aside className="hidden md:flex flex-col w-[264px] lg:w-[276px] fixed top-0 bottom-0 left-0 z-40 h-dvh border-r border-hairline bg-canvas">
        <div className="h-14 px-4 flex items-center border-b border-hairline-soft">
          <Link href={isStaffRole ? "/staff/home" : "/"} className="flex items-center gap-2.5">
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

          {!isStaffRole && (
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
                      {item.count && item.count > 0 ? (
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
          )}

          {/* Staff Floor section: primary for Priya/Raju, compact operational access for Manager */}
          {(isStaffRole || state.activeRole === "manager") && (
            <div>
              <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-ink-subtle">
                Staff Floor
              </p>
              <div className="space-y-0.5">
                {staffNav
                  .filter(
                    (item) =>
                      isStaffRole ||
                      item.href === "/staff/count" ||
                      item.href === "/staff/scan"
                  )
                  .map((item) => {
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
          )}
        </nav>

        {/* Docked PWA Install Card (replaces floating bottom-right banner) */}
        <SidebarInstallCard />

        {/* Interactive 1-Click Demo Role Switcher Profile Card */}
        <div className="relative p-3 border-t border-hairline-soft" ref={menuRef}>
          {roleMenuOpen && (
            <div className="absolute bottom-full left-3 right-3 mb-2 rounded-[16px] bg-surface border border-hairline p-2 elevation-3 space-y-1 animate-in z-50">
              <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-ink-subtle">
                Switch Demo Persona
              </p>
              {DEMO_PERSONAS.map((p) => {
                const selected = state.activeRole === p.role;
                return (
                  <button
                    key={p.role}
                    onClick={() => handleSwitchPersona(p.role, p.defaultRoute)}
                    className={cn(
                      "w-full text-left px-2.5 py-2 rounded-[10px] flex items-center gap-2.5 transition-colors cursor-pointer",
                      selected
                        ? "bg-brand-primary-light/70 text-ink"
                        : "hover:bg-canvas text-ink"
                    )}
                  >
                    <div className="h-8 w-8 rounded-full bg-surface border border-hairline text-ink text-[11px] font-semibold flex items-center justify-center shrink-0">
                      {p.initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium leading-tight truncate">
                        {p.name}
                      </p>
                      <p className="text-[11px] text-ink-muted truncate">
                        {p.title} · {p.scopeNote}
                      </p>
                    </div>
                    {selected && (
                      <Icon
                        name="check_circle"
                        size={16}
                        filled
                        className="text-brand-primary-dark"
                      />
                    )}
                  </button>
                );
              })}
              <div className="pt-1 mt-1 border-t border-hairline-soft">
                <button
                  onClick={handleDesktopSignOut}
                  className="w-full px-2.5 py-1.5 rounded-[8px] text-left text-[12px] font-medium text-ink-muted hover:text-ink hover:bg-canvas flex items-center gap-2 cursor-pointer"
                >
                  <Icon name="logout" size={16} />
                  Sign out to login screen
                </button>
              </div>
            </div>
          )}

          <button
            onClick={() => setRoleMenuOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-2 p-1.5 rounded-[12px] hover:bg-surface border border-transparent hover:border-hairline transition-colors cursor-pointer text-left"
            aria-expanded={roleMenuOpen}
            aria-label="Switch demo role"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-9 w-9 rounded-full bg-brand-primary-light text-brand-primary-dark border border-brand-primary/55 text-[12px] font-semibold flex items-center justify-center shrink-0">
                {currentUser.avatarInitials}
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-ink truncate">
                  {currentUser.fullName}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[11px] text-ink-muted truncate">
                    {currentUser.roleLabel}
                  </span>
                  <span className="px-1.5 py-[1px] rounded-full bg-surface-tonal text-[10px] font-medium text-ink-muted border border-hairline-soft shrink-0">
                    Demo Mode
                  </span>
                </div>
              </div>
            </div>
            <Icon
              name={roleMenuOpen ? "keyboard_arrow_down" : "unfold_more"}
              size={18}
              className="text-ink-muted"
            />
          </button>
        </div>
      </aside>

      {/* Main column: natural scroll on mobile, independent inner scroll pane on desktop */}
      <div className="min-h-screen md:h-dvh flex flex-col min-w-0 md:pl-[264px] lg:pl-[276px] overflow-x-clip">
        <TopBar />
        <main className="flex-1 safe-bottom-pad min-w-0 overflow-x-clip md:overflow-y-auto">
          {children}
        </main>
      </div>

      {/* Android-first fixed bottom tab bar */}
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
                "relative flex-1 min-h-[52px] px-1 rounded-[12px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
                active
                  ? "text-brand-primary-dark bg-brand-primary-light/70"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              <Icon name={tab.icon} size={22} filled={active} />
              <span className="truncate">{tab.label}</span>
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
