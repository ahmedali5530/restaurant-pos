/** Semantic table shape tokens stored on floor_table.rounded. */

export const TABLE_SHAPE_TOKENS = [
  "square",
  "rounded",
  "circle",
  "pill",
  "oval",
  "diamond",
  "hexagon",
] as const;

export type TableShapeToken = (typeof TABLE_SHAPE_TOKENS)[number];

const LEGACY_TO_TOKEN: Record<string, TableShapeToken> = {
  "rounded-none": "square",
  "rounded-xl": "rounded",
  "rounded-full": "circle",
  "": "square",
};

const CLIP_PATHS: Partial<Record<TableShapeToken, string>> = {
  oval: "ellipse(50% 50% at 50% 50%)",
  diamond: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
  hexagon: "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)",
};

/** Normalize legacy Tailwind classes or unknown values to a shape token. */
export function normalizeTableShape(value: unknown): TableShapeToken {
  const raw = String(value ?? "").trim().toLowerCase();
  if (!raw) return "square";
  if ((TABLE_SHAPE_TOKENS as readonly string[]).includes(raw)) {
    return raw as TableShapeToken;
  }
  if (LEGACY_TO_TOKEN[raw]) return LEGACY_TO_TOKEN[raw];
  // Common aliases from AI / CSV
  if (raw === "rectangle" || raw === "rect" || raw === "box") return "square";
  if (raw === "round" || raw === "rounded-corners") return "rounded";
  if (raw === "circular" || raw === "disk") return "circle";
  if (raw === "capsule" || raw === "stadium") return "pill";
  if (raw === "ellipse" || raw === "elliptical") return "oval";
  if (raw === "rhombus" || raw === "kite") return "diamond";
  if (raw === "hex" || raw === "hexa") return "hexagon";
  return "square";
}

/** Tailwind radius class for radius-based shapes (empty when clip-path is used). */
export function tableShapeRadiusClass(shape: TableShapeToken): string {
  switch (shape) {
    case "square":
      return "rounded-none";
    case "rounded":
      return "rounded-xl";
    case "circle":
    case "pill":
      return "rounded-full";
    default:
      return "rounded-none";
  }
}

export function tableShapeClipPath(shape: TableShapeToken): string | undefined {
  return CLIP_PATHS[shape];
}

export function resolveTableShapeStyles(rounded: unknown): {
  shape: TableShapeToken;
  className: string;
  clipPath?: string;
} {
  const shape = normalizeTableShape(rounded);
  return {
    shape,
    className: tableShapeRadiusClass(shape),
    clipPath: tableShapeClipPath(shape),
  };
}
