import { describe, expect, it } from "vitest";
import { feedbackAnswerRows, formatFeedbackAnswer } from "@/lib/loyalty/feedback-form.ts";

describe("feedback answers", () => {
  it("formats yes/no, lists, and empty values", () => {
    expect(formatFeedbackAnswer({ id: "q", type: "yesno", label: "Again?" }, "yes")).toBe("Yes");
    expect(formatFeedbackAnswer({ id: "q", type: "multi", label: "Liked" }, ["Food", "Service"])).toBe("Food, Service");
    expect(formatFeedbackAnswer(undefined, "", { yes: "Yes", no: "No", empty: "—" })).toBe("—");
  });

  it("lists every form field and keeps leftover answers", () => {
    const rows = feedbackAnswerRows(
      {
        fields: [
          { id: "stars", type: "stars", label: "Rating" },
          { id: "note", type: "textarea", label: "Comment" },
        ],
      },
      { stars: 5, note: "Great meal", extra: "kept" },
    );
    expect(rows.map((row) => row.label)).toEqual(["Rating", "Comment", "extra"]);
    expect(rows[1].value).toBe("Great meal");
  });
});
