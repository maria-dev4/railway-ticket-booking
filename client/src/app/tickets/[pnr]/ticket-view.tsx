"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  LoaderIcon,
  RefreshIcon,
  TicketIcon,
  TrainIcon
} from "@/components/icons";
import { ApiError, getBookingByPnr } from "@/lib/api";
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

interface TicketError {
  status: number;
  message: string;
}

function describeError(requestError: unknown): TicketError {
  const status = requestError instanceof ApiError ? requestError.status : 0;
  const message =
    requestError instanceof Error
      ? requestError.message
      : "Could not load this ticket.";

  return { status, message };
}

function paymentLabel(method: string): string {
  if (method === "card") {
    return "Credit or debit card";
  }

  if (method === "bkash") {
    return "bKash";
  }

  if (method === "nagad") {
    return "Nagad";
  }

  return method;
}

async function downloadTicketPdf(booking: Booking): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  const rail: [number, number, number] = [30, 43, 55];
  const green: [number, number, number] = [15, 123, 79];
  const red: [number, number, number] = [179, 52, 43];
  const muted: [number, number, number] = [90, 102, 112];
  const line: [number, number, number] = [216, 219, 216];
  const money = (value: number) =>
    `BDT ${Math.round(value).toLocaleString("en-US")}`;

  doc.setFillColor(...rail);
  doc.rect(0, 0, pageWidth, 38, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("RailTix", margin, 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Bangladesh Railway e-ticket", margin, 25);

  doc.setFontSize(8);
  doc.text("PNR", pageWidth - margin, 13, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(booking.pnr, pageWidth - margin, 23, { align: "right" });

  let y = 50;
  const statusText = booking.status === "cancelled" ? "CANCELLED" : "CONFIRMED";
  const statusColor = booking.status === "cancelled" ? red : green;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  const statusWidth = doc.getTextWidth(statusText) + 8;
  doc.setDrawColor(...statusColor);
  doc.setTextColor(...statusColor);
  doc.roundedRect(margin, y - 5, statusWidth, 8, 2, 2);
  doc.text(statusText, margin + 4, y);

  doc.setTextColor(...rail);
  doc.setFontSize(16);
  doc.text(booking.trainName, margin, y + 16);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...muted);
  doc.text(`${booking.trainType} train ${booking.trainNumber}`, margin, y + 22);
  doc.setFontSize(9);
  doc.text(booking.routeName, margin, y + 27);

  y += 36;
  const gap = 8;
  const boxWidth = (contentWidth - gap) / 2;
  const boxHeight = 32;

  doc.setDrawColor(...line);
  doc.roundedRect(margin, y, boxWidth, boxHeight, 3, 3);
  doc.roundedRect(margin + boxWidth + gap, y, boxWidth, boxHeight, 3, 3);

  const drawStation = (
    x: number,
    label: string,
    name: string,
    code: string,
    time: string
  ) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(label, x + 5, y + 7);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...rail);
    doc.text(name, x + 5, y + 14);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(code, x + 5, y + 19);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(...rail);
    doc.text(time, x + 5, y + 28);
  };

  drawStation(
    margin,
    "From",
    booking.fromStationName,
    booking.fromStationCode,
    formatTime(booking.departureTime)
  );
  drawStation(
    margin + boxWidth + gap,
    "To",
    booking.toStationName,
    booking.toStationCode,
    formatTime(booking.arrivalTime)
  );

  y += boxHeight + 10;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...muted);
  doc.text("Date", margin, y);
  doc.text("Class and coach", margin + 60, y);
  doc.text("Contact phone", margin + 120, y);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...rail);
  doc.text(formatDate(booking.date), margin, y + 5);
  doc.text(
    `${booking.className}, coach ${booking.coach}`,
    margin + 60,
    y + 5
  );
  doc.text(booking.contactPhone, margin + 120, y + 5);

  y += 12;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...muted);
  doc.text("Seats", margin, y);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...rail);
  doc.text(booking.seats.join(", "), margin + 20, y);

  y += 10;
  doc.setDrawColor(...line);
  doc.line(margin, y, pageWidth - margin, y);

  y += 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...rail);
  doc.text("Passengers", margin, y);

  y += 6;
  doc.setFillColor(240, 242, 240);
  doc.rect(margin, y, contentWidth, 7, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...muted);
  doc.text("Name", margin + 3, y + 4.7);
  doc.text("Age", margin + contentWidth - 42, y + 4.7);
  doc.text("Seat", margin + contentWidth - 22, y + 4.7);

  y += 7;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...rail);

  for (const passenger of booking.passengers) {
    doc.text(passenger.name, margin + 3, y + 5);
    doc.text(String(passenger.age), margin + contentWidth - 42, y + 5);
    doc.text(passenger.seat, margin + contentWidth - 22, y + 5);
    doc.setDrawColor(...line);
    doc.line(margin, y + 7, pageWidth - margin, y + 7);
    y += 7;
  }

  y += 6;
  doc.setFillColor(247, 248, 247);
  doc.roundedRect(margin, y, contentWidth, 26, 3, 3);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...muted);
  doc.text("Total paid", margin + 5, y + 8);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...green);
  doc.text(money(booking.fare.total), margin + 5, y + 17);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...muted);
  doc.text(`Paid with ${paymentLabel(booking.payment.method)}`, margin + 5, y + 22);
  doc.text(
    `Transaction ${booking.payment.transactionId}`,
    pageWidth - margin - 5,
    y + 22,
    { align: "right" }
  );

  doc.setDrawColor(...line);
  doc.line(margin, pageHeight - 26, pageWidth - margin, pageHeight - 26);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...muted);
  doc.text(
    "Show this ticket and a photo ID when boarding.",
    margin,
    pageHeight - 18
  );
  doc.text(
    `Generated ${new Date().toLocaleString("en-GB")}`,
    pageWidth - margin,
    pageHeight - 18,
    { align: "right" }
  );

  doc.save(`RailTix-${booking.pnr}.pdf`);
}

