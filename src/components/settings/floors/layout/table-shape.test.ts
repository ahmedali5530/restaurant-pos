import {describe, expect, it} from "vitest";
import {
  normalizeTableShape,
  resolveTableShapeStyles,
  tableShapeClipPath,
  tableShapeRadiusClass,
} from "@/components/settings/floors/layout/table-shape.ts";

describe("normalizeTableShape", () => {
  it("maps legacy Tailwind classes", () => {
    expect(normalizeTableShape("rounded-none")).toBe("square");
    expect(normalizeTableShape("rounded-xl")).toBe("rounded");
    expect(normalizeTableShape("rounded-full")).toBe("circle");
  });

  it("accepts tokens and aliases", () => {
    expect(normalizeTableShape("pill")).toBe("pill");
    expect(normalizeTableShape("ellipse")).toBe("oval");
    expect(normalizeTableShape("rhombus")).toBe("diamond");
    expect(normalizeTableShape("hex")).toBe("hexagon");
  });

  it("defaults unknown values to square", () => {
    expect(normalizeTableShape("")).toBe("square");
    expect(normalizeTableShape("nope")).toBe("square");
  });
});

describe("resolveTableShapeStyles", () => {
  it("uses radius classes for legacy shapes", () => {
    expect(tableShapeRadiusClass("square")).toBe("rounded-none");
    expect(tableShapeRadiusClass("circle")).toBe("rounded-full");
    expect(tableShapeClipPath("circle")).toBeUndefined();
  });

  it("uses clip-path for geometric shapes", () => {
    const oval = resolveTableShapeStyles("oval");
    expect(oval.clipPath).toContain("ellipse");
    const diamond = resolveTableShapeStyles("diamond");
    expect(diamond.clipPath).toContain("polygon");
    const hex = resolveTableShapeStyles("hexagon");
    expect(hex.clipPath).toContain("polygon");
  });
});
