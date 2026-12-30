import { ID, Name } from "@/api/model/common.ts";

export interface Customer extends ID, Name{
  address?: string
  email?: string
  lat?: number
  lng?: number
  phone?: string | number
  secondary_address?: string
  postal_code?: number
  points?: number
  tags?: string[]
  card_number?: string | null
  groups?: Array<string | { id: string; name?: string; slug?: string }>
  marketing_opt_in?: boolean | null
}
