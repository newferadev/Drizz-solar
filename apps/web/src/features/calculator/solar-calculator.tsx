import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  Building2,
  Check,
  ChevronRight,
  CircleDollarSign,
  Download,
  Gauge,
  Home,
  Info,
  Leaf,
  MessageCircle,
  Plus,
  Refrigerator,
  Settings2,
  Store,
  Sun,
  Trash2,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { APPLIANCE_PRESETS, calculateSolar, formatNaira, type ApplianceInput, type CalculatorInput, type PropertyType } from "@solar/shared";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/field";
import { EnquiryDialog } from "@/features/enquiry/enquiry-dialog";
import { apiPost, apiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/content";

const steps = ["Place", "Load", "Backup", "Budget", "Estimate"];

const properties: Array<{ value: PropertyType; title: string; text: string; icon: typeof Home }> = [
  { value: "RESIDENTIAL", title: "Residential", text: "A home, duplex or apartment", icon: Home },
  { value: "OFFICE", title: "Office", text: "A workspace or small team", icon: Building2 },
  { value: "COMMERCIAL", title: "Commercial", text: "Retail, clinic, school or site", icon: Store },
  { value: "OTHER", title: "Other", text: "Tell us more in the notes", icon: Settings2 },
];

const defaultHours: Record<string, number> = {
  "led-bulb": 6,
  "ceiling-fan": 10,
  "standing-fan": 10,
  "tv-32": 5,
  "tv-55": 5,
  fridge: 24,
  freezer: 24,
  laptop: 5,
  desktop: 8,
  router: 24,
  "ac-1hp": 6,
  "ac-15hp": 6,
  "ac-2hp": 6,
  washer: 2,
  "pump-075": 2,
  "pump-1": 2,
  microwave: 0.5,
  iron: 1,
  custom: 4,
};

const essentialByDefault = ["fridge", "freezer", "router", "led-bulb"];

const categories = ["Common", "Lighting", "Cooling", "Kitchen", "Work", "Other"] as const;

export function SolarCalculator({ compact = false }: { compact?: boolean }) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(compact ? 3 : 0);
  const [propertyType, setPropertyType] = useState<PropertyType>("RESIDENTIAL");
  const [appliances, setAppliances] = useState<ApplianceInput[]>(() => [
    { ...toAppliance(APPLIANCE_PRESETS[0]!), quantity: 8, hours: 6, simultaneous: true },
    { ...toAppliance(APPLIANCE_PRESETS[5]!), quantity: 1, hours: 24, simultaneous: true },
    { ...toAppliance(APPLIANCE_PRESETS[3]!), quantity: 1, hours: 5, simultaneous: true },
    { ...toAppliance(APPLIANCE_PRESETS[9]!), quantity: 1, hours: 24, simultaneous: true },
  ]);
  const [backupHours, setBackupHours] = useState(8);
  const [gridAvailable, setGridAvailable] = useState(true);
  const [solarInterest, setSolarInterest] = useState(true);
  const [budget, setBudget] = useState<number | null>(null);
  const [category, setCategory] = useState<(typeof categories)[number]>("Common");
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [direction, setDirection] = useState(1);

  const input: CalculatorInput = useMemo(
    () => ({ propertyType, appliances, backupHours, gridAvailable, solarInterest, budget }),
    [propertyType, appliances, backupHours, gridAvailable, solarInterest, budget],
  );
  const result = useMemo(() => calculateSolar(input), [input]);

  const goTo = (next: number) => {
    setDirection(next > step ? 1 : -1);
    setStep(Math.max(0, Math.min(4, next)));
    window.scrollTo({ top: Math.max(0, (document.getElementById("calculator")?.offsetTop ?? 0) - 110), behavior: "smooth" });
  };

  const canContinue = step === 1 ? appliances.length > 0 : true;

  const addPreset = (presetId: string) => {
    const preset = APPLIANCE_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    setAppliances((current) => [
      ...current,
      { ...toAppliance(preset), quantity: 1, hours: defaultHours[preset.id] ?? 4, simultaneous: essentialByDefault.includes(preset.id) },
    ]);
  };

  const addCustom = () => {
    const preset = APPLIANCE_PRESETS.find((item) => item.id === "custom")!;
    setAppliances((current) => [
      ...current,
      { ...toAppliance(preset), name: "Custom appliance", quantity: 1, hours: 4, simultaneous: false },
    ]);
  };

  const updateAppliance = (id: string, patch: Partial<ApplianceInput>) => {
    setAppliances((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const removeAppliance = (id: string) => {
    setAppliances((current) => current.filter((item) => item.id !== id));
  };

  const persistCalculation = async () => {
    if (saved) return true;
    setSaving(true);
    setSaveError(null);
    try {
      await apiPost("/public/calculations", input);
      setSaved(true);
      return true;
    } catch (error) {
      setSaveError(apiErrorMessage(error));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleCalculate = async () => {
    await persistCalculation();
    goTo(4);
  };

  const visiblePresets = APPLIANCE_PRESETS.filter((preset) => {
    if (category === "Common") return ["led-bulb", "ceiling-fan", "tv-55", "fridge", "freezer", "router", "ac-15hp", "pump-1", "iron", "custom"].includes(preset.id);
    if (category === "Lighting") return preset.category === "Lighting";
    if (category === "Cooling") return ["Fans", "Air conditioners", "Refrigerators", "Freezers"].includes(preset.category);
    if (category === "Kitchen") return ["Microwaves", "Pressing irons"].includes(preset.category);
    if (category === "Work") return ["Laptops", "Desktop computers", "Routers", "Televisions"].includes(preset.category);
    return preset.category === "Other" || preset.category === "Washing machines" || preset.category === "Water pumps";
  });

  return (
    <div id="calculator" className={cn("relative", compact && "rounded-3xl border border-line bg-canvas p-5 shadow-soft sm:p-6")}>
      {!compact ? (
        <div className="mb-8 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <div className="eyebrow mb-3">
              <span className="h-px w-7 bg-brand-700/40" />
              Free sizing engine
            </div>
            <h2 className="display-md">Talk your load. We go size am.</h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-muted">
              We account for running load, motor start-up, battery depth of discharge, inverter losses and Lagos solar yield. The result is a preliminary design band — not a promise.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-[11px] font-semibold text-muted">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sun-500 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-700" />
            </span>
            No sign-up to calculate
          </div>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-soft">
        {!compact ? (
          <div className="border-b border-line bg-canvas px-5 py-4 sm:px-7">
            <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar">
              {steps.map((label, index) => (
                <div key={label} className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => index < step && goTo(index)}
                    className={cn(
                      "flex items-center gap-2 rounded-full px-2.5 py-1.5 text-[11px] font-bold transition",
                      index === step ? "bg-brand-900 text-white" : index < step ? "text-brand-800" : "text-muted/50",
                      index < step && "hover:bg-brand-900/5",
                    )}
                  >
                    <span className={cn("flex h-5 w-5 items-center justify-center rounded-full text-[10px]", index === step ? "bg-sun-500 text-brand-950" : index < step ? "bg-brand-900/10" : "bg-line/60")}>
                      {index < step ? <Check className="h-3 w-3" /> : index + 1}
                    </span>
                    {label}
                  </button>
                  {index < steps.length - 1 ? <ChevronRight className="h-3 w-3 text-line" /> : null}
                </div>
              ))}
              <div className="ml-auto hidden items-center gap-2 sm:flex">
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-line/70">
                  <motion.div className="h-full rounded-full bg-brand-800" animate={{ width: `${((step + 1) / steps.length) * 100}%` }} transition={{ duration: 0.4 }} />
                </div>
                <span className="text-[10px] font-bold tabular text-muted">{Math.round(((step + 1) / steps.length) * 100)}%</span>
              </div>
            </div>
          </div>
        ) : null}

        <div className={cn("relative", compact ? "p-0" : "p-5 sm:p-7 lg:p-9")}>
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={step}
              custom={direction}
              initial={reduced ? { opacity: 0 } : { opacity: 0, x: direction * 22 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, x: direction * -22 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {step === 0 ? (
                <div>
                  <StepTitle step="01" title="Which kind place be this?" text="This helps us set realistic assumptions for how the space is used." />
                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    {properties.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setPropertyType(item.value)}
                        className={cn(
                          "group flex items-start gap-4 rounded-2xl border p-4 text-left transition",
                          propertyType === item.value ? "border-brand-900 bg-brand-900/[0.035] shadow-soft" : "border-line bg-white hover:border-brand-900/30",
                        )}
                      >
                        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", propertyType === item.value ? "bg-brand-900 text-sun-500" : "bg-paper text-muted")}>
                          <item.icon className="h-5 w-5" />
                        </span>
                        <span>
                          <span className="block text-sm font-bold">{item.title}</span>
                          <span className="mt-1 block text-xs leading-5 text-muted">{item.text}</span>
                        </span>
                        <span className={cn("ml-auto mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border", propertyType === item.value ? "border-brand-900 bg-brand-900 text-white" : "border-line")}>
                          {propertyType === item.value ? <Check className="h-2.5 w-2.5" /> : null}
                        </span>
                      </button>
                    ))}
                  </div>
                  <StepFooter onNext={() => goTo(1)} nextLabel="Choose appliances" />
                </div>
              ) : null}

              {step === 1 ? (
                <div>
                  <StepTitle step="02" title="Wetin you want power?" text="Pick common appliances, then adjust quantity, wattage and hours. Wattage is editable — use the rating plate when you know it." />
                  <div className="mt-5 flex gap-2 overflow-x-auto hide-scrollbar pb-1">
                    {categories.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setCategory(item)}
                        className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition", category === item ? "border-brand-900 bg-brand-900 text-white" : "border-line bg-white text-muted hover:border-brand-900/30")}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {visiblePresets.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => (preset.id === "custom" ? addCustom() : addPreset(preset.id))}
                        className="group flex items-center gap-3 rounded-xl border border-line bg-white p-3 text-left transition hover:border-brand-900/30 hover:bg-canvas"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-paper text-brand-800">
                          {preset.category === "Refrigerators" || preset.category === "Freezers" ? <Refrigerator className="h-4 w-4" /> : <Zap className="h-4 w-4" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-bold">{preset.name}</span>
                          <span className="mt-0.5 block text-[10px] text-muted">{preset.watts}W default</span>
                        </span>
                        <Plus className="ml-auto h-4 w-4 shrink-0 text-muted/50 transition group-hover:text-brand-900" />
                      </button>
                    ))}
                  </div>

                  <div className="mt-7 flex items-end justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-bold">Your appliances</h3>
                      <p className="mt-1 text-xs text-muted">{appliances.length} types · {result.connectedLoadW.toLocaleString()}W connected</p>
                    </div>
                    <button type="button" onClick={addCustom} className="text-xs font-bold text-brand-800 link-underline">
                      + Custom appliance
                    </button>
                  </div>

                  <div className="mt-3 space-y-2">
                    {appliances.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-line py-8 text-center text-xs text-muted">Add at least one appliance to continue.</div>
                    ) : null}
                    {appliances.map((appliance) => (
                      <div key={appliance.id} className="rounded-xl border border-line bg-canvas p-3 sm:p-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Input
                            value={appliance.name}
                            onChange={(event) => updateAppliance(appliance.id, { name: event.target.value })}
                            className="h-9 w-full min-w-0 flex-1 border-transparent bg-transparent px-1 font-bold focus:bg-white sm:min-w-[150px]"
                            aria-label="Appliance name"
                          />
                          <div className="flex items-center gap-1.5">
                            <NumberField label="Qty" value={appliance.quantity} min={1} onChange={(value) => updateAppliance(appliance.id, { quantity: value })} />
                            <NumberField label="Watts" value={appliance.watts} min={1} onChange={(value) => updateAppliance(appliance.id, { watts: value })} />
                            <NumberField label="Hours" value={appliance.hours} min={0} max={24} step={0.5} onChange={(value) => updateAppliance(appliance.id, { hours: value })} wide />
                            <button
                              type="button"
                              onClick={() => removeAppliance(appliance.id)}
                              className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg text-muted/50 transition hover:bg-red-50 hover:text-red-600"
                              aria-label={`Remove ${appliance.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-2">
                          <span className="text-[10px] font-semibold text-muted">{Math.round(appliance.watts * appliance.quantity * appliance.hours * (appliance.dutyFactor ?? 1))}Wh / day</span>
                          <label className="flex cursor-pointer select-none items-center gap-2 text-[10px] font-semibold text-muted">
                            <input
                              type="checkbox"
                              checked={appliance.simultaneous}
                              onChange={(event) => updateAppliance(appliance.id, { simultaneous: event.target.checked })}
                              className="h-3.5 w-3.5 accent-brand-900"
                            />
                            Must run during backup
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                  <StepFooter onBack={() => goTo(0)} onNext={() => goTo(2)} nextLabel="Backup needs" disabled={!canContinue} />
                </div>
              ) : null}

              {step === 2 ? (
                <div>
                  <StepTitle step="03" title="How long should light last?" text="Backup hours and the appliances that must run at the same time drive battery size." />
                  <div className="mt-6">
                    <div className="flex items-end justify-between">
                      <Label className="mb-0">Hours of backup</Label>
                      <span className="font-display text-2xl font-semibold tabular text-brand-900">{backupHours}h</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={24}
                      step={1}
                      value={backupHours}
                      onChange={(event) => setBackupHours(Number(event.target.value))}
                      className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full bg-line accent-brand-900"
                      aria-label="Backup hours"
                    />
                    <div className="mt-3 flex flex-wrap gap-2">
                      {[4, 8, 12, 16, 24].map((hours) => (
                        <button key={hours} type="button" onClick={() => setBackupHours(hours)} className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold transition", backupHours === hours ? "border-brand-900 bg-brand-900 text-white" : "border-line text-muted hover:border-brand-900/30")}>
                          {hours} hours
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-7 grid gap-3 sm:grid-cols-2">
                    <ToggleCard
                      checked={gridAvailable}
                      onChange={setGridAvailable}
                      title="Grid electricity is available"
                      text="The inverter can charge from the grid when needed."
                      icon={Zap}
                    />
                    <ToggleCard
                      checked={solarInterest}
                      onChange={setSolarInterest}
                      title="Include solar charging"
                      text="Add panels to reduce grid use and generator runtime."
                      icon={Sun}
                    />
                  </div>
                  <div className="mt-5 rounded-2xl border border-brand-900/10 bg-brand-900/[0.035] p-4">
                    <div className="flex items-start gap-3">
                      <BatteryCharging className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
                      <div className="text-xs leading-6 text-muted">
                        <p className="font-bold text-ink">Current backup estimate</p>
                        <p>{result.backupEnergyKwh.toFixed(1)} kWh is needed for {backupHours} hours at the selected backup load. The design adds battery reserve for ageing and safe depth of discharge.</p>
                      </div>
                    </div>
                  </div>
                  <StepFooter onBack={() => goTo(1)} onNext={() => goTo(3)} nextLabel="Budget" />
                </div>
              ) : null}

              {step === 3 ? (
                <div>
                  <StepTitle step="04" title="Wetin your budget dey look like?" text="Optional. It helps us tell you honestly whether the sizing fits or whether a phased plan is wiser." />
                  <div className="mt-6 max-w-xl">
                    <Label htmlFor="budget">Approximate budget in naira</Label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-muted">₦</span>
                      <Input
                        id="budget"
                        inputMode="numeric"
                        placeholder="e.g. 8,500,000"
                        value={budget ? budget.toLocaleString("en-NG") : ""}
                        onChange={(event) => {
                          const value = Number(event.target.value.replace(/[^0-9]/g, ""));
                          setBudget(value || null);
                        }}
                        className="h-14 pl-8 text-lg font-semibold tabular"
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {[2000000, 5000000, 8000000, 12000000, 20000000].map((amount) => (
                        <button key={amount} type="button" onClick={() => setBudget(amount)} className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold transition", budget === amount ? "border-brand-900 bg-brand-900 text-white" : "border-line text-muted hover:border-brand-900/30")}>
                          {formatNaira(amount, true)}
                        </button>
                      ))}
                    </div>
                    <p className="mt-3 text-[11px] leading-5 text-muted">Budget stays private. It is used only to shape the recommendation.</p>
                  </div>
                  <div className="mt-7 rounded-2xl border border-line bg-canvas p-4">
                    <div className="grid gap-3 text-xs sm:grid-cols-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Connected load</p>
                        <p className="mt-1 font-display text-lg font-semibold tabular">{(result.connectedLoadW / 1000).toFixed(1)} kW</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Daily energy</p>
                        <p className="mt-1 font-display text-lg font-semibold tabular">{result.dailyEnergyKwh.toFixed(1)} kWh</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Backup</p>
                        <p className="mt-1 font-display text-lg font-semibold tabular">{backupHours}h</p>
                      </div>
                    </div>
                  </div>
                  {saveError ? <p className="mt-4 text-xs text-red-600">{saveError}</p> : null}
                  <StepFooter onBack={() => goTo(2)} onNext={handleCalculate} nextLabel={saving ? "Calculating…" : "View my estimate"} disabled={saving || appliances.length === 0} />
                </div>
              ) : null}

              {step === 4 ? (
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <StepTitle step="05" title="Your first estimate." text="A calculated starting point, based on the inputs above. Final equipment is confirmed after a site assessment." />
                    <Button variant="secondary" size="sm" onClick={() => window.print()} className="print:hidden">
                      <Download className="h-4 w-4" /> Print
                    </Button>
                  </div>

                  <div className="mt-6 overflow-hidden rounded-2xl bg-brand-900 text-white">
                    <div className="grid divide-y divide-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                      <ResultMetric icon={Gauge} label="Hybrid inverter" value={`${result.inverterKw} kW`} note="Surge-adjusted" />
                      <ResultMetric icon={BatteryCharging} label="Battery storage" value={`${result.batteryKwh} kWh`} note="Usable design bank" />
                      <ResultMetric icon={Sun} label="Solar array" value={solarInterest ? `${result.solarKw} kWp` : "Not included"} note={solarInterest ? `${result.panelCount} panels` : "Grid / generator charging"} />
                    </div>
                    <div className="relative border-t border-white/10 p-5">
                      <div className="absolute right-0 top-0 h-full w-32 bg-gradient-to-l from-sun-500/10 to-transparent" />
                      <div className="relative flex flex-wrap items-end justify-between gap-5">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sun-500">Preliminary equipment band</p>
                          <p className="mt-2 font-display text-3xl font-medium tracking-tight tabular sm:text-4xl">
                            {formatNaira(result.estimatedCost.low, true)} <span className="text-white/30">–</span> {formatNaira(result.estimatedCost.high, true)}
                          </p>
                          <p className="mt-2 max-w-md text-[11px] leading-5 text-white/45">
                            Includes equipment, balance of system, labour and contingency. Brand selection, site work and final design can change the figure.
                          </p>
                        </div>
                        <div className={cn("rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider", result.budget.fits === null ? "border-white/20 text-white/60" : result.budget.fits ? "border-sun-500/40 bg-sun-500/10 text-sun-400" : "border-amber-400/40 bg-amber-400/10 text-amber-300")}>
                          {result.budget.fits === null ? "Budget not set" : result.budget.fits ? "Within budget band" : "Above budget band"}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
                    <div className="rounded-2xl border border-line p-4 sm:p-5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold">Daily energy mix</h3>
                        <span className="text-[10px] font-semibold text-muted">{result.dailyEnergyKwh.toFixed(1)} kWh/day</span>
                      </div>
                      <div className="mt-4 space-y-3">
                        {result.applianceBreakdown
                          .slice()
                          .sort((a, b) => b.dailyKwh - a.dailyKwh)
                          .slice(0, 6)
                          .map((item) => (
                            <div key={item.id}>
                              <div className="mb-1 flex items-center justify-between text-[11px]">
                                <span className="truncate pr-3 font-semibold text-ink">{item.name}</span>
                                <span className="shrink-0 tabular text-muted">{item.dailyKwh} kWh · {item.shareOfDaily}%</span>
                              </div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-line/70">
                                <motion.div className="h-full rounded-full bg-brand-700" initial={{ width: 0 }} animate={{ width: `${item.shareOfDaily}%` }} transition={{ duration: 0.7, delay: 0.1 }} />
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-line bg-canvas p-4 sm:p-5">
                      <h3 className="text-sm font-bold">System snapshot</h3>
                      <dl className="mt-4 space-y-3 text-xs">
                        {[
                          ["Running load", `${result.runningLoadW.toLocaleString()}W`],
                          ["Surge load", `${result.surgeLoadW.toLocaleString()}W`],
                          ["Backup load", `${result.backupLoadW.toLocaleString()}W`],
                          ["Backup energy", `${result.backupEnergyKwh.toFixed(1)} kWh`],
                          ["Panels", solarInterest ? `${result.panelCount} × ${result.panelWattage}W` : "None"],
                        ].map(([label, value]) => (
                          <div key={label} className="flex items-center justify-between gap-3 border-b border-line/70 pb-2.5 last:border-0 last:pb-0">
                            <dt className="text-muted">{label}</dt>
                            <dd className="font-bold tabular">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>

                  <div className="mt-4 rounded-2xl border border-brand-900/10 bg-brand-900/[0.035] p-4">
                    <div className="flex items-start gap-3">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                      <div>
                        <p className="text-xs font-bold">What the estimate assumes</p>
                        <ul className="mt-2 grid gap-1.5 text-[11px] leading-5 text-muted sm:grid-cols-2">
                          {result.assumptions.map((item) => (
                            <li key={item} className="flex gap-2"><span className="text-brand-600">·</span>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {result.warnings.length ? (
                    <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                      <div className="flex items-start gap-3">
                        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                        <div>
                          <p className="text-xs font-bold text-amber-900">Worth reviewing before you commit</p>
                          <ul className="mt-2 space-y-1.5 text-[11px] leading-5 text-amber-800">
                            {result.warnings.map((warning) => <li key={warning}>{warning}</li>)}
                          </ul>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-6 flex flex-col gap-2 border-t border-line pt-5 sm:flex-row">
                    <Button onClick={() => setQuoteOpen(true)} className="flex-1" size="lg">
                      Request a detailed quotation <ArrowRight className="h-4 w-4" />
                    </Button>
                    <a href={whatsappLink(`Hello Drizz Solar, I used your calculator. Preliminary result: ${result.systemConfiguration}; estimate ${formatNaira(result.estimatedCost.low)} – ${formatNaira(result.estimatedCost.high)}.`)} target="_blank" rel="noreferrer">
                      <Button variant="secondary" size="lg" className="w-full">
                        <MessageCircle className="h-4 w-4" /> Send to WhatsApp
                      </Button>
                    </a>
                    <Button variant="ghost" size="lg" onClick={() => goTo(1)}>
                      Edit appliances
                    </Button>
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 text-[10px] leading-5 text-muted">
                    <Info className="h-3 w-3 shrink-0" />
                    Preliminary estimate only. A technical site assessment is required for a final design and guaranteed compatibility.
                  </p>
                </div>
              ) : null}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <EnquiryDialog open={quoteOpen} onOpenChange={setQuoteOpen} calculation={input} />
    </div>
  );
}

function toAppliance(preset: (typeof APPLIANCE_PRESETS)[number]): ApplianceInput {
  return {
    id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${preset.id}-${Math.random()}`,
    presetId: preset.id,
    name: preset.name,
    category: preset.category,
    watts: preset.watts,
    quantity: 1,
    hours: defaultHours[preset.id] ?? 4,
    simultaneous: false,
    startupFactor: preset.startupFactor,
    dutyFactor: preset.dutyFactor,
  };
}

function StepTitle({ step, title, text }: { step: string; title: string; text: string }) {
  return (
    <div>
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-700">
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-900 px-1 text-[9px] text-sun-500">{step}</span>
        Step {Number(step)}
      </div>
      <h3 className="mt-3 font-display text-2xl font-semibold tracking-[-0.03em] sm:text-[28px]">{title}</h3>
      <p className="mt-2 max-w-2xl text-xs leading-6 text-muted sm:text-sm">{text}</p>
    </div>
  );
}

function StepFooter({ onBack, onNext, nextLabel, disabled }: { onBack?: () => void; onNext: () => void; nextLabel: string; disabled?: boolean }) {
  return (
    <div className="mt-7 flex items-center justify-between gap-3 border-t border-line pt-5">
      {onBack ? (
        <Button variant="ghost" onClick={onBack} type="button">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      ) : <span />}
      <Button onClick={onNext} type="button" disabled={disabled}>
        {nextLabel} <ArrowRight className="h-4 w-4" />
      </Button>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max = 100000,
  step = 1,
  wide,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  wide?: boolean;
}) {
  return (
    <label className={cn("flex flex-col gap-0.5", wide ? "w-16" : "w-14")}>
      <span className="text-[8px] font-bold uppercase tracking-wider text-muted">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Math.max(min, Math.min(max, Number(event.target.value) || min)))}
        className="h-7 w-full rounded-md border border-line bg-white px-1.5 text-[11px] font-semibold tabular outline-none focus:border-brand-700"
      />
    </label>
  );
}

function ToggleCard({
  checked,
  onChange,
  title,
  text,
  icon: Icon,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  title: string;
  text: string;
  icon: typeof Sun;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      className={cn("flex items-start gap-3 rounded-2xl border p-4 text-left transition", checked ? "border-brand-900 bg-brand-900/[0.035]" : "border-line bg-white hover:border-brand-900/25")}
    >
      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", checked ? "bg-brand-900 text-sun-500" : "bg-paper text-muted")}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold">{title}</span>
        <span className="mt-1 block text-[11px] leading-5 text-muted">{text}</span>
      </span>
      <span className={cn("mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border", checked ? "border-brand-900 bg-brand-900 text-white" : "border-line")}>
        {checked ? <Check className="h-2.5 w-2.5" /> : null}
      </span>
    </button>
  );
}

function ResultMetric({
  icon: Icon,
  label,
  value,
  note,
}: {
  icon: typeof Gauge;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="p-5">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-white/45">
        <Icon className="h-3.5 w-3.5 text-sun-500" /> {label}
      </div>
      <p className="mt-2 font-display text-2xl font-medium tracking-tight tabular">{value}</p>
      <p className="mt-1 text-[10px] text-white/35">{note}</p>
    </div>
  );
}

export function CalculatorMiniCta() {
  const [quoteOpen, setQuoteOpen] = useState(false);
  const result = useMemo(
    () =>
      calculateSolar({
        propertyType: "RESIDENTIAL",
        appliances: [
          { id: "1", name: "Lights", watts: 10, quantity: 10, hours: 6, simultaneous: true, dutyFactor: 1 },
          { id: "2", name: "Fridge", watts: 150, quantity: 1, hours: 24, simultaneous: true, dutyFactor: 0.4, startupFactor: 3 },
          { id: "3", name: "AC", watts: 1200, quantity: 1, hours: 5, simultaneous: true, dutyFactor: 0.75, startupFactor: 3 },
        ],
        backupHours: 8,
        gridAvailable: true,
        solarInterest: true,
        budget: 6000000,
      }),
    [],
  );
  return (
    <div className="rounded-3xl border border-line bg-canvas p-5 shadow-soft sm:p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-brand-700">
          <span className="h-1.5 w-1.5 rounded-full bg-sun-500" /> Sample estimate
        </div>
        <span className="text-[10px] text-muted">3 appliance types</span>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2">
        {[
          { label: "Inverter", value: `${result.inverterKw} kW` },
          { label: "Battery", value: `${result.batteryKwh} kWh` },
          { label: "Solar", value: `${result.panelCount} panels` },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-line bg-white p-3">
            <p className="text-[9px] font-bold uppercase tracking-wider text-muted">{item.label}</p>
            <p className="mt-1 font-display text-lg font-semibold tabular">{item.value}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-brand-900 px-4 py-3 text-white">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-wider text-sun-500">Indicative band</p>
          <p className="mt-0.5 text-sm font-semibold tabular">{formatNaira(result.estimatedCost.low, true)} – {formatNaira(result.estimatedCost.high, true)}</p>
        </div>
        <Leaf className="h-5 w-5 text-sun-500" />
      </div>
      <div className="mt-4 flex gap-2">
        <Button onClick={() => setQuoteOpen(true)} size="sm" className="flex-1">
          Start my estimate <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </div>
      <p className="mt-3 text-[10px] leading-4 text-muted">Illustration only. Your appliances and hours change the result.</p>
      <EnquiryDialog open={quoteOpen} onOpenChange={setQuoteOpen} />
    </div>
  );
}
