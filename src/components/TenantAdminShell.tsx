"use client";

import {
  BarChart3,
  BookOpen,
  ChevronRight,
  CreditCard,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Inbox,
  Landmark,
  LayoutDashboard,
  Lock,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Settings,
  Snowflake,
  TrendingUp,
  UserRound,
  Users,
  Wrench,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { afterSignUpManual } from "@/components/AfterSignUpManual";
import { dashboardManual } from "@/components/DashboardManual";
import { GuidesMenu } from "@/components/GuidesMenu";
import { ProfileMenu, type ProfileMenuItem } from "@/components/ProfileMenu";
import { signInManual } from "@/components/SignInManual";

/** Every shop manual, most used first. Add new ones here to list them under Guides. */
export const SHOP_MANUALS = [dashboardManual, afterSignUpManual, signInManual];

const ICONS = {
  dashboard: LayoutDashboard,
  inquiries: Inbox,
  customers: Users,
  services: Wrench,
  quotations: FileText,
  invoices: FileSpreadsheet,
  payments: CreditCard,
  expenses: Receipt,
  bankAccounts: Landmark,
  coa: BookOpen,
  arAging: BarChart3,
  financials: TrendingUp,
  settings: Settings,
} as const;

export type TenantNavIcon = keyof typeof ICONS;

export interface TenantNavItem {
  label: string;
  href: string;
  icon: TenantNavIcon;
  /** Path under the shop site this item covers, e.g. "/admin/customers" (its sub-pages count too). */
  match: string;
  /** False when the business's plan does not include this module; the page then explains how to upgrade. */
  inPlan: boolean;
}

export interface TenantNavGroup {
  heading: string;
  items: TenantNavItem[];
}

export interface TenantAdminShellProps {
  businessName: string;
  userName: string;
  userEmail: string;
  roleLabel: string;
  groups: TenantNavGroup[];
  storefrontUrl: string;
  loginUrl: string;
  children: ReactNode;
}

/** True when the current path is the item's page or one of its sub-pages, in both path and subdomain routing. */
export function isNavActive(pathname: string, match: string): boolean {
  const path = pathname.replace(/\/+$/, "");
  if (match === "/admin") return path.endsWith("/admin");
  return path.endsWith(match) || path.includes(`${match}/`);
}

/** Shop admin frame: a fixed sidebar on large screens and a slide-over menu on phones and tablets. */
export function TenantAdminShell({ businessName, userName, userEmail, roleLabel, groups, storefrontUrl, loginUrl, children }: TenantAdminShellProps) {
  const pathname = usePathname() ?? "";
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarHidden, setSidebarHidden] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setDrawerOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const allItems = groups.flatMap((g) => g.items);
  const activeTitle = allItems.find((item) => isNavActive(pathname, item.match))?.label ?? "Dashboard";
  const dashboardHref = allItems.find((item) => item.match === "/admin")?.href ?? loginUrl;
  const settingsHref = allItems.find((item) => item.match === "/admin/settings")?.href;
  const profileItems: ProfileMenuItem[] = [
    { label: "Dashboard", href: dashboardHref, icon: "dashboard" },
    ...(settingsHref ? [{ label: "Storefront settings", href: settingsHref, icon: "settings" as const }] : []),
    { label: "View booking page", href: storefrontUrl, icon: "external", external: true },
  ];

  function renderSidebar(isMobile: boolean) {
    return (
      <div className="flex h-full flex-col justify-between bg-surface">
        <div>
          <div className="flex h-16 items-center justify-between gap-2 border-b border-border px-4">
            <Link
              href={dashboardHref}
              onClick={() => setDrawerOpen(false)}
              className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
                <Snowflake aria-hidden="true" className="size-5 text-accent" />
              </span>
              <span className="min-w-0">
                <span className="block truncate title-4 font-semibold text-fg">{businessName}</span>
                <span className="block caption-5 text-fg-muted">Shop admin</span>
              </span>
            </Link>
            {isMobile && (
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            )}
          </div>

          <nav aria-label={isMobile ? "Shop admin menu" : "Shop admin"} className="flex flex-col gap-6 p-4">
            {groups.map((group) => (
              <div key={group.heading}>
                <p className="px-3 caption-5 font-semibold tracking-wider text-fg-muted uppercase">{group.heading}</p>
                <ul className="mt-2 flex flex-col gap-1">
                  {group.items.map((item) => {
                    const Icon = ICONS[item.icon];
                    const active = isNavActive(pathname, item.match);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          aria-label={item.inPlan ? undefined : `${item.label} (not in your plan)`}
                          onClick={() => setDrawerOpen(false)}
                          className={`flex min-h-11 items-center justify-between gap-2.5 rounded-lg px-3 py-2 body-6 font-medium transition-colors duration-200 ${
                            active ? "bg-primary text-on-primary shadow-sm" : "text-fg-muted hover:bg-surface-muted hover:text-fg"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon aria-hidden="true" className={`size-4 shrink-0 ${active ? "text-sky-300" : "text-accent-strong"}`} />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {!item.inPlan && (
                            <span className="inline-flex shrink-0 items-center" title="Not in your plan">
                              <Lock aria-hidden="true" className="size-3.5" />
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}

            <div>
              <p className="px-3 caption-5 font-semibold tracking-wider text-fg-muted uppercase">Your shop</p>
              <ul className="mt-2 flex flex-col gap-1">
                <li>
                  <a
                    href={storefrontUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="View booking page (opens in a new tab)"
                    className="flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 py-2 body-6 font-medium text-fg-muted transition-colors duration-200 hover:bg-surface-muted hover:text-fg"
                  >
                    <span className="flex items-center gap-2.5">
                      <ExternalLink aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />
                      <span>View booking page</span>
                    </span>
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="border-t border-border p-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-muted p-3">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
              <UserRound aria-hidden="true" className="size-4 text-sky-300" />
            </span>
            <div className="min-w-0">
              <p className="truncate caption-5 font-semibold text-fg">{userName}</p>
              <p className="truncate text-xs text-fg-muted">{userEmail}</p>
              <p className="mt-0.5 text-[11px] font-medium text-accent-strong">{roleLabel}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-1 bg-canvas">
      {!sidebarHidden && (
        <aside className="hidden w-64 shrink-0 border-r border-border lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto">
          {renderSidebar(false)}
        </aside>
      )}

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Shop admin menu">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 h-full w-72 max-w-[85vw] overflow-y-auto border-r border-border bg-surface shadow-xl">{renderSidebar(true)}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-3 px-4 md:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={drawerOpen}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-fg hover:bg-surface-muted lg:hidden"
              >
                <Menu aria-hidden="true" className="size-5" />
              </button>
              <button
                type="button"
                onClick={() => setSidebarHidden((prev) => !prev)}
                aria-label={sidebarHidden ? "Show sidebar" : "Hide sidebar"}
                aria-pressed={sidebarHidden}
                title={sidebarHidden ? "Show sidebar" : "Hide sidebar"}
                className="hidden size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-fg transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:inline-flex"
              >
                {sidebarHidden ? (
                  <PanelLeftOpen aria-hidden="true" className="size-5" />
                ) : (
                  <PanelLeftClose aria-hidden="true" className="size-5" />
                )}
              </button>
              <div className="flex min-w-0 items-center gap-1.5 text-fg-muted">
                <span className="hidden max-w-48 truncate caption-5 font-medium sm:inline">{businessName}</span>
                <ChevronRight aria-hidden="true" className="hidden size-3.5 shrink-0 sm:inline" />
                <span className="truncate title-4 font-semibold text-fg">{activeTitle}</span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <GuidesMenu label="Guides" manuals={SHOP_MANUALS} />
              <ProfileMenu
                userName={userName}
                userEmail={userEmail}
                roleLabel={roleLabel}
                items={profileItems}
                loginUrl={loginUrl}
              />
            </div>
          </div>
        </header>

        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
}
