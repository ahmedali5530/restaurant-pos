import type {CSSProperties} from "react";

export function normalizeHexColor(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed;
}

export function menuTileStyle(input: {
  color?: string | null;
  background?: string | null;
}): CSSProperties | undefined {
  const color = normalizeHexColor(input.color);
  const background = normalizeHexColor(input.background);
  if (!color && !background) return undefined;
  return {
    ...(background ? {background} : {}),
    ...(color ? {color} : {}),
  };
}
