"use client";

import { Loader2, LogOut } from "lucide-react";
import { useTransition } from "react";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { logoutAction } from "@/lib/auth-actions";

export function SignOutButton({ redirectTo }: { redirectTo: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      aria-busy={pending}
      onClick={() => {
        startTransition(() => {
          void logoutAction(redirectTo);
        });
      }}
      className={buttonClasses("secondary", "sm", "disabled:opacity-60")}
    >
      {pending ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <LogOut aria-hidden="true" className="size-4" />}
      <span>{pending ? "Signing out..." : "Sign out"}</span>
    </button>
  );
}
