import {readFileSync} from "node:fs";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";
import {describe, expect, it} from "vitest";
import {isUnsoldProductsPrompt} from "@/lib/ai/product-query.ts";

describe("isUnsoldProductsPrompt", () => {
  it("matches unsold catalog prompts", () => {
    expect(isUnsoldProductsPrompt("Which products haven't sold in 60 days?")).toBe(true);
    expect(isUnsoldProductsPrompt("Show unsold dishes this month")).toBe(true);
  });

  it("does not treat voids or other sales reports as unsold products", () => {
    expect(isUnsoldProductsPrompt("voids for this month")).toBe(false);
    expect(isUnsoldProductsPrompt("Voids by reason this week")).toBe(false);
    expect(isUnsoldProductsPrompt("Sales summary for yesterday")).toBe(false);
  });
});

describe("AI report agent routing", () => {
  it("imports isUnsoldProductsPrompt so non-recipe prompts can be classified", () => {
    const agentSource = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "agent.ts"),
      "utf8",
    );
    expect(agentSource).toMatch(/\bisUnsoldProductsPrompt\b/);
    expect(agentSource).toMatch(
      /import\s*\{[^}]*\bisUnsoldProductsPrompt\b[^}]*\}\s*from\s*"@\/lib\/ai\/product-query\.ts"/s,
    );
  });
});
