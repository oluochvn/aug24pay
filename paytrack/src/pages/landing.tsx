
import { type MouseEvent } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Check,
  PiggyBank,
  ReceiptText,
} from "lucide-react";
import BrandLogo from "../components/BrandLogo";

const features = [
  {
    number: "01",
    icon: ReceiptText,
    title: "Keep every transaction in view",
    description:
      "See income and everyday spending together, with the details close at hand.",
  },
  {
    number: "02",
    icon: PiggyBank,
    title: "Give your savings a direction",
    description:
      "Set a goal, track your progress, and keep the next milestone in sight.",
  },
  {
    number: "03",
    icon: CalendarDays,
    title: "Stay ahead of subscriptions",
    description:
      "Keep recurring costs and their billing cycles from slipping past unnoticed.",
  },
  {
    number: "04",
    icon: BarChart3,
    title: "Understand the bigger picture",
    description:
      "Review income, expenses, and spending patterns through clear reports.",
  },
];

const scrollToSection =
  (sectionId: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  };

function Landing() {
  return (
    <div className="landing-grain min-h-screen bg-black text-white">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12">
        <nav
          className="sticky top-0 z-50 mx-auto flex min-h-20 max-w-6xl items-center justify-between gap-4 border-b border-white/10 bg-black/95 py-5 pr-14 text-sm backdrop-blur sm:py-6 sm:pr-16 md:pr-0"
          aria-label="Main navigation"
        >
          <div className="flex items-center gap-6 lg:gap-10">
            <span className="flex shrink-0 items-center gap-2 text-xl font-semibold tracking-tight">
              <BrandLogo className="h-7 w-7" />
              Paytrack
            </span>
            <ul className="hidden items-center gap-5 text-sm text-white/65 md:flex lg:gap-7">
              <li>
                <Link
                  className="transition-colors hover:text-white"
                  to="/landing"
                  onClick={scrollToSection("home")}
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  className="transition-colors hover:text-white"
                  to="/landing"
                  onClick={scrollToSection("pricing")}
                >
                  Pricing
                </Link>
              </li>
              <li>
                <Link
                  className="transition-colors hover:text-white"
                  to="/landing"
                  onClick={scrollToSection("features")}
                >
                  Features
                </Link>
              </li>
              <li>
                <Link
                  className="transition-colors hover:text-white"
                  to="/landing"
                  onClick={scrollToSection("about")}
                >
                  About
                </Link>
              </li>
            </ul>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              to="/login"
              className="px-2 py-2 text-sm font-medium text-white/80 transition-colors hover:text-white"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="rounded-md border border-white/20 px-3 py-2 text-sm font-medium transition-colors hover:border-white/40 hover:bg-white/10 sm:px-4"
            >
              Register
            </Link>
          </div>
        </nav>
        <div
          id="home"
          className="scroll-mt-24 grid min-h-[calc(100vh-5rem)] items-center gap-12 py-16 lg:grid-cols-2 lg:py-24"
        >
          <div className="max-w-2xl">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-white/50">
              A clearer view of your money
            </p>
            <h1 className="font-serif text-5xl font-medium leading-[0.98] tracking-[-0.04em] sm:text-7xl lg:text-8xl">
              Your money, control, and future
            </h1>

            <p className="mt-7 max-w-xl text-base leading-7 text-white/65 sm:text-lg sm:leading-8">
              Take control of your finances with PayTrack.
              Track your income, monitor expenses, manage subscriptions,
              and set savings goals all in one simple platform.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-3 text-sm font-semibold text-[#111827] transition-colors hover:bg-white/85"
              >
                Get started
                <ArrowRight size={16} />
              </Link>
              <Link
                to="/login"
                className="rounded-md border border-white/20 px-5 py-3 text-sm font-medium text-white/80 transition-colors hover:border-white/40 hover:text-white"
              >
                Log in
              </Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-xl">
            <div
              aria-hidden="true"
              className="absolute -right-3 -top-3 h-20 w-20 border-r border-t border-white/15 sm:-right-5 sm:-top-5"
            />
            <div className="landing-visual relative border border-white/15 bg-[#111111] p-5 text-white sm:p-7">
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
                <div>
                  <p className="landing-visual-muted text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
                    Personal finance
                  </p>
                  <h2 className="landing-visual-primary mt-2 text-sm font-medium text-white/85">
                    Monthly overview
                  </h2>
                </div>
                <span className="landing-visual-muted border border-white/15 px-2.5 py-1.5 font-mono text-[10px] text-white/55">
                  DEC 2026
                </span>
              </div>

              <div className="py-6">
                <p className="landing-visual-muted text-xs text-white/50">
                  Available balance
                </p>
                <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <p className="landing-visual-primary text-3xl font-medium tracking-tight sm:text-4xl">
                    USD 1,248.72
                  </p>
                  <span className="landing-visual-muted text-xs text-white/45">
                    +12.8% this month
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="landing-visual-inset border border-white/10 bg-white/[0.03] p-3 sm:p-4">
                  <p className="landing-visual-muted text-[11px]">Income</p>
                  <p className="landing-visual-primary mt-2 text-base font-medium sm:text-lg">
                    USD 2,430.00
                  </p>
                </div>
                <div className="landing-visual-inset border border-white/10 bg-white/[0.03] p-3 sm:p-4">
                  <p className="landing-visual-muted text-[11px]">Expenses</p>
                  <p className="landing-visual-primary mt-2 text-base font-medium sm:text-lg">
                    USD 1,181.28
                  </p>
                </div>
              </div>

              <div className="mt-4 border-t border-white/10 pt-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="landing-visual-primary text-xs font-medium">
                      Travel fund
                    </h3>
                    <p className="landing-visual-muted mt-1 text-[10px] text-white/45">
                      USD 624 saved of USD 1,200
                    </p>
                  </div>
                  <span className="landing-visual-muted font-mono text-xs text-white/50">
                    52%
                  </span>
                </div>
                <div
                  className="landing-visual-track mt-3 h-1 w-full bg-white/15"
                  role="progressbar"
                  aria-label="Travel fund savings goal"
                  aria-valuenow={52}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="landing-visual-fill h-full w-[52%] bg-white/80"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
        <section
          id="features"
          className="scroll-mt-24 border-t border-white/10 py-20 sm:py-24"
        >
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/50">
                The essentials, in one place
              </p>
              <h2 className="mt-4 font-serif text-4xl font-medium leading-tight tracking-[-0.03em] sm:text-5xl">
                A clearer way to manage everyday money.
              </h2>
              <p className="mt-5 max-w-xl text-base leading-7 text-white/60">
                Follow the details that matter today, while keeping your longer
                term plans in view.
              </p>
            </div>

            <div className="mt-12 grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2">
              {features.map(({ number, icon: Icon, title, description }) => (
                <article
                  key={number}
                  className="group bg-black p-6 transition-colors hover:bg-[#111111] sm:p-8"
                >
                  <div className="flex items-start justify-between">
                    <span className="flex h-10 w-10 items-center justify-center border border-white/15 text-white/70">
                      <Icon size={18} strokeWidth={1.6} />
                    </span>
                    <span className="font-mono text-xs text-white/35">
                      {number}
                    </span>
                  </div>
                  <h3 className="mt-8 text-lg font-medium tracking-tight sm:text-xl">
                    {title}
                  </h3>
                  <p className="mt-3 max-w-sm text-sm leading-6 text-white/55">
                    {description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          id="about"
          className="scroll-mt-24 border-y border-white/10 py-20 sm:py-24"
        >
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_0.85fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/50">
                Made for real life
              </p>
              <h2 className="mt-4 max-w-xl font-serif text-4xl font-medium leading-tight tracking-[-0.03em] sm:text-5xl">
                Know where you are. Decide where to go.
              </h2>
              <p className="mt-5 max-w-xl text-base leading-7 text-white/60">
                Paytrack brings your transactions, savings goals, subscriptions,
                and reports into one focused workspace, so your next money
                decision starts with a clearer picture.
              </p>
            </div>

            <ol className="border-y border-white/10">
              {[
                ["01", "Track", "Bring income and expenses into view."],
                ["02", "Plan", "Set savings goals that feel achievable."],
                ["03", "Review", "Use reports to see how things are changing."],
              ].map(([number, title, description]) => (
                <li
                  key={number}
                  className="grid grid-cols-[2.5rem_1fr] gap-3 border-b border-white/10 py-5 last:border-0"
                >
                  <span className="pt-1 font-mono text-xs text-white/50">
                    {number}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold">{title}</h3>
                    <p className="mt-1 text-sm leading-6 text-white/55">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="pricing"
          className="scroll-mt-24 py-20 sm:py-24"
        >
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-2 lg:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/50">
                Pricing
              </p>
              <h2 className="mt-4 max-w-xl font-serif text-4xl font-medium leading-tight tracking-[-0.03em] sm:text-5xl">
                Start with the tools you need.
              </h2>
              <p className="mt-5 max-w-xl text-base leading-7 text-white/60">
                Get a single view of your finances with the features built for
                tracking, planning, and reviewing your money.
              </p>
            </div>

            <div className="border border-white/15 p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-white/55">Paytrack</p>
                  <h3 className="mt-2 text-2xl font-semibold tracking-tight">
                    Personal finance
                  </h3>
                </div>
                <span className="border border-white/20 px-3 py-1.5 text-xs text-white/60">
                  One workspace
                </span>
              </div>
              <ul className="mt-7 space-y-3 border-t border-white/10 pt-6 text-sm text-white/70">
                {[
                  "Income and expense tracking",
                  "Savings goals",
                  "Subscription overview",
                  "Financial reports",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-3">
                    <Check size={15} className="shrink-0 text-white/70" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                to="/register"
                className="mt-8 inline-flex items-center gap-2 bg-white px-5 py-3 text-sm font-semibold text-[#111827] transition-colors hover:bg-white/85"
              >
                Create your account
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </div>
      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-7 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <Link
            to="/landing"
            onClick={scrollToSection("home")}
            className="font-semibold tracking-tight text-white/80"
          >
            Paytrack
          </Link>
          <p className="text-xs text-white/45">
            A clearer view of your money.
          </p>
          <div className="flex gap-5 text-xs text-white/55">
            <Link to="/login" className="transition-colors hover:text-white">
              Login
            </Link>
            <Link to="/register" className="transition-colors hover:text-white">
              Get started
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Landing;