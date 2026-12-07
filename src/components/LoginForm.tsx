"use client";

import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { useActionState, useId, useState } from "react";
import { buttonClasses } from "@/components/ui/ButtonLink";
import type { LoginActionState } from "@/lib/auth-actions";

const INITIAL_STATE: LoginActionState = { error: null, fieldErrors: {} };

export interface LoginFormProps {
  action: (prevState: LoginActionState, formData: FormData) => Promise<LoginActionState>;
  submitLabel?: string;
  emailPlaceholder?: string;
  nextPath?: string;
  showRegisteredBanner?: boolean;
}

export function LoginForm({
  action,
  submitLabel = "Sign in",
  emailPlaceholder = "owner@business.ph",
  nextPath,
  showRegisteredBanner = false,
}: LoginFormProps) {
  const id = useId();
  const [state, formAction, pending] = useActionState(action, INITIAL_STATE);
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const emailId = `${id}-email`;
  const emailErrId = `${id}-email-err`;
  const passwordId = `${id}-password`;
  const passwordErrId = `${id}-password-err`;
  const rememberId = `${id}-remember`;

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}

      {showRegisteredBanner && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-lg border border-success/30 bg-surface-muted p-4 body-6 text-fg"
        >
          <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />
          <div>
            <p className="font-semibold text-fg">Your workspace is ready</p>
            <p className="mt-0.5 text-fg-muted">
              Sign in below with the admin email and password you just registered.
            </p>
          </div>
        </div>
      )}

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-surface-muted p-4 body-6 text-destructive"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor={emailId} className="title-4 text-fg">
          Email address
        </label>
        <input
          id={emailId}
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={emailPlaceholder}
          aria-invalid={state.fieldErrors.email ? "true" : undefined}
          aria-describedby={state.fieldErrors.email ? emailErrId : undefined}
          className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-fg placeholder:text-fg-muted focus-visible:outline-3 focus-visible:outline-ring"
        />
        {state.fieldErrors.email && (
          <p id={emailErrId} className="flex items-center gap-1.5 body-6 text-destructive">
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
            <span>{state.fieldErrors.email}</span>
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={passwordId} className="title-4 text-fg">
          Password
        </label>
        <div className="relative">
          <input
            id={passwordId}
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            aria-invalid={state.fieldErrors.password ? "true" : undefined}
            aria-describedby={state.fieldErrors.password ? passwordErrId : undefined}
            className="min-h-11 w-full rounded-lg border border-border-strong bg-surface py-2 pr-12 pl-4 text-base text-fg placeholder:text-fg-muted focus-visible:outline-3 focus-visible:outline-ring"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute top-1/2 right-0.5 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-fg-muted transition-colors duration-200 hover:text-fg"
          >
            {showPassword ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
          </button>
        </div>
        {state.fieldErrors.password && (
          <p id={passwordErrId} className="flex items-center gap-1.5 body-6 text-destructive">
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
            <span>{state.fieldErrors.password}</span>
          </p>
        )}
      </div>

      <label
        htmlFor={rememberId}
        className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-surface-muted/60 px-3.5 py-2 body-6 text-fg select-none hover:bg-surface-muted"
      >
        <input
          id={rememberId}
          name="remember_me"
          type="checkbox"
          checked={rememberMe}
          onChange={(e) => setRememberMe(e.target.checked)}
          className="size-5 shrink-0 cursor-pointer accent-[var(--primary)]"
        />
        <span>Remember me for 30 days</span>
      </label>

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className={buttonClasses("primary", "md", "w-full disabled:opacity-60")}
      >
        {pending ? (
          <>
            <Loader2 aria-hidden="true" className="size-5 animate-spin" />
            <span>Signing in...</span>
          </>
        ) : (
          <>
            <Lock aria-hidden="true" className="size-4" />
            <span>{submitLabel}</span>
          </>
        )}
      </button>
    </form>
  );
}
