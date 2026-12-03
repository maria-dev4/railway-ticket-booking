"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AlertIcon, ArrowLeftIcon, CalendarIcon, CheckCircleIcon, ClockIcon, LockIcon, MapPinIcon, SeatIcon, TicketIcon } from "@/components/icons";
import { useCountdown } from "@/hooks/use-countdown";
import { ApiError, confirmBooking, getCurrentLock } from "@/lib/api";
import { cn } from "@/lib/cn";
import { bookingStatusLabel, bookingStatusVariant, formatCountdown, formatCurrency, formatDate } from "@/lib/format";
import type { LockSummary } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";
import { useToast } from "@/providers/toast-provider";

const objectIdPattern = /^[a-f\d]{24}$/i;
const phonePattern = /^(?:\+?88)?01[3-9]\d{8}$/;

type PaymentMethod = "card" | "bkash" | "nagad";

const PAYMENT_METHODS: Array<{ value: PaymentMethod; label: string }> = [
  { value: "card", label: "Credit / Debit Card" },
  { value: "bkash", label: "bKash" },
  { value: "nagad", label: "Nagad" }
];

interface PassengerForm {
  seat: string;
  name: string;
  age: string;
  nameError: string | null;
  ageError: string | null;
}

function CheckoutLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 flex items-center justify-center">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5" />
        </svg>
        Preparing checkout...
      </div>
    </div>
  );
}

