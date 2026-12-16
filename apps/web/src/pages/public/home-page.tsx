import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  BatteryCharging,
  CheckCircle2,
  Home,
  MapPin,
  MessageCircle,
  PhoneCall,
  Quote,
  ShieldCheck,
  Store,
  Sun,
  Wrench,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion } from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/states";
import { Reveal, SectionHeading } from "@/components/motion/reveal";
import { CtaBand } from "@/components/site/page-hero";
import { HangingBulb } from "@/components/site/hanging-bulb";
import { ServicesCarousel, type ServiceItem } from "@/components/site/services-carousel";
import { CalculatorMiniCta } from "@/features/calculator/solar-calculator";
import { EstimateCta, SolarViewToggle } from "@/components/threeui/solar-kit";
import { SolarLineFlow } from "@/components/threeui/line-illustration";
import { apiGet } from "@/lib/api";
import { COVERAGE, HOME_FAQS, PROCESS, whatsappLink } from "@/lib/content";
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

const trustPoints = ["Free estimate", "Clear quote before work", "Support after installation"];

const services: ServiceItem[] = [
  {
    slug: "residential-solar",
    icon: Home,
    title: "Solar for your home",
    text: "Lights, fan, TV, fridge and AC stay on when NEPA goes.",
    image: "/images/hero-solar-home.jpg",
    featured: true,
  },
  {
    slug: "commercial-solar",
    icon: Store,
    title: "Solar for your shop or office",
    text: "Keep your fridge, computers, POS and cold room running.",
    image: "/images/solar-inverter-outdoor.jpg",
  },
  {
    slug: "battery-upgrades",
    icon: BatteryCharging,
    title: "New battery or inverter",
    text: "Backup time short? We check and fix the power.",
    image: "/images/inverter-system.jpg",
  },
  {
    slug: "solar-panel-installation",
    icon: Sun,
    title: "Solar panels",
    text: "Panels that charge your battery and cut your light bill.",
    image: "/images/solar-inverter-renewables.jpg",
  },
  {
    slug: "repairs-maintenance",
    icon: Wrench,
    title: "Repair and service",
    text: "System not lasting? We find the fault and tell you the truth.",
    image: "/images/engineer-solar.jpg",
  },
];

const reasons = [
  {
    icon: PhoneCall,
    title: "We check before we quote",
    text: "We look at your appliances, your space and your wiring. Then we tell you what you need.",
  },
  {
    icon: ShieldCheck,
    title: "Safe and neat work",
    text: "Correct wiring and protection. We no dey do quick work.",
  },
  {
    icon: MessageCircle,
    title: "The price is clear",
    text: "Your quote shows the equipment, the work and the payment stages. No hidden charge.",
  },
  {
    icon: BatteryCharging,
    title: "We stay after installation",
    text: "If something is not working, you can reach us. Your records stay in your portal.",
  },
];

const generatorPoints = [
  "You buy fuel to keep it running.",
  "You hear the noise all day.",
  "Fumes stay around your home.",
  "Service and engine oil add work.",
  "Light stops when the fuel runs out.",
];

const solarPoints = [
  "The sun charges your battery in the day.",
  "Lights, fans, fridge and TV stay on when NEPA goes.",
  "Quiet. No fuel to buy for stored power.",
  "You can follow your system in your portal.",
  "Grid or generator can still charge it when needed.",
];

const propertyLabel = (value: string | null) => {
  if (value === "RESIDENTIAL") return "Home";
  if (value === "OFFICE") return "Office";
  if (value === "COMMERCIAL") return "Shop / commercial";
  return "Installation";
};

