import {describe, expect, it} from "vitest";
import {
  assignSequentialPriorities,
  dishInCategory,
  fetchNextDishPriority,
  firstCategoryId,
  isBlankPriority,
  moveId,
  nextPriorityAfter,
  sortByPriorityName,
  UNCATEGORIZED_ID,
} from "@/lib/menu-priority.ts";

describe("menu priority helpers", () => {
  it("starts at 1 when a category has no dishes", () => {
    expect(nextPriorityAfter(null)).toBe(1);
    expect(nextPriorityAfter(undefined)).toBe(1);
    expect(nextPriorityAfter("")).toBe(1);
  });

  it("increments the current max priority", () => {
    expect(nextPriorityAfter(0)).toBe(1);
    expect(nextPriorityAfter(7)).toBe(8);
  });

  it("assigns 1..n from visual order", () => {
    expect(assignSequentialPriorities(["a", "b", "c"])).toEqual([
      {id: "a", priority: 1},
      {id: "b", priority: 2},
      {id: "c", priority: 3},
    ]);
  });

  it("moves an id within a list", () => {
    expect(moveId(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(moveId(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
  });

  it("sorts by priority then name", () => {
    const rows = [
      {name: "Zebra", priority: 1},
      {name: "Apple", priority: 2},
      {name: "Mango", priority: 1},
    ].sort(sortByPriorityName);
    expect(rows.map((row) => row.name)).toEqual(["Mango", "Zebra", "Apple"]);
  });

  it("reads the first selected category id", () => {
    expect(firstCategoryId([{value: "category:drinks", label: "Drinks"}])).toBe(
      "category:drinks",
    );
    expect(firstCategoryId(["food"])).toBe("category:food");
    expect(firstCategoryId([])).toBeNull();
  });

  it("treats empty priority as blank", () => {
    expect(isBlankPriority("")).toBe(true);
    expect(isBlankPriority(null)).toBe(true);
    expect(isBlankPriority(0)).toBe(false);
    expect(isBlankPriority("3")).toBe(false);
  });

  it("matches dishes to a category or uncategorized bucket", () => {
    expect(
      dishInCategory({categories: [{id: "category:drinks"}]}, "category:drinks"),
    ).toBe(true);
    expect(dishInCategory({categories: []}, UNCATEGORIZED_ID)).toBe(true);
    expect(dishInCategory({categories: [{id: "category:drinks"}]}, UNCATEGORIZED_ID)).toBe(
      false,
    );
  });

  it("queries max priority for the first category", async () => {
    const calls: Array<{sql: string; vars?: Record<string, unknown>}> = [];
    const db = {
      query: async (sql: string, vars?: Record<string, unknown>) => {
        calls.push({sql, vars});
        return [[{max_value: 4}]];
      },
    };
    await expect(fetchNextDishPriority(db, [{value: "category:drinks"}])).resolves.toBe(5);
    expect(calls[0]?.sql).toContain("IN categories");
  });
});