export default function CheckoutView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { success, error: toastError } = useToast();

  const scheduleId = searchParams.get("id") ?? "";
  const classCode = (searchParams.get("classCode") ?? "").trim().toUpperCase();
  const fromName = searchParams.get("fromName") ?? "";
  const toName = searchParams.get("toName") ?? "";
  const dateParam = searchParams.get("date") ?? "";

  const query = searchParams.toString();
  const chooseSeatsHref = query ? `/schedule?${query}` : "/schedule";

  const [lock, setLock] = useState<LockSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [contactPhone, setContactPhone] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [passengers, setPassengers] = useState<PassengerForm[]>([]);
  const [holdExpired, setHoldExpired] = useState(false);
  const expiredRef = useRef<string | null>(null);

  const remaining = useCountdown(lock?.expiresAt ?? null);

  useEffect(() => {
    if (!user || !objectIdPattern.test(scheduleId) || !classCode) {
      return;
    }

    let cancelled = false;

    getCurrentLock()
      .then((result) => {
        if (cancelled) {
          return;
        }

        const currentLock = result.lock ?? null;

        if (!currentLock) {
          setError("No active seat hold found. Please choose your seats again.");
          setLoading(false);
          return;
        }

        if (
          currentLock.schedule.id !== scheduleId ||
          currentLock.class.code !== classCode
        ) {
          setError("Your seat hold is for a different train or class. Please choose your seats again.");
          setLoading(false);
          return;
        }

        setLock(currentLock);
        setPassengers(
          currentLock.seats.map((seat) => ({
            seat,
            name: "",
            age: "",
            nameError: null,
            ageError: null
          }))
        );
        setLoading(false);
      })
      .catch((requestError) => {
        if (cancelled) {
          return;
        }

        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load your seat hold."
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, scheduleId, classCode]);

  useEffect(() => {
    if (!lock || remaining !== 0) {
      return;
    }

    if (expiredRef.current === lock.lockGroup) {
      return;
    }

    expiredRef.current = lock.lockGroup;
    setHoldExpired(true);
    toastError("Your seat hold has expired. Please choose your seats again.");
  }, [lock, remaining, toastError]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (!lock) {
      return;
    }

    setSubmitting(true);
    setError(null);
    setPhoneError(null);

    let allValid = true;
    const nextPassengers = passengers.map((passenger) => ({ ...passenger }));

    nextPassengers.forEach((passenger, index) => {
      let nameError: string | null = null;
      let ageError: string | null = null;

      if (!passenger.name.trim()) {
        nameError = "Passenger name is required.";
      } else if (passenger.name.trim().length < 2 || passenger.name.trim().length > 60) {
        nameError = "Passenger name must be between 2 and 60 characters.";
      }

      const ageValue = Number(passenger.age);
      if (!passenger.age.trim() || !Number.isInteger(ageValue)) {
        ageError = "Enter a valid whole number for age.";
      } else if (ageValue < 1 || ageValue > 120) {
        ageError = "Age must be between 1 and 120.";
      }

      if (nameError || ageError) {
        allValid = false;
      }

      nextPassengers[index] = { ...passenger, nameError, ageError };
    });

    setPassengers(nextPassengers);

    if (!contactPhone.trim()) {
      setPhoneError("Contact phone is required.");
      allValid = false;
    } else if (!phonePattern.test(contactPhone.trim())) {
      setPhoneError("Enter a valid Bangladeshi mobile number (e.g. 01712345678).");
      allValid = false;
    }

    const nameProblem = nextPassengers.some(
      (passenger) => passenger.nameError
    );
    const ageProblem = nextPassengers.some((passenger) => passenger.ageError);

    if (nameProblem || ageProblem) {
      if (nameProblem && ageProblem) {
        toastError("Please fix the highlighted passenger details.");
      } else if (nameProblem) {
        toastError("Please enter the name of every passenger.");
      } else {
        toastError("Please enter a valid age for every passenger.");
      }

      const invalidIndex = nextPassengers.findIndex(
        (passenger) => passenger.nameError || passenger.ageError
      );

      if (invalidIndex >= 0) {
        const field = nextPassengers[invalidIndex].nameError ? "name" : "age";
        const input = document.getElementById(
          `passenger-${field}-${invalidIndex}`
        );

        if (input instanceof HTMLInputElement) {
          input.focus({ preventScroll: true });
          input.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
    }

    if (!allValid) {
      setSubmitting(false);
      return;
    }

    if (holdExpired) {
      toastError("Your seat hold has expired. Please choose your seats again.");
      setSubmitting(false);
      void router.push(chooseSeatsHref);
      return;
    }

    try {
      const result = await confirmBooking({
        lockGroup: lock.lockGroup,
        contactPhone: contactPhone.trim(),
        paymentMethod,
        passengers: nextPassengers.map((passenger) => ({
          name: passenger.name.trim(),
          age: Number(passenger.age),
          seat: passenger.seat
        }))
      });

      const booking = result.booking;
      success(`Booking confirmed. Your PNR is ${booking.pnr}.`);
      void router.push(`/bookings/${booking.pnr}`);
    } catch (requestError) {
      const apiError = requestError instanceof ApiError ? requestError : null;
      const status = apiError?.status ?? 0;

      if (status === 410 || status === 409 && /expired|no longer available|already being confirmed|being confirmed or has expired/i.test(apiError?.message ?? "")) {
        setHoldExpired(true);
        toastError("Your seat hold has expired or is no longer available. Please choose your seats again.");
        setSubmitting(false);
        void router.push(chooseSeatsHref);
        return;
      }

      const message =
        requestError instanceof Error
          ? requestError.message
          : "Could not confirm your booking. Please try again.";

      setError(message);
      toastError(message);
      setSubmitting(false);
    }
  }

  function updatePassengerField(index: number, field: "name" | "age", value: string) {
    setPassengers((current) => {
      const next = [...current];
      next[index] = { ...next[index], [field]: value };

      if (field === "name") {
        next[index].nameError = null;
      } else {
        next[index].ageError = null;
      }

      return next;
    });
  }

  if (authLoading) {
    return <CheckoutLoading />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <LockIcon className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">
          Sign in to continue checkout
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
          Your seat hold and booking are tied to your account. Please sign in
          to confirm this reservation.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href={`/login?next=${encodeURIComponent(`/checkout?${query}`)}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            <LockIcon className="h-4 w-4" />
            Sign in
          </Link>
          <Link
            href={chooseSeatsHref}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Back to seats
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return <CheckoutLoading />;
  }

  if (error || !lock) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <AlertIcon className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">
          {error ? "Checkout could not be loaded" : "No seat hold found"}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
          {error || "You do not have an active seat hold for this train and class."}
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setLoading(true);
              void getCurrentLock()
                .then((result) => {
                  setLock(result.lock ?? null);
                  setLoading(false);
                  if (!result.lock) {
                    setError("No active seat hold found. Please choose your seats again.");
                  }
                })
                .catch((requestError) => {
                  setError(
                    requestError instanceof Error
                      ? requestError.message
                      : "Could not load your seat hold."
                  );
                  setLoading(false);
                });
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 11a8 8 0 0 0-14.6-4.6L3.5 8.5" /><path d="M4 13a8 8 0 0 0 14.6 4.6l1.9-2.1" /><path d="M3.5 4.5v4h4M20.5 19.5v-4h-4" />
            </svg>
            Try again
          </button>
          <Link
            href={chooseSeatsHref}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Choose seats again
          </Link>
        </div>
      </div>
    );
  }

  const train = lock.schedule.train;
  const travelClass = lock.class;
  const journeyFrom = fromName || lock.schedule.route.from.name;
  const journeyTo = toName || lock.schedule.route.to.name;
  const journeyDate = dateParam || lock.schedule.date;
  const perSeat = travelClass.baseFare;
  const seatCount = lock.seatCount;
  const subtotal = perSeat * seatCount;
  const serviceCharge = 0;
  const total = subtotal + serviceCharge;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-7">
          <Link
            href={chooseSeatsHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-emerald-700"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Back to seat selection
          </Link>

          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
                Review and confirm
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                {train.name} <span className="rounded-md bg-emerald-50 px-2 py-1 text-sm font-semibold text-emerald-700">{train.number}</span>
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

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
                <LockIcon className="h-3.5 w-3.5" />
                Seats on hold
              </div>
              {holdExpired ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800">
                  <AlertIcon className="h-3.5 w-3.5" />
                  Hold expired
                </span>
              ) : remaining !== null ? (
                <span className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">
                  <ClockIcon className="h-3.5 w-3.5" />
                  {formatCountdown(remaining)} remaining
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-10">
          <div className="space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                Journey summary
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Confirm your trip details before entering passenger information.
              </p>

              <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
                <div className="border-b border-slate-50 pb-3 sm:border-b-0 sm:border-r sm:pr-4 sm:pt-0">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    Train
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                    {train.name} {train.number}
                  </dd>
                </div>
                <div className="border-b border-slate-50 pb-3 sm:border-b-0 sm:border-r sm:pr-4 sm:pt-0">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    Route
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                    {journeyFrom} &rarr; {journeyTo}
                  </dd>
                </div>
                <div className="border-b border-slate-50 pb-3 sm:border-b-0 sm:border-r sm:pr-4 sm:pt-0">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    Date
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                    {formatDate(journeyDate)}
                  </dd>
                </div>
                <div className="border-b border-slate-50 pb-3 sm:border-b-0 sm:border-r sm:pr-4 sm:pt-0">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    Class
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                    {travelClass.name} &middot; Coach {travelClass.coach}
                  </dd>
                </div>
                <div className="border-b border-slate-50 pb-3 sm:border-b-0 sm:border-r sm:pr-4 sm:pt-0">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    Seats
                  </dt>
                  <dd className="mt-0.5 flex flex-wrap gap-1.5">
                    {lock.seats.map((seat) => (
                      <span key={seat} className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                        {seat}
                      </span>
                    ))}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                Passenger details
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Enter one passenger per held seat. Names must match photo ID.
              </p>

              <div className="mt-4 space-y-3">
                {passengers.map((passenger, index) => (
                  <div
                    key={passenger.seat}
                    className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 text-sm font-semibold">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                          Seat {passenger.seat}
                        </p>

                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                              Full name
                            </label>
                            <input
                              id={`passenger-name-${index}`}
                              value={passenger.name}
                              onChange={(event) =>
                                updatePassengerField(index, "name", event.target.value)
                              }
                              placeholder="e.g. Rahim Ahmed"
                              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-3 text-sm text-slate-900 shadow-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:bg-slate-50"
                            />
                            {passenger.nameError ? (
                              <p className="mt-1 text-xs text-rose-600">{passenger.nameError}</p>
                            ) : null}
                          </div>
                          <div>
                            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                              Age
                            </label>
                            <input
                              id={`passenger-age-${index}`}
                              value={passenger.age}
                              onChange={(event) =>
                                updatePassengerField(index, "age", event.target.value)
                              }
                              placeholder="e.g. 28"
                              inputMode="numeric"
                              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-3 text-sm text-slate-900 shadow-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:bg-slate-50"
                            />
                            {passenger.ageError ? (
                              <p className="mt-1 text-xs text-rose-600">{passenger.ageError}</p>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                  Contact phone
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    <MapPinIcon className="h-4 w-4" />
                  </span>
                  <input
                    id="contact-phone"
                    value={contactPhone}
                    onChange={(event) => {
                      setContactPhone(event.target.value);
                      setPhoneError(null);
                    }}
                    placeholder="01712345678"
                    inputMode="tel"
                    autoComplete="tel"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 text-sm text-slate-900 shadow-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:bg-slate-50"
                  />
                </div>
                {phoneError ? (
                  <p className="mt-1 text-xs text-rose-600">{phoneError}</p>
                ) : null}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                Payment method
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Choose how you would like to pay. This is a mock payment step.
              </p>

              <div className="mt-4 grid gap-2">
                {PAYMENT_METHODS.map((method) => {
                  const selected = paymentMethod === method.value;

                  return (
                    <button
                      key={method.value}
                      type="button"
                      onClick={() => setPaymentMethod(method.value)}
                      className={cn(
                        "inline-flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition",
                        selected
                          ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-sm shadow-emerald-900/10"
                          : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50"
                      )}
                    >
                      <span className="flex items-center justify-center h-5 w-5 rounded-full border">
                        {selected ? (
                          <svg className="h-2.5 w-2.5 fill-current" viewBox="0 0 24 24">
                            <circle cx="12" cy="12" r="10" />
                          </svg>
                        ) : null}
                      </span>
                      {method.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <aside className="lg:sticky lg:top-24 space-y-4">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-base font-semibold text-slate-900">
                  Fare breakdown
                </h2>
                <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold", bookingStatusVariant("confirmed"))}>
                  {bookingStatusLabel("confirmed")}
                </span>
              </div>

              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between text-slate-500">
                  <dt>Fare per seat</dt>
                  <dd className="font-medium text-slate-800">{formatCurrency(perSeat)}</dd>
                </div>
                <div className="flex items-center justify-between text-slate-500">
                  <dt>Number of seats</dt>
                  <dd className="font-medium text-slate-800">{seatCount}</dd>
                </div>
                <div className="flex items-center justify-between text-slate-500">
                  <dt>Subtotal</dt>
                  <dd className="font-medium text-slate-800">{formatCurrency(subtotal)}</dd>
                </div>
                <div className="flex items-center justify-between text-slate-500">
                  <dt>Service charge</dt>
                  <dd className="font-medium text-slate-800">{formatCurrency(serviceCharge)}</dd>
                </div>
                <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                  <dt className="font-semibold text-slate-900">Total payable</dt>
                  <dd className="text-lg font-semibold text-emerald-700">
                    {formatCurrency(total)}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 text-[11px] leading-5 text-slate-500">
                Fare is calculated for the full route at the rate shown for your
                selected class.
              </p>
            </div>

            {error ? (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm leading-5 text-rose-700">
                <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting || holdExpired || remaining === 0}
              className={cn(
                "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60",
                submitting || holdExpired || remaining === 0
                  ? "bg-slate-300 text-slate-500 shadow-none"
                  : "bg-emerald-700 text-white shadow-sm shadow-emerald-900/20 hover:bg-emerald-800"
              )}
            >
              {submitting ? (
                <>
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5" />
                  </svg>
                  Confirming...
                </>
              ) : holdExpired || remaining === 0 ? (
                <>
                  <AlertIcon className="h-4 w-4" />
                  Hold expired &mdash; choose seats again
                </>
              ) : (
                <>
                  <CheckCircleIcon className="h-4 w-4" />
                  Confirm booking &mdash; pay {formatCurrency(total)}
                </>
              )}
            </button>

            <p className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-slate-500">
              <TicketIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              On success, you&apos;ll receive your PNR and can view your ticket.
            </p>

            <p className="mt-2 text-[11px] leading-5 text-slate-400">
              Your seat hold releases automatically when the timer ends. You can
              release it anytime from the seat map.
            </p>
          </aside>
        </form>
      </section>
    </div>
  );
}
