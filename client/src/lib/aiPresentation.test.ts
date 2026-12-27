import { describe, expect, it } from "vitest";
import { getFrontierModels } from "./aiPresentation";

describe("getFrontierModels", () => {
  it("reads the ARC-AGI-2 display score from the SRI source of truth", () => {
    const arc = getFrontierModels().find(model => model.bench === "ARC-AGI-2");
    expect(arc).toMatchObject({ name: "GPT-6.2", score: 95.8 });
  });
});
