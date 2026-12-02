import { Suspense } from "react";
import BookingView from "./booking-view";

export const dynamic = "force-dynamic";

export default async function BookingPage({
  params
}: {
  params: Promise<{ pnr: string }>;
}) {
  const { pnr } = await params;

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 flex items-center justify-center">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5" />
            </svg>
            Loading your booking...
          </div>
        </div>
      }
    >
      <BookingView pnr={pnr} />
    </Suspense>
  );
}
