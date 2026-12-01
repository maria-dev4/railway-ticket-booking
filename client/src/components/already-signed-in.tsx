"use client";

import Link from "next/link";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  LogOutIcon,
  SearchIcon
} from "@/components/icons";
import { initials } from "@/lib/format";
import { useAuth } from "@/providers/auth-provider";

export default function AlreadySignedIn() {
  const { user, logout } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <div>
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-semibold text-white">
          {initials(user.name)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-emerald-950">
            {user.name}
          </p>
          <p className="truncate text-xs text-emerald-800/70">{user.email}</p>
        </div>
        <CheckCircleIcon className="ml-auto h-5 w-5 shrink-0 text-emerald-600" />
      </div>

      <div className="mt-4 grid gap-2">
        <Link
          href="/search"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
        >
          <SearchIcon className="h-4 w-4" />
          Find trains
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Go to home
        </Link>
      </div>

      <button
        type="button"
        onClick={logout}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
      >
        <LogOutIcon className="h-4 w-4" />
        Sign out
      </button>
    </div>
  );
}
