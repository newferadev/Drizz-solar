import { SolarCalculator } from "@/features/calculator/solar-calculator";
import { PageHero } from "@/components/site/page-hero";

export function CalculatorPage() {
  return (
    <>
      <PageHero
        eyebrow="Free solar calculator"
        title={<>Calculate your load. <span className="gradient-text-warm">No wahala.</span></>}
        description="Your real appliances, honest numbers and the assumptions written down. You get a preliminary system band — not a guaranteed design."
      />
      <section className="page-shell py-12 sm:py-16">
        <SolarCalculator />
        <div className="mx-auto mt-12 max-w-3xl rounded-2xl border border-brand-500/15 bg-brand-50/60 p-5 sm:p-6">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">Engineering note</p>
          <p className="mt-2 text-xs leading-6 text-muted">
            The calculator uses a 90% usable depth of discharge for lithium storage, 92% inverter efficiency, 97% wiring efficiency, 4.5 peak-sun hours and a 78% performance ratio for Lagos. Motor appliances carry higher start-up factors. A site assessment is always required before a final design.
          </p>
        </div>
      </section>
    </>
  );
}
