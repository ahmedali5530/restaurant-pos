import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { createColumnHelper } from "@tanstack/react-table";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBan, faCheck, faChair, faPencil, faPlus, faUserSlash } from "@fortawesome/free-solid-svg-icons";
import { Tables } from "@/api/db/tables.ts";
import useApi, { SettingsData } from "@/api/db/use.api.ts";
import { useDB } from "@/api/db/db.ts";
import type { Reservation, ReservationStatus } from "@/api/model/reservation.ts";
import { TableComponent } from "@/components/common/table/table.tsx";
import { Button } from "@/components/common/input/button.tsx";
import { IconTooltipButton } from "@/components/common/input/icon.tooltip.button.tsx";
import { ReservationForm, reservationWhenLabel } from "@/components/reservations/reservation.form.tsx";
import { reservationRecordId } from "@/lib/reservations/overlap.ts";
import { setReservationStatus } from "@/lib/reservations/save.ts";
import { notifyReservationGuest } from "@/lib/reservations/notify.ts";
import { useSecurity } from "@/hooks/useSecurity.ts";
import { getAccessRuleChildLabel } from "@/lib/access.rules.i18n.ts";

const tableLabel = (row: Reservation) => {
  const table = row.table;
  if (!table) return "—";
  if (typeof table === "object") return table.name || table.number || reservationRecordId(table) || "—";
  return String(table);
};

export const ReservationsList = () => {
  const { t } = useTranslation(["reservations", "common"]);
  const db = useDB();
  const { protectAction } = useSecurity();
  const loadHook = useApi<SettingsData<Reservation>>(Tables.reservations, [], ["starts_at asc"], 0, 99999, ["customer", "table"]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Reservation | undefined>();
  const columnHelper = createColumnHelper<Reservation>();

  const applyStatus = async (row: Reservation, status: ReservationStatus) => {
    try {
      await setReservationStatus(db, row, status);
      if ((status === "confirmed" || status === "cancelled") && row.source === "whatsapp") {
        await notifyReservationGuest(reservationRecordId(row.id), status).catch(() => undefined);
      }
      toast.success(t(`status.${status}`));
      loadHook.fetchData();
    } catch (error) {
      const code = (error as { code?: string; message?: string }).code || (error as Error).message;
      toast.error(code === "TABLE_OVERLAP" ? t("form.overlap") : t("form.saveFailed"));
    }
  };

  const columns: any = useMemo(() => [
    columnHelper.accessor("starts_at", {
      header: t("columns.when"),
      enableColumnFilter: false,
      cell: (info) => reservationWhenLabel(info.getValue()),
    }),
    columnHelper.accessor("name", { header: t("columns.name") }),
    columnHelper.accessor("phone", {
      header: t("columns.phone"),
      meta: { filterField: "<string>phone" },
      cell: (info) => info.getValue() || "—",
    }),
    columnHelper.accessor("party_size", {
      header: t("columns.party"),
      enableColumnFilter: false,
    }),
    columnHelper.accessor("table", {
      header: t("columns.table"),
      enableColumnFilter: false,
      cell: (info) => tableLabel(info.row.original),
    }),
    columnHelper.accessor("status", {
      header: t("columns.status"),
      cell: (info) => t(`status.${info.getValue()}`),
    }),
    columnHelper.accessor("source", {
      header: t("columns.source"),
      cell: (info) => t(`source.${info.getValue() || "staff"}`),
    }),
    columnHelper.accessor("id", {
      id: "actions",
      header: t("columns.actions"),
      enableSorting: false,
      cell: (info) => {
        const row = info.row.original;
        const canAct = row.status === "pending" || row.status === "confirmed";
        return (
          <div className="flex gap-1">
            <IconTooltipButton
              label={t("common:actions.edit")}
              variant="primary"
              onClick={() => {
                protectAction(() => {
                  setEditing(row);
                  setOpen(true);
                }, { module: "loyalty.reservations.update", description: getAccessRuleChildLabel("loyalty.reservations.update") });
              }}
            >
              <FontAwesomeIcon icon={faPencil} />
            </IconTooltipButton>
            {row.status === "pending" && (
              <IconTooltipButton
                label={t("actions.confirm")}
                variant="success"
                onClick={() => {
                  protectAction(() => { void applyStatus(row, "confirmed"); }, { module: "loyalty.reservations.update", description: getAccessRuleChildLabel("loyalty.reservations.update") });
                }}
              >
                <FontAwesomeIcon icon={faCheck} />
              </IconTooltipButton>
            )}
            {canAct && (
              <IconTooltipButton
                label={t("actions.seat")}
                variant="primary"
                onClick={() => {
                  protectAction(() => { void applyStatus(row, "seated"); }, { module: "loyalty.reservations.update", description: getAccessRuleChildLabel("loyalty.reservations.update") });
                }}
              >
                <FontAwesomeIcon icon={faChair} />
              </IconTooltipButton>
            )}
            {canAct && (
              <IconTooltipButton
                label={t("actions.noShow")}
                variant="warning"
                onClick={() => {
                  protectAction(() => { void applyStatus(row, "no_show"); }, { module: "loyalty.reservations.update", description: getAccessRuleChildLabel("loyalty.reservations.update") });
                }}
              >
                <FontAwesomeIcon icon={faUserSlash} />
              </IconTooltipButton>
            )}
            {canAct && (
              <IconTooltipButton
                label={t("actions.cancel")}
                variant="danger"
                onClick={() => {
                  protectAction(() => { void applyStatus(row, "cancelled"); }, { module: "loyalty.reservations.update", description: getAccessRuleChildLabel("loyalty.reservations.update") });
                }}
              >
                <FontAwesomeIcon icon={faBan} />
              </IconTooltipButton>
            )}
          </div>
        );
      },
    }),
  ], [t, loadHook]);

  return (
    <>
      <TableComponent
        columns={columns}
        loaderHook={loadHook}
        loaderLineItems={columns.length}
        buttons={[
          <Button
            variant="primary"
            data-testid="reservations-add"
            icon={faPlus}
            key="new-reservation"
            onClick={() => {
              protectAction(() => {
                setEditing(undefined);
                setOpen(true);
              }, { module: "loyalty.reservations.create", description: getAccessRuleChildLabel("loyalty.reservations.create") });
            }}
          >
            {t("buttons.reservation")}
          </Button>,
        ]}
      />
      {open && (
        <ReservationForm
          open={open}
          data={editing}
          onClose={() => {
            setOpen(false);
            setEditing(undefined);
            loadHook.fetchData();
          }}
        />
      )}
    </>
  );
};
