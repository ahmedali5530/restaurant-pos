import { ID, Name, Priority } from "@/api/model/common.ts";
import {DateTime} from "surrealdb";

export interface Floor extends ID, Name, Priority {
  background?: string
  /** Tiled floor-plan background image bytes. */
  background_image?: ArrayBuffer | Uint8Array | number[] | string | null
  background_image_mime?: string | null
  color?: string

  deleted_at?: DateTime
}

/** Tile size for floor background images (CSS background-size). */
export const FLOOR_BG_IMAGE_TILE_PX = 100;
/** Opacity of the tiled floor background image over the solid color. */
export const FLOOR_BG_IMAGE_OPACITY = 0.4;

const ALLOWED_FLOOR_BG_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
]);

export const isAllowedFloorBackgroundMime = (mime: string): boolean =>
  ALLOWED_FLOOR_BG_MIME.has(mime);
