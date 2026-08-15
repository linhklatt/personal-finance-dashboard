"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { AuthFormState } from "@/app/actions/auth";

type AuthFormProps = {
  mode: "login" | "signup";
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
};

const COPY = {
  login: {
    title: "Sign in",
    submit: "Sign in",
    pending: "Signing in…",
    prompt: "Need an account?",
    linkText: "Create one",
    href: "/signup",
    autoComplete: "current-password",
  },
  signup: {
    title: "Create your account",
    submit: "Create account",
    pending: "Creating account…",
    prompt: "Already have an account?",
    linkText: "Sign in",
    href: "/login",
    autoComplete: "new-password",
  },
} as const;

export function AuthForm({ mode, action }: AuthFormProps) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const copy = COPY[mode];

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f9f9f7] px-6 font-sans dark:bg-[#0d0d0d]">
      <div className="w-full max-w-sm">
        <h1 className="mb-1 text-2xl font-semibold text-[color:var(--viz-primary-ink)]">
          Personal Finance Dashboard
        </h1>
        <p className="mb-6 text-sm text-[color:var(--viz-secondary-ink)]">{copy.title}</p>

        <form
          action={formAction}
          className="flex flex-col gap-4 rounded-xl border border-black/10 bg-[color:var(--viz-surface)] p-6 dark:border-white/10"
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-[color:var(--viz-primary-ink)]">Email</span>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              className="rounded-lg border border-black/10 bg-transparent px-3 py-2 text-sm text-[color:var(--viz-primary-ink)] outline-none focus:border-black/30 dark:border-white/10 dark:focus:border-white/30"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-[color:var(--viz-primary-ink)]">Password</span>
            <input
              name="password"
              type="password"
              required
              minLength={mode === "signup" ? 8 : undefined}
              autoComplete={copy.autoComplete}
              className="rounded-lg border border-black/10 bg-transparent px-3 py-2 text-sm text-[color:var(--viz-primary-ink)] outline-none focus:border-black/30 dark:border-white/10 dark:focus:border-white/30"
            />
            {mode === "signup" && (
              <span className="text-xs text-[color:var(--viz-secondary-ink)]">
                At least 8 characters.
              </span>
            )}
          </label>

          {state?.error && (
            <p
              role="alert"
              className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-400"
            >
              {state.error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-[color:var(--viz-primary-ink)] px-4 py-2 text-sm font-medium text-[#f9f9f7] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#0d0d0d]"
          >
            {pending ? copy.pending : copy.submit}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-[color:var(--viz-secondary-ink)]">
          {copy.prompt}{" "}
          <Link href={copy.href} className="font-medium text-[color:var(--viz-primary-ink)] underline">
            {copy.linkText}
          </Link>
        </p>
      </div>
    </div>
  );
}
