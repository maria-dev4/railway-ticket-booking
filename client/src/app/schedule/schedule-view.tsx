"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertIcon,
  ArrowLeftIcon,
  CalendarIcon,
  ClockIcon,
  CloseIcon,
  LoaderIcon,
  LockIcon,
  MapPinIcon,
  RefreshIcon,
  SeatIcon,
  ShieldIcon,
  TicketIcon,
  TrainIcon,
  UnlockIcon,
  UserIcon
} from "@/components/icons";
import { useCountdown } from "@/hooks/use-countdown";
import {
  ApiError,
  getCurrentLock,
  getSeatMap,
  lockSeats,
  releaseCurrentLock
} from "@/lib/api";
import { cn } from "@/lib/cn";
import {
  formatCountdown,
  formatCurrency,
  formatDate,
  formatTime
} from "@/lib/format";
import type {
  LockSummary,
  Seat,
  SeatMapResponse
} from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";
import { useToast } from "@/providers/toast-provider";

const objectIdPattern = /^[a-f\d]{24}$/i;
const lockWindowSeconds = 10 * 60;

async function fetchSeatMapData(
  scheduleId: string,
  classCode: string,
  signal?: AbortSignal
) {
  const [seatMap, lockResult] = await Promise.all([
    getSeatMap(scheduleId, classCode, signal),
    getCurrentLock().catch(() => ({ lock: null }))
  ]);

  return { seatMap, lockResult };
}

function StateShell({
  backHref,
  children
}: {
  backHref: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-emerald-700"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Back to train results
          </Link>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {children}
      </section>
    </>
  );
}

function ScheduleSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="h-10 w-48 animate-pulse rounded bg-slate-100" />
      <div className="mt-3 h-7 w-80 max-w-full animate-pulse rounded bg-slate-100" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="h-[540px] animate-pulse rounded-3xl border border-slate-200 bg-white" />
        <div className="h-[420px] animate-pulse rounded-3xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}

function seatButtonClass(
  seat: Seat,
  selected: boolean,
  mine: boolean,
  lockedOut: boolean
): string {
  const base =
    "relative flex h-12 flex-col items-center justify-center rounded-lg border text-[10px] font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1 sm:text-[11px]";

  if (selected) {
    return cn(
      base,
      "border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-900/20"
    );
  }

  if (mine) {
    return cn(
      base,
      "border-amber-400 bg-amber-400 text-amber-950 shadow-sm shadow-amber-900/10"
    );
  }

  if (seat.status === "booked") {
    return cn(
      base,
      "cursor-not-allowed border-rose-100 bg-rose-50 text-rose-300"
    );
  }

  if (seat.status === "locked") {
    return cn(
      base,
      "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
    );
  }

  if (lockedOut) {
    return cn(
      base,
      "cursor-not-allowed border-slate-200 bg-white text-slate-300"
    );
  }

  return cn(
    base,
    "border-slate-200 bg-white text-slate-700 hover:-translate-y-0.5 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 hover:shadow-sm"
  );
}

