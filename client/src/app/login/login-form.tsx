"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import AlreadySignedIn from "@/components/already-signed-in";
import AuthShell from "@/components/auth-shell";
import FormField from "@/components/form-field";
import {
  AlertIcon,
  ArrowRightIcon,
  LoaderIcon,
  MailIcon
} from "@/components/icons";
import PasswordField from "@/components/password-field";
import { safeNext } from "@/lib/navigation";
import { useAuth } from "@/providers/auth-provider";
import { useToast } from "@/providers/toast-provider";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading, login } = useAuth();
  const { success, error: toastError } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const next = safeNext(searchParams.get("next"));
  const registerHref =
    next === "/" ? "/register" : `/register?next=${encodeURIComponent(next)}`;
  const signedIn = !loading && Boolean(user);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!email.trim() || !password) {
      setFormError("Enter your email address and password.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError("Enter a valid email address.");
      return;
    }

    setSubmitting(true);

    try {
      const signedInUser = await login(email.trim(), password);
      success(`Welcome back, ${signedInUser.name.split(" ")[0]}.`);
      router.push(next);
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "Sign in failed. Please try again.";

      setFormError(message);
      toastError(message);
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title={signedIn ? "You're already signed in" : "Welcome back"}
      description={
        signedIn
          ? `Signed in as ${user?.email}. You can continue to search trains or switch accounts.`
          : "Sign in to open live seat maps and keep your seats reserved while you plan."
      }
      footer={
        signedIn ? (
          <span>Sign out above if you need to use a different account.</span>
        ) : (
          <>
            New to RailTix?{" "}
            <Link
              href={registerHref}
              className="font-semibold text-emerald-700 hover:underline"
            >
              Create an account
            </Link>
          </>
        )
      }
    >
      {signedIn ? (
        <AlreadySignedIn />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm leading-5 text-rose-700"
            >
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          ) : null}

          <FormField
            label="Email address"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            inputMode="email"
            icon={<MailIcon className="h-4 w-4" />}
            required
          />

          <PasswordField
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            placeholder="Enter your password"
          />

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white shadow-sm shadow-emerald-900/20 transition hover:bg-emerald-800 focus:outline-none focus:ring-4 focus:ring-emerald-500/25 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
          >
            {submitting ? (
              <>
                <LoaderIcon className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign in
                <ArrowRightIcon className="h-4 w-4" />
              </>
            )}
          </button>

          <p className="text-center text-xs leading-5 text-slate-500">
            Seat holds are tied to your account and expire automatically.
          </p>
        </form>
      )}
    </AuthShell>
  );
}
