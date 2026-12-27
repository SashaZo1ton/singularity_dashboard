import { describe, it, expect } from "vitest";
import {
  applyMetricOverlay,
  buildLiveMetrics,
  calcMetricProgress,
  calculateSRI,
  calculateSRIUncertainty,
  getUncertaintyParts,
  extrapolateSingularityDateForScenario,
  getProvenanceMix,
  buildTrendSeries,
  fitLogisticTrend,
  getAllScenarioEstimates,
  getDomain,
  getMetric,
  getSingularityEstimate,
  getMetricsFreshness,
  getSRIBreakdown,
  HISTORICAL_SRI,
  mergeObservedHistory,
  METRICS_AS_OF,
  METRICS_STALE_AFTER_DAYS,
  SCENARIO_LIST,
  SCENARIOS,
  SINGULARITY_THRESHOLDS,
  type DomainThresholds,
  type MetricId,
  type MetricThreshold,
} from "./sri";

/**
 * A fixed "now" so date assertions cannot drift into flakiness as real time
 * passes. Every projection test pins this explicitly.
 */
const NOW = new Date("2026-08-10T00:00:00.000Z");

const metric = (over: Partial<MetricThreshold> = {}): MetricThreshold => ({
  id: "mmlu",
  name: "test",
  current: 50,
  threshold: 100,
  unit: "%",
  description: "test metric",
  plausibleMin: 0,
  plausibleMax: 100,
  verifiedAt: "2026-03-14",
  provenance: "measured",
  ...over,
});

const domain = (
  weight: number,
  metrics: MetricThreshold[]
): DomainThresholds => ({
  key: "ai",
  name: "Test Domain",
  weight,
  metrics,
});

describe("calcMetricProgress", () => {
  it("scores a normal metric as the ratio of current to threshold", () => {
    expect(calcMetricProgress(metric({ current: 25, threshold: 100 }))).toBe(
      0.25
    );
  });

  it("caps progress at 100% when current overshoots the threshold", () => {
    expect(calcMetricProgress(metric({ current: 500, threshold: 100 }))).toBe(
      1
    );
  });

  it("floors progress at 0 for negative values", () => {
    expect(calcMetricProgress(metric({ current: -10, threshold: 100 }))).toBe(
      0
    );
  });

  it("treats an inverse metric at or below its threshold as complete", () => {
    const m = metric({ current: 5, threshold: 10, inverse: true });
    expect(calcMetricProgress(m)).toBe(1);
  });

  it("scores an inverse metric on a log scale between 100x threshold and threshold", () => {
    // 100x the threshold is the 0% baseline, the threshold itself is 100%.
    expect(
      calcMetricProgress(
        metric({ current: 1000, threshold: 10, inverse: true })
      )
    ).toBeCloseTo(0, 5);

    // One decade of improvement out of two is half the progress.
    expect(
      calcMetricProgress(metric({ current: 100, threshold: 10, inverse: true }))
    ).toBeCloseTo(0.5, 5);
  });

  it("never returns NaN for a zero threshold", () => {
    expect(calcMetricProgress(metric({ current: 1, threshold: 0 }))).toBe(1);
    expect(
      calcMetricProgress(metric({ current: 0, threshold: 0 }))
    ).not.toBeNaN();
  });
});

describe("calculateSRI", () => {
  it("returns a percentage inside [0, 100] for the real configuration", () => {
    const sri = calculateSRI();
    expect(sri).toBeGreaterThan(0);
    expect(sri).toBeLessThanOrEqual(100);
  });

  it("returns 100 when every metric has met its threshold", () => {
    const sri = calculateSRI([
      domain(0.5, [metric({ current: 100, threshold: 100 })]),
      domain(0.5, [metric({ current: 10, threshold: 10, inverse: true })]),
    ]);
    expect(sri).toBe(100);
  });

  it("returns 50 when every metric sits at half its threshold", () => {
    const sri = calculateSRI([
      domain(0.7, [metric({ current: 50, threshold: 100 })]),
      domain(0.3, [metric({ current: 5, threshold: 10 })]),
    ]);
    expect(sri).toBe(50);
  });

  it("weights domains rather than averaging them equally", () => {
    const sri = calculateSRI([
      domain(0.9, [metric({ current: 100, threshold: 100 })]),
      domain(0.1, [metric({ current: 0, threshold: 100 })]),
    ]);
    expect(sri).toBe(90);
  });

  it("normalises by total weight, so weights need not sum to 1", () => {
    const sri = calculateSRI([
      domain(9, [metric({ current: 100, threshold: 100 })]),
      domain(1, [metric({ current: 0, threshold: 100 })]),
    ]);
    expect(sri).toBe(90);
  });

  it("returns 0 for an empty configuration instead of dividing by zero", () => {
    expect(calculateSRI([])).toBe(0);
  });
});