export function HomePage() {
  const reduced = useReducedMotion();
  const [solarView, setSolarView] = useState(false);

  const projects = useQuery({
    queryKey: ["public-projects", "featured"],
    queryFn: () => apiGet<PublicProject[]>("/public/projects?limit=3"),
  });
  const reviews = useQuery({
    queryKey: ["public-reviews"],
    queryFn: () => apiGet<PublicReview[]>("/public/reviews"),
  });

  const comparePoints = solarView ? solarPoints : generatorPoints;

  return (
    <>
      {/* ── Hero: plain words, real photo ─────────────────── */}
      <section className="relative overflow-hidden border-b border-line bg-gradient-to-b from-sun-100/60 via-paper to-paper">
        <HangingBulb className="absolute right-5 top-0 z-20 w-[52px] sm:right-8 sm:w-[64px] lg:left-[4%] lg:right-auto" />
        <div className="page-shell grid items-center gap-10 pb-12 pt-24 sm:pt-28 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:pb-20 lg:pt-32">
          <div className="max-w-2xl">
            <h1 className="font-display text-[clamp(2.4rem,6vw,4.3rem)] font-semibold leading-[1.02] tracking-display text-ink text-balance">
              Light wey no go off.{" "}
              <span className="text-brand-600">Even when NEPA goes.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-ink/70 sm:text-lg">
              We sell, install and repair solar, inverter and battery systems for homes, shops and offices.
              Your lights, fridge, TV and AC stay on.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="/calculator">
                <Button variant="sun" size="lg" className="w-full sm:w-auto">
                  Get a free price <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href={whatsappLink()} target="_blank" rel="noreferrer">
                <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                  <MessageCircle className="h-4 w-4 text-brand-600" /> Chat on WhatsApp
                </Button>
              </a>
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-ink/70">
              {trustPoints.map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-brand-600" /> {item}
                </li>
              ))}
            </ul>
          </div>

          <Reveal delay={0.08}>
            <div className="relative overflow-hidden rounded-[2rem] border border-line bg-white p-2 shadow-lift">
              <img
                src="/images/hero-solar-home.jpg"
                alt="A home with solar panels on the roof and power in the house"
                className="h-[280px] w-full rounded-[1.6rem] object-cover sm:h-[380px] lg:h-[440px]"
              />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-white/95 p-3 shadow-soft backdrop-blur sm:right-auto">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  <Sun className="h-4 w-4" />
                </span>
                <div className="pr-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted">How it works</p>
                  <p className="text-sm font-bold text-ink">Sun → Panels → Battery → Your home</p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── What we do ─────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-line bg-white">
        <div className="page-shell section-pad">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <Reveal className="flex-1">
              <SectionHeading
                eyebrow="What we do"
                title={<>Pick what you need.</>}
                description="We cover homes, shops and offices. Pick a card to see more."
              />
            </Reveal>
            <Reveal delay={0.05} className="shrink-0">
              <Link to="/solutions">
                <Button variant="secondary" size="sm">See all services <ArrowRight className="h-3.5 w-3.5" /></Button>
              </Link>
            </Reveal>
          </div>

          <ServicesCarousel services={services} />
        </div>
      </section>

      {/* ── How solar works: simple picture + 4 steps ──────── */}
      <section className="relative overflow-hidden border-b border-line bg-paper">
        <div className="page-shell section-pad">
          <Reveal>
            <SectionHeading
              eyebrow="How it works"
              title={<>Sun enters. Battery stores. Your house glows.</>}
              description="This is all a solar system does. We choose the size that fits your home or shop."
            />
          </Reveal>

          <Reveal delay={0.05} className="mt-10">
            <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-brand-950 shadow-lift">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-4 text-xs font-extrabold uppercase tracking-[0.14em] text-white/60 sm:px-7">
                <span className="flex items-center gap-2"><Sun className="h-4 w-4 text-sun-400" /> 1. Sun</span>
                <span>2. Panels</span>
                <span>3. Inverter and battery</span>
                <span className="flex items-center gap-2"><Home className="h-4 w-4 text-brand-300" /> 4. Your place</span>
              </div>
              <SolarLineFlow className="h-[190px] w-full sm:h-[250px]" />
              <p className="sr-only">
                Line illustration: energy moves from the sun to solar panels, then to the inverter and battery,
                then to your home.
              </p>
            </div>
          </Reveal>

          <div className="relative mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS.map((step, index) => (
              <Reveal key={step.number} delay={index * 0.08}>
                <div className="h-full rounded-2xl border border-line bg-white p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 font-display text-sm font-bold tabular text-brand-700">
                      {step.number}
                    </span>
                    {index < PROCESS.length - 1 ? (
                      <ArrowRight className="h-4 w-4 text-muted/40" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 text-brand-500" />
                    )}
                  </div>
                  <h3 className="mt-5 font-display text-base font-semibold tracking-tight">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{step.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Free estimate ──────────────────────────────────── */}
      <section className="relative isolate overflow-hidden border-b border-line bg-white">
        <div className="page-shell grid items-center gap-12 py-16 lg:grid-cols-[1fr_0.9fr] lg:py-24">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-sun-500/15 px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-sun-700">
              <Zap className="h-3.5 w-3.5" /> Free estimate
            </span>
            <h2 className="mt-5 display-md text-balance">
              Know the price before you pay.
            </h2>
            <p className="mt-5 text-base leading-7 text-ink/70">
              Tell us the things you want to power. We will show you the inverter, battery and panels that fit,
              plus a price range. It takes about two minutes.
            </p>
            <ul className="mt-7 grid gap-3 sm:grid-cols-2">
              {[
                "No sign-up",
                "Works on your phone",
                "See a price range before you call",
                "Send the result to WhatsApp",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-ink/75">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> {item}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <EstimateCta label="Open the calculator" />
            </div>
          </div>
          <Reveal delay={0.1} className="mx-auto w-full max-w-md">
            <CalculatorMiniCta />
          </Reveal>
        </div>
      </section>

      {/* ── Compare: generator or solar ────────────────────── */}
      <section className="relative overflow-hidden border-b border-line bg-paper">
        <div className="page-shell py-10 sm:py-12 lg:py-14">
          <Reveal className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-500/15 bg-brand-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">
              <span className="h-1.5 w-1.5 rounded-full bg-sun-500" /> Generator or solar?
            </span>
            <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Tap the switch. See the difference.
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              The generator is on the left. The inverter with battery is on the right. Tap the switch, or tap a picture, to see each side.
            </p>
          </Reveal>

          <div className="mt-6 grid items-center gap-5 md:grid-cols-2 lg:gap-8">
          <Reveal delay={0.06}>
            <SolarViewToggle checked={solarView} onChange={setSolarView} />
          </Reveal>

          <Reveal delay={0.08} className="h-full">
            <div
              className={cn(
                "relative isolate h-full min-h-[200px] overflow-hidden rounded-3xl border shadow-soft",
                solarView ? "border-brand-500/25" : "border-flare-500/25",
              )}
              aria-live="polite"
            >
              {/* Colour background: warm orange for generator, fresh teal for solar */}
              <div
                aria-hidden
                className={cn(
                  "absolute inset-0 bg-gradient-to-br from-[#FFF4EB] via-[#FFE2CE] to-[#FFC59E] transition-opacity duration-700",
                  solarView ? "opacity-0" : "opacity-100",
                )}
              />
              <div
                aria-hidden
                className={cn(
                  "absolute inset-0 bg-gradient-to-br from-[#ECFAF6] via-[#CFF2EA] to-[#9FE3D3] transition-opacity duration-700",
                  solarView ? "opacity-100" : "opacity-0",
                )}
              />

              {/* Soft rings on the colour side */}
              <div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute -left-14 -top-16 h-52 w-52 rounded-full border transition-colors duration-700",
                  solarView ? "border-brand-600/15" : "border-flare-600/15",
                )}
              />
              <div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute -left-6 -top-10 h-48 w-48 rounded-full border transition-colors duration-700",
                  solarView ? "border-brand-600/10" : "border-flare-600/10",
                )}
              />

              {/* Option picture on the right. It fades out to the left into the colour. */}
              <motion.img
                key={solarView ? "inverter" : "generator"}
                src={solarView ? "/images/switch-inverter.png" : "/images/switch-generator.webp"}
                alt=""
                className="pointer-events-none absolute inset-y-0 right-0 h-full w-[48%] object-contain object-right p-3 mix-blend-multiply sm:p-4"
                style={{
                  WebkitMaskImage:
                    "linear-gradient(to left, #000 0%, #000 38%, rgba(0,0,0,0.55) 66%, transparent 96%)",
                  maskImage:
                    "linear-gradient(to left, #000 0%, #000 38%, rgba(0,0,0,0.55) 66%, transparent 96%)",
                }}
                initial={reduced ? { opacity: 0 } : { opacity: 0, x: 26, scale: 0.94 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Text on the left, over the colour */}
              <motion.div
                key={solarView ? "solar-text" : "generator-text"}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 flex h-full max-w-[68%] flex-col p-4 sm:p-5"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-lg text-white shadow-soft",
                      solarView ? "bg-brand-600" : "bg-flare-500",
                    )}
                  >
                    {solarView ? <Sun className="h-3.5 w-3.5" /> : <Zap className="h-3.5 w-3.5" />}
                  </span>
                  <h3 className="font-display text-sm font-semibold tracking-tight text-ink sm:text-base">
                    {solarView ? "Inverter and battery" : "Fuel generator"}
                  </h3>
                </div>
                <ul className="mt-3 space-y-1.5">
                  {comparePoints.map((point) => (
                    <li key={point} className="flex items-start gap-1.5 text-[11px] leading-5 text-ink/80 sm:text-xs">
                      <CheckCircle2
                        className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", solarView ? "text-brand-600" : "text-flare-600")}
                      />
                      {point}
                    </li>
                  ))}
                </ul>
                <p className="mt-auto border-t border-ink/10 pt-3 text-[10px] leading-4 text-ink/55">
                  The right mix depends on your load and your space. We check that first.
                </p>
              </motion.div>
            </div>
          </Reveal>
          </div>
        </div>
      </section>

      {/* ── Why us ─────────────────────────────────────────── */}
      <section className="border-b border-line bg-white">
        <div className="page-shell section-pad">
          <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <div>
              <Reveal>
                <SectionHeading
                  eyebrow="Why people choose us"
                  title={<>We check before we sell.</>}
                  description="We look at your appliances, your space and your wiring first. Then we design for the hot afternoon when everything starts at once."
                />
              </Reveal>
              <Reveal delay={0.1}>
                <div className="relative mt-8 overflow-hidden rounded-3xl">
                  <img src="/images/solar-inverter-room.jpg" alt="Inverter and control equipment in an installation room" className="h-[240px] w-full object-cover" loading="lazy" />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-950/85 via-brand-950/10 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-sun-400">Our promise</p>
                    <p className="mt-1.5 font-display text-lg font-semibold leading-6">Clear price. Neat work. We no dey disappear.</p>
                  </div>
                </div>
              </Reveal>
              <Reveal delay={0.15}>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link to="/about"><Button variant="secondary" size="sm">How we work <ArrowRight className="h-3.5 w-3.5" /></Button></Link>
                  <a href={whatsappLink()} target="_blank" rel="noreferrer"><Button variant="ghost" size="sm">Talk to us <ArrowUpRight className="h-3.5 w-3.5" /></Button></a>
                </div>
              </Reveal>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {reasons.map((reason, index) => (
                <Reveal key={reason.title} delay={index * 0.06}>
                  <div className="h-full rounded-2xl border border-line bg-paper p-6">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                      <reason.icon className="h-4 w-4" />
                    </span>
                    <h3 className="mt-5 font-display text-base font-semibold tracking-tight">{reason.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted">{reason.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Proof: projects + reviews ──────────────────────── */}
      <section className="page-shell section-pad">
        <Reveal>
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="Our work and customer words"
              title={<>Real jobs. Real people.</>}
              description="We only show installations we have completed and reviews from customers with a job on record."
            />
            <Link to="/projects" className="shrink-0">
              <Button variant="secondary" size="sm">See our work <ArrowRight className="h-3.5 w-3.5" /></Button>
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
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand-600">{propertyLabel(project.propertyType)}</p>
                  <h3 className="mt-2 font-display text-lg font-semibold tracking-tight">{project.title}</h3>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
                    <MapPin className="h-3.5 w-3.5" />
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
                <span className="absolute left-5 top-5 rounded-full border border-white/20 bg-brand-950/50 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/85 backdrop-blur">Gallery updating</span>
              </div>
              <div className="flex flex-col justify-center p-7 sm:p-10">
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-sun-500/15 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-sun-700">
                  <Sun className="h-3 w-3" /> No published project yet
                </span>
                <h3 className="mt-4 font-display text-2xl font-semibold tracking-tight">We are updating this gallery.</h3>
                <p className="mt-3 text-sm leading-7 text-muted">
                  We only publish a job after the customer agrees. Ask us on WhatsApp and we will show you recent
                  work around you.
                </p>
                <a
                  href={whatsappLink("Hello Drizz Solar, please show me recent installations around me.")}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-brand-700 link-underline"
                >
                  Ask for recent jobs <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </Reveal>
        )}

        {reviews.data?.length ? (
          <div className="mt-12">
            <h3 className="font-display text-xl font-semibold tracking-tight">What customers say</h3>
            <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {reviews.data.slice(0, 3).map((review) => (
                <Reveal key={review.id}>
                  <figure className="flex h-full flex-col rounded-2xl border border-line bg-paper p-6">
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
          </div>
        ) : projects.data?.length ? (
          <p className="mt-8 text-sm text-muted">
            Customer reviews will appear here after a completed job.{" "}
            <a href={whatsappLink("Hello Drizz Solar, can I hear from one of your customers?")} target="_blank" rel="noreferrer" className="font-bold text-brand-700 link-underline">
              Ask us for a reference
            </a>
            .
          </p>
        ) : null}
      </section>

      {/* ── Questions + coverage ───────────────────────────── */}
      <section className="border-y border-line bg-white">
        <div className="page-shell section-pad">
          <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
            <div>
              <Reveal>
                <SectionHeading
                  eyebrow="Common questions"
                  title={<>Straight answers.</>}
                  description="The things people ask before they spend money. If we cannot answer today, we say so."
                />
              </Reveal>
              <Reveal delay={0.1}>
                <div className="mt-8 rounded-2xl border border-line bg-canvas p-5">
                  <p className="flex items-center gap-2 text-sm font-bold"><MapPin className="h-4 w-4 text-brand-700" /> We work in Lagos</p>
                  <p className="mt-2 text-xs leading-5 text-muted">
                    {COVERAGE.slice(0, 6).join(" · ")}. Other states by arrangement.
                  </p>
                </div>
              </Reveal>
              <Link to="/faq" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-brand-700 link-underline">
                See all questions <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <Reveal delay={0.08} className="mt-8 lg:mt-0">
              <Accordion items={HOME_FAQS} />
            </Reveal>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
