import { SolarCalculator } from "@/features/calculator/solar-calculator";
import { PageHero } from "@/components/site/page-hero";

export function CalculatorPage() {
  return (
    <>
      <PageHero
        eyebrow="Free estimate"
        title={<>Tell us what you want to power. <span className="gradient-text-warm">See the price.</span></>}
        description="Pick your appliances, choose how many hours of backup you want, and add your budget if you have one. You will see the equipment and a price range in about two minutes."
      />
      <section className="page-shell py-12 sm:py-16">
        <SolarCalculator />
        <div className="mx-auto mt-12 max-w-3xl rounded-2xl border border-brand-500/15 bg-brand-50/60 p-5 sm:p-6">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-700">How this estimate works</p>
          <p className="mt-2 text-xs leading-6 text-muted">
            We base the result on your appliances, the backup hours you choose and normal Lagos sunlight.
            Fridges, ACs and other motors need extra power to start. This is a starting point only — we confirm
            the final design after checking your place.
          </p>
        </div>
      </section>
    </>
  );
}
