import { describe, it, expect } from "vitest";

// We test the scenario logic by importing the calculator functions
// Since these are client-side modules, we test the pure logic

describe("Scenario System", () => {
  // Test scenario configuration
  describe("Scenario Configurations", () => {
    it("should have three scenarios: optimistic, base, conservative", async () => {
      const { SCENARIOS, SCENARIO_LIST } = await import(
        "../client/src/lib/sriCalculator"
      );
      expect(SCENARIO_LIST).toEqual(["optimistic", "base", "conservative"]);
      expect(Object.keys(SCENARIOS)).toHaveLength(3);
    });

    it("optimistic scenario should have lowest target SRI and highest growth multiplier", async () => {
      const { SCENARIOS } = await import("../client/src/lib/sriCalculator");
      expect(SCENARIOS.optimistic.targetSRI).toBe(85);
      expect(SCENARIOS.optimistic.growthMultiplier).toBe(1.5);
    });

    it("base scenario should have target SRI 95% and multiplier 1.0", async () => {
      const { SCENARIOS } = await import("../client/src/lib/sriCalculator");
      expect(SCENARIOS.base.targetSRI).toBe(95);
      expect(SCENARIOS.base.growthMultiplier).toBe(1.0);
    });

    it("conservative scenario should have highest target SRI and lowest growth multiplier", async () => {
      const { SCENARIOS } = await import("../client/src/lib/sriCalculator");
      expect(SCENARIOS.conservative.targetSRI).toBe(99);
      expect(SCENARIOS.conservative.growthMultiplier).toBe(0.65);
    });

    it("each scenario should have label, labelRu, description, descriptionRu, color, icon", async () => {
      const { SCENARIOS, SCENARIO_LIST } = await import(
        "../client/src/lib/sriCalculator"
      );
      for (const type of SCENARIO_LIST) {
        const config = SCENARIOS[type];
        expect(config.label).toBeTruthy();
        expect(config.labelRu).toBeTruthy();
        expect(config.description).toBeTruthy();
        expect(config.descriptionRu).toBeTruthy();
        expect(config.color).toMatch(/^#[0-9a-f]{6}$/i);
        expect(config.icon).toBeTruthy();
      }
    });
  });

  // Test date extrapolation per scenario
  describe("Scenario Date Extrapolation", () => {
    it("optimistic date should be earlier than base date", async () => {
      const { extrapolateSingularityDateForScenario } = await import(
        "../client/src/lib/sriCalculator"
      );
      const optimistic = extrapolateSingularityDateForScenario("optimistic");
      const base = extrapolateSingularityDateForScenario("base");
      expect(optimistic.getTime()).toBeLessThan(base.getTime());
    });

    it("base date should be earlier than conservative date", async () => {
      const { extrapolateSingularityDateForScenario } = await import(
        "../client/src/lib/sriCalculator"
      );
      const base = extrapolateSingularityDateForScenario("base");
      const conservative =
        extrapolateSingularityDateForScenario("conservative");
      expect(base.getTime()).toBeLessThan(conservative.getTime());
    });

    it("optimistic date should be within 2027-2030 bounds", async () => {
      const { extrapolateSingularityDateForScenario } = await import(
        "../client/src/lib/sriCalculator"
      );
      const date = extrapolateSingularityDateForScenario("optimistic");
      expect(date.getFullYear()).toBeGreaterThanOrEqual(2027);
      expect(date.getFullYear()).toBeLessThanOrEqual(2030);
    });

    it("base date should be within 2028-2035 bounds", async () => {
      const { extrapolateSingularityDateForScenario } = await import(
        "../client/src/lib/sriCalculator"
      );
      const date = extrapolateSingularityDateForScenario("base");
      expect(date.getFullYear()).toBeGreaterThanOrEqual(2028);
      expect(date.getFullYear()).toBeLessThanOrEqual(2035);
    });

    it("conservative date should be within 2030-2040 bounds", async () => {
      const { extrapolateSingularityDateForScenario } = await import(
        "../client/src/lib/sriCalculator"
      );
      const date = extrapolateSingularityDateForScenario("conservative");
      expect(date.getFullYear()).toBeGreaterThanOrEqual(2030);
      expect(date.getFullYear()).toBeLessThanOrEqual(2040);
    });

    it("should accept custom SRI value", async () => {
      const { extrapolateSingularityDateForScenario } = await import(
        "../client/src/lib/sriCalculator"
      );
      const date = extrapolateSingularityDateForScenario("base", 60);
      expect(date).toBeInstanceOf(Date);
      expect(date.getFullYear()).toBeGreaterThanOrEqual(2027);
    });
  });

  // Test getAllScenarioEstimates
  describe("getAllScenarioEstimates", () => {
    it("should return estimates for all 3 scenarios", async () => {
      const { getAllScenarioEstimates } = await import(
        "../client/src/lib/sriCalculator"
      );
      const estimates = getAllScenarioEstimates();
      expect(estimates).toHaveLength(3);
    });

    it("each estimate should have scenario config, date, years and days remaining", async () => {
      const { getAllScenarioEstimates } = await import(
        "../client/src/lib/sriCalculator"
      );
      const estimates = getAllScenarioEstimates();
      for (const est of estimates) {
        expect(est.scenario).toBeTruthy();
        expect(est.date).toBeInstanceOf(Date);
        expect(est.yearsRemaining).toBeGreaterThanOrEqual(0);
        expect(est.daysRemaining).toBeGreaterThanOrEqual(0);
      }
    });

    it("estimates should be ordered optimistic < base < conservative by date", async () => {
      const { getAllScenarioEstimates } = await import(
        "../client/src/lib/sriCalculator"
      );
      const estimates = getAllScenarioEstimates();
      expect(estimates[0].date.getTime()).toBeLessThan(
        estimates[1].date.getTime()
      );
      expect(estimates[1].date.getTime()).toBeLessThan(
        estimates[2].date.getTime()
      );
    });
  });

  // Test getSingularityEstimate with scenario parameter
  describe("getSingularityEstimate with scenarios", () => {
    it("should default to base scenario", async () => {
      const { getSingularityEstimate } = await import(
        "../client/src/lib/sriCalculator"
      );
      const estimate = getSingularityEstimate();
      expect(estimate.scenario).toBe("base");
    });

    it("should accept scenario parameter", async () => {
      const { getSingularityEstimate } = await import(
        "../client/src/lib/sriCalculator"
      );
      const optimistic = getSingularityEstimate("optimistic");
      expect(optimistic.scenario).toBe("optimistic");

      const conservative = getSingularityEstimate("conservative");
      expect(conservative.scenario).toBe("conservative");
    });

    it("should include allScenarios in estimate", async () => {
      const { getSingularityEstimate } = await import(
        "../client/src/lib/sriCalculator"
      );
      const estimate = getSingularityEstimate();
      expect(estimate.allScenarios).toHaveLength(3);
    });

    it("methodology should mention the active scenario", async () => {
      const { getSingularityEstimate } = await import(
        "../client/src/lib/sriCalculator"
      );
      const estimate = getSingularityEstimate("optimistic");
      expect(estimate.methodology).toContain("Optimistic");
      expect(estimate.methodology).toContain("85%");
    });
  });
});
