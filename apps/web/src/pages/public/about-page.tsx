import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, BatteryCharging, CheckCircle2, CircuitBoard, Gauge, HeartHandshake, ShieldCheck, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand, PageHero } from "@/components/site/page-hero";
import { PROCESS, whatsappLink } from "@/lib/content";

const principles = [
  { icon: Gauge, title: "Check first", text: "We look at what you want to power, for how long, and what starts at the same time before we recommend anything." },
  { icon: ShieldCheck, title: "Safe work", text: "Correct wiring, earthing and protection are part of the job, not extras you pay for later." },
  { icon: HeartHandshake, title: "Tell the truth", text: "No fake certificate, no promise we cannot keep, and no surprise charge." },
  { icon: BatteryCharging, title: "Leave room to grow", text: "Where it makes sense, we choose equipment you can add to later without starting over." },
];

export function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About us"
        title={<>Power wey you fit trust.</>}
        description="Drizz Solar plans and installs solar, inverter and battery systems for Lagos homes, shops and offices. We keep the work clear and stay reachable after installation."
      />
      <section className="page-shell section-pad">
        <div className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
          <Reveal>
            <div>
              <p className="eyebrow">Why we dey exist</p>
              <h2 className="display-md mt-4 text-balance">Steady light no suppose depend on guesswork.</h2>
              <div className="mt-6 space-y-5 text-sm leading-8 text-muted">
                <p>
                  Grid light can go anytime, generator fuel is costly, and the wrong inverter or battery can fail
                  when you need it most.
                </p>
                <p>
                  Many people are sold a system based on a rough count of appliances. We do it differently: we look
                  at what you want to run, how long you need it, and how your place is wired before we choose equipment.
                </p>
                <p>
                  This platform keeps the whole journey clear — from the first estimate to your warranty documents —
                  for you and for us.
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
            <p className="eyebrow">How the work goes</p>
            <h2 className="display-md mt-4">Simple. Clear. Checked.</h2>
            <p className="mt-4 text-sm leading-7 text-muted">Every job follows the same steps, and we confirm with you at the end.</p>
            <div className="mt-8 rounded-2xl border border-line bg-canvas p-5">
              <p className="flex items-center gap-2 text-xs font-bold"><ShieldCheck className="h-4 w-4 text-brand-700" /> Customer records</p>
              <p className="mt-2 text-[11px] leading-5 text-muted">Your estimates, payments, equipment records and warranties stay in your portal — not only inside a chat.</p>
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
      <CtaBand title="Make we look at what you really need." description="One short conversation and a check of your place beat any generic package." />
    </>
  );
}
