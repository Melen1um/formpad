"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";
import { DemoButton } from "./demo-button";

type Mode = "login" | "signup";

export function AuthForm({ mode, next }: { mode: Mode; next: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    setPending(true);
    setError(null);
    const result =
      mode === "login"
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({
            name: String(data.get("name") ?? "").trim(),
            email,
            password,
          });
    if (result.error) {
      setPending(false);
      setError(messageFor(mode, result.error.code, result.error.status));
      return;
    }
    router.replace(next);
    router.refresh();
  }

  const isLogin = mode === "login";
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[28px] font-semibold">{isLogin ? "Sign in" : "Create your account"}</h1>
        <p className="mt-2 text-sm text-muted">
          {isLogin ? "Welcome back. Your forms are where you left them." : "Free, no card. Your first form takes a minute."}
        </p>
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate={false}>
        {!isLogin ? (
          <Field label="Name" htmlFor="name">
            <Input id="name" name="name" autoComplete="name" required maxLength={80} />
          </Field>
        ) : null}
        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
        </Field>
        <Field label="Password" htmlFor="password" hint={isLogin ? undefined : "At least 8 characters"}>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={isLogin ? "current-password" : "new-password"}
            required
            minLength={8}
            maxLength={128}
          />
        </Field>
        {error ? (
          <p className="rounded-[var(--radius-control)] bg-danger-soft px-3.5 py-2.5 text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" variant="primary" size="lg" disabled={pending} className="w-full">
          {pending ? (isLogin ? "Signing in..." : "Creating account...") : isLogin ? "Sign in" : "Create account"}
        </Button>
      </form>

      <div className="flex items-center gap-3 text-xs text-faint">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>

      <DemoButton next={next} />

      <p className="text-center text-sm text-muted">
        {isLogin ? "New to Formpad? " : "Already have an account? "}
        <Link
          href={`${isLogin ? "/signup" : "/login"}${next !== "/forms" ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-medium text-ink underline"
        >
          {isLogin ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </div>
  );
}

function messageFor(mode: Mode, code: string | undefined, status: number): string {
  if (status === 429) return "Too many attempts. Wait a minute and try again.";
  if (mode === "login") return "Email or password is incorrect.";
  if (code?.includes("ALREADY_EXISTS")) return "An account with this email already exists. Sign in instead.";
  if (code?.includes("PASSWORD_TOO_SHORT")) return "The password needs at least 8 characters.";
  if (code?.includes("INVALID_EMAIL")) return "Enter a valid email address.";
  return "Could not create the account. Check the fields and try again.";
}
