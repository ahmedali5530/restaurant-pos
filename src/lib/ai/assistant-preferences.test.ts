import {afterEach, beforeEach, describe, expect, it} from "vitest";
import {
  loadAssistantPreferences,
  saveAssistantPreferences,
} from "@/lib/ai/assistant-preferences.ts";

const memory = new Map<string, string>();

const localStorageMock = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memory.set(key, value);
  },
  removeItem: (key: string) => {
    memory.delete(key);
  },
  clear: () => memory.clear(),
};

describe("assistant preferences", () => {
  beforeEach(() => {
    memory.clear();
    Object.defineProperty(globalThis, "localStorage", {
      value: localStorageMock,
      configurable: true,
    });
  });

  afterEach(() => {
    memory.clear();
  });

  it("defaults pinned to false", () => {
    expect(loadAssistantPreferences("user:1")).toEqual({
      personaId: "analyst",
      deepResearch: false,
      pinned: false,
    });
  });

  it("persists pinned with the other assistant preferences", () => {
    saveAssistantPreferences("user:1", {
      personaId: "guide",
      deepResearch: true,
      pinned: true,
    });

    expect(loadAssistantPreferences("user:1")).toEqual({
      personaId: "guide",
      deepResearch: true,
      pinned: true,
    });
  });

  it("treats a missing pinned field as unpinned", () => {
    localStorage.setItem(
      "posr.aiAssistant.prefs.user:1",
      JSON.stringify({personaId: "brief", deepResearch: false}),
    );

    expect(loadAssistantPreferences("user:1").pinned).toBe(false);
  });
});
