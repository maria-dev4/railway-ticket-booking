"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ClockIcon,
  MapPinIcon,
  RefreshIcon,
  SearchIcon,
  SeatIcon,
  TrainIcon
} from "@/components/icons";
import SearchForm from "@/components/search-form";
import { listStations, searchTrains } from "@/lib/api";
import { cn } from "@/lib/cn";
import {
  formatCurrency,
  formatDate,
  formatDuration,
  formatTime
} from "@/lib/format";
import type {
  Station,
  TrainClassSummary,
  TrainSearchResult
} from "@/lib/types";

const objectIdPattern = /^[a-f\d]{24}$/i;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function ResultsSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="grid gap-0 lg:grid-cols-[1.4fr_1fr]">
            <div className="space-y-4 p-5 sm:p-6">
              <div className="h-4 w-28 animate-pulse rounded bg-slate-100" />
              <div className="h-6 w-48 animate-pulse rounded bg-slate-100" />
              <div className="flex items-center gap-6 pt-3">
                <div className="h-12 w-24 animate-pulse rounded bg-slate-100" />
                <div className="h-1 flex-1 animate-pulse rounded bg-slate-100" />
                <div className="h-12 w-24 animate-pulse rounded bg-slate-100" />
              </div>
            </div>
            <div className="space-y-3 border-t border-slate-100 bg-slate-50/70 p-5 lg:border-l lg:border-t-0">
              <div className="h-4 w-32 animate-pulse rounded bg-slate-100" />
              <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ClassOption({
  train,
  travelClass
}: {
  train: TrainSearchResult;
  travelClass: TrainClassSummary;
}) {
  const soldOut = travelClass.availableSeats === 0;
  const params = new URLSearchParams({
    id: train.scheduleId,
    classCode: travelClass.code,
    from: train.from.id,
    to: train.to.id,
    fromName: train.from.name,
    toName: train.to.name,
    fare: String(travelClass.fare),
    date: train.date
  });
  const content = (
    <>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-slate-900">
          {travelClass.name}
        </p>
        <p className="mt-0.5 text-xs text-slate-500">
          Coach {travelClass.coach} &middot; {travelClass.seatCount} seats
        </p>
      </div>
      <div className="text-right">
        <p className="text-sm font-semibold text-slate-900">
          {formatCurrency(travelClass.fare)}
        </p>
        <p
          className={cn(
            "mt-0.5 text-xs font-medium",
            soldOut ? "text-rose-500" : "text-emerald-600"
          )}
        >
          {soldOut ? "Sold out" : `${travelClass.availableSeats} left`}
        </p>
      </div>
      {soldOut ? null : (
        <ArrowRightIcon className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-600" />
      )}
    </>
  );

  if (soldOut) {
    return (
      <div className="flex cursor-not-allowed items-center gap-3 rounded-xl border border-slate-200 bg-white/60 px-3.5 py-3 opacity-70">
        {content}
      </div>
    );
  }

  return (
    <Link
      href={`/schedule?${params.toString()}`}
      className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50/40 hover:shadow"
    >
      {content}
    </Link>
  );
}

function TrainCard({ train }: { train: TrainSearchResult }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <div className="grid gap-0 lg:grid-cols-[1.4fr_1fr]">
        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
              {train.train.number}
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              {train.train.type}
            </span>
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
              <SeatIcon className="h-3.5 w-3.5" />
              {train.availableSeats} seats available
            </span>
          </div>

          <h2 className="mt-3 text-lg font-semibold tracking-tight text-slate-900">
            {train.train.name}
          </h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
            <MapPinIcon className="h-3.5 w-3.5" />
            {train.route.name}
          </p>

          <div className="mt-6 flex items-center gap-3 sm:gap-5">
            <div className="min-w-0">
              <p className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                {formatTime(train.departureTime)}
              </p>
              <p className="mt-1 truncate text-xs font-medium text-slate-600">
                {train.from.code} &middot; {train.from.name}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {train.from.city}
              </p>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                <span>{formatDuration(train.duration)}</span>
                <span>{train.distanceKm} km</span>
              </div>
              <div className="relative my-2 h-px bg-slate-200">
                <span className="absolute left-0 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-emerald-500" />
                <span className="absolute right-0 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full border-2 border-emerald-500 bg-white" />
              </div>
              <p className="truncate text-center text-[11px] text-slate-400">
                {train.route.name}
              </p>
            </div>

            <div className="min-w-0 text-right">
              <p className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                {formatTime(train.arrivalTime)}
              </p>
              <p className="mt-1 truncate text-xs font-medium text-slate-600">
                {train.to.code} &middot; {train.to.name}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {train.to.city}
              </p>
            </div>
          </div>

          <p className="mt-5 inline-flex items-center gap-1.5 text-xs text-slate-500">
            <ClockIcon className="h-3.5 w-3.5 text-slate-400" />
            Journey time {formatDuration(train.duration)}
          </p>
        </div>

        <div className="border-t border-slate-100 bg-slate-50/70 p-5 lg:border-l lg:border-t-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
            Classes &amp; fares
          </p>
          <div className="mt-3 space-y-2">
            {train.classes.map((travelClass) => (
              <ClassOption
                key={travelClass.code}
                train={train}
                travelClass={travelClass}
              />
            ))}
          </div>
          <p className="mt-3 text-[11px] leading-5 text-slate-400">
            Select a class to open the live seat map. Sign-in is required to hold
            seats.
          </p>
        </div>
      </div>
    </article>
  );
}