function TicketLoading() {
  return (
    <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-20 sm:px-6">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <LoaderIcon className="h-4 w-4 animate-spin" />
        Loading your ticket...
      </div>
    </div>
  );
}

interface TicketViewProps {
  pnr: string;
}

export default function TicketView({ pnr }: TicketViewProps) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { error: toastError } = useToast();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<TicketError | null>(null);
  const [downloading, setDownloading] = useState(false);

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

        const nextError = describeError(requestError);
        setError(nextError);

        if (nextError.status !== 403 && nextError.status !== 404) {
          toastError(nextError.message);
        }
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

  function retry() {
    setError(null);
    setLoading(true);

    getBookingByPnr(pnr)
      .then((data) => {
        setBooking(data.booking);
        setLoading(false);
      })
      .catch((requestError) => {
        setError(describeError(requestError));
        setLoading(false);
      });
  }

  async function handleDownload() {
    if (!booking || booking.status === "cancelled" || downloading) {
      return;
    }

    setDownloading(true);

    try {
      await downloadTicketPdf(booking);
    } catch {
      toastError("The PDF could not be created. Please try again.");
    } finally {
      setDownloading(false);
    }
  }

  if (authLoading) {
    return <TicketLoading />;
  }

  if (!user) {
    router.replace(`/login?next=${encodeURIComponent(`/tickets/${pnr}`)}`);
    return null;
  }

  if (loading) {
    return <TicketLoading />;
  }

  if (error || !booking) {
    const forbidden = error?.status === 403;
    const notFound = error?.status === 404;
    const title = forbidden
      ? "You cannot view this ticket"
      : notFound
        ? "Ticket not found"
        : "Ticket could not be loaded";
    const message = forbidden
      ? "This ticket belongs to another account. Sign in with the account that booked it, then return to your bookings."
      : notFound
        ? `We could not find a ticket with PNR ${pnr}. Check the PNR and try again.`
        : error?.message ?? "Something went wrong while loading this ticket.";

    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <AlertIcon className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
          {message}
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          {forbidden || notFound ? null : (
            <button
              type="button"
              onClick={retry}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
            >
              <RefreshIcon className="h-4 w-4" />
              Try again
            </button>
          )}
          <Link
            href="/bookings"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Back to My bookings
          </Link>
        </div>
      </div>
    );
  }

  const cancelled = booking.status === "cancelled";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="mb-6">
        <Link
          href="/bookings"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-emerald-700"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          My bookings
        </Link>

        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              <TicketIcon className="h-6 w-6 text-emerald-700" />
              Your ticket
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Keep this ticket handy when you board.
            </p>
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
              bookingStatusVariant(booking.status)
            )}
          >
            {cancelled ? (
              <AlertIcon className="h-3.5 w-3.5" />
            ) : (
              <CheckCircleIcon className="h-3.5 w-3.5" />
            )}
            {bookingStatusLabel(booking.status)}
          </span>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 px-5 py-4 text-white sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10">
              <TrainIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-lg font-semibold leading-tight">
                {booking.trainName}
              </p>
              <p className="text-xs text-slate-300">
                {booking.trainType} train {booking.trainNumber}
              </p>
              <p className="text-xs text-slate-400">{booking.routeName}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-medium tracking-wide text-slate-400">
              PNR
            </p>
            <p className="text-xl font-semibold tracking-wider">
              {booking.pnr}
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-[minmax(0,1fr)_230px]">
          <div className="p-5 sm:p-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-slate-400">From</p>
                <p className="mt-1 text-base font-semibold text-slate-900">
                  {booking.fromStationName}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {booking.fromStationCode}
                </p>
                <p className="mt-3 text-2xl font-semibold text-slate-900">
                  {formatTime(booking.departureTime)}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs font-medium text-slate-400">To</p>
                <p className="mt-1 text-base font-semibold text-slate-900">
                  {booking.toStationName}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {booking.toStationCode}
                </p>
                <p className="mt-3 text-2xl font-semibold text-slate-900">
                  {formatTime(booking.arrivalTime)}
                </p>
              </div>
            </div>

            <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-400">Date</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {formatDate(booking.date)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Class and coach</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {booking.className}, coach {booking.coach}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Seats</dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {booking.seats.map((seat) => (
                    <span
                      key={seat}
                      className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800"
                    >
                      {seat}
                    </span>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Contact phone</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {booking.contactPhone}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col items-center justify-center gap-3 border-t border-dashed border-slate-300 bg-slate-50 p-5 md:border-l md:border-t-0">
            {cancelled ? (
              <div className="text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                  <AlertIcon className="h-6 w-6" />
                </span>
                <p className="mt-3 text-sm font-semibold text-slate-900">
                  Ticket cancelled
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  This ticket is no longer valid for travel.
                </p>
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <QRCodeSVG
                    value={booking.pnr}
                    size={150}
                    level="M"
                    marginSize={2}
                    title={`QR code for PNR ${booking.pnr}`}
                  />
                </div>
                <p className="text-center text-xs leading-5 text-slate-500">
                  Scan this code to look up the booking.
                </p>
              </>
            )}
            <p className="text-base font-semibold tracking-wider text-slate-900">
              {booking.pnr}
            </p>
          </div>
        </div>

        <div className="border-t border-slate-200 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900">Passengers</h2>
            <span className="text-xs text-slate-500">
              {booking.passengers.length}{" "}
              {booking.passengers.length === 1 ? "traveller" : "travellers"}
            </span>
          </div>
          <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200">
            {booking.passengers.map((passenger, index) => (
              <div
                key={`${passenger.seat}-${index}`}
                className="flex items-center justify-between gap-3 px-3 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {passenger.name}
                    </p>
                    <p className="text-xs text-slate-500">Age {passenger.age}</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                  {passenger.seat}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-200 bg-slate-50 p-5 sm:p-6">
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div className="flex items-center justify-between gap-4 sm:justify-start">
              <dt className="text-slate-500">Fare per seat</dt>
              <dd className="font-medium text-slate-900">
                {formatCurrency(booking.fare.perSeat)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 sm:justify-start">
              <dt className="text-slate-500">Number of seats</dt>
              <dd className="font-medium text-slate-900">
                {booking.fare.seatCount}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 sm:justify-start">
              <dt className="text-slate-500">Subtotal</dt>
              <dd className="font-medium text-slate-900">
                {formatCurrency(booking.fare.subtotal)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 sm:justify-start">
              <dt className="text-slate-500">Service charge</dt>
              <dd className="font-medium text-slate-900">
                {formatCurrency(booking.fare.serviceCharge)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-slate-200 pt-2 sm:col-span-2">
              <dt className="font-semibold text-slate-900">Total paid</dt>
              <dd className="text-xl font-semibold text-emerald-700">
                {formatCurrency(booking.fare.total)}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-slate-500">
            Paid with {paymentLabel(booking.payment.method)}. Transaction{" "}
            {booking.payment.transactionId}.
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          onClick={handleDownload}
          disabled={cancelled || downloading}
          title={
            cancelled
              ? "PDF download is unavailable for cancelled tickets"
              : undefined
          }
          className={cn(
            "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition",
            cancelled
              ? "cursor-not-allowed bg-slate-200 text-slate-500"
              : "bg-emerald-700 text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
          )}
        >
          {downloading ? (
            <LoaderIcon className="h-4 w-4 animate-spin" />
          ) : (
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3.5v11" />
              <path d="m7.5 10 4.5 4.5 4.5-4.5" />
              <path d="M4.5 19.5h15" />
            </svg>
          )}
          {downloading ? "Preparing PDF..." : "Download PDF"}
        </button>

        <Link
          href={`/bookings/${booking.pnr}`}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Back to booking
        </Link>

        <Link
          href="/bookings"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <TicketIcon className="h-4 w-4" />
          My bookings
        </Link>
      </div>

      {cancelled ? (
        <p className="mt-3 text-xs text-slate-500">
          PDF download is unavailable for cancelled tickets.
        </p>
      ) : null}
    </div>
  );
}
