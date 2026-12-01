import Link from "next/link";
import { LockIcon, ShieldIcon, TrainIcon } from "@/components/icons";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700 text-white">
              <TrainIcon className="h-5 w-5" />
            </span>
            <span className="text-base font-semibold tracking-tight text-slate-900">
              RailTix
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-6 text-slate-500">
            A modern way to search Bangladesh Railway schedules, compare travel
            classes and hold your seats before booking.
          </p>
          <div className="mt-5 flex flex-wrap gap-4 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldIcon className="h-4 w-4 text-emerald-600" />
              Secure sign in
            </span>
            <span className="inline-flex items-center gap-1.5">
              <LockIcon className="h-4 w-4 text-emerald-600" />
              10-minute seat holds
            </span>
          </div>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
            Travel
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
            <li>
              <Link href="/" className="transition hover:text-emerald-700">
                Home
              </Link>
            </li>
            <li>
              <Link
                href="/search"
                className="transition hover:text-emerald-700"
              >
                Find trains
              </Link>
            </li>
            <li>
              <Link
                href="/#how-it-works"
                className="transition hover:text-emerald-700"
              >
                How it works
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
            Account
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
            <li>
              <Link href="/login" className="transition hover:text-emerald-700">
                Sign in
              </Link>
            </li>
            <li>
              <Link
                href="/register"
                className="transition hover:text-emerald-700"
              >
                Create an account
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-100">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            RailTix. Built for Bangladesh Railway travellers.
          </p>
          <p>Fares and availability are confirmed by the server.</p>
        </div>
      </div>
    </footer>
  );
}
