"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowUpDownIcon,
  CalendarIcon,
  ChevronDownIcon,
  LoaderIcon,
  MapPinIcon,
  RefreshIcon,
  SearchIcon
} from "@/components/icons";
import { useTodayInDhaka } from "@/hooks/use-today";
import { listStations } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { Station } from "@/lib/types";
import { useToast } from "@/providers/toast-provider";

interface SearchFormProps {
  initialFrom?: string;
  initialTo?: string;
  initialDate?: string;
  variant?: "hero" | "compact";
}

export default function SearchForm({
  initialFrom = "",
  initialTo = "",
  initialDate,
  variant = "hero"
}: SearchFormProps) {
  const router = useRouter();
  const { error } = useToast();
  const minDate = useTodayInDhaka();
  const [stations, setStations] = useState<Station[]>([]);
  const [stationsLoading, setStationsLoading] = useState(true);
  const [stationsError, setStationsError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [date, setDate] = useState(initialDate ?? "");

  useEffect(() => {
    let cancelled = false;

    listStations()
      .then((data) => {
        if (!cancelled) {
          setStations(data);
        }
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setStationsError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load stations."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setStationsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function retryStations() {
    setStationsLoading(true);
    setStationsError(null);
    setReloadKey((value) => value + 1);
  }

  function handleSwap() {
    setFrom(to);
    setTo(from);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!from || !to) {
      error("Choose both a departure and an arrival station.");
      return;
    }

    if (from === to) {
      error("Departure and arrival stations must be different.");
      return;
    }

    if (!date || !minDate) {
      error("Choose your travel date.");
      return;
    }

    if (date < minDate) {
      error("Choose today or a future date.");
      return;
    }

    const params = new URLSearchParams({ from, to, date });
    router.push(`/search?${params.toString()}`);
  }

  const disabled = stationsLoading || stations.length === 0;
  const selectClasses =
    "h-12 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-9 text-sm font-medium text-slate-800 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400";

  return (
    <div
      className={cn(
        "rounded-3xl border bg-white",
        variant === "hero"
          ? "border-white/70 p-5 shadow-2xl shadow-emerald-950/10 sm:p-7"
          : "border-slate-200 p-4 shadow-sm sm:p-5"
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 sm:text-lg">
            <SearchIcon className="h-5 w-5 text-emerald-700" />
            {variant === "hero" ? "Plan your journey" : "Modify your search"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {variant === "hero"
              ? "Choose a route and date to compare trains, classes and live seat availability."
              : "Update the route or date to refresh your train options."}
          </p>
        </div>
        {stationsError ? (
          <button
            type="button"
            onClick={retryStations}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            <RefreshIcon className="h-3.5 w-3.5" />
            Retry stations
          </button>
        ) : null}
      </div>

      <form onSubmit={handleSubmit} className="mt-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,2.15fr)_minmax(0,1fr)_auto] lg:items-end">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-end">
            <div>
              <label
                htmlFor="from-station"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500"
              >
                From
              </label>
              <div className="relative">
                <MapPinIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" />
                <select
                  id="from-station"
                  value={from}
                  onChange={(event) => setFrom(event.target.value)}
                  disabled={disabled}
                  className={selectClasses}
                  required
                >
                  <option value="">
                    {stationsLoading ? "Loading stations..." : "Select station"}
                  </option>
                  {stations.map((station) => (
                    <option key={station._id} value={station._id}>
                      {station.name} ({station.code})
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <button
              type="button"
              onClick={handleSwap}
              disabled={!from && !to}
              className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40 sm:mb-0.5"
              aria-label="Swap departure and arrival stations"
              title="Swap stations"
            >
              <ArrowUpDownIcon className="h-4 w-4" />
            </button>

            <div>
              <label
                htmlFor="to-station"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500"
              >
                To
              </label>
              <div className="relative">
                <MapPinIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-500" />
                <select
                  id="to-station"
                  value={to}
                  onChange={(event) => setTo(event.target.value)}
                  disabled={disabled}
                  className={selectClasses}
                  required
                >
                  <option value="">
                    {stationsLoading ? "Loading stations..." : "Select station"}
                  </option>
                  {stations.map((station) => (
                    <option key={station._id} value={station._id}>
                      {station.name} ({station.code})
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="travel-date"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500"
            >
              Travel date
            </label>
            <div className="relative">
              <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" />
              <input
                id="travel-date"
                type="date"
                value={date || minDate}
                min={minDate || undefined}
                onChange={(event) => setDate(event.target.value)}
                className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm font-medium text-slate-800 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={disabled}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 text-sm font-semibold text-white shadow-sm shadow-emerald-900/20 transition hover:bg-emerald-800 focus:outline-none focus:ring-4 focus:ring-emerald-500/25 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
          >
            {stationsLoading ? (
              <LoaderIcon className="h-4 w-4 animate-spin" />
            ) : (
              <SearchIcon className="h-4 w-4" />
            )}
            Search trains
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
            Schedules are published for the next 10 days.
          </span>
          {stationsError ? (
            <span className="text-rose-600">{stationsError}</span>
          ) : null}
        </div>
      </form>
    </div>
  );
}
