export type PropertyType = "RESIDENTIAL" | "OFFICE" | "COMMERCIAL" | "OTHER";

export type ApplianceCategory =
  | "Lighting"
  | "Fans"
  | "Televisions"
  | "Refrigerators"
  | "Freezers"
  | "Laptops"
  | "Desktop computers"
  | "Routers"
  | "Air conditioners"
  | "Washing machines"
  | "Water pumps"
  | "Microwaves"
  | "Pressing irons"
  | "Other";

export interface AppliancePreset {
  id: string;
  name: string;
  category: ApplianceCategory;
  watts: number;
  startupFactor: number;
  dutyFactor: number;
  icon: string;
  note?: string;
}

export interface ApplianceInput {
  id: string;
  presetId?: string;
  name: string;
  category?: string;
  watts: number;
  quantity: number;
  hours: number;
  simultaneous: boolean;
  startupFactor?: number;
  dutyFactor?: number;
}

export interface CalculatorInput {
  propertyType: PropertyType;
  appliances: ApplianceInput[];
  backupHours: number;
  gridAvailable: boolean;
  solarInterest: boolean;
  budget?: number | null;
}

export interface CostEstimate {
  low: number;
  high: number;
  likely: number;
  equipment: number;
  balanceOfSystem: number;
  labour: number;
  contingency: number;
}

export interface CalculatorResult {
  connectedLoadW: number;
  runningLoadW: number;
  surgeLoadW: number;
  dailyEnergyKwh: number;
  backupLoadW: number;
  backupEnergyKwh: number;
  inverterKw: number;
  batteryKwh: number;
  solarKw: number;
  panelCount: number;
  panelWattage: number;
  inverterRecommendation: string;
  batteryRecommendation: string;
  solarRecommendation: string;
  systemConfiguration: string;
  estimatedCost: CostEstimate;
  budget: { provided: number | null; fits: boolean | null; gap: number | null };
  assumptions: string[];
  warnings: string[];
  safetyNotes: string[];
  applianceBreakdown: Array<{
    id: string;
    name: string;
    connectedW: number;
    dailyKwh: number;
    shareOfDaily: number;
  }>;
  computedAt: string;
}

export const APPLIANCE_PRESETS: AppliancePreset[] = [
  { id: "led-bulb", name: "LED bulb", category: "Lighting", watts: 10, startupFactor: 1, dutyFactor: 1, icon: "lightbulb" },
  { id: "ceiling-fan", name: "Ceiling fan", category: "Fans", watts: 75, startupFactor: 1.4, dutyFactor: 0.9, icon: "fan" },
  { id: "standing-fan", name: "Standing fan", category: "Fans", watts: 60, startupFactor: 1.4, dutyFactor: 0.9, icon: "fan" },
  { id: "tv-32", name: 'Television 32"', category: "Televisions", watts: 60, startupFactor: 1, dutyFactor: 1, icon: "tv" },
  { id: "tv-55", name: 'Television 55"', category: "Televisions", watts: 120, startupFactor: 1, dutyFactor: 1, icon: "tv" },
  { id: "fridge", name: "Refrigerator", category: "Refrigerators", watts: 150, startupFactor: 3, dutyFactor: 0.4, icon: "refrigerator", note: "Compressor start-up draw is up to 3× rated power." },
  { id: "freezer", name: "Deep freezer", category: "Freezers", watts: 220, startupFactor: 3, dutyFactor: 0.4, icon: "snowflake" },
  { id: "laptop", name: "Laptop", category: "Laptops", watts: 65, startupFactor: 1, dutyFactor: 1, icon: "laptop" },
  { id: "desktop", name: "Desktop computer", category: "Desktop computers", watts: 250, startupFactor: 1.2, dutyFactor: 0.9, icon: "monitor" },
  { id: "router", name: "Router / modem", category: "Routers", watts: 15, startupFactor: 1, dutyFactor: 1, icon: "wifi" },
  { id: "ac-1hp", name: "Air conditioner 1HP", category: "Air conditioners", watts: 750, startupFactor: 3, dutyFactor: 0.75, icon: "air-vent" },
  { id: "ac-15hp", name: "Air conditioner 1.5HP", category: "Air conditioners", watts: 1200, startupFactor: 3, dutyFactor: 0.75, icon: "air-vent" },
  { id: "ac-2hp", name: "Air conditioner 2HP", category: "Air conditioners", watts: 1800, startupFactor: 3, dutyFactor: 0.75, icon: "air-vent" },
  { id: "washer", name: "Washing machine", category: "Washing machines", watts: 500, startupFactor: 1.8, dutyFactor: 0.6, icon: "washing-machine" },
  { id: "pump-075", name: "Water pump 0.75HP", category: "Water pumps", watts: 560, startupFactor: 3.5, dutyFactor: 0.5, icon: "droplets" },
  { id: "pump-1", name: "Water pump 1HP", category: "Water pumps", watts: 750, startupFactor: 3.5, dutyFactor: 0.5, icon: "droplets" },
  { id: "microwave", name: "Microwave", category: "Microwaves", watts: 1200, startupFactor: 1.4, dutyFactor: 0.4, icon: "microwave" },
  { id: "iron", name: "Pressing iron", category: "Pressing irons", watts: 1000, startupFactor: 1, dutyFactor: 0.5, icon: "iron" },
  { id: "custom", name: "Other appliance", category: "Other", watts: 500, startupFactor: 1.5, dutyFactor: 0.8, icon: "plug" },
];

