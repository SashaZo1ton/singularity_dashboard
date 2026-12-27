import { describe, expect, it } from "vitest";
import { getFeedConnectionState } from "./feedConnection";

describe("getFeedConnectionState", () => {
  it("labels an unresolved first query as loading rather than offline", () => {
    expect(
      getFeedConnectionState({
        isLoading: true,
        hasData: false,
        hasError: false,
      })
    ).toBe("loading");
  });

  it("reports live after a successful query and offline after an error", () => {
    expect(
      getFeedConnectionState({
        isLoading: false,
        hasData: true,
        hasError: false,
      })
    ).toBe("live");
    expect(
      getFeedConnectionState({
        isLoading: false,
        hasData: false,
        hasError: true,
      })
    ).toBe("offline");
  });
});
