import { describe, it, expect } from "vitest";
import {
  BASE_CONFIDENCE,
  CONFIDENCE_HALF_LIFE_DAYS,
  choiceUncertainty,
  combineAsMean,
  combineWeighted,
  combineWeightedIndependent,
  metricConfidence,
  metricUncertainty,
  MIN_CONFIDENCE,
  UNCERTAINTY_AT_ZERO_CONFIDENCE,
} from "./confidence";

const NOW = new Date("2026-08-11T00:00:00.000Z");
const daysBefore = (n: number) =>
  new Date(NOW.getTime() - n * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

describe("metricConfidence — provenance", () => {
  it("trusts a fresh measured value fully", () => {
    expect(
      metricConfidence(
        { provenance: "measured", verifiedAt: daysBefore(0) },
        NOW
      )
    ).toBeCloseTo(1, 5);
  });

  it("ranks measured above reported above estimated", () => {
    const at = (provenance: "measured" | "reported" | "estimated") =>
      metricConfidence({ provenance, verifiedAt: daysBefore(0) }, NOW);

    expect(at("measured")).toBeGreaterThan(at("reported"));
    expect(at("reported")).toBeGreaterThan(at("estimated"));
  });

  it("matches the declared base confidences when fresh", () => {
    for (const provenance of ["measured", "reported", "estimated"] as const) {
      expect(
        metricConfidence({ provenance, verifiedAt: daysBefore(0) }, NOW)
      ).toBeCloseTo(BASE_CONFIDENCE[provenance], 5);
    }
  });
});

describe("metricConfidence — decay", () => {
  it("halves after one half-life", () => {
    const provenance = "measured";
    const confidence = metricConfidence(
      {
        provenance,
        verifiedAt: daysBefore(CONFIDENCE_HALF_LIFE_DAYS[provenance]),
      },
      NOW
    );
    expect(confidence).toBeCloseTo(BASE_CONFIDENCE[provenance] / 2, 5);
  });

  it("decays monotonically with age", () => {
    const ages = [0, 30, 90, 180, 365];
    const values = ages.map(age =>
      metricConfidence(
        { provenance: "measured", verifiedAt: daysBefore(age) },
        NOW
      )
    );

    for (let i = 1; i < values.length; i++) {
      expect(values[i]).toBeLessThan(values[i - 1]);
    }
  });

  it("decays benchmark data faster than fusion-style announcements", () => {
    // Half-lives differ by provenance: a leaderboard from six months ago is
    // likely superseded, an annual investment total probably is not.
    expect(CONFIDENCE_HALF_LIFE_DAYS.measured).toBeLessThan(
      CONFIDENCE_HALF_LIFE_DAYS.estimated
    );
  });

  it("never falls below the floor", () => {
    const ancient = metricConfidence(
      { provenance: "estimated", verifiedAt: "2000-01-01" },
      NOW
    );
    expect(ancient).toBe(MIN_CONFIDENCE);
  });

  it("does not exceed 1 for a future verification date", () => {
    const future = metricConfidence(
      { provenance: "measured", verifiedAt: "2030-01-01" },
      NOW
    );
    expect(future).toBeLessThanOrEqual(1);
  });
});

describe("metricConfidence — automation", () => {
  it("treats an automated metric as freshly measured", () => {
    // An estimate that a verified source is now supplying is no longer an
    // estimate, whatever the compiled-in default said.
    const withoutAutomation = metricConfidence(
      { provenance: "estimated", verifiedAt: daysBefore(0) },
      NOW
    );
    const withAutomation = metricConfidence(
      { provenance: "estimated", verifiedAt: daysBefore(0), automated: true },
      NOW
    );

    expect(withAutomation).toBeGreaterThan(withoutAutomation);
    expect(withAutomation).toBeCloseTo(BASE_CONFIDENCE.measured, 5);
  });

  it("still decays an automated value that has not been refetched", () => {
    const stale = metricConfidence(
      { provenance: "measured", verifiedAt: daysBefore(240), automated: true },
      NOW
    );
    expect(stale).toBeLessThan(BASE_CONFIDENCE.measured);
  });
});

describe("metricUncertainty", () => {
  it("is zero at full confidence", () => {
    expect(metricUncertainty(1)).toBe(0);
  });

  it("is the full scale at zero confidence", () => {
    expect(metricUncertainty(0)).toBe(UNCERTAINTY_AT_ZERO_CONFIDENCE);
  });

  it("falls as confidence rises", () => {
    expect(metricUncertainty(0.8)).toBeLessThan(metricUncertainty(0.4));
  });
});

describe("combineAsMean", () => {
  it("returns zero for no inputs", () => {
    expect(combineAsMean([])).toBe(0);
  });

  it("returns the value itself for one input", () => {
    expect(combineAsMean([0.2])).toBeCloseTo(0.2, 10);
  });

  it("does not let shared errors cancel out", () => {
    // Four errors with one cause are as large together as each is alone.
    expect(combineAsMean([0.2, 0.2, 0.2, 0.2])).toBeCloseTo(0.2, 10);
  });

  it("stays below the largest input", () => {
    expect(combineAsMean([0.2, 0.05, 0.05])).toBeLessThan(0.2);
  });

  it("is zero when every input is certain", () => {
    expect(combineAsMean([0, 0, 0])).toBe(0);
  });
});

describe("combineWeighted", () => {
  it("returns zero for no inputs", () => {
    expect(combineWeighted([])).toBe(0);
  });

  it("returns zero when all weights are zero rather than dividing by zero", () => {
    expect(combineWeighted([{ weight: 0, uncertainty: 0.5 }])).toBe(0);
  });

  it("reproduces the input for a single fully weighted item", () => {
    expect(combineWeighted([{ weight: 1, uncertainty: 0.2 }])).toBeCloseTo(
      0.2,
      10
    );
  });

  it("lets a heavily weighted uncertain domain dominate", () => {
    const dominated = combineWeighted([
      { weight: 0.9, uncertainty: 0.2 },
      { weight: 0.1, uncertainty: 0 },
    ]);
    const balanced = combineWeighted([
      { weight: 0.5, uncertainty: 0.2 },
      { weight: 0.5, uncertainty: 0 },
    ]);
    expect(dominated).toBeGreaterThan(balanced);
  });

  it("is insensitive to the overall weight scale", () => {
    const small = combineWeighted([
      { weight: 0.3, uncertainty: 0.1 },
      { weight: 0.7, uncertainty: 0.2 },
    ]);
    const large = combineWeighted([
      { weight: 3, uncertainty: 0.1 },
      { weight: 7, uncertainty: 0.2 },
    ]);
    expect(small).toBeCloseTo(large, 10);
  });
});

describe("choiceUncertainty", () => {
  it("is zero when the metrics agree or there is only one", () => {
    expect(choiceUncertainty([0.5, 0.5, 0.5])).toBe(0);
    expect(choiceUncertainty([0.5])).toBe(0);
  });

  it("is the standard error of the mean", () => {
    // Two values: s/√2 is half their distance.
    expect(choiceUncertainty([0.06, 0.68])).toBeCloseTo(0.31, 10);
  });
});

describe("combineWeightedIndependent", () => {
  it("lets unrelated errors partly cancel", () => {
    const items = [
      { weight: 1, uncertainty: 0.3 },
      { weight: 1, uncertainty: 0.4 },
    ];
    expect(combineWeightedIndependent(items)).toBeCloseTo(0.25, 10);
    expect(combineWeightedIndependent([])).toBe(0);
  });
});
