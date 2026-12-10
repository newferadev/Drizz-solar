import { Link, useParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion } from "@/components/ui/accordion";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand, PageHero } from "@/components/site/page-hero";
import { SOLUTIONS, whatsappLink } from "@/lib/content";
import { cn } from "@/lib/utils";

export function SolutionsPage() {
  return (
    <>
      <PageHero
        eyebrow="Our solutions"
        title={<>Power wey fit your life.</>}
        description="Every solution here na starting point. Final design depends on your load, your site and the equipment we can support properly."
      >
        <div className="flex flex-wrap gap-3">
          <Link to="/calculator"><Button>Size my system <ArrowRight className="h-4 w-4" /></Button></Link>
          <Link to="/contact"><Button variant="secondary">Book an inspection</Button></Link>
        </div>
      </PageHero>
      <section className="page-shell section-pad">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SOLUTIONS.map((solution, index) => (
            <Reveal key={solution.slug} delay={(index % 3) * 0.05}>
              <Link
                to={`/solutions/${solution.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-canvas transition duration-300 hover:-translate-y-1 hover:border-brand-900/25 hover:shadow-lift"
              >
                {solution.image ? (
                  <div className="h-52 overflow-hidden">
                    <img src={solution.image} alt={solution.title} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]" loading="lazy" />
                  </div>
                ) : (
                  <div className="relative h-52 overflow-hidden bg-brand-900 p-6 text-white">
                    <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full border border-white/10" />
                    <div className="absolute right-2 top-2 h-20 w-20 rounded-full border border-sun-500/20" />
                    <Sun className="h-8 w-8 text-sun-500" />
                    <p className="absolute bottom-5 left-6 text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">{solution.kicker}</p>
                  </div>
                )}
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-start justify-between gap-4">
                    <h2 className="font-display text-xl font-semibold tracking-tight">{solution.title}</h2>
                    <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-900" />
                  </div>
                  <p className="mt-3 flex-1 text-xs leading-6 text-muted">{solution.short}</p>
                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {solution.benefits.slice(0, 2).map((benefit) => (
                      <span key={benefit} className="rounded-full border border-line bg-paper px-2.5 py-1 text-[9px] font-semibold text-muted">{benefit.split(" ").slice(0, 4).join(" ")}</span>
                    ))}
                  </div>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
      <CtaBand title="You no sabi which one fit you?" description="Use the calculator for a first estimate, or send your requirement. We go tell you wetin need site check." />
    </>
  );
}

export function SolutionPage() {
  const { slug } = useParams();
  const solution = SOLUTIONS.find((item) => item.slug === slug);

  if (!solution) {
    return (
      <div className="page-shell flex min-h-[60vh] flex-col items-center justify-center text-center">
        <p className="eyebrow">Solution not found</p>
        <h1 className="display-md mt-4">That page does not exist.</h1>
        <Link to="/solutions" className="mt-6"><Button>View all solutions</Button></Link>
      </div>
    );
  }

  return (
    <>
      <PageHero
        eyebrow={solution.kicker}
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Solutions", to: "/solutions" }, { label: solution.title }]}
        title={solution.title}
        description={solution.short}
      >
        <div className="flex flex-wrap gap-3">
          <Link to="/calculator"><Button>Calculate my needs <ArrowRight className="h-4 w-4" /></Button></Link>
          <a href={whatsappLink(`Hello Drizz Solar, I would like to discuss ${solution.title.toLowerCase()}.`)} target="_blank" rel="noreferrer">
            <Button variant="secondary">Speak with us</Button>
          </a>
        </div>
      </PageHero>
      <section className="page-shell section-pad">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
          <Reveal>
            <div>
              <p className="eyebrow">How we go take do am</p>
              <h2 className="display-md mt-4 text-balance">Design wey match how you go use am.</h2>
              <p className="mt-5 text-sm leading-8 text-muted">{solution.description}</p>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {solution.benefits.map((benefit) => (
                  <div key={benefit} className="flex items-start gap-2.5 rounded-xl border border-line bg-canvas p-3.5 text-xs leading-5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" /> {benefit}
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="overflow-hidden rounded-3xl border border-line bg-brand-900 p-7 text-white sm:p-9">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sun-500">Best suited to</p>
              <ul className="mt-5 space-y-4">
                {solution.useCases.map((item, index) => (
                  <li key={item} className="flex gap-4 border-b border-white/10 pb-4 text-sm leading-6 text-white/70 last:border-0 last:pb-0">
                    <span className="text-[10px] font-bold tabular text-sun-500">0{index + 1}</span>
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-7 rounded-xl bg-white/[0.06] p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/35">Next step</p>
                <p className="mt-1.5 text-xs leading-5 text-white/65">A site assessment confirms equipment location, supply conditions and the final bill of materials.</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-y border-line bg-canvas">
        <div className="page-shell section-pad">
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <Reveal>
              <p className="eyebrow">Things wey change the design</p>
              <h2 className="display-md mt-4">Small details. Big difference.</h2>
              <p className="mt-4 text-sm leading-7 text-muted">We do not choose equipment by brand alone. Compatibility, load profile and site conditions come first.</p>
            </Reveal>
            <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
              {solution.considerations.map((item, index) => (
                <Reveal key={item} delay={index * 0.04}>
                  <div className="border-t border-brand-900/15 pt-4">
                    <span className="text-[10px] font-bold tabular text-brand-600">{String(index + 1).padStart(2, "0")}</span>
                    <p className="mt-2 text-xs leading-6 text-ink/75">{item}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="page-shell section-pad">
        <div className="grid gap-10 lg:grid-cols-[0.65fr_1.35fr] lg:gap-20">
          <Reveal>
            <p className="eyebrow">Questions</p>
            <h2 className="display-md mt-4">Straight answers.</h2>
            <p className="mt-4 text-sm leading-7 text-muted">Still unsure? Ask us directly. We will not guess at a final design before seeing the site.</p>
            <a href={whatsappLink(`Hello Drizz Solar, I have a question about ${solution.title.toLowerCase()}.`)} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-brand-800 link-underline">
              Ask on WhatsApp <ArrowUpRight className="h-4 w-4" />
            </a>
          </Reveal>
          <Reveal delay={0.06}><Accordion items={solution.faqs} /></Reveal>
        </div>
      </section>
      <CtaBand title={`Make we talk ${solution.title.toLowerCase()}?`} description="Start with your load and backup needs. We go guide the rest." />
    </>
  );
}
