import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BatteryCharging,
  Bell,
  CheckCircle2,
  CreditCard,
  FileText,
  FolderKanban,
  LifeBuoy,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal, SectionHeading } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

type ScreenKey = "install" | "quotes" | "bills" | "records" | "support" | "updates";

const features: Array<{ key: ScreenKey; icon: typeof Bell; title: string; text: string }> = [
  {
    key: "install",
    icon: FolderKanban,
    title: "Follow your installation",
    text: "See every step from site check to handover.",
  },
  {
    key: "quotes",
    icon: FileText,
    title: "Review your quotes",
    text: "See the items and the price. Accept or ask a question.",
  },
  {
    key: "bills",
    icon: CreditCard,
    title: "Pay and track invoices",
    text: "See what you owe and your payment history.",
  },
  {
    key: "records",
    icon: BatteryCharging,
    title: "Keep your system records",
    text: "Your inverter, battery and panels stay on file with their warranty.",
  },
  {
    key: "support",
    icon: LifeBuoy,
    title: "Get support and service",
    text: "Open a ticket or book maintenance. Follow it until it is solved.",
  },
  {
    key: "updates",
    icon: Bell,
    title: "Get updates",
    text: "Get a message when we send a quote or finish a step.",
  },
];

export function PortalPreview() {
  const reduced = useReducedMotion();
  const [active, setActive] = useState<ScreenKey>("install");
  const current = features.find((item) => item.key === active) ?? features[0]!;

  return (
    <section className="relative overflow-hidden border-b border-line bg-paper">
      {/* Soft colour wash */}
      <div aria-hidden className="pointer-events-none absolute -right-24 top-10 h-80 w-80 rounded-full bg-brand-100/60 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -left-20 bottom-0 h-64 w-64 rounded-full bg-sun-500/10 blur-3xl" />

      <div className="page-shell section-pad relative">
        <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:gap-14">
          {/* Left: words + feature picker */}
          <div>
            <Reveal>
              <SectionHeading
                eyebrow="Your account, your control"
                title={<>Manage your inverter account in one place.</>}
                description="Your customer portal keeps your records together. Check your quote, follow your installation, pay your bill and reach support from your phone."
              />
            </Reveal>

            <Reveal delay={0.05}>
              <div className="mt-7 flex flex-col gap-2" role="tablist" aria-label="Portal features">
                {features.map((feature) => {
                  const on = active === feature.key;
                  return (
                    <button
                      key={feature.key}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      onClick={() => setActive(feature.key)}
                      className={cn(
                        "group flex items-center gap-3 rounded-2xl border p-3 text-left transition-all duration-300",
                        on
                          ? "border-brand-500/30 bg-white shadow-soft"
                          : "border-transparent bg-transparent hover:border-line hover:bg-white/60",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors",
                          on ? "bg-brand-900 text-sun-400" : "bg-white text-brand-600 ring-1 ring-line",
                        )}
                      >
                        <feature.icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-sm font-bold transition-colors", on ? "text-ink" : "text-ink/70")}>
                          {feature.title}
                        </span>
                        <span
                          className={cn(
                            "grid text-xs leading-5 text-muted transition-all duration-300",
                            on ? "mt-0.5 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                          )}
                        >
                          <span className="overflow-hidden">{feature.text}</span>
                        </span>
                      </span>
                      <ArrowRight
                        className={cn(
                          "h-4 w-4 shrink-0 transition-all",
                          on ? "translate-x-0 text-brand-600 opacity-100" : "-translate-x-1 text-muted opacity-0",
                        )}
                      />
                    </button>
                  );
                })}
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link to="/register">
                  <Button variant="sun" size="lg">
                    Get started <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/login" className="text-sm font-bold text-brand-700 link-underline">
                  I already have an account
                </Link>
              </div>
            </Reveal>
          </div>

          {/* Right: phone mock */}
          <Reveal delay={0.08} className="justify-self-center">
            <div className="relative w-[268px] sm:w-[300px]">
              <div aria-hidden className="absolute -inset-6 rounded-[3.5rem] bg-gradient-to-br from-brand-200/50 via-transparent to-sun-300/40 blur-2xl" />
              <div className="relative rounded-[2.6rem] border border-ink/10 bg-ink p-2.5 shadow-lift">
                <div className="relative overflow-hidden rounded-[2rem] bg-canvas">
                  {/* Screen top */}
                  <div className="flex h-7 items-center justify-center">
                    <span className="h-1.5 w-16 rounded-full bg-ink/15" />
                  </div>
                  <div className="px-4 pb-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-brand-900 text-[8px] font-bold text-sun-400">D</span>
                        <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-brand-700">My portal</span>
                      </div>
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-muted ring-1 ring-line">
                        <current.icon className="h-3 w-3" />
                      </span>
                    </div>

                    {/* Screen body */}
                    <div className="relative mt-3 h-[330px] overflow-hidden sm:h-[356px]">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                          key={active}
                          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
                          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full"
                          role="tabpanel"
                        >
                          {active === "install" ? <InstallScreen /> : null}
                          {active === "quotes" ? <QuotesScreen /> : null}
                          {active === "bills" ? <BillsScreen /> : null}
                          {active === "records" ? <RecordsScreen /> : null}
                          {active === "support" ? <SupportScreen /> : null}
                          {active === "updates" ? <UpdatesScreen /> : null}
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  </div>
                </div>
              </div>
              <p className="mt-3 text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                Preview of the customer portal
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function ScreenTitle({ title, note }: { title: string; note: string }) {
  return (
    <div className="mb-3">
      <h3 className="font-display text-base font-semibold tracking-tight text-ink">{title}</h3>
      <p className="mt-0.5 text-[10px] leading-4 text-muted">{note}</p>
    </div>
  );
}

function InstallScreen() {
  const steps = [
    { name: "Site check", state: "done" },
    { name: "Equipment ordered", state: "done" },
    { name: "Installation", state: "now" },
    { name: "Handover and test", state: "next" },
  ] as const;
  return (
    <div>
      <div className="rounded-2xl bg-brand-900 p-3.5 text-white">
        <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-sun-500">Current installation</p>
        <p className="mt-1 font-display text-sm font-semibold">Home solar and battery</p>
        <div className="mt-3 flex items-center justify-between text-[9px] text-white/50">
          <span>Progress</span>
          <span className="font-bold text-sun-500">60%</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full rounded-full bg-sun-500"
            initial={{ width: 0 }}
            animate={{ width: "60%" }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      </div>
      <ol className="mt-3 space-y-2">
        {steps.map((step) => (
          <li key={step.name} className="flex items-center gap-2.5 rounded-xl border border-line bg-white px-3 py-2.5">
            <span
              className={cn(
                "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold",
                step.state === "done" && "bg-brand-900 text-sun-400",
                step.state === "now" && "border-2 border-brand-900 text-brand-900",
                step.state === "next" && "border border-line text-muted",
              )}
            >
              {step.state === "done" ? <CheckCircle2 className="h-3 w-3" /> : step.state === "now" ? "3" : "4"}
            </span>
            <span className={cn("text-[11px] font-semibold", step.state === "next" ? "text-muted" : "text-ink")}>{step.name}</span>
            {step.state === "now" ? (
              <span className="ml-auto rounded-full bg-brand-50 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-brand-700">
                Doing now
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

function QuotesScreen() {
  return (
    <div>
      <ScreenTitle title="Your quotation" note="Check the items and the price before you answer." />
      <div className="rounded-2xl border border-line bg-white p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-ink">Home solar + battery</span>
          <span className="rounded-full bg-sun-500/15 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-sun-700">Sent</span>
        </div>
        <ul className="mt-3 space-y-2 border-t border-line pt-3 text-[10px] text-muted">
          {["Inverter unit", "Lithium battery", "Solar panels", "Installation and wiring"].map((item) => (
            <li key={item} className="flex items-center justify-between">
              <span>{item}</span>
              <span className="h-1.5 w-10 rounded-full bg-line" />
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
          <span className="text-[10px] font-semibold text-muted">Total</span>
          <span className="h-2 w-20 rounded-full bg-brand-900/20" />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <span className="flex items-center justify-center rounded-xl bg-brand-900 py-2 text-[10px] font-bold text-white">Accept quote</span>
        <span className="flex items-center justify-center rounded-xl border border-line bg-white py-2 text-[10px] font-bold text-ink">Ask a question</span>
      </div>
      <p className="mt-3 rounded-xl bg-brand-900/[0.04] px-3 py-2 text-[9px] leading-4 text-muted">
        The quote shows the items, the work and the payment stages.
      </p>
    </div>
  );
}

function BillsScreen() {
  return (
    <div>
      <ScreenTitle title="Invoices and payments" note="See what is due and what you have paid." />
      <div className="rounded-2xl bg-gradient-to-br from-brand-900 to-brand-800 p-3.5 text-white">
        <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-sun-500">Open balance</p>
        <div className="mt-2 flex items-end justify-between">
          <div>
            <p className="text-[9px] text-white/50">Deposit on your installation</p>
            <span className="mt-1 block h-2 w-24 rounded-full bg-white/20" />
          </div>
          <span className="rounded-full bg-sun-500 px-2.5 py-1 text-[9px] font-bold text-brand-950">Pay now</span>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        {[
          { label: "Site inspection", state: "Paid" },
          { label: "Equipment deposit", state: "Due" },
          { label: "Balance on handover", state: "Later" },
        ].map((row) => (
          <div key={row.label} className="flex items-center justify-between rounded-xl border border-line bg-white px-3 py-2.5">
            <span className="text-[11px] font-semibold text-ink">{row.label}</span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider",
                row.state === "Paid" && "bg-brand-50 text-brand-700",
                row.state === "Due" && "bg-sun-500/15 text-sun-700",
                row.state === "Later" && "bg-line/50 text-muted",
              )}
            >
              {row.state}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-center text-[9px] text-muted">Every payment is saved in your history.</p>
    </div>
  );
}

function RecordsScreen() {
  const rows = [
    { name: "Inverter", icon: "kW" },
    { name: "Battery", icon: "kWh" },
    { name: "Solar panels", icon: "W" },
  ];
  return (
    <div>
      <ScreenTitle title="Your system" note="After handover, your equipment stays on file." />
      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row.name} className="flex items-center gap-3 rounded-xl border border-line bg-white p-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-[9px] font-extrabold text-brand-700">
              {row.icon}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold text-ink">{row.name}</p>
              <span className="mt-1 block h-1.5 w-20 rounded-full bg-line" />
            </div>
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-brand-700">On file</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-sun-500/25 bg-sun-500/[0.08] p-3">
        <BatteryCharging className="mt-0.5 h-4 w-4 shrink-0 text-sun-700" />
        <p className="text-[10px] leading-4 text-ink/70">
          Warranty cover follows the maker's terms. Check it any time.
        </p>
      </div>
    </div>
  );
}

function SupportScreen() {
  return (
    <div>
      <ScreenTitle title="Support and service" note="Tell us the problem. Follow it until it is solved." />
      <div className="rounded-2xl border border-line bg-white p-3.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-bold text-ink">
            <LifeBuoy className="h-3.5 w-3.5 text-brand-600" /> Support ticket
          </span>
          <span className="rounded-full bg-sun-500/15 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-sun-700">Open</span>
        </div>
        <p className="mt-2 text-[10px] leading-4 text-muted">Inverter beeps at night. My lights still work.</p>
        <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-900 text-[8px] font-bold text-sun-400">D</span>
          <span className="text-[10px] text-muted">Our team is checking it.</span>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <Wrench className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold text-ink">Book maintenance</p>
          <p className="mt-0.5 text-[9px] text-muted">Pick a day that works for you.</p>
        </div>
        <ArrowRight className="h-3.5 w-3.5 text-muted" />
      </div>
    </div>
  );
}

function UpdatesScreen() {
  const notices = [
    { title: "Your quote is ready", time: "Now" },
    { title: "Installation booked", time: "Yesterday" },
    { title: "Payment received", time: "2 days ago" },
    { title: "Handover checklist added", time: "Last week" },
  ];
  return (
    <div>
      <ScreenTitle title="Updates" note="A message comes when something changes." />
      <div className="space-y-2">
        {notices.map((notice, index) => (
          <div
            key={notice.title}
            className={cn(
              "flex items-start gap-2.5 rounded-xl border p-3",
              index === 0 ? "border-sun-500/30 bg-white shadow-soft" : "border-line bg-white/70",
            )}
          >
            <span className={cn("mt-1 h-1.5 w-1.5 shrink-0 rounded-full", index === 0 ? "bg-sun-500" : "bg-line")} />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-ink">{notice.title}</p>
              <p className="mt-0.5 text-[9px] text-muted">{notice.time}</p>
            </div>
            <Bell className={cn("h-3 w-3 shrink-0", index === 0 ? "text-sun-600" : "text-muted/50")} />
          </div>
        ))}
      </div>
      <p className="mt-3 rounded-xl bg-brand-900/[0.04] px-3 py-2 text-center text-[9px] leading-4 text-muted">
        Turn on notifications and get updates on your phone.
      </p>
    </div>
  );
}
