import {describe, expect, it} from "vitest";
import {automationPromptNeedsCheck} from "@/lib/notifications/run-prompt.ts";

describe("automationPromptNeedsCheck", () => {
  it("requires a check for a new custom prompt", () => {
    expect(automationPromptNeedsCheck({
      action: "run_prompt",
      prompt: "Summarize today's voids",
    })).toBe(true);
  });

  it("skips a check when the saved prompt is unchanged", () => {
    expect(automationPromptNeedsCheck({
      action: "run_prompt",
      prompt: "Summarize today's voids",
      existingAction: "run_prompt",
      existingPrompt: "Summarize today's voids",
    })).toBe(false);
  });

  it("requires a check when the saved prompt changes", () => {
    expect(automationPromptNeedsCheck({
      action: "run_prompt",
      prompt: "Summarize today's voids and low stock",
      existingAction: "run_prompt",
      existingPrompt: "Summarize today's voids",
    })).toBe(true);
  });

  it("does not require a check for other actions", () => {
    expect(automationPromptNeedsCheck({
      action: "send_message",
      prompt: "",
    })).toBe(false);
  });

  it("requires a check for a new propose_write prompt", () => {
    expect(automationPromptNeedsCheck({
      action: "propose_write",
      prompt: "Create a lunch discount",
    })).toBe(true);
  });
});