describe("SINGULARITY_THRESHOLDS", () => {
  it("carries the documented weights", () => {
    const weights = Object.fromEntries(
      SINGULARITY_THRESHOLDS.map(d => [d.key, d.weight])
    );
    expect(weights).toEqual({
      ai: 0.3,
      compute: 0.3,
      robotics: 0.2,
      quantum: 0.1,
      fusion: 0.1,
    });
  });

  it("has weights summing to exactly 1", () => {
    const total = SINGULARITY_THRESHOLDS.reduce((sum, d) => sum + d.weight, 0);
    expect(total).toBeCloseTo(1, 10);
  });

  it("excludes cybersecurity, which the news feed tracks but the index does not", () => {
    expect(SINGULARITY_THRESHOLDS.map(d => d.key)).not.toContain(
      "cybersecurity"
    );
  });

  it("uses positive thresholds and non-negative current values throughout", () => {
    for (const d of SINGULARITY_THRESHOLDS) {
      expect(d.metrics.length).toBeGreaterThan(0);
      for (const m of d.metrics) {
        expect(m.threshold).toBeGreaterThan(0);
        expect(m.current).toBeGreaterThanOrEqual(0);
        expect(m.name).toBeTruthy();
        expect(m.unit).toBeTruthy();
      }
    }
  });

  it("records when the values were last verified", () => {
    expect(METRICS_AS_OF).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("getMetricsFreshness", () => {
  const asOf = new Date(`${METRICS_AS_OF}T00:00:00Z`);
  const daysAfter = (n: number) =>
    new Date(asOf.getTime() + n * 24 * 60 * 60 * 1000);

  it("reports zero age on the day the values were verified", () => {
    const freshness = getMetricsFreshness(asOf);
    expect(freshness.ageDays).toBe(0);
    expect(freshness.isStale).toBe(false);
    expect(freshness.asOf).toBe(METRICS_AS_OF);
  });

  it("counts whole days elapsed", () => {
    expect(getMetricsFreshness(daysAfter(45)).ageDays).toBe(45);
  });

  it("stays fresh up to and including the threshold", () => {
    expect(
      getMetricsFreshness(daysAfter(METRICS_STALE_AFTER_DAYS)).isStale
    ).toBe(false);
  });

  it("goes stale the day after the threshold", () => {
    expect(
      getMetricsFreshness(daysAfter(METRICS_STALE_AFTER_DAYS + 1)).isStale
    ).toBe(true);
  });

  it("clamps a clock set before the verification date to zero", () => {
    // A skewed client clock must not render a negative age.
    const freshness = getMetricsFreshness(daysAfter(-30));
    expect(freshness.ageDays).toBe(0);
    expect(freshness.isStale).toBe(false);
  });

  it("reports the whole set size", () => {
    expect(getMetricsFreshness(asOf).totalMetrics).toBe(
      SINGULARITY_THRESHOLDS.flatMap(d => d.metrics).length
    );
  });

  it("names every stale metric, oldest first", () => {
    const freshness = getMetricsFreshness(
      daysAfter(METRICS_STALE_AFTER_DAYS + 1)
    );

    expect(freshness.staleMetrics.length).toBeGreaterThan(0);
    const dates = freshness.staleMetrics.map(m => m.verifiedAt);
    expect([...dates].sort()).toEqual(dates);
  });

  it("lists nothing as stale while the set is fresh", () => {
    expect(getMetricsFreshness(asOf).staleMetrics).toEqual([]);
  });
});

describe("per-metric verification metadata", () => {
  const all = SINGULARITY_THRESHOLDS.flatMap(d => d.metrics);

  it("dates every metric", () => {
    for (const m of all) {
      expect(m.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("derives METRICS_AS_OF as the oldest date, not an arbitrary one", () => {
    const oldest = all
      .map(m => m.verifiedAt)
      .sort((a, b) => a.localeCompare(b))[0];
    // A set is only as current as its stalest member; quoting anything newer
    // would overstate the dashboard's freshness.
    expect(METRICS_AS_OF).toBe(oldest);
  });

  it("bounds every metric plausibly, with the current value inside", () => {
    for (const m of all) {
      expect(m.plausibleMin).toBeLessThan(m.plausibleMax);
      expect(m.current).toBeGreaterThanOrEqual(m.plausibleMin);
      expect(m.current).toBeLessThanOrEqual(m.plausibleMax);
    }
  });

  it("leaves every compiled-in metric room to move the index", () => {
    // A metric at its threshold scores 100% for good, so its threshold needs
    // raising when the value is refreshed.
    const done = SINGULARITY_THRESHOLDS.flatMap(d => d.metrics)
      .filter(m => calcMetricProgress(m) >= 1)
      .map(m => m.id);
    expect(done).toEqual([]);
  });

  it("keeps the singularity threshold inside the plausible range too", () => {
    // A target outside the range would be unreachable by any accepted value.
    for (const m of all) {
      expect(m.threshold).toBeGreaterThanOrEqual(m.plausibleMin);
      expect(m.threshold).toBeLessThanOrEqual(m.plausibleMax);
    }
  });
});

/** The part of the band that depends on how far the values are trusted. */
const dataUncertainty = (...args: Parameters<typeof getUncertaintyParts>) =>
  getUncertaintyParts(...args).data;

describe("index uncertainty", () => {
  it("covers the index without any single metric that gets dropped", () => {
    // The band claims other reasonable metric sets land inside it.
    const band = calculateSRIUncertainty(
      SINGULARITY_THRESHOLDS,
      undefined,
      NOW
    );
    for (const { id } of SINGULARITY_THRESHOLDS.flatMap(d => d.metrics)) {
      const without = calculateSRI(
        SINGULARITY_THRESHOLDS.map(d => ({
          ...d,
          metrics: d.metrics.filter(m => m.id !== id),
        }))
      );
      expect(Math.abs(without - calculateSRI())).toBeLessThanOrEqual(band);
    }
  });

  it("carries a non-zero band", () => {
    expect(
      calculateSRIUncertainty(SINGULARITY_THRESHOLDS, undefined, NOW)
    ).toBeGreaterThan(0);
  });

  it("narrows when metrics are served by automated sources", () => {
    const today = NOW.toISOString().slice(0, 10);
    const auto = (verifiedAt: string) => ({ verifiedAt, automated: true });
    const withoutAutomation = dataUncertainty(
      SINGULARITY_THRESHOLDS,
      new Map(),
      NOW
    );
    const withAutomation = dataUncertainty(
      SINGULARITY_THRESHOLDS,
      new Map([
        ["swe_bench_verified", auto(today)],
        ["arc_agi_2", auto(today)],
        ["gpqa_diamond", auto(today)],
        ["mmlu", auto(today)],
      ]),
      NOW
    );

    // This is the payoff of automation: the index gets more trustworthy, not
    // merely more current.
    expect(withAutomation).toBeLessThan(withoutAutomation);
  });

  it("widens as the metric set ages", () => {
    const fresh = dataUncertainty(
      SINGULARITY_THRESHOLDS,
      undefined,
      new Date(`${METRICS_AS_OF}T00:00:00Z`)
    );
    const aged = dataUncertainty(
      SINGULARITY_THRESHOLDS,
      undefined,
      new Date("2028-01-01T00:00:00Z")
    );
    expect(aged).toBeGreaterThan(fresh);
  });

  it("stays a sane fraction of the index rather than swamping it", () => {
    const uncertainty = calculateSRIUncertainty(
      SINGULARITY_THRESHOLDS,
      undefined,
      NOW
    );
    expect(uncertainty).toBeLessThan(calculateSRI() / 2);
  });
});

describe("getProvenanceMix", () => {
  it("accounts for every metric exactly once", () => {
    const mix = getProvenanceMix();
    const total = mix.measured + mix.reported + mix.estimated;
    expect(total).toBe(SINGULARITY_THRESHOLDS.flatMap(d => d.metrics).length);
  });

  it("reports the measured share of index weight in [0, 1]", () => {
    const mix = getProvenanceMix();
    expect(mix.measuredWeightShare).toBeGreaterThan(0);
    expect(mix.measuredWeightShare).toBeLessThanOrEqual(1);
  });

  it("counts an automated metric as measured whatever it declares", () => {
    const before = getProvenanceMix();
    const after = getProvenanceMix(
      SINGULARITY_THRESHOLDS,
      new Map([["mmlu", { verifiedAt: "2026-08-11", automated: true }]])
    );

    expect(after.measured).toBe(before.measured + 1);
    expect(after.reported).toBe(before.reported - 1);
    expect(after.measuredWeightShare).toBeGreaterThan(
      before.measuredWeightShare
    );
  });
});

describe("scenario date ranges", () => {
  it("brackets the point estimate", () => {
    const [estimate] = getAllScenarioEstimates(56.2, NOW, 3);
    expect(estimate.earliest.getTime()).toBeLessThanOrEqual(
      estimate.date.getTime()
    );
    expect(estimate.latest.getTime()).toBeGreaterThanOrEqual(
      estimate.date.getTime()
    );
  });

  it("collapses to the point estimate at zero uncertainty", () => {
    const [estimate] = getAllScenarioEstimates(56.2, NOW, 0);
    expect(estimate.earliest.getTime()).toBe(estimate.date.getTime());
    expect(estimate.latest.getTime()).toBe(estimate.date.getTime());
  });

  it("widens the range as uncertainty grows", () => {
    const span = (uncertainty: number) => {
      const [e] = getAllScenarioEstimates(56.2, NOW, uncertainty);
      return e.latest.getTime() - e.earliest.getTime();
    };
    expect(span(6)).toBeGreaterThan(span(2));
  });

  it("puts the earlier date on the higher index, not the lower", () => {
    // A higher SRI means less distance left to cover, so it must project
    // earlier — getting this backwards would invert the whole band.
    const [estimate] = getAllScenarioEstimates(56.2, NOW, 5);
    const higher = extrapolateSingularityDateForScenario(
      "optimistic",
      61.2,
      NOW
    ).date;
    expect(estimate.earliest.getTime()).toBeCloseTo(higher.getTime(), -5);
  });
});

describe("applyMetricOverlay", () => {
  it("substitutes a live value for the compiled-in one", () => {
    const overlay = new Map<MetricId, number>([["swe_bench_verified", 91.4]]);
    const applied = applyMetricOverlay(overlay);

    const metric = applied
      .find(d => d.key === "ai")!
      .metrics.find(m => m.id === "swe_bench_verified")!;
    expect(metric.current).toBe(91.4);
  });

  it("leaves metrics without an overlay entry untouched", () => {
    const overlay = new Map<MetricId, number>([["swe_bench_verified", 91.4]]);
    const applied = applyMetricOverlay(overlay);

    const mmlu = applied
      .find(d => d.key === "ai")!
      .metrics.find(m => m.id === "mmlu")!;
    expect(mmlu.current).toBe(getMetric("ai", "MMLU").current);
  });

  it("does not mutate the compiled-in defaults", () => {
    const before = getMetric("ai", "SWE-bench Verified").current;
    applyMetricOverlay(
      new Map<MetricId, number>([["swe_bench_verified", 91.4]])
    );
    expect(getMetric("ai", "SWE-bench Verified").current).toBe(before);
  });

  it("returns the input untouched for an empty overlay", () => {
    expect(applyMetricOverlay(new Map())).toBe(SINGULARITY_THRESHOLDS);
  });

  it("ignores a non-finite live value rather than poisoning the index", () => {
    const overlay = new Map<MetricId, number>([["swe_bench_verified", NaN]]);
    const metric = applyMetricOverlay(overlay)
      .find(d => d.key === "ai")!
      .metrics.find(m => m.id === "swe_bench_verified")!;
    expect(metric.current).toBe(getMetric("ai", "SWE-bench Verified").current);
  });

  it("changes the computed index when a live value differs", () => {
    const baseline = calculateSRI();
    // A metric far from its threshold: one already past it cannot add more.
    const overlay = new Map<MetricId, number>([["logical_qubits", 900]]);
    expect(calculateSRI(applyMetricOverlay(overlay))).toBeGreaterThan(baseline);
  });
});

describe("getDomain / getMetric", () => {
  it("looks up a domain by key", () => {
    expect(getDomain("fusion").name).toBe("Nuclear Fusion");
  });

  it("looks up a single metric", () => {
    expect(getMetric("quantum", "Logical Qubits").threshold).toBe(1000);
  });

  it("throws on an unknown key rather than returning undefined", () => {
    expect(() => getMetric("quantum", "Nope")).toThrow(/Unknown metric/);
  });
});

describe("getSRIBreakdown", () => {
  it("returns one entry per domain with bounded scores", () => {
    const breakdown = getSRIBreakdown();
    expect(breakdown).toHaveLength(SINGULARITY_THRESHOLDS.length);

    for (const d of breakdown) {
      expect(d.score).toBeGreaterThanOrEqual(0);
      expect(d.score).toBeLessThanOrEqual(100);
      for (const m of d.metrics) {
        expect(m.progress).toBeGreaterThanOrEqual(0);
        expect(m.progress).toBeLessThanOrEqual(100);
      }
    }
  });
});

describe("fitLogisticTrend", () => {
  it("recovers the parameters of a synthetic logistic curve", () => {
    const k = 0.001;
    const tMid = 2000;
    const start = new Date("2020-01-01").getTime();

    const series = [0, 400, 900, 1500, 2100, 2800, 3400].map(t => ({
      date: new Date(start + t * 86400000).toISOString().slice(0, 10),
      sri: 100 / (1 + Math.exp(-k * (t - tMid))),
    }));

    const fit = fitLogisticTrend(series);
    expect(fit.k).toBeCloseTo(k, 6);
    expect(fit.tMid).toBeCloseTo(tMid, 0);
    expect(fit.r2).toBeCloseTo(1, 6);
  });

  it("uses every point, not just the endpoints", () => {
    // The previous implementation derived k from the first and last observation
    // alone while advertising a fit over the whole series. On the real data the
    // two approaches differ by ~6%, so this pins the interior points as load
    // bearing rather than decorative.
    const endpointsOnly = fitLogisticTrend([
      HISTORICAL_SRI[0],
      HISTORICAL_SRI[HISTORICAL_SRI.length - 1],
    ]);

    expect(fitLogisticTrend(HISTORICAL_SRI).k).not.toBeCloseTo(
      endpointsOnly.k,
      6
    );
  });

  it("responds to an interior point that is off-trend", () => {
    // Asymmetric spacing, so the perturbed point is not at the centroid.
    const series = [
      { date: "2020-01-01", sri: 20 },
      { date: "2021-01-01", sri: 26 },
      { date: "2022-01-01", sri: 33 },
      { date: "2026-01-01", sri: 60 },
    ];
    const perturbed = series.map((p, i) => (i === 1 ? { ...p, sri: 45 } : p));

    expect(fitLogisticTrend(series).k).not.toBeCloseTo(
      fitLogisticTrend(perturbed).k,
      6
    );
  });

  it("reports how many points it consumed", () => {
    expect(fitLogisticTrend(HISTORICAL_SRI).points).toBe(HISTORICAL_SRI.length);
  });

  it("fits the real historical series well", () => {
    expect(fitLogisticTrend(HISTORICAL_SRI).r2).toBeGreaterThan(0.95);
  });

  it("rejects a series too short to fit", () => {
    expect(() => fitLogisticTrend([{ date: "2020-01-01", sri: 20 }])).toThrow(
      /two data points/
    );
  });
});

describe("mergeObservedHistory", () => {
  it("returns the reconstruction untouched when nothing was recorded", () => {
    expect(mergeObservedHistory([])).toEqual([...HISTORICAL_SRI]);
  });

  it("does not return the reconstruction array itself", () => {
    // Callers filter and concatenate the result; handing out the exported
    // constant invites a mutation that would corrupt every later fit.
    expect(mergeObservedHistory([])).not.toBe(HISTORICAL_SRI);
  });

  it("drops reconstructed points from the observed era", () => {
    // Where a real measurement exists, the guess about the same period is not
    // evidence and must not be fitted alongside it.
    const merged = mergeObservedHistory([
      { date: "2025-01-01", sri: 46.0 },
      { date: "2025-07-01", sri: 49.5 },
    ]);

    expect(merged.some(p => p.date >= "2025-01-01" && p.sri === 47.5)).toBe(
      false
    );
    expect(merged.filter(p => p.date >= "2025-01-01")).toHaveLength(2);
  });

  it("keeps reconstructed points from before the first observation", () => {
    const merged = mergeObservedHistory([{ date: "2026-03-01", sri: 54 }]);
    expect(merged[0]).toEqual(HISTORICAL_SRI[0]);
    expect(merged).toHaveLength(HISTORICAL_SRI.length + 1);
  });

  it("orders the result even when observations arrive unsorted", () => {
    const merged = mergeObservedHistory([
      { date: "2026-05-01", sri: 55 },
      { date: "2026-03-01", sri: 54 },
    ]);

    const dates = merged.map(p => p.date);
    expect([...dates].sort()).toEqual(dates);
  });

  it("lets observations replace the reconstruction entirely", () => {
    const observed = [
      { date: "2019-01-01", sri: 10 },
      { date: "2020-01-01", sri: 12 },
    ];
    expect(mergeObservedHistory(observed)).toEqual(observed);
  });
});

describe("observed history in the projection", () => {
  const observed = [
    { date: "2026-03-01", sri: 60 },
    { date: "2026-05-01", sri: 68 },
    { date: "2026-07-01", sri: 76 },
  ];

  it("changes the fitted date — recorded data is load bearing", () => {
    const withoutObserved = extrapolateSingularityDateForScenario(
      "base",
      56.2,
      NOW
    ).date;
    const withObserved = extrapolateSingularityDateForScenario(
      "base",
      56.2,
      NOW,
      observed
    ).date;

    expect(withObserved.getTime()).not.toBe(withoutObserved.getTime());
  });

  it("pulls the date in when the recorded trend is steeper", () => {
    const withoutObserved = extrapolateSingularityDateForScenario(
      "base",
      56.2,
      NOW
    ).date;
    const withObserved = extrapolateSingularityDateForScenario(
      "base",
      56.2,
      NOW,
      observed
    ).date;

    expect(withObserved.getTime()).toBeLessThan(withoutObserved.getTime());
  });

  it("counts recorded points in the fit and says so in the methodology", () => {
    const estimate = getSingularityEstimate("base", NOW, { observed });

    // Reconstruction points from the observed era are dropped, so the total is
    // not simply reconstruction + observations.
    expect(estimate.fit.points).toBeGreaterThan(observed.length);
    expect(estimate.methodology).toContain(
      `${observed.length} of them monthly readings recorded`
    );
  });

  it("does not let the number of recorded days move the date", () => {
    // Same readings, stored once a month or every day.
    const days: { date: string; sri: number }[] = [];
    for (let t = Date.UTC(2026, 2, 1); t < NOW.getTime(); t += 86_400_000) {
      days.push({ date: new Date(t).toISOString().slice(0, 10), sri: 56.2 });
    }
    const monthEnds = days.filter(
      (d, i) => days[i + 1]?.date.slice(0, 7) !== d.date.slice(0, 7)
    );
    const project = (rows: typeof days) =>
      extrapolateSingularityDateForScenario("base", 56.2, NOW, rows).date;

    expect(monthEnds.length).toBeLessThan(days.length / 20);
    expect(project(days)).toEqual(project(monthEnds));
  });

  it("fits one reading per recorded month plus today", () => {
    const { series, recorded } = buildTrendSeries(
      [
        { date: "2026-04-02", sri: 54 },
        { date: "2026-04-28", sri: 55 },
        { date: "2026-05-10", sri: 56 },
        { date: "2026-08-03", sri: 57 },
      ],
      58,
      new Date("2026-08-12T12:00:00Z")
    );

    expect(recorded).toBe(2);
    expect(series.slice(-3)).toEqual([
      { date: "2026-04-28", sri: 55 },
      { date: "2026-05-10", sri: 56 },
      { date: "2026-08-12", sri: 58 },
    ]);
  });

  it("keeps the index itself untouched — history moves the date, not the score", () => {
    expect(getSingularityEstimate("base", NOW, { observed }).sri).toBe(
      getSingularityEstimate("base", NOW).sri
    );
  });
});

describe("SCENARIOS", () => {
  it("defines exactly the three listed scenarios", () => {
    expect(SCENARIO_LIST).toEqual(["optimistic", "base", "conservative"]);
    expect(Object.keys(SCENARIOS)).toHaveLength(3);
  });

  it("orders targets and growth multipliers consistently", () => {
    expect(SCENARIOS.optimistic.targetSRI).toBeLessThan(
      SCENARIOS.base.targetSRI
    );
    expect(SCENARIOS.base.targetSRI).toBeLessThan(
      SCENARIOS.conservative.targetSRI
    );
    expect(SCENARIOS.optimistic.growthMultiplier).toBeGreaterThan(
      SCENARIOS.base.growthMultiplier
    );
    expect(SCENARIOS.base.growthMultiplier).toBeGreaterThan(
      SCENARIOS.conservative.growthMultiplier
    );
  });

  it("is fully populated for display in both languages", () => {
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

describe("extrapolateSingularityDateForScenario", () => {
  it("projects a future date", () => {
    const { date } = extrapolateSingularityDateForScenario("base", 56.2, NOW);
    expect(date.getTime()).toBeGreaterThan(NOW.getTime());
  });

  it("orders the scenarios optimistic < base < conservative", () => {
    const dates = SCENARIO_LIST.map(
      type => extrapolateSingularityDateForScenario(type, 56.2, NOW).date
    );
    expect(dates[0].getTime()).toBeLessThan(dates[1].getTime());
    expect(dates[1].getTime()).toBeLessThan(dates[2].getTime());
  });

  it("brings the date closer as the current index rises", () => {
    const low = extrapolateSingularityDateForScenario("base", 40, NOW).date;
    const high = extrapolateSingularityDateForScenario("base", 70, NOW).date;
    expect(high.getTime()).toBeLessThan(low.getTime());
  });

  it("reports the model's own answer, not a boundary, for real inputs", () => {
    // The previous implementation clamped two of three scenarios to a hardcoded
    // window, so the switcher displayed a constant rather than a projection.
    for (const type of SCENARIO_LIST) {
      const result = extrapolateSingularityDateForScenario(type, 56.2, NOW);
      expect(result.clamped).toBe(false);
    }
  });

  it("flags a clamp when a degenerate input pushes the date out of range", () => {
    const result = extrapolateSingularityDateForScenario("base", 99.9, NOW);
    expect(result.clamped).toBe(true);
    expect(result.date.getTime()).toBeGreaterThan(NOW.getTime());
  });
});

describe("getAllScenarioEstimates", () => {
  it("returns one estimate per scenario with a countdown breakdown", () => {
    const estimates = getAllScenarioEstimates(56.2, NOW);
    expect(estimates).toHaveLength(3);

    for (const e of estimates) {
      expect(SCENARIO_LIST).toContain(e.scenario.type);
      expect(e.date).toBeInstanceOf(Date);
      expect(e.yearsRemaining).toBeGreaterThanOrEqual(0);
      expect(e.daysRemaining).toBeGreaterThanOrEqual(0);
      expect(e.daysRemaining).toBeLessThan(365);
      expect(typeof e.clamped).toBe("boolean");
    }
  });
});

describe("getSingularityEstimate", () => {
  it("returns a complete estimate", () => {
    const estimate = getSingularityEstimate("base", NOW);
    expect(estimate.date).toBeInstanceOf(Date);
    expect(estimate.sri).toBe(calculateSRI());
    expect(estimate.breakdown).toHaveLength(SINGULARITY_THRESHOLDS.length);
    expect(estimate.allScenarios).toHaveLength(3);
    expect(estimate.scenario).toBe("base");
    expect(["low", "medium", "high"]).toContain(estimate.fitQuality);
  });

  it("defaults to the base scenario", () => {
    expect(getSingularityEstimate(undefined, NOW).scenario).toBe("base");
  });

  it("describes the actual method, including the real point count", () => {
    const estimate = getSingularityEstimate("optimistic", NOW);
    // The old methodology string claimed a fit over 21 points while the maths
    // used 2. Assert the stated count matches what the fit consumed.
    expect(estimate.methodology).toContain(
      `${estimate.fit.points} data points`
    );
    expect(estimate.methodology).toContain("Optimistic");
    expect(estimate.methodology).toContain("least squares");
  });

  it("bases fit quality on goodness of fit", () => {
    const estimate = getSingularityEstimate("base", NOW);
    expect(estimate.fit.r2).toBeGreaterThan(0.9);
    expect(estimate.fitQuality).not.toBe("low");
  });
});

describe("a source that publishes an estimate", () => {
  it("stays reported when fetched automatically", () => {
    const today = NOW.toISOString().slice(0, 10);
    const live = new Map([
      ["ai_chip_price" as const, { verifiedAt: today, automated: true }],
    ]);
    const row = getSRIBreakdown(SINGULARITY_THRESHOLDS, live, NOW)
      .flatMap(d => d.metrics)
      .find(m => m.id === "ai_chip_price");

    expect(row).toMatchObject({ provenance: "reported", automated: true });
    expect(row?.confidence).toBeLessThanOrEqual(0.75);
    expect(getProvenanceMix(SINGULARITY_THRESHOLDS, live)).toEqual(
      getProvenanceMix()
    );
  });
});

describe("manual entries vs automated readings", () => {
  const METRIC: MetricId = "mmlu"; // declared "reported"
  const TODAY = "2026-08-12";

  const manual = new Map([[METRIC, { verifiedAt: TODAY, automated: false }]]);
  const automated = new Map([[METRIC, { verifiedAt: TODAY, automated: true }]]);

  it("does not let a hand-entered value claim to be measured", () => {
    // The whole point of the distinction: the owner typing a figure out of a
    // report has not turned that report into a measurement.
    const before = getProvenanceMix();
    const after = getProvenanceMix(SINGULARITY_THRESHOLDS, manual);

    expect(after.measured).toBe(before.measured);
    expect(after.reported).toBe(before.reported);
    expect(after.measuredWeightShare).toBe(before.measuredWeightShare);
  });

  it("does let an automated reading count as measured", () => {
    const before = getProvenanceMix();
    const after = getProvenanceMix(SINGULARITY_THRESHOLDS, automated);

    expect(after.measured).toBe(before.measured + 1);
  });

  it("still re-dates a hand-entered value, so its confidence stops decaying", () => {
    // A metric checked today is worth more than the same metric checked in
    // March, even when a human did the checking. Asserted per metric: the
    // index-level figure is rounded to one decimal, which one metric out of
    // many does not reliably move.
    const confidenceOf = (live: Parameters<typeof getSRIBreakdown>[1]) =>
      getSRIBreakdown(SINGULARITY_THRESHOLDS, live, NOW)
        .flatMap(d => d.metrics)
        .find(m => m.id === METRIC)!.confidence;

    expect(confidenceOf(manual)).toBeGreaterThan(confidenceOf(new Map()));
  });

  it("narrows the whole index when every metric is re-checked by hand", () => {
    const allManual = new Map(
      SINGULARITY_THRESHOLDS.flatMap(d =>
        d.metrics.map(
          m => [m.id, { verifiedAt: TODAY, automated: false }] as const
        )
      )
    );

    expect(
      dataUncertainty(SINGULARITY_THRESHOLDS, allManual, NOW)
    ).toBeLessThan(dataUncertainty(SINGULARITY_THRESHOLDS, new Map(), NOW));
  });

  it("trusts an automated reading more than a manual one of the same date", () => {
    const byHand = dataUncertainty(SINGULARITY_THRESHOLDS, manual, NOW);
    const byMachine = dataUncertainty(SINGULARITY_THRESHOLDS, automated, NOW);

    expect(byMachine).toBeLessThan(byHand);
  });

  it("reports the live date in the breakdown, not the compiled-in one", () => {
    // Showing a stale `verifiedAt` beside a value that was updated today —
    // while computing confidence from the new date — is the inconsistency
    // this field used to have.
    const row = getSRIBreakdown(SINGULARITY_THRESHOLDS, manual, NOW)
      .flatMap(d => d.metrics)
      .find(m => m.id === METRIC);

    expect(row?.verifiedAt).toBe(TODAY);
    expect(row?.manual).toBe(true);
    expect(row?.automated).toBe(false);
  });

  it("leaves untouched metrics on their compiled-in date", () => {
    const rows = getSRIBreakdown(SINGULARITY_THRESHOLDS, manual, NOW).flatMap(
      d => d.metrics
    );
    const other = rows.find(m => m.id !== METRIC);

    expect(other?.verifiedAt).not.toBe(TODAY);
    expect(other?.manual).toBe(false);
  });
});

describe("buildLiveMetrics", () => {
  it("defaults a row with no entryKind to automated", () => {
    // Rows written before manual entry existed carry no kind; treating them
    // as manual would silently downgrade every ingested value.
    const { live } = buildLiveMetrics([
      { metricId: "ai_chip_price", value: 1, fetchedAt: "2026-08-12" },
    ]);

    expect(live.get("ai_chip_price")?.automated).toBe(true);
  });

  it("carries the value through to the overlay", () => {
    const { overlay } = buildLiveMetrics([
      { metricId: "ai_chip_price", value: 42, fetchedAt: "2026-08-12" },
    ]);

    expect(overlay.get("ai_chip_price")).toBe(42);
  });

  it("marks a manual row as not automated", () => {
    const { live } = buildLiveMetrics([
      {
        metricId: "ai_chip_price",
        value: 1,
        fetchedAt: "2026-08-12",
        entryKind: "manual",
      },
    ]);

    expect(live.get("ai_chip_price")?.automated).toBe(false);
  });

  it("normalises a Date to an ISO day", () => {
    const { live } = buildLiveMetrics([
      {
        metricId: "ai_chip_price",
        value: 1,
        fetchedAt: new Date("2026-08-12T22:45:00Z"),
      },
    ]);

    expect(live.get("ai_chip_price")?.verifiedAt).toBe("2026-08-12");
  });
});
