import { ArrowRight, Building2, ShieldCheck, Store } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ButtonLink, buttonClasses } from "@/components/ui/ButtonLink";
import { appConfig } from "@/lib/config";

export default function PortalHomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <BrandMark />
          <div className="flex items-center gap-2">
            <ButtonLink href="/super-admin" variant="ghost" size="sm">
              Super Admin
            </ButtonLink>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-10 px-4 py-14 md:px-6">
        <section className="max-w-2xl">
          <p className="caption-3 text-accent-strong">ATech Aircon Workspace Portal</p>
          <h1 className="mt-3 heading-3 text-fg">
            Multi-tenant storefronts and admin workspaces for aircon businesses
          </h1>
          <p className="mt-4 body-lead text-fg-muted">
            Every registered aircon sales and servicing company gets its own public storefront and
            protected operations workspace on this portal.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href={`${appConfig.marketingUrl}/register`}
              className={buttonClasses("primary", "md")}
            >
              <span>Register your business</span>
              <ArrowRight aria-hidden="true" className="size-4" />
            </a>
            <a
              href={`${appConfig.marketingUrl}/providers`}
              className={buttonClasses("secondary", "md")}
            >
              <span>Browse provider directory</span>
            </a>
          </div>
        </section>

        <section aria-label="Portal entry points" className="grid gap-6 md:grid-cols-3">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none">
            <span className="inline-flex size-10 items-center justify-center rounded-lg bg-surface-muted text-accent-strong">
              <Store aria-hidden="true" className="size-5" />
            </span>
            <h2 className="title-2 text-fg">Tenant Storefronts</h2>
            <p className="body-6 text-fg-muted">
              Accessible via <code className="rounded bg-surface-muted px-1.5 py-0.5 text-xs text-fg">/sites/[slug]</code>{" "}
              or custom subdomains <code className="rounded bg-surface-muted px-1.5 py-0.5 text-xs text-fg">{`{slug}.${appConfig.rootDomain}`}</code>.
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none">
            <span className="inline-flex size-10 items-center justify-center rounded-lg bg-surface-muted text-accent-strong">
              <Building2 aria-hidden="true" className="size-5" />
            </span>
            <h2 className="title-2 text-fg">Tenant Admin Portal</h2>
            <p className="body-6 text-fg-muted">
              Business owners and technicians sign in at{" "}
              <code className="rounded bg-surface-muted px-1.5 py-0.5 text-xs text-fg">/sites/[slug]/admin/login</code>{" "}
              to manage inquiries, customers, units, and invoices.
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-6 shadow-sm dark:shadow-none">
            <span className="inline-flex size-10 items-center justify-center rounded-lg bg-surface-muted text-accent-strong">
              <ShieldCheck aria-hidden="true" className="size-5" />
            </span>
            <h2 className="title-2 text-fg">ATech Super Admin</h2>
            <p className="body-6 text-fg-muted">
              Platform administrators review new business registrations, manage subscriptions, and
              monitor platform health.
            </p>
            <div className="mt-auto pt-2">
              <ButtonLink href="/super-admin/login" variant="ghost" size="sm" className="px-0">
                <span>Go to Super Admin</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </ButtonLink>
            </div>
          </div>
        </section>
      </div>

      <footer className="border-t border-border bg-surface py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 body-6 text-fg-muted md:px-6">
          <span>ATech Aircon Platform</span>
          <a href={appConfig.marketingUrl} className="text-accent-strong hover:underline">
            Return to ATech Aircon main site
          </a>
        </div>
      </footer>
    </div>
  );
}
