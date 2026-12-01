import type { Metadata } from "next";
import { Suspense } from "react";
import RegisterForm from "./register-form";

export const metadata: Metadata = {
  title: "Create account"
};

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mx-auto h-[640px] max-w-md animate-pulse rounded-3xl border border-slate-200 bg-white" />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
