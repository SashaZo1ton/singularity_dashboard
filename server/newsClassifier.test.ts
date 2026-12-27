import { describe, it, expect } from "vitest";
import {
  classifyItem,
  countCategoryMatches,
  detectCategory,
  isNoiseArticle,
  isRelevantToFeedCategory,
  resolveCategory,
} from "./newsClassifier";

/**
 * These keyword tables decide what reaches the feed and how it is labelled.
 * They shipped with no coverage at all.
 */

describe("isNoiseArticle", () => {
  it.each([
    ["Best gifts for the developer in your life", ""],
    ["Save $200 on this gaming laptop", ""],
    ["Review: the new iPhone camera", ""],
    ["The best robot vacuum for pet hair", ""],
  ])("rejects consumer/commerce content: %s", (title, summary) => {
    expect(isNoiseArticle(title, summary)).toBe(true);
  });

  it.each([
    ["DeepMind publishes a new protein folding result", ""],
    ["ITER completes vacuum vessel module installation", ""],
    ["Quantinuum demonstrates error-corrected logical qubits", ""],
  ])("keeps research content: %s", (title, summary) => {
    expect(isNoiseArticle(title, summary)).toBe(false);
  });

  it("matches against the summary, not only the title", () => {
    expect(
      isNoiseArticle("A perfectly reasonable headline", "Use this promo code")
    ).toBe(true);
  });

  it("is case insensitive", () => {
    expect(isNoiseArticle("BEST GIFTS FOR GAMERS", "")).toBe(true);
  });
  it("filters consumer hardware and entertainment posts even when they mention AI", () => {
    expect(
      isNoiseArticle(
        "Have a laugh at AI\x27s expense by roleplaying as a chatbot",
        "A light entertainment prompt for consumers"
      )
    ).toBe(true);
    expect(
      isNoiseArticle(
        "AMD Ryzen 7 7700X3D vs Ryzen 7 7800X3D faceoff",
        "A consumer gaming CPU comparison"
      )
    ).toBe(true);
    expect(
      isNoiseArticle(
        "This week on Tom\x27s Hardware Premium",
        "A paid editorial digest"
      )
    ).toBe(true);
    expect(
      isNoiseArticle(
        "SK hynix runs out of replacement SSDs",
        "A consumer warranty clause dispute"
      )
    ).toBe(true);

    expect(
      isNoiseArticle(
        "Futuristic mosquito-zapping laser now available to buy",
        "A consumer gadget demonstration"
      )
    ).toBe(true);
  });
  it("filters tutorials and speculative stock coverage while preserving research", () => {
    expect(
      isNoiseArticle(
        "Fine-Tuning Tool-Calling LLMs: A Complete Guide",
        "A tutorial for developers"
      )
    ).toBe(true);
    expect(
      isNoiseArticle(
        "Nvidia stock bet produces a windfall",
        "A market filing analysis"
      )
    ).toBe(true);
    expect(
      isNoiseArticle(
        "White House authorizes hack-back operations",
        "generic cybercrime policy"
      )
    ).toBe(true);
    expect(
      isNoiseArticle(
        "Intel says PC market is a tale of two kingdoms",
        "mainstream and enthusiast sockets"
      )
    ).toBe(true);
    expect(
      isNoiseArticle(
        "So much solar: Every US power plant that went online this year",
        ""
      )
    ).toBe(true);
    expect(
      isNoiseArticle(
        "NVIDIA releases a datacenter GPU architecture",
        "The accelerator targets AI training"
      )
    ).toBe(false);
  });
});

describe("detectCategory", () => {
  it.each([
    ["OpenAI releases a new large language model", "ai"],
    ["IBM doubles its logical qubit count", "quantum"],
    ["Figure AI ships a humanoid robot to a customer", "robotics"],
    ["Tokamak sustains plasma confinement for 20 minutes", "fusion"],
    ["NVIDIA announces a new datacenter GPU", "compute"],
    ["Researchers demonstrate a prompt injection attack", "cybersecurity"],
  ])("classifies %s as %s", (title, expected) => {
    expect(detectCategory(title, "")).toBe(expected);
  });

  it("falls back to general when nothing matches", () => {
    expect(detectCategory("A note on medieval pottery glazes", "")).toBe(
      "general"
    );
  });

  it("picks the category with the most matches, not the first hit", () => {
    // Mentions one compute term but several quantum ones.
    const title = "Quantum computer with new qubits achieves quantum advantage";
    expect(detectCategory(title, "runs on a GPU cluster")).toBe("quantum");
  });

  it("reads the summary as well as the title", () => {
    expect(
      detectCategory("An interesting result", "a new tokamak record")
    ).toBe("fusion");
  });
});

describe("countCategoryMatches", () => {
  it("counts distinct keyword hits", () => {
    expect(countCategoryMatches("qubit and quantum computing", "quantum")).toBe(
      2
    );
  });

  it("returns 0 when nothing matches", () => {
    expect(countCategoryMatches("nothing relevant here", "fusion")).toBe(0);
  });
});

