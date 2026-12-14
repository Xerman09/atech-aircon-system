"use client";

import {
  Activity,
  ChevronDown,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  LogOut,
  Moon,
  Settings,
  Sun,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { logoutAction } from "@/lib/auth-actions";

const STORAGE_KEY = "atech-theme";

const ICONS = {
  dashboard: LayoutDashboard,
  settings: Settings,
  external: ExternalLink,
  activity: Activity,
} as const;

export type ProfileMenuIcon = keyof typeof ICONS;

export interface ProfileMenuItem {
  label: string;
  href: string;
  icon: ProfileMenuIcon;
  external?: boolean;
}

export interface ProfileMenuProps {
  userName: string;
  userEmail: string;
  roleLabel: string;
  items: ProfileMenuItem[];
  loginUrl: string;
}

function subscribeTheme(callback: () => void): () => void {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

const isDarkTheme = () => document.documentElement.classList.contains("dark");

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Top-bar profile button with a dropdown list of account, theme, and sign-out actions. */
export function ProfileMenu({ userName, userEmail, roleLabel, items, loginUrl }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const [signingOut, startSignOut] = useTransition();
  const dark = useSyncExternalStore(subscribeTheme, isDarkTheme, () => false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    function onPointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  function toggleTheme() {
    const next = !isDarkTheme();
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
    } catch {
      // Storage may be unavailable in private browsing; the choice still applies for this visit.
    }
  }

  function handleSignOut() {
    startSignOut(() => {
      void logoutAction(loginUrl);
    });
  }

  const initials = getInitials(userName);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Profile menu for ${userName}`}
        className="inline-flex min-h-11 items-center gap-2.5 rounded-xl border border-border bg-surface px-2.5 py-1.5 text-left transition-colors duration-200 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-semibold text-on-primary">
          {initials ? initials : <UserRound aria-hidden="true" className="size-4 text-sky-300" />}
        </span>
        <span className="hidden min-w-0 sm:block">
          <span className="block max-w-36 truncate caption-5 font-semibold text-fg">{userName}</span>
          <span className="block max-w-36 truncate text-[11px] text-fg-muted">{roleLabel}</span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`size-4 shrink-0 text-fg-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Profile options"
          className="absolute right-0 z-40 mt-2 w-64 origin-top-right rounded-xl border border-border bg-surface p-1.5 shadow-lg dark:shadow-none"
        >
          <div className="mb-1 border-b border-border px-3 py-2.5">
            <p className="truncate caption-5 font-semibold text-fg">{userName}</p>
            <p className="truncate text-xs text-fg-muted">{userEmail}</p>
            <span className="mt-1.5 inline-flex rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-accent-strong">
              {roleLabel}
            </span>
          </div>

          <div className="flex flex-col gap-0.5">
            {items.map((item) => {
              const Icon = ICONS[item.icon];
              if (item.external) {
                return (
                  <a
                    key={item.href}
                    role="menuitem"
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 body-6 font-medium text-fg transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <Icon aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />
                    <span className="truncate">{item.label}</span>
                  </a>
                );
              }

              return (
                <Link
                  key={item.href}
                  role="menuitem"
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 body-6 font-medium text-fg transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}

            <button
              type="button"
              role="menuitem"
              onClick={toggleTheme}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left body-6 font-medium text-fg transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {dark ? (
                <Sun aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />
              ) : (
                <Moon aria-hidden="true" className="size-4 shrink-0 text-accent-strong" />
              )}
              <span>{dark ? "Switch to light theme" : "Switch to dark theme"}</span>
            </button>
          </div>

          <div className="my-1 border-t border-border" />

          <button
            type="button"
            role="menuitem"
            disabled={signingOut}
            aria-busy={signingOut}
            onClick={handleSignOut}
            className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left body-6 font-medium text-destructive transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
          >
            {signingOut ? (
              <Loader2 aria-hidden="true" className="size-4 shrink-0 animate-spin" />
            ) : (
              <LogOut aria-hidden="true" className="size-4 shrink-0" />
            )}
            <span>{signingOut ? "Signing out..." : "Sign out"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
