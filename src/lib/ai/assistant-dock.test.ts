import {describe, expect, it} from "vitest";
import {assistantDockMode} from "@/lib/ai/assistant-dock.ts";

describe("assistantDockMode", () => {
  it("is inactive unless the panel is pinned and open", () => {
    expect(assistantDockMode(false, true, false, false)).toBeNull();
    expect(assistantDockMode(true, false, false, false)).toBeNull();
  });

  it("uses docked, expanded, and fullscreen widths", () => {
    expect(assistantDockMode(true, true, false, false)).toBe("docked");
    expect(assistantDockMode(true, true, true, false)).toBe("expanded");
    expect(assistantDockMode(true, true, true, true)).toBe("full");
  });
});
