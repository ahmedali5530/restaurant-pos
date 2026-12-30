import { ID } from "@/api/model/common.ts";
import { Customer } from "@/api/model/customer.ts";
import { Table } from "@/api/model/table.ts";

export type ReservationStatus = "pending" | "confirmed" | "seated" | "cancelled" | "no_show";
export type ReservationSource = "staff" | "whatsapp";

export interface Reservation extends ID {
  customer?: string | Customer | null;
  name: string;
  phone?: string | null;
  party_size: number;
  starts_at: string;
  duration_minutes?: number;
  table?: string | Table | null;
  status: ReservationStatus;
  source: ReservationSource;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}
