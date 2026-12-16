import { Calculator } from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { SolarCalculator } from "@/features/calculator/solar-calculator";

function CalculatorContent() {
  return <SolarCalculator hideIntro />;
}

export function PortalCalculatorPage() {
  return (
    <div>
      <DashboardPageHeader
        eyebrow="Load calculator"
        title="Size a system for yourself or a client."
        description="Pick the appliances, the backup hours and the budget. You will see the inverter, battery, panels and a price range."
      />
      <div className="mt-5">
        <CalculatorContent />
      </div>
    </div>
  );
}

export function AdminCalculatorPage() {
  return (
    <div>
      <DashboardPageHeader
        eyebrow="Load calculator"
        title="Load calculator"
        description="Use the same calculator as the public site to size a system for a customer. Send the result as a quote request if you want the team to follow up."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-bold text-muted">
            <Calculator className="h-3.5 w-3.5 text-brand-600" /> Admin tool
          </span>
        }
      />
      <div className="mt-5">
        <CalculatorContent />
      </div>
    </div>
  );
}
