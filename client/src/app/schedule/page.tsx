import type { Metadata } from "next";
import { Suspense } from "react";
import ScheduleView from "./schedule-view";

export const metadata: Metadata = {
  title: "Seat map"
};

export default function SchedulePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="h-[540px] animate-pulse rounded-3xl border border-slate-200 bg-white" />
            <div className="h-[420px] animate-pulse rounded-3xl border border-slate-200 bg-white" />
          </div>
        </div>
      }
    >
      <ScheduleView />
    </Suspense>
  );
}
