import {describe, expect, it} from "vitest";
import {
  collectConversationTables,
  conversationSheetRows,
  extractGfmTables,
} from "@/lib/ai/assistant-export.ts";
import type {AssistantDisplayEntry} from "@/lib/ai/assistant-conversation.storage.ts";

describe("extractGfmTables", () => {
  it("parses a markdown table and skips the separator row", () => {
    const markdown = [
      "Sales today",
      "",
      "| Dish | Qty |",
      "| --- | ---: |",
      "| Tea | 4 |",
      "| Soup | 2 |",
      "",
      "Done.",
    ].join("\n");

    expect(extractGfmTables(markdown)).toEqual([
      {
        headers: ["Dish", "Qty"],
        rows: [
          ["Tea", "4"],
          ["Soup", "2"],
        ],
      },
    ]);
  });

  it("returns every table in the same answer", () => {
    const markdown = [
      "| A | B |",
      "| --- | --- |",
      "| 1 | 2 |",
      "",
      "| C |",
      "| --- |",
      "| 3 |",
    ].join("\n");

    expect(extractGfmTables(markdown)).toHaveLength(2);
  });
});

describe("conversation export rows", () => {
  const entries: AssistantDisplayEntry[] = [
    {role: "user", content: "Show sales"},
    {
      role: "assistant",
      content: "| Item | Total |\n| --- | --- |\n| Lunch | 120 |",
    },
    {role: "system", content: "Applied: 1 created/updated, 0 failed, 0 skipped."},
  ];

  it("builds a Role / Message sheet", () => {
    expect(conversationSheetRows(entries)).toEqual([
      ["Role", "Message"],
      ["user", "Show sales"],
      ["assistant", "| Item | Total |\n| --- | --- |\n| Lunch | 120 |"],
      ["system", "Applied: 1 created/updated, 0 failed, 0 skipped."],
    ]);
  });

  it("collects tables from assistant answers only", () => {
    expect(collectConversationTables(entries)).toEqual([
      {headers: ["Item", "Total"], rows: [["Lunch", "120"]]},
    ]);
  });
});
