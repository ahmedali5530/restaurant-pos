import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { DateTime } from "luxon";
import type { Dayjs } from "dayjs";
import { Tables } from "@/api/db/tables.ts";
import { useDB } from "@/api/db/db.ts";
import type { Customer } from "@/api/model/customer.ts";
import type { Reservation } from "@/api/model/reservation.ts";
import type { Table } from "@/api/model/table.ts";
import { Modal } from "@/components/common/react-aria/modal.tsx";
import { Input } from "@/components/common/input/input.tsx";
import { Button } from "@/components/common/input/button.tsx";
import { ReactSelect } from "@/components/common/input/custom.react.select.tsx";
import { DateTimePicker, jsDateToDayjs } from "@/components/common/antd/datetime.picker.tsx";
import { toJsDate, toLuxonDateTime } from "@/lib/datetime.ts";
import { qualifiedRecordId } from "@/lib/loyalty/groups.ts";
import { reservationRecordId } from "@/lib/reservations/overlap.ts";
import { saveReservation } from "@/lib/reservations/save.ts";

type Option = { label: string; value: string };

interface Props {
  open: boolean;
  data?: Reservation;
  onClose: () => void;
}

export const ReservationForm = ({ open, data, onClose }: Props) => {
  const { t } = useTranslation(["reservations", "common", "validation"]);
  const db = useDB();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [partySize, setPartySize] = useState("2");
  const [startsAt, setStartsAt] = useState<Dayjs | null>(null);
  const [duration, setDuration] = useState("90");
  const [notes, setNotes] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [tableId, setTableId] = useState("");
  const [customers, setCustomers] = useState<Option[]>([]);
  const [tables, setTables] = useState<Option[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(data?.name ?? "");
    setPhone(data?.phone != null ? String(data.phone) : "");
    setPartySize(String(data?.party_size ?? 2));
    setStartsAt(data?.starts_at ? jsDateToDayjs(toJsDate(data.starts_at)) : jsDateToDayjs(DateTime.now().plus({ hours: 1 }).startOf("hour").toJSDate()));
    setDuration(String(data?.duration_minutes ?? 90));
    setNotes(data?.notes ?? "");
    setCustomerId(data?.customer ? qualifiedRecordId("customer", data.customer) : "");
    setTableId(data?.table ? reservationRecordId(data.table) : "");
    void (async () => {
      const [customerRows] = await db.query(`SELECT id, name, phone FROM ${Tables.customers} ORDER BY name`);
      const [tableRows] = await db.query(`SELECT id, name, number FROM ${Tables.tables} ORDER BY name`);
      setCustomers((Array.isArray(customerRows) ? customerRows as Customer[] : []).map((row) => ({
        value: qualifiedRecordId("customer", row.id),
        label: `${row.name || row.id}${row.phone ? ` · ${row.phone}` : ""}`,
      })));
      setTables((Array.isArray(tableRows) ? tableRows as Table[] : []).map((row) => ({
        value: qualifiedRecordId("floor_table", row.id),
        label: row.name || row.number || String(row.id),
      })));
    })().catch(() => {
      setCustomers([]);
      setTables([]);
    });
  }, [open, data]);

  const save = async () => {
    if (!name.trim()) {
      toast.error(t("validation:required"));
      return;
    }
    if (!startsAt) {
      toast.error(t("form.whenRequired"));
      return;
    }
    setSaving(true);
    try {
      await saveReservation(db, {
        id: data?.id ? reservationRecordId(data.id) : undefined,
        customer: customerId || undefined,
        name,
        phone,
        party_size: Number(partySize),
        starts_at: startsAt.toDate(),
        duration_minutes: Number(duration) || 90,
        table: tableId || undefined,
        status: data?.status ?? "pending",
        source: data?.source ?? "staff",
        notes,
      });
      toast.success(t("common:actions.save"));
      onClose();
    } catch (error) {
      const code = (error as { code?: string; message?: string }).code || (error as Error).message;
      toast.error(code === "TABLE_OVERLAP" ? t("form.overlap") : t("form.saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={data ? t("form.update", { name: data.name }) : t("form.create")}
      size="lg"
    >
      <div className="mb-4">
        <Input label={t("columns.name")} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </div>
      <div className="mb-4">
        <Input label={t("columns.phone")} value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <div className="mb-4">
        <Input label={t("columns.party")} value={partySize} onChange={(e) => setPartySize(e.target.value)} />
      </div>
      <div className="mb-4">
        <DateTimePicker label={t("columns.when")} value={startsAt} onChange={setStartsAt} />
      </div>
      <div className="mb-4">
        <Input label={t("form.duration")} value={duration} onChange={(e) => setDuration(e.target.value)} />
      </div>
      <div className="mb-4">
        <label className="form-label">{t("form.customer")}</label>
        <ReactSelect
          isClearable
          value={customers.find((option) => option.value === customerId) ?? null}
          onChange={(option) => {
            const next = option as Option | null;
            setCustomerId(next?.value ?? "");
            if (next && !name.trim()) {
              const matched = next.label.split(" · ")[0];
              if (matched) setName(matched);
            }
          }}
          options={customers}
          placeholder={t("form.customerPlaceholder")}
        />
      </div>
      <div className="mb-4">
        <label className="form-label">{t("columns.table")}</label>
        <ReactSelect
          isClearable
          value={tables.find((option) => option.value === tableId) ?? null}
          onChange={(option) => setTableId((option as Option | null)?.value ?? "")}
          options={tables}
          placeholder={t("form.tablePlaceholder")}
        />
      </div>
      <div className="mb-4">
        <Input label={t("form.notes")} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <Button variant="primary" filled isLoading={saving} onClick={() => void save()}>
        {t("common:actions.save")}
      </Button>
    </Modal>
  );
};

export const reservationWhenLabel = (value: unknown) =>
  toLuxonDateTime(value as any).toFormat("yyyy-MM-dd HH:mm");
