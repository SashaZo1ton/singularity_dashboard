import { describe, it, expect } from "vitest";
import {
  calculateSRI,
  getSRIBreakdown,
  extrapolateSingularityDate,
  getSingularityEstimate,
  SINGULARITY_THRESHOLDS,
  type DomainThresholds,
} from "./sriCalculator";

describe("SRI Calculator", () => {
  describe("calculateSRI", () => {
    it("should return a number between 0 and 100", () => {
      const sri = calculateSRI();
      expect(sri).toBeGreaterThan(0);
      expect(sri).toBeLessThanOrEqual(100);
    });

    it("should return 100 when all metrics meet thresholds", () => {
      const perfectThresholds: DomainThresholds[] = [
        {
          name: "Test Domain",
          weight: 1.0,
          metrics: [
            {
              name: "Test",
              current: 100,
              threshold: 100,
              unit: "%",
              description: "Test",
            },
            {
              name: "Test2",
              current: 50,
              threshold: 50,
              unit: "units",
              description: "Test2",
            },
          ],
        },
      ];
      const sri = calculateSRI(perfectThresholds);
      expect(sri).toBe(100);
    });

    it("should return 50 when metrics are at half of thresholds", () => {
      const halfThresholds: DomainThresholds[] = [
        {
          name: "Test Domain",
          weight: 1.0,
          metrics: [
            {
              name: "Test",
              current: 50,
              threshold: 100,
              unit: "%",
              description: "Test",
            },
          ],
        },
      ];
      const sri = calculateSRI(halfThresholds);
      expect(sri).toBe(50);
    });

    it("should handle inverse metrics correctly", () => {
      // For inverse metrics, lower is better
      const inverseThresholds: DomainThresholds[] = [
        {
          name: "Test Domain",
          weight: 1.0,
          metrics: [
            {
              name: "Cost",
              current: 10, // Already at threshold = 100% progress
              threshold: 10,
              unit: "$",
              description: "Test",
              inverse: true,
            },
          ],
        },
      ];
      const sri = calculateSRI(inverseThresholds);
      expect(sri).toBe(100);
    });

    it("should respect domain weights", () => {
      const weightedThresholds: DomainThresholds[] = [
        {
          name: "High Weight",
          weight: 0.9,
          metrics: [
            {
              name: "Test",
              current: 100,
              threshold: 100,
              unit: "%",
              description: "Test",
            },
          ],
        },
        {
          name: "Low Weight",
          weight: 0.1,
          metrics: [
            {
              name: "Test",
              current: 0,
              threshold: 100,
              unit: "%",
              description: "Test",
            },
          ],
        },
      ];
      const sri = calculateSRI(weightedThresholds);
      expect(sri).toBe(90);
    });

    it("should cap metric progress at 100%", () => {
      const overThresholds: DomainThresholds[] = [
        {
          name: "Test Domain",
          weight: 1.0,
          metrics: [
            {
              name: "Test",
              current: 200,
              threshold: 100,
              unit: "%",
              description: "Test",
            },
          ],
        },
      ];
      const sri = calculateSRI(overThresholds);
      expect(sri).toBe(100);
    });
  });

  describe("getSRIBreakdown", () => {
    it("should return breakdown for all 5 domains", () => {
      const breakdown = getSRIBreakdown();
      expect(breakdown).toHaveLength(5);
    });

    it("should include domain names", () => {
      const breakdown = getSRIBreakdown();
      const names = breakdown.map(d => d.name);
      expect(names).toContain("Artificial Intelligence");
      expect(names).toContain("Compute Infrastructure");
      expect(names).toContain("Robotics & Automation");
      expect(names).toContain("Quantum Computing");
      expect(names).toContain("Nuclear Fusion");
    });

    it("should have weights summing to 1.0", () => {
      const breakdown = getSRIBreakdown();
      const totalWeight = breakdown.reduce((sum, d) => sum + d.weight, 0);
      expect(totalWeight).toBeCloseTo(1.0, 5);
    });

    it("should have scores between 0 and 100 for each domain", () => {
      const breakdown = getSRIBreakdown();
      for (const domain of breakdown) {
        expect(domain.score).toBeGreaterThanOrEqual(0);
        expect(domain.score).toBeLessThanOrEqual(100);
      }
    });

    it("should have metric progress between 0 and 100", () => {
      const breakdown = getSRIBreakdown();
      for (const domain of breakdown) {
        for (const metric of domain.metrics) {
          expect(metric.progress).toBeGreaterThanOrEqual(0);
          expect(metric.progress).toBeLessThanOrEqual(100);
        }
      }
    });
  });

  describe("extrapolateSingularityDate", () => {
    it("should return a future date", () => {
      const date = extrapolateSingularityDate();
      expect(date.getTime()).toBeGreaterThan(Date.now());
    });

    it("should return a date before 2035", () => {
      const date = extrapolateSingularityDate();
      expect(date.getFullYear()).toBeLessThanOrEqual(2035);
    });

    it("should return earlier date for higher SRI", () => {
      // Higher SRI should mean closer to singularity
      const date90 = extrapolateSingularityDate(90);
      const date70 = extrapolateSingularityDate(70);
      expect(date90.getTime()).toBeLessThan(date70.getTime());
    });
  });

  describe("getSingularityEstimate", () => {
    it("should return a complete estimate object", () => {
      const estimate = getSingularityEstimate();
      expect(estimate).toHaveProperty("date");
      expect(estimate).toHaveProperty("sri");
      expect(estimate).toHaveProperty("breakdown");
      expect(estimate).toHaveProperty("confidence");
      expect(estimate).toHaveProperty("methodology");
    });

    it("should have valid confidence level", () => {
      const estimate = getSingularityEstimate();
      expect(["low", "medium", "high"]).toContain(estimate.confidence);
    });

    it("should have methodology description", () => {
      const estimate = getSingularityEstimate();
      expect(estimate.methodology.length).toBeGreaterThan(50);
      expect(estimate.methodology).toContain("weighted");
    });

    it("SRI should match calculateSRI result", () => {
      const estimate = getSingularityEstimate();
      const directSRI = calculateSRI();
      expect(estimate.sri).toBe(directSRI);
    });
  });

  describe("SINGULARITY_THRESHOLDS configuration", () => {
    it("should have correct weights: AI 30%, Compute 30%, Robotics 20%, Quantum 10%, Fusion 10%", () => {
      const weights = SINGULARITY_THRESHOLDS.map(d => ({
        name: d.name,
        weight: d.weight,
      }));
      expect(
        weights.find(w => w.name === "Artificial Intelligence")?.weight
      ).toBe(0.3);
      expect(
        weights.find(w => w.name === "Compute Infrastructure")?.weight
      ).toBe(0.3);
      expect(
        weights.find(w => w.name === "Robotics & Automation")?.weight
      ).toBe(0.2);
      expect(weights.find(w => w.name === "Quantum Computing")?.weight).toBe(
        0.1
      );
      expect(weights.find(w => w.name === "Nuclear Fusion")?.weight).toBe(0.1);
    });

    it("all metrics should have positive thresholds", () => {
      for (const domain of SINGULARITY_THRESHOLDS) {
        for (const metric of domain.metrics) {
          expect(metric.threshold).toBeGreaterThan(0);
        }
      }
    });

    it("all metrics should have non-negative current values", () => {
      for (const domain of SINGULARITY_THRESHOLDS) {
        for (const metric of domain.metrics) {
          expect(metric.current).toBeGreaterThanOrEqual(0);
        }
      }
    });
  });
});
