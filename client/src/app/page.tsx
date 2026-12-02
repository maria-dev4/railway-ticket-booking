import Link from "next/link";
import {
  ArrowRightIcon,
  BoltIcon,
  CheckIcon,
  LockIcon,
  SearchIcon,
  SeatIcon,
  ShieldIcon,
  TicketIcon,
  TrainIcon
} from "@/components/icons";
import SearchForm from "@/components/search-form";

const steps = [
  {
    title: "Search your route",
    description:
      "Pick your departure and arrival stations, then choose a travel date from the next ten days.",
    icon: SearchIcon
  },
  {
    title: "Compare trains and classes",
    description:
      "See departure times, journey length, fares and the number of seats still available.",
    icon: TrainIcon
  },
  {
    title: "Hold your seats",
    description:
      "Sign in, select up to six seats on the live map and keep them reserved for ten minutes.",
    icon: LockIcon
  }
];

const holdBenefits = [
  "Hold up to six seats in a single reservation",
  "One active seat hold per account at a time",
  "Release or change your hold directly from the seat map"
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-800 to-teal-800 text-white">
        <div className="hero-grid pointer-events-none absolute inset-0 z-0" />
        <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-amber-300/15 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-6xl px-4 pb-32 pt-14 sm:px-6 sm:pb-36 sm:pt-20">
          <div className="fade-up max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-50 backdrop-blur">
              <TrainIcon className="h-4 w-4" />
              Bangladesh Railway &middot; Online ticketing
            </span>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Your next train journey,
              <span className="block text-emerald-200">
                planned with confidence.
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-emerald-50/85 sm:text-lg">
              Search daily schedules across Bangladesh, compare travel classes
              and hold your seats while you decide. Clear fares, live
              availability and a hold timer you can trust.
            </p>

            <div className="mt-7 flex flex-wrap gap-2.5 text-xs font-medium text-emerald-50">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-900/40 px-3 py-1.5 ring-1 ring-inset ring-white/10">
                <SeatIcon className="h-4 w-4 text-emerald-300" />
                Live seat maps
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-900/40 px-3 py-1.5 ring-1 ring-inset ring-white/10">
                <LockIcon className="h-4 w-4 text-emerald-300" />
                10-minute seat holds
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-900/40 px-3 py-1.5 ring-1 ring-inset ring-white/10">
                <ShieldIcon className="h-4 w-4 text-emerald-300" />
                Secure account sign in
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="relative z-10 mx-auto -mt-24 max-w-5xl px-4 sm:-mt-28 sm:px-6">
        <div className="fade-up">
          <SearchForm />
        </div>
      </div>

      <section
        id="how-it-works"
        className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20"
      >
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
            How it works
          </span>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            From route search to reserved seat in three steps.
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-500 sm:text-base">
            RailTix keeps the process short: find the right train, choose a
            class and place a temporary hold before you complete your booking.
          </p>
        </div>

        <div className="mt-9 grid gap-5 md:grid-cols-3">
          {steps.map((step, index) => {
            const Icon = step.icon;

            return (
              <article
                key={step.title}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-700 group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-semibold tracking-[0.16em] text-slate-300">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-base font-semibold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {step.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-amber-700">
              <BoltIcon className="h-4 w-4" />
              Seat holds
            </span>
            <h2 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Keep your seats while you make up your mind.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
              Available seats can be held for ten minutes. Your hold is tied to
              your account, visible on the live seat map and can be released
              with one click.
            </p>
            <ul className="mt-6 space-y-3">
              {holdBenefits.map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-start gap-2.5 text-sm text-slate-600"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <CheckIcon className="h-3.5 w-3.5" />
                  </span>
                  {benefit}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-emerald-100 via-teal-50 to-amber-50" />
            <div className="relative rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                    Seat hold preview
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    Subarna Express &middot; 701
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                  <LockIcon className="h-3.5 w-3.5" />
                  On hold
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-amber-700">
                    Seat
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-amber-950">
                    C-12
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-amber-700">
                    Seat
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-amber-950">
                    C-13
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-2xl bg-slate-900 p-5 text-white">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Time remaining
                </p>
                <p className="mt-1 font-mono text-4xl font-semibold tracking-tight">
                  09:42
                </p>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-[82%] rounded-full bg-gradient-to-r from-amber-300 to-emerald-300" />
                </div>
              </div>

              <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500">
                <TicketIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                Checkout and ticketing arrive in a later step. For now you can
                search, sign in and manage seat holds.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-6 sm:p-8 md:flex-row md:items-center">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-emerald-950 sm:text-2xl">
              Ready to find your train?
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-emerald-900/70">
              Start with a route and date. You can create an account when
              you&apos;re ready to hold seats.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/search"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-emerald-900/20 transition hover:bg-emerald-800"
            >
              Find trains
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-5 py-3 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50"
            >
              Create account
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