export const STANDARD_INVERTER_SIZES_KW = [1, 1.5, 2, 2.4, 3, 3.6, 5, 6, 8, 10, 12, 15, 20, 25, 30];
export const PANEL_WATTAGE = 550;
export const PEAK_SUN_HOURS = 4.5;
export const PERFORMANCE_RATIO = 0.78;
export const BATTERY_DEPTH_OF_DISCHARGE = 0.9;
export const INVERTER_EFFICIENCY = 0.92;
export const WIRING_EFFICIENCY = 0.97;
export const MIN_BATTERY_KWH = 2.4;

const round = (value: number, decimals = 2) => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

const roundUpTo = (value: number, step: number) => Math.ceil(value / step) * step;

const naira = (value: number) => Math.round(value / 10_000) * 10_000;

export function calculateSolar(input: CalculatorInput): CalculatorResult {
  const appliances = input.appliances.filter((item) => item.quantity > 0 && item.watts > 0);
  const connectedLoadW = appliances.reduce((total, item) => total + item.watts * item.quantity, 0);
  const runningLoadW = appliances.reduce(
    (total, item) => total + item.watts * item.quantity * (item.dutyFactor ?? 1),
    0,
  );

  const dailyEnergyKwh = appliances.reduce(
    (total, item) =>
      total +
      (item.watts * item.quantity * Math.min(item.hours, 24) * (item.dutyFactor ?? 1)) / 1000,
    0,
  );

  const surgeLoadW = appliances.reduce((largest, item) => {
    const others = Math.max(0, runningLoadW - item.watts * item.quantity * (item.dutyFactor ?? 1));
    const start = item.watts * item.quantity * (item.startupFactor ?? 1) + others;
    return Math.max(largest, start);
  }, runningLoadW * 1.25);

  const backupAppliances = appliances.filter((item) => item.simultaneous);
  const backupLoadW = backupAppliances.reduce(
    (total, item) => total + item.watts * item.quantity * (item.dutyFactor ?? 1),
    0,
  );
  const effectiveBackupLoad = backupLoadW > 0 ? backupLoadW : runningLoadW * 0.55;
  const backupEnergyKwh =
    (effectiveBackupLoad * Math.min(Math.max(input.backupHours, 0), 24) * 0.85) / 1000;

  const requiredInverterKw = Math.max(runningLoadW * 1.25, surgeLoadW * 1.1) / 1000;
  const inverterKw =
    STANDARD_INVERTER_SIZES_KW.find((size) => size >= requiredInverterKw) ??
    Math.ceil(requiredInverterKw / 5) * 5;

  const rawBatteryKwh =
    backupEnergyKwh /
    (BATTERY_DEPTH_OF_DISCHARGE * INVERTER_EFFICIENCY * WIRING_EFFICIENCY);
  const batteryKwh = Math.max(
    MIN_BATTERY_KWH,
    roundUpTo(rawBatteryKwh, 0.5),
  );

  const solarArrayW = input.solarInterest
    ? (dailyEnergyKwh * 1000) / (PEAK_SUN_HOURS * PERFORMANCE_RATIO)
    : 0;
  const panelCount = input.solarInterest ? Math.max(2, Math.ceil(solarArrayW / PANEL_WATTAGE)) : 0;
  const solarKw = round((panelCount * PANEL_WATTAGE) / 1000, 2);

  const equipment =
    inverterKw * 450_000 +
    batteryKwh * 520_000 +
    panelCount * PANEL_WATTAGE * 300;
  const balanceOfSystem = equipment * 0.12;
  const labour = equipment * 0.09;
  const contingency = equipment * 0.05;
  const likely = naira(equipment + balanceOfSystem + labour + contingency);
  const estimatedCost: CostEstimate = {
    low: naira(likely * 0.9),
    high: naira(likely * 1.14),
    likely,
    equipment: naira(equipment),
    balanceOfSystem: naira(balanceOfSystem),
    labour: naira(labour),
    contingency: naira(contingency),
  };

  const budgetProvided = input.budget && input.budget > 0 ? input.budget : null;
  const budget = {
    provided: budgetProvided,
    fits: budgetProvided ? budgetProvided >= estimatedCost.low : null,
    gap: budgetProvided && budgetProvided < estimatedCost.low ? estimatedCost.low - budgetProvided : null,
  };

  const applianceBreakdown = appliances.map((item) => {
    const dailyKwh =
      (item.watts * item.quantity * Math.min(item.hours, 24) * (item.dutyFactor ?? 1)) / 1000;
    return {
      id: item.id,
      name: item.name,
      connectedW: item.watts * item.quantity,
      dailyKwh: round(dailyKwh, 2),
      shareOfDaily: dailyEnergyKwh > 0 ? round((dailyKwh / dailyEnergyKwh) * 100, 0) : 0,
    };
  });

  const warnings: string[] = [];
  if (connectedLoadW > 12_000) {
    warnings.push("This load is large for a normal single-phase supply. You may need a three-phase system with the loads shared out.");
  }
  if (appliances.some((item) => (item.startupFactor ?? 1) >= 3)) {
    warnings.push("Appliances with motors need extra power when they start. The inverter size we picked already includes that extra power.");
  }
  if (budget.fits === false && budget.gap) {
    warnings.push("Your budget is below the first price range. Paying in stages may work better for you.");
  }
  if (!input.solarInterest && input.backupHours > 6) {
    warnings.push("With no solar panels, many hours of backup means a bigger battery and more use of grid power.");
  }
  if (dailyEnergyKwh > 40) {
    warnings.push("Your daily energy use is high. A check of your appliances could help us plan a smaller, cheaper system.");
  }

  const inverterRecommendation = `${inverterKw} kW hybrid inverter`;
  const batteryRecommendation = `${batteryKwh} kWh lithium battery bank (${Math.ceil(batteryKwh * 1000 / 51.2)} × 51.2V modules, subject to product selection)`;
  const solarRecommendation = input.solarInterest
    ? `${panelCount} × ${PANEL_WATTAGE}W solar panels (${solarKw} kWp)`
    : "Solar panels are not included in this estimate";

  return {
    connectedLoadW: round(connectedLoadW, 0),
    runningLoadW: round(runningLoadW, 0),
    surgeLoadW: round(surgeLoadW, 0),
    dailyEnergyKwh: round(dailyEnergyKwh, 2),
    backupLoadW: round(effectiveBackupLoad, 0),
    backupEnergyKwh: round(backupEnergyKwh, 2),
    inverterKw,
    batteryKwh,
    solarKw,
    panelCount,
    panelWattage: PANEL_WATTAGE,
    inverterRecommendation,
    batteryRecommendation,
    solarRecommendation,
    systemConfiguration: `${inverterKw} kW hybrid inverter · ${batteryKwh} kWh battery · ${
      input.solarInterest ? `${solarKw} kWp solar` : "grid / generator charging"
    }`,
    estimatedCost,
    budget,
    assumptions: [
      "We assume a lithium battery that can safely give out 90% of its power.",
      "We assume 92% inverter efficiency and 97% wiring efficiency.",
      "We assume Lagos gets about 4.5 hours of strong sun a day, with 78% of that turned into power.",
      "This is a first price range, not a quotation. Brand, model and site conditions can change the final cost.",
      "We must check your site before we give a final design and price.",
    ],
    warnings,
    safetyNotes: [
      "Use a trained installer and make sure the system is properly earthed.",
      "Include protection from power spikes, fuses for the battery and good airflow.",
      "Do not mix battery brands, ages or types in one battery set.",
    ],
    applianceBreakdown,
    computedAt: new Date().toISOString(),
  };
}

export const formatNaira = (value: number, compact = false) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
    notation: compact ? "compact" : "standard",
  }).format(Number.isFinite(value) ? value : 0);

export const formatPhoneNG = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("234") && digits.length === 13) {
    return `+234 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`;
  }
  if (digits.startsWith("0") && digits.length === 11) {
    return `+234 ${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return value;
};

export const formatDate = (value: string | Date | null | undefined) =>
  value
    ? new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" }).format(
        new Date(value),
      )
    : "—";

export const formatDateTime = (value: string | Date | null | undefined) =>
  value
    ? new Intl.DateTimeFormat("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(value))
    : "—";
