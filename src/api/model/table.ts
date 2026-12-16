import { ID, Name, Priority } from "@/api/model/common.ts";
import { Category } from "@/api/model/category.ts";
import { PaymentType } from "@/api/model/payment_type.ts";
import { OrderType } from "@/api/model/order_type.ts";
import { Floor } from "@/api/model/floor.ts";
import { DateTime } from "surrealdb";

export interface Table extends ID, Name, Priority {
  number: string
  capacity?: number
  ask_for_covers?: boolean
  allow_multiple_orders?: boolean

  background?: string
  color?: string
  /** Cover-fit background image bytes for the table shape. */
  background_image?: ArrayBuffer | Uint8Array | number[] | string | null
  background_image_mime?: string | null

  height?: number
  width?: number
  x?: number
  y?: number
  /** Shape token (square|rounded|circle|pill|oval|diamond|hexagon) or legacy Tailwind radius class. */
  rounded?: string

  floor?: Floor

  categories?: Category[]
  order_types?: OrderType[]
  payment_types?: PaymentType[]

  is_block?: boolean
  block_source?: string

  is_locked?: boolean
  locked_at?: DateTime
  locked_by?: string

  deleted_at?: DateTime
}

/** Opacity of the solid `background` color layered over a table background image. */
export const TABLE_BG_IMAGE_OVERLAY_OPACITY = 0.55;

export const TABLE_FETCHES = ['floor', 'categories', 'payment_types', 'order_types'];
