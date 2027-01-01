import {describe, expect, test} from "vitest";
import {
  applyNavChromeBackground,
  generateNavChromeGradient,
  navChromeBackgroundValue,
  navChromeImagesOf,
  normalizeNavChromeImage,
  resetNavChromeRotation,
} from "@/lib/nav-chrome.ts";

const channels: Record<string, string> = {
  "--primary": "0 70 254",
  "--info": "48 198 232",
  "--warning": "255 165 20",
  "--success": "61 229 103",
  "--surface": "250 250 250",
};

describe("nav chrome backgrounds", () => {
  test("accepts local paths and https images", () => {
    expect(normalizeNavChromeImage("/default-image.png")).toBe("/default-image.png");
    expect(normalizeNavChromeImage("https://cdn.example.com/rail.jpg")).toBe("https://cdn.example.com/rail.jpg");
    expect(normalizeNavChromeImage("javascript:alert(1)")).toBeNull();
    expect(normalizeNavChromeImage("//evil.example/x.png")).toBeNull();
  });

  test("builds a gradient from the current primary and palette colors", () => {
    const gradient = generateNavChromeGradient(() => 0.2, (name) => channels[name] || "");
    expect(gradient.startsWith("linear-gradient(")).toBe(true);
    expect(gradient).toContain("rgb(0 70 254 /");
    expect(gradient).toMatch(/rgb\((48 198 232|255 165 20|61 229 103|250 250 250) \//);
  });

  test("rotates from the gradient through each configured image", () => {
    resetNavChromeRotation();
    const images = ["/default-image.png", "/pwa-192.png"];
    expect(applyNavChromeBackground("/loyalty/customers", images, () => 0.1)).toContain("linear-gradient(");
    expect(applyNavChromeBackground("/loyalty/whatsapp", images, () => 0.1)).toBe('url("/default-image.png")');
    expect(applyNavChromeBackground("/loyalty/program", images, () => 0.1)).toBe('url("/pwa-192.png")');
    expect(applyNavChromeBackground("/settings", images, () => 0.1)).toContain("linear-gradient(");
  });

  test("keeps one slide when a section index redirects to its first page", () => {
    resetNavChromeRotation();
    const images = ["/default-image.png", "/pwa-192.png"];
    expect(applyNavChromeBackground("/settings", images, () => 0.1)).toContain("linear-gradient(");
    expect(applyNavChromeBackground("/loyalty", images, () => 0.1)).toBe('url("/default-image.png")');
    expect(applyNavChromeBackground("/loyalty/customers", images, () => 0.1)).toBe('url("/default-image.png")');
    expect(applyNavChromeBackground("/loyalty/whatsapp", images, () => 0.1)).toBe('url("/pwa-192.png")');
  });

  test("does not rotate on the first section-index load", () => {
    resetNavChromeRotation();
    const images = ["/default-image.png"];
    expect(applyNavChromeBackground("/loyalty", images, () => 0.1)).toContain("linear-gradient(");
    expect(applyNavChromeBackground("/loyalty/customers", images, () => 0.1)).toContain("linear-gradient(");
  });

  test("reapplying the same screen keeps the chosen slide", () => {
    resetNavChromeRotation();
    const images = ["/default-image.png"];
    const first = applyNavChromeBackground("/settings", images, () => 0.1);
    expect(applyNavChromeBackground("/settings", images, () => 0.9)).toBe(first);
  });

  test("drops invalid and duplicate image entries", () => {
    expect(navChromeImagesOf(["/a.png", "nope", "/a.png", "https://cdn.example.com/b.png"])).toEqual([
      "/a.png",
      "https://cdn.example.com/b.png",
    ]);
    expect(navChromeBackgroundValue(["/a.png"], 1, () => 0.3, (name) => channels[name] || "")).toBe('url("/a.png")');
  });
});
