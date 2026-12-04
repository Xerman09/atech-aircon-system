"use client";

import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Globe,
  Layers,
  Loader2,
  Minus,
  Palette,
  Pencil,
  Save,
  Users,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { formatMoney } from "@/lib/format";
import type { PlanDefinition, PlanModuleDefinition } from "@/lib/super-admin/plans";
import { updatePlanDefinitionAction } from "@/lib/super-admin-actions";

export interface SuperAdminPlansViewProps {
  initialPlans: PlanDefinition[];
  moduleCatalog: PlanModuleDefinition[];
  error: string | null;
}

export function SuperAdminPlansView({
  initialPlans,
  moduleCatalog,
  error,
}: SuperAdminPlansViewProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [plans, setPlans] = useState<PlanDefinition[]>(initialPlans);
  const [busyCell, setBusyCell] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null,
  );

  // Edit tier modal state
  const [editTarget, setEditTarget] = useState<PlanDefinition | null>(null);
  const [tierName, setTierName] = useState("");
  const [tierTagline, setTierTagline] = useState("");
  const [tierPrice, setTierPrice] = useState("");
  const [tierMaxUsers, setTierMaxUsers] = useState("");
  const [tierBranding, setTierBranding] = useState(false);
  const [tierSubdomain, setTierSubdomain] = useState(false);
  const [savingTier, setSavingTier] = useState(false);

  useEffect(() => {
    if (!editTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEditTarget(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editTarget]);

  function openEditModal(plan: PlanDefinition) {
    setEditTarget(plan);
    setTierName(plan.name);
    setTierTagline(plan.tagline);
    setTierPrice(plan.monthly_price_php !== null ? String(plan.monthly_price_php) : "");
    setTierMaxUsers(plan.max_users !== null ? String(plan.max_users) : "");
    setTierBranding(plan.allow_custom_branding);
    setTierSubdomain(plan.allow_subdomain);
  }

  async function handleToggleModule(plan: PlanDefinition, mod: PlanModuleDefinition) {
    const nextValue = !plan.modules[mod.key];
    const cellKey = `${plan.plan_key}:${mod.key}`;
    setFeedback(null);
    setBusyCell(cellKey);

    const res = await updatePlanDefinitionAction({
      planKey: plan.plan_key,
      modules: { ...plan.modules, [mod.key]: nextValue },
    });

    setBusyCell(null);
    if (res.ok && res.plan) {
      setPlans((prev) => prev.map((p) => (p.plan_key === res.plan!.plan_key ? res.plan! : p)));
      setFeedback({
        type: "success",
        message: `${nextValue ? "Enabled" : "Disabled"} ${mod.label} on ${res.plan.name}.`,
      });
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: res.error ?? "Failed to update module entitlement." });
    }
  }

  async function handleSaveTier(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setFeedback(null);
    setSavingTier(true);

    const parsedPrice = tierPrice.trim() === "" ? null : Number(tierPrice.trim());
    const parsedUsers = tierMaxUsers.trim() === "" ? null : Number.parseInt(tierMaxUsers.trim(), 10);

    const res = await updatePlanDefinitionAction({
      planKey: editTarget.plan_key,
      name: tierName.trim(),
      tagline: tierTagline.trim(),
      monthly_price_php: Number.isFinite(parsedPrice) ? parsedPrice : null,
      max_users: Number.isFinite(parsedUsers) ? parsedUsers : null,
      allow_custom_branding: tierBranding,
      allow_subdomain: tierSubdomain,
    });

    setSavingTier(false);
    if (res.ok && res.plan) {
      setPlans((prev) => prev.map((p) => (p.plan_key === res.plan!.plan_key ? res.plan! : p)));
      setFeedback({ type: "success", message: `Saved configuration for ${res.plan.name}.` });
      setEditTarget(null);
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: res.error ?? "Unable to save plan details." });
    }
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-surface p-6 body-6 text-destructive"
      >
        <span className="flex items-center gap-2">
          <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
          <span>{error}</span>
        </span>
        <button
          type="button"
          onClick={() => startTransition(() => router.refresh())}
          className={buttonClasses("secondary", "sm")}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-xl border p-4 body-6 ${
            feedback.type === "error"
              ? "border-destructive/40 bg-surface text-destructive"
              : "border-success/40 bg-surface text-fg"
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "error" ? (
              <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
            ) : (
              <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-success" />
            )}
            <span>{feedback.message}</span>
          </span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setFeedback(null)}
            className="inline-flex size-10 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      )}

      {/* Plan Summary Cards */}
      <section aria-label="Subscription plan summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan) => (
          <article
            key={plan.plan_key}
            className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-surface-muted px-2 py-0.5 caption-5 font-semibold uppercase text-accent-strong">
                  {plan.plan_key}
                </span>
                <span className="inline-flex items-center gap-1 caption-5 text-fg-muted tabular-nums">
                  <Building2 aria-hidden="true" className="size-3.5" />
                  <span>{plan.business_count} shops</span>
                </span>
              </div>
              <h2 className="mt-3 title-2 font-bold text-fg">{plan.name}</h2>
              <p className="mt-1 caption-5 text-fg-muted">{plan.tagline}</p>

              <p className="mt-4 title-3 font-bold text-fg tabular-nums">
                {plan.monthly_price_php !== null
                  ? `${formatMoney(plan.monthly_price_php, "PHP")} / mo`
                  : "Unpublished (TBD)"}
              </p>

              <div className="mt-3 flex flex-col gap-1.5 border-t border-border pt-3 caption-5 text-fg-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Users aria-hidden="true" className="size-3.5 text-accent-strong" />
                  <span>{plan.max_users !== null ? `Up to ${plan.max_users} users` : "Unlimited users"}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Palette aria-hidden="true" className="size-3.5 text-accent-strong" />
                  <span>{plan.allow_custom_branding ? "Custom branding enabled" : "Standard storefront branding"}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Globe aria-hidden="true" className="size-3.5 text-accent-strong" />
                  <span>{plan.allow_subdomain ? "Wildcard subdomain included" : "Path routing only"}</span>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openEditModal(plan)}
              className={buttonClasses("secondary", "sm", "w-full")}
            >
              <Pencil aria-hidden="true" className="size-3.5" />
              <span>Edit {plan.name}</span>
            </button>
          </article>
        ))}
      </section>

      {/* Desktop Matrix Table */}
      <section aria-label="Module entitlement matrix" className="hidden overflow-x-auto rounded-xl border border-border bg-surface shadow-sm md:block dark:shadow-none">
        <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Layers aria-hidden="true" className="size-5 text-accent-strong" />
            <div>
              <h2 className="title-2 font-semibold text-fg">Module Entitlements Matrix</h2>
              <p className="caption-5 text-fg-muted">
                Toggle which client operations modules are unlocked per subscription tier.
              </p>
            </div>
          </div>
        </div>

        <table className="w-full border-collapse text-left">
          <thead className="border-b border-border bg-surface-muted caption-3 text-fg-muted uppercase">
            <tr>
              <th className="px-6 py-3">Client Module</th>
              {plans.map((p) => (
                <th key={p.plan_key} className="px-4 py-3 text-center">
                  {p.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {moduleCatalog.map((mod) => (
              <tr key={mod.key} className="hover:bg-surface-muted/40">
                <td className="px-6 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="title-4 font-semibold text-fg">{mod.label}</span>
                    <span className="rounded border border-border bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-fg-muted">
                      {mod.category}
                    </span>
                    <span className="text-[11px] font-semibold text-accent-strong">{mod.phase}</span>
                  </div>
                  <p className="mt-1 caption-5 text-fg-muted">{mod.description}</p>
                </td>
                {plans.map((plan) => {
                  const enabled = Boolean(plan.modules[mod.key]);
                  const cellKey = `${plan.plan_key}:${mod.key}`;
                  const busy = busyCell === cellKey;
                  return (
                    <td key={cellKey} className="px-4 py-4 text-center">
                      <button
                        type="button"
                        disabled={busy}
                        aria-pressed={enabled}
                        aria-label={`Toggle ${mod.label} on ${plan.name} plan`}
                        onClick={() => handleToggleModule(plan, mod)}
                        className={`inline-flex size-11 items-center justify-center rounded-lg border transition-colors ${
                          enabled
                            ? "border-success/40 bg-success/10 text-success hover:bg-success/20"
                            : "border-border bg-surface-muted text-fg-muted hover:border-border-strong hover:text-fg"
                        } disabled:opacity-60`}
                      >
                        {busy ? (
                          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                        ) : enabled ? (
                          <Check aria-hidden="true" className="size-4" />
                        ) : (
                          <Minus aria-hidden="true" className="size-4" />
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Mobile Stacked Entitlement Cards */}
      <section aria-label="Module entitlement cards" className="flex flex-col gap-4 md:hidden">
        {moduleCatalog.map((mod) => (
          <article key={mod.key} className="rounded-xl border border-border bg-surface p-4">
            <p className="title-4 font-semibold text-fg">{mod.label}</p>
            <p className="mt-1 caption-5 text-fg-muted">{mod.description}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3">
              {plans.map((plan) => {
                const enabled = Boolean(plan.modules[mod.key]);
                const cellKey = `${plan.plan_key}:${mod.key}`;
                const busy = busyCell === cellKey;
                return (
                  <button
                    key={cellKey}
                    type="button"
                    disabled={busy}
                    aria-pressed={enabled}
                    onClick={() => handleToggleModule(plan, mod)}
                    className={`flex min-h-11 items-center justify-between rounded-lg border px-3 py-2 caption-5 font-semibold ${
                      enabled
                        ? "border-success/40 bg-success/10 text-success"
                        : "border-border bg-surface-muted text-fg-muted"
                    }`}
                  >
                    <span>{plan.name}</span>
                    {busy ? (
                      <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                    ) : enabled ? (
                      <Check aria-hidden="true" className="size-3.5" />
                    ) : (
                      <Minus aria-hidden="true" className="size-3.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </article>
        ))}
      </section>

      {/* Edit Tier Modal */}
      {editTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-tier-title"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--overlay)] p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-lg sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="caption-3 uppercase text-accent-strong">{editTarget.plan_key} Tier</p>
                <h2 id="edit-tier-title" className="mt-1 heading-6 text-fg">
                  Configure {editTarget.name}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close tier modal"
                onClick={() => setEditTarget(null)}
                className="inline-flex size-11 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-muted hover:text-fg"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTier} className="mt-5 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="tier-name" className="title-4 text-fg">
                  Plan Display Name
                </label>
                <input
                  id="tier-name"
                  type="text"
                  required
                  maxLength={80}
                  value={tierName}
                  onChange={(e) => setTierName(e.target.value)}
                  className="min-h-11 rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="tier-tagline" className="title-4 text-fg">
                  Audience / Tagline
                </label>
                <input
                  id="tier-tagline"
                  type="text"
                  maxLength={200}
                  value={tierTagline}
                  onChange={(e) => setTierTagline(e.target.value)}
                  className="min-h-11 rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="tier-price" className="title-4 text-fg">
                    Monthly Price (PHP, blank = TBD)
                  </label>
                  <input
                    id="tier-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={tierPrice}
                    onChange={(e) => setTierPrice(e.target.value)}
                    placeholder="Unpublished"
                    className="min-h-11 rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg tabular-nums"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="tier-users" className="title-4 text-fg">
                    Max Users (blank = Unlimited)
                  </label>
                  <input
                    id="tier-users"
                    type="number"
                    min="1"
                    step="1"
                    value={tierMaxUsers}
                    onChange={(e) => setTierMaxUsers(e.target.value)}
                    placeholder="Unlimited"
                    className="min-h-11 rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg tabular-nums"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-surface-muted p-4">
                <label className="flex cursor-pointer items-center gap-2.5 body-6 text-fg">
                  <input
                    type="checkbox"
                    checked={tierBranding}
                    onChange={(e) => setTierBranding(e.target.checked)}
                    className="size-4 accent-[var(--primary)]"
                  />
                  <span>Allow custom logo, brand colors &amp; rate catalog</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 body-6 text-fg">
                  <input
                    type="checkbox"
                    checked={tierSubdomain}
                    onChange={(e) => setTierSubdomain(e.target.checked)}
                    className="size-4 accent-[var(--primary)]"
                  />
                  <span>Allow dedicated wildcard subdomain routing</span>
                </label>
              </div>

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className={buttonClasses("secondary", "md")}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTier}
                  className={buttonClasses("primary", "md", "disabled:opacity-60")}
                >
                  {savingTier ? (
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                  ) : (
                    <Save aria-hidden="true" className="size-4" />
                  )}
                  <span>Save tier settings</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