function ResultsBody({
  from,
  to,
  date
}: {
  from: string;
  to: string;
  date: string;
}) {
  const [trains, setTrains] = useState<TrainSearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    searchTrains(from, to, date, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setTrains(data.trains);
        }
      })
      .catch((requestError: unknown) => {
        if (
          controller.signal.aborted ||
          (requestError instanceof DOMException &&
            requestError.name === "AbortError")
        ) {
          return;
        }

        setTrains([]);
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load trains for this route."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [from, to, date, retryKey]);

  function retry() {
    setError(null);
    setLoading(true);
    setRetryKey((value) => value + 1);
  }

  if (loading) {
    return <ResultsSkeleton />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <AlertIcon className="h-7 w-7" />
        </span>
        <h2 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">
          We couldn&apos;t load these trains
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
          {error}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            <RefreshIcon className="h-4 w-4" />
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Change search
          </Link>
        </div>
      </div>
    );
  }

  if (trains.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          <TrainIcon className="h-7 w-7" />
        </span>
        <h2 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">
          No trains found
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
          There are no active schedules for this route on {formatDate(date)}.
          Try another date, swap the stations, or choose a different pair of
          cities.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            <SearchIcon className="h-4 w-4" />
            Start a new search
          </Link>
          <Link
            href="/#how-it-works"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            How it works
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-700">
          {trains.length} {trains.length === 1 ? "train" : "trains"} found
        </p>
        <p className="text-xs text-slate-400">Sorted by departure time</p>
      </div>

      {trains.map((train) => (
        <TrainCard key={train.scheduleId} train={train} />
      ))}

      <p className="pt-2 text-center text-xs text-slate-400">
        Fares are calculated per passenger for the selected journey.
        Availability updates when the seat map loads.
      </p>
    </div>
  );
}

export default function SearchResults() {
  const searchParams = useSearchParams();
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const date = searchParams.get("date") ?? "";
  const valid =
    objectIdPattern.test(from) &&
    objectIdPattern.test(to) &&
    from !== to &&
    datePattern.test(date);

  const [stations, setStations] = useState<Station[]>([]);

  const fromStation = stations.find((station) => station._id === from);
  const toStation = stations.find((station) => station._id === to);
  const formKey = `${from}|${to}|${date}`;

  useEffect(() => {
    let cancelled = false;

    listStations()
      .then((data) => {
        if (!cancelled) {
          setStations(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStations([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const heading = valid
    ? `${fromStation?.name ?? "Departure"} to ${
        toStation?.name ?? "Arrival"
      }`
    : "Find your train";

  return (
    <>
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-emerald-700"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Back to home
          </Link>

          <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
                Search results
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                {heading}
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                {valid
                  ? `${formatDate(date)} \u00b7 Compare fares and live seat availability`
                  : "Choose your route and date to see matching schedules and fares."}
              </p>
            </div>
            {valid ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
                <TrainIcon className="h-3.5 w-3.5 text-emerald-600" />
                Live availability
              </span>
            ) : null}
          </div>

          <div className="mt-5">
            <SearchForm
              key={formKey}
              variant="compact"
              initialFrom={from}
              initialTo={to}
              initialDate={date || undefined}
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {valid ? (
          <ResultsBody key={formKey} from={from} to={to} date={date} />
        ) : (
          <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <SearchIcon className="h-7 w-7" />
            </span>
            <h2 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">
              Start with a route
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              Use the form above to choose your departure station, arrival
              station and travel date. We&apos;ll show every active schedule
              with fares and seats left.
            </p>
            <div className="mx-auto mt-5 flex max-w-xs flex-col gap-2 text-xs text-slate-500 sm:flex-row sm:justify-center">
              <span className="rounded-lg bg-slate-50 px-3 py-2">
                Schedules for the next 10 days
              </span>
              <span className="rounded-lg bg-slate-50 px-3 py-2">
                Live seat counts
              </span>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
