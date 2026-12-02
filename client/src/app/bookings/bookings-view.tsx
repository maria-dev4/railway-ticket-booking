"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AlertIcon, ArrowLeftIcon, CloseIcon, LoaderIcon, RefreshIcon, TicketIcon, TrainIcon } from "@/components/icons";
import { cancelBooking, myBookings } from "@/lib/api";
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

const statuses = ["all", "confirmed", "cancelled"] as const;

function BookingsLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 flex items-center justify-center">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <LoaderIcon className="h-4 w-4 animate-spin" />
        Loading your bookings...
      </div>
    </div>
  );
}

export default function BookingsView() {
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { success, error: toastError } = useToast();

  const statusParam = (searchParams.get("status") ?? "all") as
    | "all"
    | "confirmed"
    | "cancelled";

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancelMessage, setCancelMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    myBookings(statusParam)
      .then((data) => {
        if (!cancelled) {
          setBookings(data.bookings);
          setError(null);
        }
      })
      .catch((requestError) => {
        if (cancelled) {
          return;
        }

        const message =
          requestError instanceof Error
            ? requestError.message
            : "Could not load your bookings.";

        setError(message);
        toastError(message);
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [statusParam, toastError]);

  async function handleCancel(bookingId: string) {
    setConfirmCancelId(null);

    try {
      setCancelling(bookingId);
      await cancelBooking(bookingId);
      success("Booking cancelled. The amount will be refunded to your original payment method.");
      setCancelMessage(null);

      myBookings(statusParam)
        .then((data) => {
          setBookings(data.bookings);
        })
        .catch((requestError) => {
          const message =
            requestError instanceof Error
              ? requestError.message
              : "Could not reload bookings.";

          toastError(message);
        });
    } catch (requestError) {
      const apiError = requestError as { status?: number; message?: string } | null;
      const status = apiError?.status ?? 0;
      const message = apiError?.message ?? "";

      if (status === 409 && /already been cancelled/i.test(message)) {
        setCancelMessage("This booking has already been cancelled. No further action is needed.");

        myBookings(statusParam)
          .then((data) => {
            setBookings(data.bookings);
          });

        return;
      }

      if (status === 409 && /cannot be cancelled after departure/i.test(message)) {
        setCancelMessage("This ticket cannot be cancelled because the train has already departed.");

        myBookings(statusParam)
          .then((data) => {
            setBookings(data.bookings);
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
      setCancelling(null);
    }
  }

  function openCancelDialog(bookingId: string) {
    setCancelMessage(null);
    setConfirmCancelId(bookingId);
  }

  function closeCancelDialog() {
    setConfirmCancelId(null);
    setCancelMessage(null);
  }

  if (authLoading) {
    return <BookingsLoading />;
  }

  if (!user) {
    return null;
  }

  if (loading) {
    return <BookingsLoading />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <AlertIcon className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">
          Your bookings could not be loaded
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
          {error}
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setLoading(true);

              myBookings(statusParam)
                .then((data) => {
                  setBookings(data.bookings);
                  setLoading(false);
                })
                .catch((requestError) => {
                  setError(
                    requestError instanceof Error
                      ? requestError.message
                      : "Could not load your bookings."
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
            href="/search"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <TrainIcon className="h-4 w-4" />
            Find trains
          </Link>
        </div>
      </div>
    );
  }

  const filtered = statusParam === "all" ? bookings : bookings.filter((b) => b.status === statusParam);
  const empty = bookings.length === 0 || filtered.length === 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            My bookings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View, manage, and cancel your upcoming reservations.
          </p>
        </div>

        <div className="flex gap-2 sm:flex-nowrap">
          {statuses.map((value) => {
            const active = statusParam === value;
            const count =
              value === "all"
                ? bookings.length
                : bookings.filter((b) => b.status === value).length;

            return (
              <Link
                key={value}
                href={`/bookings?status=${value}`}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition",
                  active
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                )}
              >
                {value === "all" ? "All" : value === "confirmed" ? "Confirmed" : "Cancelled"}
                <span className="ml-auto flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current px-1.5 text-[10px] font-semibold">
                  {count}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {cancelMessage ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm leading-5 text-rose-700 mb-6">
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
          {cancelMessage}
        </div>
      ) : null}

      {empty ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 sm:p-16 text-center shadow-sm">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <TicketIcon className="h-8 w-8" />
          </span>
          <h2 className="mt-6 text-xl font-semibold tracking-tight text-slate-900">
            No bookings yet
          </h2>
          <p className="mt-2 max-w-md mx-auto text-sm leading-6 text-slate-500">
            {statusParam === "all"
              ? "You haven&apos;t booked any tickets yet. Search for trains and hold seats to get started."
              : `No ${statusParam} bookings found.`}
          </p>
          {!statusParam ? null : (
            <Link
              href="/bookings"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
            >
              <ArrowLeftIcon className="h-4 w-4" />
              View all bookings
            </Link>
          )}
          {statusParam === "all" && (
            <Link
              href="/search"
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <TrainIcon className="h-4 w-4" />
              Find trains
            </Link>
          )}
        </div>
      ) : null}

      {!empty && (
        <div className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <table className="w-full text-sm divide-y divide-slate-200">
            <thead>
              <tr className="bg-slate-50">
                <th className="px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  PNR
                </th>
                <th className="px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Journey
                </th>
                <th className="px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Date &amp; class
                </th>
                <th className="px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Seats
                </th>
                <th className="px-6 py-4 text-right text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Total
                </th>
                <th className="px-6 py-4 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Status
                </th>
                <th className="px-6 py-4 text-right text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((booking) => {
                const canCancel = booking.status === "confirmed";
                const cancellingThis = cancelling === booking._id;

                return (
                  <tr key={booking._id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900">{booking.pnr}</div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {booking.trainName} {booking.trainNumber}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900">
                        {booking.fromStationName} &rarr; {booking.toStationName}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {booking.routeName}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-slate-900">
                        {formatDate(booking.date)} &middot;
                        {formatTime(booking.departureTime)} &ndash;{" "}
                        {formatTime(booking.arrivalTime)}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {booking.className} &middot; Coach {booking.coach}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {booking.seats.map((seat) => (
                          <span
                            key={seat}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800"
                          >
                            {seat}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="font-semibold text-slate-900">
                        {formatCurrency(booking.fare.total)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                        bookingStatusVariant(booking.status)
                      )}>
                        {bookingStatusLabel(booking.status)}
                      </span>
                      {booking.status === "cancelled" && booking.cancelledAt ? (
                        <div className="mt-0.5 text-[10px] text-rose-500">
                          Cancelled {formatDate(booking.cancelledAt)}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex flex-col items-end gap-2">
                        <Link
                          href={`/tickets/${booking.pnr}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
                        >
                          <TicketIcon className="h-3.5 w-3.5" />
                          View ticket
                        </Link>
                        {cancellingThis ? (
                          <LoaderIcon className="h-4 w-4 animate-spin" />
                        ) : canCancel ? (
                          <button
                            type="button"
                            onClick={() => openCancelDialog(booking._id)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                          >
                            <AlertIcon className="h-3.5 w-3.5" />
                            Cancel
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Cancelled</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {confirmCancelId && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center" aria-modal="true" role="dialog">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={closeCancelDialog}
          />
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
                onClick={closeCancelDialog}
                className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <CloseIcon className="h-4 w-4" />
                Keep booking
              </button>
              <button
                type="button"
                onClick={() => handleCancel(confirmCancelId ?? "")}
                disabled={cancelling === confirmCancelId}
                className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-rose-900/20 transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
              >
                {cancelling === confirmCancelId ? (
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
