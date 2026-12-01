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
  MailIcon,
  UserIcon
} from "@/components/icons";
import PasswordField from "@/components/password-field";
import { safeNext } from "@/lib/navigation";
import { useAuth } from "@/providers/auth-provider";
import { useToast } from "@/providers/toast-provider";

interface RegisterErrors {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
}

export default function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading, register } = useAuth();
  const { success, error: toastError } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const next = safeNext(searchParams.get("next"));
  const loginHref =
    next === "/" ? "/login" : `/login?next=${encodeURIComponent(next)}`;
  const signedIn = !loading && Boolean(user);

  function validate(): RegisterErrors {
    const nextErrors: RegisterErrors = {};

    if (name.trim().length < 2) {
      nextErrors.name = "Enter your name using at least 2 characters.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (password.length < 8) {
      nextErrors.password = "Use at least 8 characters.";
    } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      nextErrors.password = "Include at least one letter and one number.";
    }

    if (confirm !== password) {
      nextErrors.confirm = "Passwords do not match.";
    }

    return nextErrors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const nextErrors = validate();
    setErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    setSubmitting(true);

    try {
      const created = await register(name.trim(), email.trim(), password);
      success(`Welcome to RailTix, ${created.name.split(" ")[0]}.`);
      router.push(next);
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "Could not create your account. Please try again.";

      setFormError(message);
      toastError(message);
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title={signedIn ? "You're already signed in" : "Create your account"}
      description={
        signedIn
          ? `Signed in as ${user?.email}. You can continue to search trains or switch accounts.`
          : "Create an account to see live seat maps and hold seats for ten minutes."
      }
      footer={
        signedIn ? (
          <span>Sign out above if you need to use a different account.</span>
        ) : (
          <>
            Already have an account?{" "}
            <Link
              href={loginHref}
              className="font-semibold text-emerald-700 hover:underline"
            >
              Sign in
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
            label="Full name"
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setErrors((current) => ({ ...current, name: undefined }));
            }}
            placeholder="Your full name"
            autoComplete="name"
            icon={<UserIcon className="h-4 w-4" />}
            error={errors.name}
            required
          />

          <FormField
            label="Email address"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setErrors((current) => ({ ...current, email: undefined }));
            }}
            placeholder="you@example.com"
            autoComplete="email"
            inputMode="email"
            icon={<MailIcon className="h-4 w-4" />}
            error={errors.email}
            required
          />

          <PasswordField
            value={password}
            onChange={(value) => {
              setPassword(value);
              setErrors((current) => ({ ...current, password: undefined }));
            }}
            autoComplete="new-password"
            placeholder="Create a password"
            hint="At least 8 characters with one letter and one number."
            error={errors.password}
            minLength={8}
          />

          <PasswordField
            label="Confirm password"
            value={confirm}
            onChange={(value) => {
              setConfirm(value);
              setErrors((current) => ({ ...current, confirm: undefined }));
            }}
            autoComplete="new-password"
            placeholder="Repeat your password"
            error={errors.confirm}
            minLength={8}
          />

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white shadow-sm shadow-emerald-900/20 transition hover:bg-emerald-800 focus:outline-none focus:ring-4 focus:ring-emerald-500/25 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
          >
            {submitting ? (
              <>
                <LoaderIcon className="h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : (
              <>
                Create account
                <ArrowRightIcon className="h-4 w-4" />
              </>
            )}
          </button>

          <p className="text-center text-xs leading-5 text-slate-500">
            You can release a seat hold at any time from the seat map.
          </p>
        </form>
      )}
    </AuthShell>
  );
}
