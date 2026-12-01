import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "./login-form";

export const metadata: Metadata = {
  title: "Sign in"
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mx-auto h-[520px] max-w-md animate-pulse rounded-3xl border border-slate-200 bg-white" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
