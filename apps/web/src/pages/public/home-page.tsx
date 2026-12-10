import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  BatteryCharging,
  CheckCircle2,
  ChevronRight,
  CircuitBoard,
  Gauge,
  MapPin,
  MessageCircle,
  Quote,
  ShieldCheck,
  Sparkles,
  Sun,
  Wrench,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion } from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/states";
import { AnimatedWords, Counter, Marquee, Reveal, SectionHeading, Stagger, StaggerItem } from "@/components/motion/reveal";
import { CtaBand } from "@/components/site/page-hero";
import { CalculatorMiniCta } from "@/features/calculator/solar-calculator";
import { apiGet } from "@/lib/api";
import { COVERAGE, FAQS, PROCESS, SOLUTIONS, whatsappLink } from "@/lib/content";
import { cn } from "@/lib/utils";

interface PublicProject {
  id: string;
  title: string;
  capacityKw: number | null;
  completedAt: string | null;
  city: string | null;
  propertyType: string | null;
  image: string | null;
  summary: string | null;
}

interface PublicReview {
  id: string;
  name: string;
  rating: number;
  title: string;
  content: string;
  project: { title: string } | null;
}

const heroWords = ["Light", "wey", "no", "go"];

const stats = [
  { value: 4.5, suffix: "h", label: "Peak-sun hours", note: "Lagos design assumption" },
  { value: 90, suffix: "%", label: "Usable battery", note: "Lithium depth of discharge" },
  { value: 92, suffix: "%", label: "Inverter efficiency", note: "Applied to your load" },
  { value: 97, suffix: "%", label: "Wiring efficiency", note: "Cable and conversion loss" },
];

const reasons = [
  {
    icon: Gauge,
    title: "We measure before we sell",
    text: "Load first, equipment second. We check what must run at the same time before we talk brand or price.",
  },
  {
    icon: ShieldCheck,
    title: "Safety no be add-on",
    text: "Earthing, isolation, surge protection, cable size and ventilation sit inside the design, not behind extra fees.",
  },
  {
    icon: MessageCircle,
    title: "One clear line",
    text: "Your enquiry, quote, payment and support history stay together in your portal. No lost WhatsApp threads.",
  },
  {
    icon: BatteryCharging,
    title: "Built for Naija",
    text: "Unstable grid, generator input and hot afternoons shape the equipment and settings we recommend.",
  },
];

const tickerItems = ["Hybrid inverters", "Lithium storage", "Solar arrays", "Surge protection", "Neat wiring", "Maintenance", "Warranty records"];