describe("resolveCategory", () => {
  it("trusts a category-specific feed by default", () => {
    // An arXiv robotics item that happens to mention a GPU stays robotics.
    expect(resolveCategory("robotics", "Training a policy on a GPU", "")).toBe(
      "robotics"
    );
  });

  it("keeps the feed category when detection finds nothing specific", () => {
    expect(resolveCategory("fusion", "Quarterly programme update", "")).toBe(
      "fusion"
    );
  });

  it("overrides only on a clearly stronger signal for another domain", () => {
    const title = "Quantum computer reaches quantum advantage with new qubits";
    expect(resolveCategory("compute", title, "")).toBe("quantum");
  });

  it("does not override on a single incidental mention", () => {
    expect(
      resolveCategory("fusion", "Reactor control uses a neural network", "")
    ).toBe("fusion");
  });

  it("uses pure keyword detection for a general feed", () => {
    expect(
      resolveCategory("general", "Humanoid robot enters mass production", "")
    ).toBe("robotics");
  });

  it("leaves a general-feed item general when nothing matches", () => {
    expect(
      resolveCategory("general", "Notes on Ordovician trilobites", "")
    ).toBe("general");
  });
});

describe("isRelevantToFeedCategory", () => {
  it("keeps AI and robot incidents from cybersecurity feeds", () => {
    expect(
      isRelevantToFeedCategory(
        "cybersecurity",
        "Researchers disclose a prompt injection in an AI agent",
        ""
      )
    ).toBe(true);
    expect(
      isRelevantToFeedCategory(
        "cybersecurity",
        "Grok used to create deepfake imagery",
        ""
      )
    ).toBe(true);
    expect(
      isRelevantToFeedCategory(
        "cybersecurity",
        "Robot vulnerability exposes warehouse fleet controls",
        ""
      )
    ).toBe(true);
  });

  it("rejects generic cybercrime from cybersecurity feeds", () => {
    expect(
      isRelevantToFeedCategory(
        "cybersecurity",
        "Government authorizes hack-back operations against cybercrime groups",
        ""
      )
    ).toBe(false);
    expect(
      isRelevantToFeedCategory(
        "cybersecurity",
        "Router botnet turns devices into traffic relays",
        ""
      )
    ).toBe(false);
  });
});

describe("whole-word matching", () => {
  it.each([
    "How language models influence scientific conflict",
    "Inflation and the cost of training frontier models",
    "Old-fashioned optimisers still win",
  ])("does not mistake part of a word for a noise keyword: %s", title => {
    expect(isNoiseArticle(title, "")).toBe(false);
  });

  it("still drops real sports and gadget coverage", () => {
    expect(isNoiseArticle("NFL teams try smart helmets", "")).toBe(true);
    expect(isNoiseArticle("Galaxy S25 deals", "")).toBe(true);
    expect(isNoiseArticle("Save $200 today", "")).toBe(true);
  });

  it("does not see domains inside unrelated words", () => {
    const text = "Significant literature on artificial intelligence imaging";
    expect(countCategoryMatches(text, "fusion")).toBe(0);
    expect(countCategoryMatches(text, "compute")).toBe(0);
    expect(countCategoryMatches(text, "ai")).toBe(1);
  });

  it("accepts plurals, versions and hyphenated forms", () => {
    expect(countCategoryMatches("GPUs", "compute")).toBe(1);
    expect(countCategoryMatches("GPT4 and LLM-based tools", "ai")).toBe(2);
    expect(countCategoryMatches("ChatGPT", "ai")).toBe(1);
  });
});

describe("classifyItem — only index topics reach the feed", () => {
  it.each([
    [
      "ieee_spectrum",
      "general",
      "IEEE Commemorates 150 Years of the Telephone",
    ],
    [
      "ars_technica_science",
      "general",
      "Hundreds of papers include random data",
    ],
    ["eetimes", "compute", "What Do You Want to Build This Holiday?"],
    ["world_nuclear_news", "fusion", "Installation of Bailong 2 containment"],
    ["world_nuclear_news", "fusion", "Argentina seeks SMR developers"],
    ["techcrunch", "ai", "Are we in the middle of the next crypto war?"],
  ] as const)("drops from %s (%s): %s", (source, category, title) => {
    expect(classifyItem(source, category, title, "")).toBeNull();
  });

  it.each([
    ["phys_org", "fusion", "Tokamak edge transition explained", "fusion"],
    ["world_nuclear_news", "fusion", "AI speeds up plant design", "ai"],
    [
      "ars_technica_science",
      "general",
      "A robot that folds laundry",
      "robotics",
    ],
    ["techcrunch", "ai", "Nvidia ships a new GPU", "compute"],
    ["phys_org", "quantum", "Quantum bottleneck breaks open", "quantum"],
    ["openai", "ai", "Animating worlds", "ai"],
  ] as const)(
    "files from %s (%s): %s as %s",
    (source, feed, title, expected) => {
      expect(classifyItem(source, feed, title, "")).toBe(expected);
    }
  );
});
