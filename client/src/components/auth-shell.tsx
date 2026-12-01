import Link from "next/link";
import type { ReactNode } from "react";
import {
  CheckIcon,
  ClockIcon,
  LockIcon,
  SeatIcon,
  ShieldIcon,
  TrainIcon
} from "@/components/icons";

interface AuthShellProps {
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}

const highlights = [
  {
    icon: TrainIcon,
    text: "Search schedules across the Bangladesh Railway network"
  },
  {
    icon: SeatIcon,
    text: "Compare classes and see live seat availability"
  },
  {
    icon: LockIcon,
    text: "Hold up to six seats for ten minutes per reservation"
  }
];

export default function AuthShell({
  title,
  description,
  children,
  footer
}: AuthShellProps) {
  return (
    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1fr] lg:items-stretch lg:py-16">
      <div className="relative hidden overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-800 to-teal-800 p-9 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="hero-grid absolute inset-0 opacity-50" />
        <div className="absolute -right-16 top-10 h-64 w-64 rounded-full bg-emerald-300/20 blur-3xl" />
        <div className="absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-amber-300/15 blur-3xl" />

        <div className="relative">
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-inset ring-white/15">
              <TrainIcon className="h-5 w-5" />
            </span>
            <span className="leading-tight">
              <span className="block text-base font-semibold tracking-tight">
                RailTix
              </span>
              <span className="block text-[11px] font-medium uppercase tracking-[0.16em] text-emerald-200">
                Bangladesh Railway
              </span>
            </span>
          </Link>

          <h2 className="mt-12 max-w-sm text-3xl font-semibold leading-tight tracking-tight">
            One account for every journey.
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-6 text-emerald-50/80">
            Sign in to see live seat maps and keep your selected seats reserved
            while you finish planning.
          </p>

          <ul className="mt-8 space-y-4">
            {highlights.map((item) => {
              const Icon = item.icon;

              return (
                <li
                  key={item.text}
                  className="flex items-start gap-3 text-sm text-emerald-50/90"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-inset ring-white/10">
                    <Icon className="h-4 w-4 text-emerald-200" />
                  </span>
                  <span className="pt-1">{item.text}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative mt-12 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-200">
            <ShieldIcon className="h-4 w-4" />
            Built for safe holds
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-emerald-950/40 px-3.5 py-3">
            <span className="inline-flex items-center gap-2 text-xs text-emerald-50/80">
              <ClockIcon className="h-4 w-4 text-amber-300" />
              Seat hold timer
            </span>
            <span className="font-mono text-lg font-semibold text-white">
              09:42
            </span>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-emerald-100/60">
            <CheckIcon className="h-3.5 w-3.5 text-emerald-300" />
            Release anytime from the seat map
          </p>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-md flex-col justify-center">
        <div className="mb-6 flex items-center gap-3 lg:hidden">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
            <TrainIcon className="h-5 w-5" />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-semibold tracking-tight text-slate-900">
              RailTix
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
              Bangladesh Railway
            </span>
          </span>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {description}
          </p>
          <div className="mt-6">{children}</div>
        </div>

        <div className="mt-5 text-center text-sm text-slate-500">{footer}</div>
      </div>
    </section>
  );
}