export function HomePage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const imageY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : 70]);

  const projects = useQuery({
    queryKey: ["public-projects", "featured"],
    queryFn: () => apiGet<PublicProject[]>("/public/projects?limit=3"),
  });
  const reviews = useQuery({
    queryKey: ["public-reviews"],
    queryFn: () => apiGet<PublicReview[]>("/public/reviews"),
  });

  return (
    <>
      {/* ── Hero ───────────────────────────────────────────── */}
      <section ref={heroRef} className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 mesh-warm" />
        <div className="pointer-events-none absolute inset-0 dot-grid opacity-30" />
        <div className="pointer-events-none absolute -left-24 top-20 h-80 w-80 animate-blob rounded-full bg-sun-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-10 top-40 h-96 w-96 animate-blob rounded-full bg-brand-500/15 blur-3xl [animation-delay:-7s]" />

        <div className="page-shell relative grid items-center gap-14 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:py-20">
          <div className="relative z-10 max-w-2xl">
            <motion.div
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-brand-500/20 bg-white/80 px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-800 shadow-soft backdrop-blur"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sun-500 opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-500" />
              </span>
              Lagos solar, done properly
              <Sparkles className="h-3 w-3 text-sun-500" />
            </motion.div>

            <h1 className="display-xl text-balance">
              {heroWords.map((word, index) => (
                <motion.span
                  key={word}
                  className="mr-[0.18em] inline-block"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 40, rotate: 3 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{ duration: 0.8, delay: 0.05 + index * 0.07, ease: [0.22, 1, 0.36, 1] }}
                >
                  {word}
                </motion.span>
              ))}
              <motion.span
                className="gradient-text-warm inline-block"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 40, rotate: 3 }}
                animate={{ opacity: 1, y: 0, rotate: 0 }}
                transition={{ duration: 0.8, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                off.
              </motion.span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.55 }}
              className="mt-7 max-w-xl text-[15px] leading-7 text-muted sm:text-base sm:leading-8"
            >
              NEPA dey take light anyhow? We size your inverter, battery and panels from the load you really use — so your home or shop stays bright, cool and open.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.66 }}
              className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <Link to="/calculator">
                <Button variant="sun" size="lg" className="group w-full sm:w-auto">
                  Check my load — free
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Button>
              </Link>
              <a href={whatsappLink()} target="_blank" rel="noreferrer">
                <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                  <MessageCircle className="h-4 w-4 text-brand-500" />
                  Talk to us
                </Button>
              </a>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.85 }}
              className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-semibold text-muted"
            >
              {["No sign-up to calculate", "Surge-aware sizing", "Real warranty records"].map((item) => (
                <span key={item} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-brand-500" /> {item}
                </span>
              ))}
            </motion.div>
          </div>

          {/* Hero visual */}
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto w-full max-w-[560px]"
          >
            <div className="pointer-events-none absolute -inset-6 rounded-[3rem] bg-gradient-to-br from-sun-500/15 via-transparent to-brand-500/20 blur-2xl" />
            <div className="relative overflow-hidden rounded-[2.2rem] border border-white/40 bg-brand-950 shadow-lift">
              <motion.img
                src="/images/hero-solar-home.jpg"
                alt="Solar panels on a modern Lagos home"
                className="h-[420px] w-full object-cover sm:h-[520px]"
                style={{ y: imageY }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-950 via-brand-950/20 to-transparent" />

              <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/20 bg-brand-950/50 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-white/85 backdrop-blur-md">
                <Sun className="h-3 w-3 text-sun-400" /> Residential install
              </div>

              <div className="absolute right-4 top-4 flex flex-col items-center rounded-2xl border border-white/20 bg-white/10 px-3 py-2 text-center text-white backdrop-blur-md">
                <span className="font-display text-lg font-semibold leading-none tabular">4.5h</span>
                <span className="mt-1 text-[8px] font-bold uppercase tracking-wider text-white/60">Peak sun</span>
              </div>

              <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/15 bg-brand-950/70 p-4 text-white backdrop-blur-xl sm:bottom-5 sm:left-5 sm:right-5 sm:p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-sun-400">Example system</p>
                    <p className="mt-1.5 font-display text-xl font-semibold tracking-tight">8 kW hybrid · 10 kWh · 4.4 kWp</p>
                    <p className="mt-1 text-[10px] text-white/45">Illustration only, not a live customer system.</p>
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sun-rise text-brand-950">
                    <Zap className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    ["Backup", "8 hours"],
                    ["Surge", "6.8 kW"],
                    ["Panels", "8 × 550W"],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg bg-white/[0.07] px-2.5 py-2">
                      <p className="text-[8px] font-bold uppercase tracking-wider text-white/40">{label}</p>
                      <p className="mt-0.5 text-[11px] font-semibold tabular">{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, x: -18, rotate: -5 }}
              animate={{ opacity: 1, x: 0, rotate: -4 }}
              transition={{ delay: 0.85, duration: 0.6 }}
              className="absolute -left-3 top-[34%] hidden items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-lift sm:flex"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-wider text-muted">Design rule</p>
                <p className="mt-0.5 text-xs font-bold">Start from the load.</p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.05, duration: 0.6 }}
              className="absolute -right-6 top-[58%] hidden w-28 -rotate-3 overflow-hidden rounded-2xl border border-white/25 bg-brand-950/80 shadow-lift backdrop-blur sm:block"
            >
              <img src="/images/solar-inverter-home.jpg" alt="Inverter installed in a modern home" className="h-20 w-full object-cover" loading="lazy" />
              <div className="px-3 py-2 text-white">
                <p className="text-[8px] font-extrabold uppercase tracking-[0.14em] text-sun-400">The system</p>
                <p className="mt-0.5 text-[10px] font-semibold leading-tight">Inverter + battery</p>
              </div>
            </motion.div>

            <div className="absolute -bottom-5 right-6 hidden h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-sun-500/50 text-sun-600 sm:flex">
              <Sun className="h-5 w-5 animate-spin-slow" />
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Ticker strip ───────────────────────────────────── */}
      <div className="border-b border-line bg-white py-4">
        <Marquee>
          {tickerItems.map((item, index) => (
            <span key={`${item}-${index}`} className="flex items-center gap-10 whitespace-nowrap text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-900/70">
              {item}
              <span className="h-1.5 w-1.5 rounded-full bg-sun-500" />
            </span>
          ))}
        </Marquee>
      </div>

      {/* ── Stats band ─────────────────────────────────────── */}
      <section className="page-shell py-12 sm:py-14">
        <Stagger className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
          {stats.map((item) => (
            <StaggerItem key={item.label}>
              <div className="border-l-2 border-sun-500/70 pl-4">
                <p className="font-display text-3xl font-semibold tracking-tight tabular sm:text-4xl">
                  <Counter value={item.value} suffix={item.suffix} />
                </p>
                <p className="mt-2 text-[12px] font-bold text-ink">{item.label}</p>
                <p className="mt-0.5 text-[10px] leading-4 text-muted">{item.note}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* ── Solutions ──────────────────────────────────────── */}
      <section className="border-y border-line bg-gradient-to-b from-white via-brand-50/50 to-sun-100/40">
        <div className="page-shell section-pad">
          <Reveal>
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <SectionHeading
                eyebrow="Wetin we dey do"
                title={<>Power for the way you live.</>}
                description="From one inverter for a flat to a full hybrid setup for a shop, school or clinic. Every design starts with one question: what must stay on?"
              />
              <Link to="/solutions" className="shrink-0">
                <Button variant="secondary" size="sm">See all solutions <ArrowRight className="h-3.5 w-3.5" /></Button>
              </Link>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SOLUTIONS.slice(0, 5).map((solution, index) => {
              const icons = [Sun, CircuitBoard, Zap, BatteryCharging, Wrench];
              const Icon = icons[index] ?? Sun;
              const featured = index === 0;
              if (featured) {
                return (
                  <Reveal key={solution.slug} className="sm:col-span-2">
                    <Link
                      to={`/solutions/${solution.slug}`}
                      className="group relative flex h-full min-h-[300px] flex-col justify-between overflow-hidden rounded-[1.75rem] bg-brand-950 p-7 text-white sm:p-9"
                    >
                      {solution.image ? (
                        <>
                          <img src={solution.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40 transition duration-700 group-hover:scale-105" loading="lazy" />
                          <div className="absolute inset-0 bg-gradient-to-tr from-brand-950 via-brand-950/70 to-transparent" />
                        </>
                      ) : null}
                      <div className="relative flex items-start justify-between">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sun-rise text-brand-950">
                          <Icon className="h-5 w-5" />
                        </span>
                        <ArrowUpRight className="h-5 w-5 text-white/50 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
                      </div>
                      <div className="relative mt-16">
                        <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-sun-400">Most requested</p>
                        <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">{solution.title}</h3>
                        <p className="mt-3 max-w-md text-sm leading-6 text-white/60">{solution.short}</p>
                        <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-[11px] font-bold backdrop-blur transition group-hover:bg-sun-rise group-hover:text-brand-950">
                          Explore <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                );
              }
              return (
                <Reveal key={solution.slug} delay={index * 0.05}>
                  <Link
                    to={`/solutions/${solution.slug}`}
                    className="card-lift group relative flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-line bg-gradient-to-br from-brand-50 via-white to-sun-100 p-6 hover:border-brand-500/25"
                  >
                    <div className="pointer-events-none absolute -right-10 -top-12 h-28 w-28 rounded-full bg-gradient-to-br from-sun-300/30 to-flare-500/10 blur-2xl transition group-hover:opacity-80" />
                    <div className="flex items-start justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-500 group-hover:text-white">
                        <Icon className="h-5 w-5" />
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-muted/50 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-brand-700" />
                    </div>
                    <h3 className="mt-6 font-display text-lg font-semibold tracking-tight">{solution.title}</h3>
                    <p className="mt-2 flex-1 text-[12px] leading-6 text-muted">{solution.short}</p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-brand-700">
                      Learn more <ChevronRight className="h-3 w-3" />
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Calculator ─────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-brand-950">
        <div className="pointer-events-none absolute inset-0 mesh-warm opacity-30" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 animate-blob rounded-full bg-sun-500/20 blur-3xl" />
        <div className="pointer-events-none absolute right-0 top-0 h-72 w-72 animate-blob rounded-full bg-flare-500/20 blur-3xl [animation-delay:-8s]" />

        <div className="page-shell relative grid items-center gap-12 py-16 lg:grid-cols-[1fr_0.9fr] lg:py-24">
          <div className="max-w-xl text-white">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-sun-500/30 bg-sun-500/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-sun-400">
              <Zap className="h-3 w-3" /> Interactive calculator
            </div>
            <h2 className="display-md text-balance">
              <AnimatedWords text="Know your load in 60 seconds." highlight={["60", "seconds."]} />
            </h2>
            <p className="mt-5 text-sm leading-7 text-white/55">
              Add your appliances, set the hours, choose how many hours of backup you want. The calculator handles start-up surge, usable battery, inverter losses and Lagos sun.
            </p>
            <ul className="mt-7 grid gap-3 sm:grid-cols-2">
              {[
                "Edit any appliance wattage",
                "Surge and backup load separated",
                "Equipment band, not a fake price",
                "Send the result to WhatsApp",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-xs text-white/65">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sun-400" /> {item}
                </li>
              ))}
            </ul>
            <Link to="/calculator" className="mt-8 inline-flex">
              <Button variant="sun" size="lg">
                Open the calculator <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
          <Reveal delay={0.1} className="mx-auto w-full max-w-md">
            <CalculatorMiniCta />
          </Reveal>
        </div>
      </section>

      {/* ── Process ────────────────────────────────────────── */}
      <section className="page-shell section-pad relative isolate">
        <div className="pointer-events-none absolute inset-0 -z-10 hidden bg-[radial-gradient(circle_at_18%_12%,rgba(10,124,110,0.10),transparent_45%),radial-gradient(circle_at_78%_30%,rgba(245,158,11,0.12),transparent_50%)] lg:block" />
        <Reveal>
          <SectionHeading
            eyebrow="How e dey work"
            title={<>Four steps. No confusion.</>}
            description="You will know what is happening, what it costs and what comes next. Every stage is recorded against your project."
          />
        </Reveal>
        <div className="relative mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="pointer-events-none absolute left-0 right-0 top-[38px] hidden h-px bg-gradient-to-r from-brand-500/40 via-sun-500/40 to-transparent lg:block" />
          {PROCESS.map((step, index) => (
            <Reveal key={step.number} delay={index * 0.08}>
              <div className="group relative h-full overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-brand-100 via-white to-sun-200 p-6 transition hover:border-brand-500/30 hover:shadow-soft">
                <div className="pointer-events-none absolute -right-10 -top-12 h-28 w-28 rounded-full bg-gradient-to-br from-sun-300/30 to-flare-500/10 blur-2xl transition group-hover:opacity-80" />
                <div className="flex items-center justify-between">
                  <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper font-display text-sm font-bold tabular text-brand-700 transition group-hover:border-sun-500 group-hover:bg-sun-rise group-hover:text-brand-950">
                    {step.number}
                  </span>
                  {index < PROCESS.length - 1 ? <ArrowRight className="h-4 w-4 text-muted/30" /> : <CheckCircle2 className="h-4 w-4 text-brand-500" />}
                </div>
                <h3 className="mt-5 font-display text-base font-semibold tracking-tight">{step.title}</h3>
                <p className="mt-2 text-[12px] leading-6 text-muted">{step.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── Why us ─────────────────────────────────────────── */}
      <section className="border-y border-line bg-white">
        <div className="page-shell section-pad">
          <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <div>
              <Reveal>
                <SectionHeading
                  eyebrow="Why people choose us"
                  title={<>We no dey guess. We dey measure.</>}
                  description="Anybody can quote a number. We look at your load, your roof and your routine, then design for the hot afternoon when everything starts at once."
                />
              </Reveal>
              <Reveal delay={0.1}>
                <div className="relative mt-8 overflow-hidden rounded-3xl">
                  <img src="/images/solar-inverter-room.jpg" alt="Inverter and control equipment in an installation room" className="h-[240px] w-full object-cover" loading="lazy" />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-950/85 via-brand-950/10 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-sun-400">Our position</p>
                    <p className="mt-1.5 font-display text-lg font-semibold leading-6">A solar system is an electrical installation first.</p>
                  </div>
                </div>
              </Reveal>
              <Reveal delay={0.15}>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link to="/about"><Button variant="secondary" size="sm">How we work <ArrowRight className="h-3.5 w-3.5" /></Button></Link>
                  <a href={whatsappLink()} target="_blank" rel="noreferrer"><Button variant="ghost" size="sm">Speak with us <ArrowUpRight className="h-3.5 w-3.5" /></Button></a>
                </div>
              </Reveal>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {reasons.map((reason, index) => (
                <Reveal key={reason.title} delay={index * 0.06}>
                  <div className="group h-full rounded-2xl border border-line bg-paper p-6 transition hover:-translate-y-1 hover:border-brand-500/25 hover:bg-white hover:shadow-soft">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-sun-rise group-hover:text-brand-950">
                      <reason.icon className="h-4 w-4" />
                    </span>
                    <h3 className="mt-5 font-display text-base font-semibold tracking-tight">{reason.title}</h3>
                    <p className="mt-2 text-[12px] leading-6 text-muted">{reason.text}</p>
                  </div>
                </Reveal>
              ))}
              <Reveal delay={0.25} className="sm:col-span-2">
                <div className="flex flex-col gap-4 rounded-2xl bg-brand-950 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-sun-400">Our promise</p>
                    <p className="mt-1.5 text-sm font-semibold">No invented reviews. No fake certifications. No hidden charges.</p>
                  </div>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sun-rise text-brand-950">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ── Projects ───────────────────────────────────────── */}
      <section className="page-shell section-pad">
        <Reveal>
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="Work wey we stand behind"
              title={<>Real installations only.</>}
              description="We publish a project after handover, with customer permission. Capacity, location and equipment shown — no stock photo pretending to be our work."
            />
            <Link to="/projects" className="shrink-0">
              <Button variant="secondary" size="sm">View gallery <ArrowRight className="h-3.5 w-3.5" /></Button>
            </Link>
          </div>
        </Reveal>

        {projects.isLoading ? (
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((item) => <Skeleton key={item} className="h-72" />)}
          </div>
        ) : projects.data?.length ? (
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.data.map((project) => (
              <Link key={project.id} to={`/projects/${project.id}`} className="card-lift group overflow-hidden rounded-2xl border border-line bg-white">
                <div className="overflow-hidden">
                  {project.image ? (
                    <img src={project.image} alt={project.title} className="h-56 w-full object-cover transition duration-700 group-hover:scale-105" loading="lazy" />
                  ) : (
                    <div className="flex h-56 items-center justify-center bg-brand-50 text-brand-500"><Sun className="h-8 w-8" /></div>
                  )}
                </div>
                <div className="p-5">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-brand-600">{project.propertyType ?? "Installation"}</p>
                  <h3 className="mt-2 font-display text-lg font-semibold tracking-tight">{project.title}</h3>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                    <MapPin className="h-3 w-3" />
                    {project.capacityKw ? `${project.capacityKw} kW` : "Capacity on file"} · {project.city ?? "Lagos"}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <Reveal className="mt-10">
            <div className="grid overflow-hidden rounded-[1.75rem] border border-line bg-white lg:grid-cols-[1.1fr_0.9fr]">
              <div className="relative min-h-[280px] overflow-hidden">
                <img src="/images/solar-inverter-outdoor.jpg" alt="Solar inverter units beside a solar array" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-950/80 to-transparent" />
                <span className="absolute left-5 top-5 rounded-full border border-white/20 bg-brand-950/50 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-white/85 backdrop-blur">Gallery opening soon</span>
              </div>
              <div className="flex flex-col justify-center p-7 sm:p-10">
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-sun-500/15 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-sun-700">
                  <Sun className="h-3 w-3" /> No published project yet
                </span>
                <h3 className="mt-4 font-display text-2xl font-semibold tracking-tight">We no dey fake am.</h3>
                <p className="mt-3 text-sm leading-7 text-muted">
                  We would rather show nothing than invent a project. As installations finish and customers approve, real stories with capacity and equipment will land here.
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {["Residential", "Commercial", "Office", "Off-grid"].map((tag) => (
                    <span key={tag} className="rounded-full border border-line bg-paper px-3 py-1.5 text-[10px] font-bold text-muted">{tag}</span>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        )}
      </section>

      {/* ── Reviews ────────────────────────────────────────── */}
      <section className="border-y border-line bg-white">
        <div className="page-shell section-pad">
          <Reveal>
            <SectionHeading
              eyebrow="Customer talk"
              title={<>Real words, when we get them.</>}
              description="Only reviews from customers with a project on record — and only after moderation. No invented five stars."
              align="center"
            />
          </Reveal>
          {reviews.isLoading ? (
            <div className="mx-auto mt-10 max-w-2xl"><Skeleton className="h-48" /></div>
          ) : reviews.data?.length ? (
            <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {reviews.data.slice(0, 3).map((review) => (
                <Reveal key={review.id}>
                  <figure className="flex h-full flex-col rounded-2xl border border-line bg-paper p-6 transition hover:-translate-y-1 hover:shadow-soft">
                    <Quote className="h-5 w-5 text-sun-500" />
                    <blockquote className="mt-4 flex-1 text-sm leading-7 text-ink/80">“{review.content}”</blockquote>
                    <figcaption className="mt-5 border-t border-line pt-4 text-xs">
                      <span className="font-bold">{review.name}</span>
                      <span className="ml-2 text-muted">{review.project?.title}</span>
                      <div className="mt-1 text-sun-500" aria-label={`${review.rating} out of 5`}>{"★".repeat(review.rating)}</div>
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          ) : (
            <Reveal className="mx-auto mt-10 max-w-3xl">
              <div className="rounded-[1.75rem] border border-dashed border-brand-500/25 bg-paper px-6 py-10 text-center sm:px-12">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sun-500/15 text-sun-600"><Quote className="h-5 w-5" /></div>
                <h3 className="mt-5 font-display text-xl font-semibold tracking-tight">No verified review yet.</h3>
                <p className="mx-auto mt-2 max-w-lg text-sm leading-7 text-muted">
                  When customers finish a project and approve publication, their words will show here. If we have worked with you, we welcome your feedback.
                </p>
                <a href={whatsappLink("Hello Drizz Solar, I would like to share feedback about my installation.")} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-brand-700 link-underline">
                  Share feedback <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {/* ── Coverage + FAQ ─────────────────────────────────── */}
      <section className="page-shell section-pad">
        <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <Reveal>
              <SectionHeading
                eyebrow="Where we dey work"
                title={<>Lagos is home. Anywhere else, we check first.</>}
                description="We confirm travel, logistics and support before accepting work outside Lagos. No vague nationwide promise."
              />
            </Reveal>
            <Reveal delay={0.1}>
              <div className="mt-8 flex items-center gap-3 rounded-2xl border border-line bg-white p-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sun-rise text-brand-950"><MapPin className="h-4 w-4" /></span>
                <div>
                  <p className="text-xs font-bold">Based in Lagos, Nigeria</p>
                  <p className="mt-0.5 text-[11px] text-muted">Site checks and installations by confirmed appointment.</p>
                </div>
              </div>
            </Reveal>
            <div className="mt-6 grid grid-cols-2 gap-x-6">
              {COVERAGE.map((area, index) => (
                <Reveal key={area} delay={index * 0.03}>
                  <div className="flex items-center justify-between gap-3 border-b border-line py-4 text-xs">
                    <span className="font-semibold">{area}</span>
                    <span className="text-[9px] tabular text-muted">{String(index + 1).padStart(2, "0")}</span>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          <div>
            <Reveal>
              <SectionHeading eyebrow="Questions wey people ask" title={<>Straight answers.</>} description="Sizing, battery, cost and installation. If we cannot answer today, we say so." />
            </Reveal>
            <Reveal delay={0.08} className="mt-8">
              <Accordion items={FAQS.slice(0, 5).map(({ question, answer }) => ({ question, answer }))} />
            </Reveal>
            <Link to="/faq" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-brand-700 link-underline">
              Read all FAQs <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
