import type { Metadata } from "next";
import { Suspense } from "react";
import SearchResults from "./search-results";

export const metadata: Metadata = {
  title: "Search trains"
};

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="h-40 animate-pulse rounded-3xl border border-slate-200 bg-white" />
          <div className="mt-6 space-y-4">
            <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          </div>
        </div>
      }
    >
      <SearchResults />
    </Suspense>
  );
}
