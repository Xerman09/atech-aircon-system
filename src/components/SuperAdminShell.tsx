"use client";

import {
  Activity,
  BookOpen,
  Building2,
  ChevronRight,
  Clock,
  CreditCard,
  ExternalLink,
  Globe,
  Layers,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  ShieldCheck,
  TrendingUp,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { GuidesMenu } from "@/components/GuidesMenu";
import { ProfileMenu, type ProfileMenuItem } from "@/components/ProfileMenu";
import { SUPER_MANUALS } from "@/components/super-manuals";
import { formatTimeZoneLabel } from "@/lib/format";

export interface SuperAdminShellProps {
  userName: string;
  userEmail: string;
  timeZone: string;
  pendingCount: number;
  marketingUrl: string;
  children: ReactNode;
}

export function SuperAdminShell({
  userName,
  userEmail,
  timeZone,
  pendingCount,
  marketingUrl,
  children,
}: SuperAdminShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarHidden, setSidebarHidden] = useState(false);

  const statusFilter = searchParams.get("status") ?? "";
  const subStatusFilter = searchParams.get("subscription_status") ?? "";

  useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setDrawerOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const operationsItems = [
    {
      label: "Overview",
      href: "/super-admin",
      icon: LayoutDashboard,
      active: pathname === "/super-admin" && !statusFilter && !subStatusFilter,
      badge: null as number | null,
    },
    {
      label: "Registered Businesses",
      href: "/super-admin/businesses",
      icon: Building2,
      active: pathname === "/super-admin/businesses" && statusFilter !== "pending",
      badge: null as number | null,
    },
    {
      label: "Pending Approvals",
      href: "/super-admin/businesses?status=pending",
      icon: Clock,
      active:
        (pathname === "/super-admin/businesses" || pathname === "/super-admin") &&
        statusFilter === "pending",
      badge: pendingCount > 0 ? pendingCount : null,
    },
    {
      label: "Subscriptions",
      href: "/super-admin/subscriptions",
      icon: CreditCard,
      active: pathname === "/super-admin/subscriptions" || subStatusFilter === "past_due",
      badge: null as number | null,
    },
    {
      label: "Revenue & Unpaid",
      href: "/super-admin/revenue",
      icon: TrendingUp,
      active: pathname === "/super-admin/revenue",
      badge: null as number | null,
    },
    {
      label: "Plans & Modules",
      href: "/super-admin/plans",
      icon: Layers,
      active: pathname === "/super-admin/plans",
      badge: null as number | null,
    },
  ];

  const platformItems = [
    {
      label: "Activity Log",
      href: "/super-admin/audit-logs",
      icon: ScrollText,
      active: pathname === "/super-admin/audit-logs",
      badge: null as number | null,
    },
    {
      label: "System Health",
      href: "/super-admin/settings",
      icon: Activity,
      active: pathname === "/super-admin/settings",
      badge: null as number | null,
    },
  ];

  const helpItems = [
    {
      label: "Manual guide",
      href: "/super-admin/manuals",
      icon: BookOpen,
      active: pathname === "/super-admin/manuals",
      badge: null as number | null,
    },
  ];

  const activeTitle =
    [...operationsItems, ...platformItems, ...helpItems].find((item) => item.active)?.label ??
    (statusFilter ? `Businesses (${statusFilter})` : "Overview");

  function renderNavGroup(
    heading: string,
    items: typeof operationsItems,
  ) {
    return (
      <div>
        <p className="px-3 caption-5 font-semibold tracking-wider text-fg-muted uppercase">
          {heading}
        </p>
        <ul className="mt-2 flex flex-col gap-1">
          {items.map(({ label, href, icon: Icon, active, badge }) => (
            <li key={label}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                onClick={() => setDrawerOpen(false)}
                className={`flex min-h-11 items-center justify-between gap-2.5 rounded-lg px-3 py-2 body-6 font-medium transition-colors duration-200 ${
                  active
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-fg-muted hover:bg-surface-muted hover:text-fg"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon
                    aria-hidden="true"
                    className={`size-4 shrink-0 ${active ? "text-sky-300" : "text-accent-strong"}`}
                  />
                  <span className="truncate">{label}</span>
                </span>
                {badge !== null && (
                  <span
                    className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                      active ? "bg-white/20 text-white" : "bg-warning/15 text-warning"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  function renderSidebarContent(isMobile: boolean) {
    return (
      <div className="flex h-full flex-col justify-between bg-surface">
        <div>
          <div className="flex h-16 items-center justify-between gap-2 border-b border-border px-4">
            <Link
              href="/super-admin"
              onClick={() => setDrawerOpen(false)}
              className="flex min-h-11 min-w-0 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <BrandMark label="Super Admin" />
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

          <nav aria-label={isMobile ? "Super admin mobile navigation" : "Super admin navigation"} className="flex flex-col gap-6 p-4">
            {renderNavGroup("Operations", operationsItems)}
            {renderNavGroup("Platform & Security", platformItems)}
            {renderNavGroup("Help", helpItems)}

            <div>
              <p className="px-3 caption-5 font-semibold tracking-wider text-fg-muted uppercase">
                Public Sites
              </p>
              <ul className="mt-2 flex flex-col gap-1">
                <li>
                  <a
                    href={`${marketingUrl}/providers`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 py-2 body-6 text-fg-muted transition-colors duration-200 hover:bg-surface-muted hover:text-fg"
                  >
                    <span className="flex items-center gap-2.5">
                      <Globe aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />
                      <span>Provider Directory</span>
                    </span>
                    <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                  </a>
                </li>
                <li>
                  <a
                    href={marketingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 py-2 body-6 text-fg-muted transition-colors duration-200 hover:bg-surface-muted hover:text-fg"
                  >
                    <span className="flex items-center gap-2.5">
                      <ExternalLink aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />
                      <span>Marketing Site</span>
                    </span>
                    <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="border-t border-border p-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-muted p-3">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
              <ShieldCheck aria-hidden="true" className="size-4 text-sky-300" />
            </span>
            <div className="min-w-0">
              <p className="truncate caption-5 font-semibold text-fg">{userName}</p>
              <p className="truncate text-xs text-fg-muted">{userEmail}</p>
              <p className="mt-0.5 text-[11px] font-medium text-accent-strong">Platform administrator</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-1 bg-canvas">
      {/* Desktop Fixed Sidebar */}
      {!sidebarHidden && (
        <aside className="hidden w-64 shrink-0 border-r border-border lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto">
          {renderSidebarContent(false)}
        </aside>
      )}

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Super Admin Navigation Drawer"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] border-r border-border bg-surface shadow-xl">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Content Column with Sticky Top Navigation Bar */}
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
                <span className="hidden caption-5 font-medium sm:inline">Platform Control</span>
                <ChevronRight aria-hidden="true" className="hidden size-3.5 shrink-0 sm:inline" />
                <span className="truncate title-4 font-semibold text-fg">{activeTitle}</span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden items-center gap-1.5 rounded-md border border-border bg-surface-muted px-2.5 py-1 caption-5 font-medium text-fg-muted md:inline-flex">
                <Clock aria-hidden="true" className="size-3.5 text-accent-strong" />
                <span>{formatTimeZoneLabel(timeZone)}</span>
              </span>
              {SUPER_MANUALS.length > 0 && <GuidesMenu label="Guides" manuals={SUPER_MANUALS} />}
              <ProfileMenu
                userName={userName}
                userEmail={userEmail}
                roleLabel="Platform administrator"
                items={
                  [
                    { label: "Overview", href: "/super-admin", icon: "dashboard" },
                    { label: "System Health", href: "/super-admin/settings", icon: "activity" },
                    { label: "Public Site", href: marketingUrl, icon: "external", external: true },
                  ] satisfies ProfileMenuItem[]
                }
                loginUrl="/super-admin/login"
              />
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 md:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
