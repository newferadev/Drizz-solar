import { describe, expect, it } from "vitest";
import { calculateSolar, type CalculatorInput } from "@solar/shared";

const base: CalculatorInput = {
  propertyType: "RESIDENTIAL",
  backupHours: 8,
  gridAvailable: true,
  solarInterest: true,
  budget: null,
  appliances: [
    {
      id: "fridge",
      name: "Refrigerator",
      quantity: 1,
      watts: 150,
      hours: 24,
      simultaneous: true,
      startupFactor: 3,
    },
    {
      id: "lights",
      name: "LED lights",
      quantity: 10,
      watts: 9,
      hours: 6,
      simultaneous: true,
      startupFactor: 1,
    },
  ],
};

describe("calculateSolar", () => {
  it("separates connected load, daily energy and surge load", () => {
    const result = calculateSolar(base);
    expect(result.connectedLoadW).toBe(240);
    expect(result.dailyEnergyKwh).toBeGreaterThan(0);
    expect(result.surgeLoadW).toBeGreaterThan(result.runningLoadW);
  });

  it("sizes a usable battery bank with depth of discharge and efficiency", () => {
    const result = calculateSolar(base);
    expect(result.batteryKwh).toBeGreaterThan(0);
    expect(result.backupEnergyKwh).toBeGreaterThan(0);
    expect(result.batteryRecommendation).toContain("lithium");
  });

  it("adds solar panels only when solar charging is requested", () => {
    const withSolar = calculateSolar(base);
    const withoutSolar = calculateSolar({ ...base, solarInterest: false });
    expect(withSolar.panelCount).toBeGreaterThan(0);
    expect(withSolar.solarKw).toBeGreaterThan(0);
    expect(withoutSolar.panelCount).toBe(0);
    expect(withoutSolar.solarKw).toBe(0);
  });

  it("compares the estimate with the supplied budget", () => {
    const result = calculateSolar({ ...base, budget: 100_000 });
    expect(result.budget.fits).toBe(false);
    expect(result.budget.gap).toBeGreaterThan(0);
    expect(result.estimatedCost.high).toBeGreaterThan(result.estimatedCost.low);
  });
});