export default function ScheduleView() {
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { success, error: toastError, info } = useToast();

  const scheduleId = searchParams.get("id") ?? "";
  const classCode = (searchParams.get("classCode") ?? "").trim().toUpperCase();
  const fromId = searchParams.get("from") ?? "";
  const toId = searchParams.get("to") ?? "";
  const fromName = searchParams.get("fromName") ?? "";
  const toName = searchParams.get("toName") ?? "";
  const dateParam = searchParams.get("date") ?? "";
  const fareValue = Number(searchParams.get("fare"));
  const journeyFare =
    Number.isFinite(fareValue) && fareValue > 0 ? fareValue : null;

  const valid =
    objectIdPattern.test(scheduleId) && classCode.length >= 2;

  const query = searchParams.toString();
  const nextPath = query ? `/schedule?${query}` : "/schedule";
  const backHref =
    fromId && toId && dateParam
      ? `/search?${new URLSearchParams({
          from: fromId,
          to: toId,
          date: dateParam
        }).toString()}`
      : "/search";

  const [data, setData] = useState<SeatMapResponse | null>(null);
  const [currentLock, setCurrentLock] = useState<LockSummary | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [locking, setLocking] = useState(false);
  const [releasing, setReleasing] = useState(false);

  const loadSeatMap = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!user || !valid) {
        return;
      }

      try {
        const { seatMap, lockResult } = await fetchSeatMapData(
          scheduleId,
          classCode
        );

        setData(seatMap);
        setCurrentLock(seatMap.lock ?? lockResult.lock);
        setSelected([]);
      } catch (requestError) {
        const message =
          requestError instanceof Error
            ? requestError.message
            : "Could not load the seat map.";

        if (silent) {
          toastError(message);
        } else {
          setError(message);
        }
      }
    },
    [user, valid, scheduleId, classCode, toastError]
  );

  useEffect(() => {
    if (!user || !valid) {
      return;
    }

    const controller = new AbortController();

    fetchSeatMapData(scheduleId, classCode, controller.signal)
      .then(({ seatMap, lockResult }) => {
        if (!controller.signal.aborted) {
          setData(seatMap);
          setCurrentLock(seatMap.lock ?? lockResult.lock);
          setSelected([]);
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

        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load the seat map."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [user, valid, scheduleId, classCode]);

  const tripLock = data?.lock ?? null;
  const otherLock =
    currentLock && data &&
    (currentLock.schedule.id !== data.schedule.id ||
      currentLock.class.code !== data.class.code)
      ? currentLock
      : null;

  const remaining = useCountdown(currentLock?.expiresAt ?? null);
  const expiredRef = useRef<string | null>(null);

  useEffect(() => {
    if (!currentLock || remaining !== 0) {
      return;
    }

    if (expiredRef.current === currentLock.lockGroup) {
      return;
    }

    expiredRef.current = currentLock.lockGroup;
    info("Your seat hold has expired. The seats are available again.");
    const timer = window.setTimeout(() => {
      void loadSeatMap({ silent: true });
    }, 0);

    return () => window.clearTimeout(timer);
  }, [currentLock, remaining, info, loadSeatMap]);

  function applyLock(lock: LockSummary) {
    setData((current) => {
      if (!current) {
        return current;
      }

      const held = new Set(lock.seats);
      const seats = current.seats.map((seat) =>
        seat.status === "available" && held.has(seat.number)
          ? { ...seat, status: "locked" as const }
          : seat
      );
      const counts = seats.reduce(
        (result, seat) => {
          result.total += 1;
          result[seat.status] += 1;
          return result;
        },
        { total: 0, available: 0, locked: 0, booked: 0 }
      );

      return { ...current, seats, counts, lock };
    });
  }

  function handleToggleSeat(seat: Seat) {
    if (!data) {
      return;
    }

    if (tripLock) {
      info("Release your current hold before choosing different seats.");
      return;
    }

    if (otherLock) {
      toastError(
        "Release your existing seat hold before selecting seats on this train."
      );
      return;
    }

    if (seat.status !== "available") {
      return;
    }

    if (selected.includes(seat.number)) {
      setSelected(selected.filter((number) => number !== seat.number));
      return;
    }

    if (selected.length >= data.maxSeats) {
      toastError(`You can hold up to ${data.maxSeats} seats at a time.`);
      return;
    }

    setSelected([...selected, seat.number]);
  }

  function removeSeat(number: string) {
    setSelected((current) => current.filter((seat) => seat !== number));
  }

  async function handleLock() {
    if (!data) {
      return;
    }

    if (!selected.length) {
      toastError("Select at least one seat before holding.");
      return;
    }

    setLocking(true);

    try {
      const result = await lockSeats({
        scheduleId: data.schedule.id,
        classCode: data.class.code,
        seats: selected
      });

      applyLock(result.lock);
      setCurrentLock(result.lock);
      setSelected([]);
      success(
        `${result.lock.seatCount} ${
          result.lock.seatCount === 1 ? "seat is" : "seats are"
        } now on hold. Your hold expires in 10 minutes.`
      );
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "Could not hold these seats.";

      toastError(message);

      if (requestError instanceof ApiError && requestError.status === 409) {
        void loadSeatMap({ silent: true });
      }
    } finally {
      setLocking(false);
    }
  }

  async function handleRelease() {
    setReleasing(true);

    try {
      const result = await releaseCurrentLock();
      setCurrentLock(null);
      setData((current) => (current ? { ...current, lock: null } : current));
      setSelected([]);
      success(
        `${result.released} ${
          result.released === 1 ? "seat" : "seats"
        } released.`
      );
      void loadSeatMap({ silent: true });
    } catch (requestError) {
      toastError(
        requestError instanceof Error
          ? requestError.message
          : "Could not release your seats."
      );
    } finally {
      setReleasing(false);
    }
  }

  if (!valid) {
    return (
      <StateShell backHref="/search">
        <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <SeatIcon className="h-7 w-7" />
          </span>
          <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">
            Choose a train and class first
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            Open the seat map from the train results so we know which schedule
            and travel class to load.
          </p>
          <Link
            href="/search"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            <TrainIcon className="h-4 w-4" />
            Find trains
          </Link>
        </div>
      </StateShell>
    );
  }

  if (authLoading) {
    return <ScheduleSkeleton />;
  }

  if (!user) {
    return (
      <StateShell backHref={backHref}>
        <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <UserIcon className="h-7 w-7" />
          </span>
          <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">
            Sign in to view this seat map
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            Seat maps and temporary seat holds are tied to your account, so
            you&apos;ll need to sign in before choosing seats.
          </p>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            <Link
              href={`/login?next=${encodeURIComponent(nextPath)}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
            >
              <LockIcon className="h-4 w-4" />
              Sign in
            </Link>
            <Link
              href={`/register?next=${encodeURIComponent(nextPath)}`}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Create account
            </Link>
          </div>
        </div>
      </StateShell>
    );
  }

  if (loading) {
    return <ScheduleSkeleton />;
  }

  if (error) {
    return (
      <StateShell backHref={backHref}>
        <div className="mx-auto max-w-xl rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm sm:p-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertIcon className="h-7 w-7" />
          </span>
          <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">
            This seat map could not be loaded
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            {error}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setLoading(true);
                void loadSeatMap();
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
            >
              <RefreshIcon className="h-4 w-4" />
              Try again
            </button>
            <Link
              href={backHref}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Back to results
            </Link>
          </div>
        </div>
      </StateShell>
    );
  }

  if (!data) {
    return <ScheduleSkeleton />;
  }

  const train = data.schedule.train;
  const travelClass = data.class;
  const journeyFrom = fromName || data.schedule.route.from.name;
  const journeyTo = toName || data.schedule.route.to.name;
  const journeyDate = dateParam || data.schedule.date;
  const unitFare = journeyFare ?? travelClass.baseFare;
  const totalFare = unitFare * (tripLock?.seatCount ?? selected.length);
  const progress =
    remaining === null || remaining <= 0
      ? 0
      : Math.max(
          0,
          Math.min(100, (remaining / lockWindowSeconds) * 100)
        );

  return (
    <>
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-7">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-emerald-700"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Back to train results
          </Link>

          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
                Seat selection
              </p>
              <h1 className="mt-1 flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                {train.name}
                <span className="rounded-md bg-emerald-50 px-2 py-1 text-sm font-semibold text-emerald-700">
                  {train.number}
                </span>
              </h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <MapPinIcon className="h-4 w-4 text-slate-400" />
                  {journeyFrom} to {journeyTo}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarIcon className="h-4 w-4 text-slate-400" />
                  {formatDate(journeyDate)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <SeatIcon className="h-4 w-4 text-slate-400" />
                  {travelClass.name} &middot; Coach {travelClass.coach}
                </span>
              </p>
            </div>

            {tripLock ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800">
                <LockIcon className="h-3.5 w-3.5" />
                Seats on hold
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Live seat map
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <div className="space-y-5">
            {otherLock ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                    <AlertIcon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-amber-950">
                      You already have seats on hold
                    </p>
                    <p className="mt-1 text-xs leading-5 text-amber-900/80">
                      {otherLock.seatCount}{" "}
                      {otherLock.seatCount === 1 ? "seat" : "seats"} on{" "}
                      {otherLock.schedule.train.name} (
                      {formatDate(otherLock.schedule.date)}) in{" "}
                      {otherLock.class.name}. Release that hold before booking
                      seats on this train.
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                      <ClockIcon className="h-3.5 w-3.5" />
                      Expires in {formatCountdown(remaining)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRelease()}
                  disabled={releasing}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-sm font-semibold text-amber-900 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {releasing ? (
                    <LoaderIcon className="h-4 w-4 animate-spin" />
                  ) : (
                    <UnlockIcon className="h-4 w-4" />
                  )}
                  {releasing ? "Releasing..." : "Release existing hold"}
                </button>
              </div>
            ) : null}

            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                    Choose your seats
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Tap available seats to add them to your hold. You can select
                    up to {data.maxSeats}.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
                    {data.counts.available} available
                  </span>
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
                    {data.counts.locked} on hold
                  </span>
                  <span className="rounded-full bg-rose-50 px-2.5 py-1 text-rose-700">
                    {data.counts.booked} booked
                  </span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-[11px] font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-slate-300 bg-white" />
                  Available
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-emerald-600 bg-emerald-600" />
                  Selected
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-amber-400 bg-amber-400" />
                  Held by you
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-slate-200 bg-slate-100" />
                  On hold
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-rose-100 bg-rose-50" />
                  Booked
                </span>
              </div>

              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <TrainIcon className="h-4 w-4 text-emerald-700" />
                    Coach {travelClass.coach}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {data.seats.length} seats &middot; {data.counts.available}{" "}
                    open
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 xl:grid-cols-10">
                  {data.seats.map((seat) => {
                    const mine = tripLock?.seats.includes(seat.number) ?? false;
                    const isSelected = selected.includes(seat.number);
                    const lockedOut = Boolean(tripLock) || Boolean(otherLock);
                    const disabled =
                      seat.status !== "available" || lockedOut;
                    const stateLabel = mine
                      ? "held by you"
                      : isSelected
                        ? "selected"
                        : seat.status === "available"
                          ? "available"
                          : seat.status === "locked"
                            ? "on hold"
                            : "booked";

                    return (
                      <button
                        key={seat.number}
                        type="button"
                        onClick={() => handleToggleSeat(seat)}
                        disabled={disabled}
                        aria-pressed={isSelected || mine}
                        aria-label={`Seat ${seat.number}, ${stateLabel}`}
                        title={`Seat ${seat.number} - ${stateLabel}`}
                        className={seatButtonClass(
                          seat,
                          isSelected,
                          mine,
                          lockedOut
                        )}
                      >
                        {seat.number}
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500">
                <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                Seats already booked or held by another passenger cannot be
                selected. Availability refreshes when you lock or release seats.
              </p>
            </div>

            <div className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-3 sm:p-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Departure
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {formatTime(data.schedule.route.departureTime)}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {data.schedule.route.from.name}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Arrival
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {formatTime(data.schedule.route.arrivalTime)}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {data.schedule.route.to.name}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Your class
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {travelClass.name}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Coach {travelClass.coach} &middot;{" "}
                  {formatCurrency(unitFare)} per seat
                </p>
              </div>
            </div>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-slate-900">
                  {tripLock ? "Seats on hold" : "Your selection"}
                </h2>
                {tripLock ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                    <LockIcon className="h-3.5 w-3.5" />
                    On hold
                  </span>
                ) : (
                  <span className="text-xs font-medium text-slate-500">
                    {selected.length} of {data.maxSeats}
                  </span>
                )}
              </div>

              <div className="mt-4 rounded-xl bg-slate-50 p-3">
                <p className="text-xs font-semibold text-slate-800">
                  {train.name} &middot; {travelClass.name}
                </p>
                <p className="mt-0.5 text-[11px] leading-5 text-slate-500">
                  {formatDate(journeyDate)} &middot; Coach{" "}
                  {travelClass.coach}
                </p>
              </div>

              {tripLock ? (
                <>
                  <div className="mt-4 rounded-2xl bg-slate-900 p-4 text-white">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                      Time remaining
                    </p>
                    <p
                      className={cn(
                        "mt-1 font-mono text-4xl font-semibold tracking-tight",
                        remaining !== null && remaining <= 60
                          ? "text-amber-300"
                          : "text-white"
                      )}
                    >
                      {formatCountdown(remaining)}
                    </p>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-300 transition-all duration-500"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400">
                      Releases automatically when the timer ends.
                    </p>
                  </div>

                  <div className="mt-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Held seats
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {tripLock.seats.map((seat) => (
                        <span
                          key={seat}
                          className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900"
                        >
                          {seat}
                        </span>
                      ))}
                    </div>
                  </div>

                  <dl className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
                    <div className="flex items-center justify-between text-slate-500">
                      <dt>Fare per seat</dt>
                      <dd className="font-medium text-slate-800">
                        {formatCurrency(unitFare)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between text-slate-500">
                      <dt>Seats</dt>
                      <dd className="font-medium text-slate-800">
                        {tripLock.seatCount}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-slate-900">
                      <dt className="font-semibold">Total</dt>
                      <dd className="text-base font-semibold">
                        {formatCurrency(totalFare)}
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={() => void handleRelease()}
                    disabled={releasing}
                    className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 text-sm font-semibold text-amber-900 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {releasing ? (
                      <LoaderIcon className="h-4 w-4 animate-spin" />
                    ) : (
                      <UnlockIcon className="h-4 w-4" />
                    )}
                    {releasing ? "Releasing..." : "Release seats"}
                  </button>

                  <p className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-slate-500">
                    <TicketIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    Your seats are on hold.{" "}
                    <Link
                      href={`/checkout?${query}`}
                      className="font-semibold text-emerald-700 hover:underline"
                    >
                      Continue to checkout
                    </Link>
                    .
                  </p>
                </>
              ) : (
                <>
                  {selected.length ? (
                    <div className="mt-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                        Selected seats
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {selected.map((seat) => (
                          <button
                            key={seat}
                            type="button"
                            onClick={() => removeSeat(seat)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                            aria-label={`Remove seat ${seat}`}
                          >
                            {seat}
                            <CloseIcon className="h-3 w-3" />
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center">
                      <SeatIcon className="mx-auto h-6 w-6 text-slate-400" />
                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        Tap an available seat on the map to add it here.
                      </p>
                    </div>
                  )}

                  <dl className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
                    <div className="flex items-center justify-between text-slate-500">
                      <dt>{journeyFare ? "Fare per seat" : "Base fare"}</dt>
                      <dd className="font-medium text-slate-800">
                        {formatCurrency(unitFare)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between text-slate-500">
                      <dt>Seats</dt>
                      <dd className="font-medium text-slate-800">
                        {selected.length}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-slate-900">
                      <dt className="font-semibold">Total</dt>
                      <dd className="text-base font-semibold">
                        {formatCurrency(
                          unitFare * selected.length
                        )}
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={() => void handleLock()}
                    disabled={
                      selected.length === 0 ||
                      locking ||
                      Boolean(otherLock)
                    }
                    className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white shadow-sm shadow-emerald-900/20 transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
                  >
                    {locking ? (
                      <LoaderIcon className="h-4 w-4 animate-spin" />
                    ) : (
                      <LockIcon className="h-4 w-4" />
                    )}
                    {locking ? "Holding seats..." : "Hold selected seats"}
                  </button>

                  <p className="mt-3 text-[11px] leading-5 text-slate-500">
                    {otherLock
                      ? "Release your existing hold to continue."
                      : "Holding is free and lasts ten minutes. You can release the seats at any time."}
                  </p>
                </>
              )}
            </div>

            <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-950">
                <ShieldIcon className="h-4 w-4 text-emerald-700" />
                Safe to hold
              </p>
              <p className="mt-1.5 text-xs leading-5 text-emerald-900/70">
                Holds are linked to your account and cannot be modified by other
                passengers. The seats become available again automatically when
                the timer ends.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
