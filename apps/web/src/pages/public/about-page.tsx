import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, BatteryCharging, CheckCircle2, CircuitBoard, Gauge, HeartHandshake, ShieldCheck, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand, PageHero } from "@/components/site/page-hero";
import { PROCESS, whatsappLink } from "@/lib/content";

const principles = [
  { icon: Gauge, title: "Measure first", text: "Load, hours, surge and site conditions come before a product recommendation." },
  { icon: ShieldCheck, title: "Safe by design", text: "Protection, earthing, isolation and ventilation are part of the quote, not optional extras." },
  { icon: HeartHandshake, title: "Say what is true", text: "No invented certification, no guaranteed runtime, no hidden paywall before you can pay." },
  { icon: BatteryCharging, title: "Plan for later", text: "Where it makes sense, we choose an architecture that can grow without replacing everything." },
];

export function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About us"
        title={<>Power wey you fit trust.</>}
        description="Drizz Solar dey design and install inverter, battery and panel systems for Lagos homes and businesses. The work is practical, documented, and we stay reachable after handover."
      />
      <section className="page-shell section-pad">
        <div className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
          <Reveal>
            <div>
              <p className="eyebrow">Why we dey exist</p>
              <h2 className="display-md mt-4 text-balance">Steady light no suppose depend on guesswork.</h2>
              <div className="mt-6 space-y-5 text-sm leading-8 text-muted">
                <p>
                  Nigeria's energy reality is not a temporary inconvenience. Grid supply can be unpredictable, generator fuel is expensive and the wrong inverter or battery combination can fail exactly when you need it.
                </p>
                <p>
                  Many buyers are handed a system size based on a rough appliance count. We take a different route: understand the load, account for start-up current, calculate usable battery energy and check the site before committing to equipment.
                </p>
                <p>
                  This platform exists so that the entire journey — from the first calculation to warranty documents — stays clear for both the customer and the business.
                </p>
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/contact"><Button>Talk to us <ArrowRight className="h-4 w-4" /></Button></Link>
                <a href={whatsappLink()} target="_blank" rel="noreferrer"><Button variant="secondary">WhatsApp <ArrowUpRight className="h-4 w-4" /></Button></a>
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="grid gap-4">
              <div className="overflow-hidden rounded-3xl">
                <img src="/images/solar-inverter-outdoor.jpg" alt="Solar inverter units in the field" className="h-[360px] w-full object-cover sm:h-[440px]" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-line bg-canvas p-5">
                  <p className="font-display text-3xl font-medium tracking-tight">Lagos</p>
                  <p className="mt-1 text-[11px] leading-5 text-muted">Home base. Projects outside Lagos assessed case by case.</p>
                </div>
                <div className="rounded-2xl bg-brand-900 p-5 text-white">
                  <Sun className="h-5 w-5 text-sun-500" />
                  <p className="mt-5 text-[11px] leading-5 text-white/55">Solar, battery, grid and generator understood as one system.</p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-y border-line bg-canvas">
        <div className="page-shell section-pad">
          <Reveal>
            <p className="eyebrow">How we dey reason</p>
            <h2 className="display-md mt-4 max-w-2xl">How we take decisions when nobody dey watch.</h2>
          </Reveal>
          <div className="mt-12 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {principles.map((item, index) => (
              <Reveal key={item.title} delay={index * 0.05}>
                <div className="border-t border-brand-900/15 pt-5">
                  <item.icon className="h-5 w-5 text-brand-700" />
                  <h3 className="mt-4 font-display text-lg font-semibold tracking-tight">{item.title}</h3>
                  <p className="mt-2 text-xs leading-6 text-muted">{item.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="page-shell section-pad">
        <div className="grid gap-12 lg:grid-cols-[0.75fr_1.25fr] lg:gap-20">
          <Reveal>
            <p className="eyebrow">How the work go move</p>
            <h2 className="display-md mt-4">Calm. Documented. Checked.</h2>
            <p className="mt-4 text-sm leading-7 text-muted">Every project moves through the same stages, with customer sign-off at the end.</p>
            <div className="mt-8 rounded-2xl border border-line bg-canvas p-5">
              <p className="flex items-center gap-2 text-xs font-bold"><ShieldCheck className="h-4 w-4 text-brand-700" /> Customer records</p>
              <p className="mt-2 text-[11px] leading-5 text-muted">Your quotations, payments, equipment records and warranties belong in your portal — not only in a chat thread.</p>
            </div>
          </Reveal>
          <div className="space-y-0 border-t border-line">
            {PROCESS.map((step, index) => (
              <Reveal key={step.number} delay={index * 0.05}>
                <div className="grid gap-4 border-b border-line py-7 sm:grid-cols-[60px_1fr]">
                  <span className="font-display text-sm font-semibold tabular text-brand-600/60">{step.number}</span>
                  <div>
                    <h3 className="font-display text-lg font-semibold tracking-tight">{step.title}</h3>
                    <p className="mt-1.5 text-xs leading-6 text-muted">{step.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="page-shell py-16 lg:py-20">
          <Reveal>
            <div className="rounded-3xl border border-line bg-canvas p-6 sm:p-10">
              <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:items-center">
                <div>
                  <p className="eyebrow">Business information</p>
                  <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight">Verified details, clearly marked.</h2>
                  <p className="mt-3 text-xs leading-6 text-muted">
                    Registration numbers, installer certifications and manufacturer partnerships are added only when the business has the documents to support them.
                  </p>
                </div>
                <div className="grid gap-3">
                  {["Business registration", "Installer certifications", "Manufacturer partnerships"].map((item) => (
                    <div key={item} className="flex items-center justify-between rounded-xl border border-line bg-paper px-4 py-3">
                      <span className="text-xs font-semibold">{item}</span>
                      <span className="rounded-full border border-line bg-white px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-muted">To be published</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
      <CtaBand title="Make we look at your real requirement." description="One short conversation and a site check pass any generic package." />
    </>
  );
}
