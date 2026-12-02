"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AlertIcon, ArrowLeftIcon, CloseIcon, LoaderIcon, RefreshIcon, TicketIcon } from "@/components/icons";
import { cancelBooking, getBookingByPnr } from "@/lib/api";
import { cn } from "@/lib/cn";
import {
  bookingStatusLabel,
  bookingStatusVariant,
  formatCurrency,
  formatDate,
  formatTime
} from "@/lib/format";
import type { Booking } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";
import { useToast } from "@/providers/toast-provider";

function BookingLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 flex items-center justify-center">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <LoaderIcon className="h-4 w-4 animate-spin" />
        Loading your booking...
      </div>
    </div>
  );
}

interface BookingViewProps {
  pnr: string;
}

export default function BookingView({ pnr }: BookingViewProps) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { success, error: toastError } = useToast();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelMessage, setCancelMessage] = useState<string | null>(null);

  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;

    if (!user) {
      return;
    }

    getBookingByPnr(pnr)
      .then((data) => {
        if (cancelledRef.current) {
          return;
        }

        setError(null);
        setBooking(data.booking);
      })
      .catch((requestError) => {
        if (cancelledRef.current) {
          return;
        }

        const message =
          requestError instanceof Error
            ? requestError.message
            : "Could not load this booking.";

        setError(message);
        toastError(message);
      })
      .finally(() => {
        if (!cancelledRef.current) {
          setLoading(false);
        }
      });

    return () => {
      cancelledRef.current = true;
    };
  }, [user, pnr, toastError]);

  async function handleCancel() {
    setConfirmCancel(false);

    try {
      setCancelling(true);
      await cancelBooking(booking!._id);
      success("Booking cancelled. The amount will be refunded to your original payment method.");
      setCancelMessage("This booking has been cancelled.");

      getBookingByPnr(pnr)
        .then((data) => {
          setBooking(data.booking);
        })
        .catch((requestError) => {
          const message =
            requestError instanceof Error
              ? requestError.message
              : "Could not reload booking.";

          toastError(message);
        });
    } catch (requestError) {
      const apiError = requestError as { status?: number; message?: string } | null;
      const status = apiError?.status ?? 0;
      const message = apiError?.message ?? "";

      if (status === 409 && /already been cancelled/i.test(message)) {
        setCancelMessage("This booking has already been cancelled. No further action is needed.");

        getBookingByPnr(pnr)
          .then((data) => {
            setBooking(data.booking);
          });

        return;
      }

      if (status === 409 && /cannot be cancelled after departure/i.test(message)) {
        setCancelMessage("This ticket cannot be cancelled because the train has already departed.");

        getBookingByPnr(pnr)
          .then((data) => {
            setBooking(data.booking);
          });

        return;
      }

      const errorMessage =
        requestError instanceof Error
          ? requestError.message
          : "Could not cancel this booking. Please try again.";

      setCancelMessage(errorMessage);
      toastError(errorMessage);
    } finally {
      setCancelling(false);
    }
  }

  if (authLoading) {
    return <BookingLoading />;
  }

  if (!user) {
    router.replace(`/login?next=${encodeURIComponent(`/bookings/${pnr}`)}`);
    return null;
  }

  if (loading) {
    return <BookingLoading />;
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <AlertIcon className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">
          Booking not found
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
          {error || `No booking found for PNR ${pnr}.`}
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setLoading(true);

              getBookingByPnr(pnr)
                .then((data) => {
                  setBooking(data.booking);
                  setLoading(false);
                })
                .catch((requestError) => {
                  setError(
                    requestError instanceof Error
                      ? requestError.message
                      : "Could not load this booking."
                  );
                  setLoading(false);
                });
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            <RefreshIcon className="h-4 w-4" />
            Try again
          </button>
          <Link
            href="/bookings"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            My bookings
          </Link>
        </div>
      </div>
    );
  }

  const canCancel = booking.status === "confirmed";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="mb-8">
        <Link
          href="/bookings"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-emerald-700"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          My bookings
        </Link>

        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Booking confirmed
        </h1>
        <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <TicketIcon className="h-3.5 w-3.5" />
          </span>
          Your PNR: <span className="font-mono font-semibold text-slate-900">{booking.pnr}</span>
        </p>
      </div>

      {cancelMessage ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm leading-5 text-rose-700 mb-6">
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
          {cancelMessage}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_440px]">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Journey details
          </h2>

          <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
            <div className="border-b border-slate-50 pb-3 sm:border-b-0 sm:border-r sm:pr-4 sm:pt-0">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Train
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {booking.trainName} {booking.trainNumber}
              </dd>
            </div>
            <div className="border-b border-slate-50 pb-3 sm:border-b-0 sm:border-r sm:pr-4 sm:pt-0">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Type
              </dt>
              <dd className="mt-0.5 text-sm text-slate-500">{booking.trainType}</dd>
            </div>
            <div className="border-b border-slate-50 pb-3 sm:border-b-0 sm:border-r sm:pr-4 sm:pt-0">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Route
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {booking.fromStationName} &rarr; {booking.toStationName}
              </dd>
            </div>
            <div className="border-b border-slate-50 pb-3 sm:border-b-0 sm:border-r sm:pr-4 sm:pt-0">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Date
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {formatDate(booking.date)}
              </dd>
            </div>
            <div className="border-b border-slate-50 pb-3 sm:border-b-0 sm:border-r sm:pr-4 sm:pt-0">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Departure &rarr; Arrival
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {formatTime(booking.departureTime)} &ndash;{" "}
                {formatTime(booking.arrivalTime)}
              </dd>
            </div>
            <div className="border-b border-slate-50 pb-3 sm:border-b-0 sm:border-r sm:pr-4 sm:pt-0">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Class
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {booking.className} &middot; Coach {booking.coach}
              </dd>
            </div>
            <div className="border-b border-slate-50 pb-3 sm:border-b-0 sm:border-r sm:pr-4 sm:pt-0">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Contact phone
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {booking.contactPhone}
              </dd>
            </div>
            <div className="border-b border-slate-50 pb-3 sm:border-b-0 sm:border-r sm:pr-4 sm:pt-0">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Payment
              </dt>
              <dd className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                {booking.payment.method === "card"
                  ? "Credit / Debit Card"
                  : booking.payment.method === "bkash"
                    ? "bKash"
                    : "Nagad"}
                <span className="text-xs font-medium">
                  {booking.payment.method === "card"
                    ? "• • • •"
                    : booking.payment.transactionId}
                </span>
              </dd>
            </div>
            <div className="border-b border-slate-50 pb-3 sm:border-b-0 sm:border-r sm:pr-4 sm:pt-0">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Status
              </dt>
              <dd className={cn("mt-0.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold", bookingStatusVariant(booking.status))}>
                {bookingStatusLabel(booking.status)}
              </dd>
            </div>
            <div className="border-b border-slate-50 pb-3 sm:border-b-0 sm:border-r sm:pr-4 sm:pt-0">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Booked on
              </dt>
              <dd className="mt-0.5 text-sm text-slate-500">
                {formatDate(booking.createdAt)}
              </dd>
            </div>
          </dl>

          {booking.seats.length > 0 && (
            <div className="mt-6">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 mb-3">
                Seats
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {booking.seats.map((seat: string) => (
                  <span
                    key={seat}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                  >
                    {seat}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 mb-3">
              Passengers
            </h3>
            <div className="space-y-2">
              {booking.passengers.map((passenger, index) => (
                <div key={index} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-semibold text-slate-600">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900">
                      {passenger.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      Seat {passenger.seat} &middot; Age {passenger.age}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside className="lg:sticky lg:top-24 space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Fare breakdown
            </h2>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between text-slate-500">
                <dt>Fare per seat</dt>
                <dd className="font-medium text-slate-800">
                  {formatCurrency(booking.fare.perSeat)}
                </dd>
              </div>
              <div className="flex items-center justify-between text-slate-500">
                <dt>Number of seats</dt>
                <dd className="font-medium text-slate-800">
                  {booking.fare.seatCount}
                </dd>
              </div>
              <div className="flex items-center justify-between text-slate-500">
                <dt>Subtotal</dt>
                <dd className="font-medium text-slate-800">
                  {formatCurrency(booking.fare.subtotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between text-slate-500">
                <dt>Service charge</dt>
                <dd className="font-medium text-slate-800">
                  {formatCurrency(booking.fare.serviceCharge)}
                </dd>
              </div>
              <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                <dt className="font-semibold text-slate-900">Total paid</dt>
                <dd className="text-lg font-semibold text-emerald-700">
                  {formatCurrency(booking.fare.total)}
                </dd>
              </div>
            </dl>

            <p className="mt-4 text-[11px] leading-5 text-slate-500">
              Transaction{" "}
              <span className="font-mono text-xs text-slate-400">
                {booking.payment.transactionId}
              </span>
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Your ticket
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              View a printable summary of your ticket. QR code and PDF download
              are coming soon.
            </p>

            <Link
              href={`/tickets/${booking.pnr}`}
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white shadow-sm shadow-emerald-900/20 transition hover:bg-emerald-800"
            >
              <TicketIcon className="h-4 w-4" />
              View ticket
            </Link>
          </div>

          {canCancel && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
              <p className="text-sm text-rose-800">
                You can cancel this booking before departure. The paid amount
                will be refunded.
              </p>
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                disabled={cancelling}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <AlertIcon className="h-4 w-4" />
                Cancel booking
              </button>
            </div>
          )}

          {!canCancel && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm text-slate-600">
                This booking has been cancelled and cannot be modified.
              </p>
            </div>
          )}
        </aside>
      </div>

      {confirmCancel && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center" aria-modal="true" role="dialog">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setConfirmCancel(false)} />
          <div className="relative mx-auto max-w-sm w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                <AlertIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-semibold tracking-tight text-slate-900">
                  Cancel this booking?
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Cancelling is irreversible. The paid amount will be refunded
                  to your original payment method.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <CloseIcon className="h-4 w-4" />
                Keep booking
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={cancelling}
                className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-rose-900/20 transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
              >
                {cancelling ? (
                  <>
                    <LoaderIcon className="h-4 w-4 animate-spin" />
                    Cancelling...
                  </>
                ) : (
                  <>
                    <AlertIcon className="h-4 w-4" />
                    Yes, cancel
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
