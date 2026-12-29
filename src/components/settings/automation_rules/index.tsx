import useApi, { SettingsData } from "@/api/db/use.api.ts";
import { Tables } from "@/api/db/tables.ts";
import { useState } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { Button } from "@/components/common/input/button.tsx";
import { IconTooltipButton } from "@/components/common/input/icon.tooltip.button.tsx";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlay, faPencil, faPlus } from "@fortawesome/free-solid-svg-icons";
import { TableComponent } from "@/components/common/table/table.tsx";
import type { AutomationRule } from "@/api/model/user_notification.ts";
import { AutomationRuleForm } from "@/components/settings/automation_rules/automation-rule.form.tsx";
import { DeleteConfirm } from "@/components/common/table/delete.confirm.tsx";
import { useDB } from "@/api/db/db.ts";
import { executeSettingsDelete } from "@/lib/settings-delete.service.ts";
import { useTranslation } from "react-i18next";
import { getAccessRuleChildLabel } from "@/lib/access.rules.i18n.ts";
import { useSecurity } from "@/hooks/useSecurity.ts";
import { toast } from "sonner";
import { loadAutomationRule, runAutomationRule } from "@/lib/notifications/run-rule.ts";
import { recordIdToString } from "@/api/reports/shared/records.ts";

export const AdminAutomationRules = () => {
  const { t } = useTranslation(["admin", "common", "toast"]);
  const loadHook = useApi<SettingsData<AutomationRule>>(Tables.automation_rules, ["deleted_at = none"], ["name asc"], 0, 10, []);
  const db = useDB();
  const { protectAction } = useSecurity();
  const [data, setData] = useState<AutomationRule>();
  const [formModal, setFormModal] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);

  const columnHelper = createColumnHelper<AutomationRule>();
  const columns: any = [
    columnHelper.accessor("name", { header: t("columns.name") }),
    columnHelper.accessor("enabled", {
      header: t("columns.active"),
      cell: (info) => info.getValue() ? t("columns.yes") : t("columns.no"),
    }),
    columnHelper.accessor("trigger_type", {
      header: t("automationRules.trigger"),
      cell: (info) => {
        const trigger = info.getValue();
        if (trigger === "event") return t("automationRules.triggerEvent");
        if (trigger === "live") return t("automationRules.triggerLive");
        return t("automationRules.triggerSchedule");
      },
    }),
    columnHelper.accessor("schedule_time", {
      header: t("automationRules.when"),
      cell: (info) => {
        const row = info.row.original;
        if (row.trigger_type === "event") {
          const eventLabel = t(`automationRules.events.${row.event_name}`, { defaultValue: row.event_name || "-" });
          return row.event_name === "order_discount" && row.event_large_discount_only
            ? `${eventLabel} · ${t("automationRules.largeDiscountOnly")}`
            : eventLabel;
        }
        if (row.trigger_type === "live") {
          return t(`automationRules.liveKinds.${row.live_kind}`, { defaultValue: row.live_kind || t("automationRules.triggerLive") });
        }
        return info.getValue() || "-";
      },
    }),
    columnHelper.accessor("action", { header: t("automationRules.action") }),
    columnHelper.accessor("channels", {
      header: t("automationRules.channels"),
      cell: (info) => (info.getValue() ?? []).join(", ") || "-",
    }),
    columnHelper.accessor("id", {
      id: "actions",
      header: t("columns.actions"),
      enableSorting: false,
      enableColumnFilter: false,
      cell: (info) => {
        const id = recordIdToString(info.row.original.id);
        const triggerType = info.row.original.trigger_type;
        const canRunNow = triggerType !== "event" && triggerType !== "live";
        return (
          <div className="flex gap-3 items-center">
            {canRunNow && (
              <IconTooltipButton
                label={t("automationRules.runNow")}
                variant="success"
                onClick={() => {
                  protectAction(() => void runNow(info.row.original), {
                    module: "admin.automation_rules.run",
                    description: getAccessRuleChildLabel("admin.automation_rules.run"),
                  });
                }}
              >
                <FontAwesomeIcon icon={faPlay}/>
              </IconTooltipButton>
            )}
            <IconTooltipButton
              label={t("common:actions.edit")}
              variant="primary"
              onClick={() => {
                protectAction(() => {
                  setData(info.row.original);
                  setFormModal(true);
                }, {
                  module: "admin.automation_rules.update",
                  description: getAccessRuleChildLabel("admin.automation_rules.update"),
                });
              }}
            >
              <FontAwesomeIcon icon={faPencil}/>
            </IconTooltipButton>
            <div className="separator"></div>
            <DeleteConfirm
              message={t("delete.automationRule", { name: info.row.original.name })}
              onConfirm={() => protectAction(() => deleteItem(id), {
                module: "admin.automation_rules.delete",
                description: getAccessRuleChildLabel("admin.automation_rules.delete"),
              })}
            />
          </div>
        );
      },
    }),
  ];

  const deleteItem = async (id: string) => {
    await executeSettingsDelete({
      db,
      id,
      entityLabel: t("automationRules.entity"),
      cleanupQueries: [
        {
          query: `UPDATE ${Tables.user_notifications} SET rule = none WHERE rule = $idRecord`,
        },
        {
          query: `UPDATE ${Tables.notification_deliveries} SET rule = none WHERE rule = $idRecord`,
        },
        {
          query: `DELETE ${Tables.automation_event_runs} WHERE rule = $idRecord`,
        },
      ],
      onAfter: async () => {
        loadHook.fetchData();
      },
    });
  };

  const runNow = async (rule: AutomationRule) => {
    const id = recordIdToString(rule.id);
    setRunningId(id);
    try {
      const latest = await loadAutomationRule(db, id);
      if (!latest) {
        throw new Error(t("automationRules.notFound"));
      }
      const result = await runAutomationRule(db, latest);
      toast.success(t("automationRules.runSuccess", { delivered: result.delivered, skipped: result.skipped }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setRunningId(null);
    }
  };

  return (
    <>
      <TableComponent
        columns={columns}
        loaderHook={loadHook}
        loaderLineItems={columns.length}
        buttons={[
          <Button
            key="add"
            variant="primary"
            onClick={() => {
              protectAction(() => {
                setData(undefined);
                setFormModal(true);
              }, {
                module: "admin.automation_rules.create",
                description: getAccessRuleChildLabel("admin.automation_rules.create"),
              });
            }}
            icon={faPlus}
            data-testid="admin-add-automation-rules"
          >
            {t("buttons.automationRule")}
          </Button>,
        ]}
      />
      {runningId ? <p className="px-3 py-2 text-sm text-muted">{t("automationRules.running")}</p> : null}
      {formModal && (
        <AutomationRuleForm
          open={formModal}
          data={data}
          onClose={() => {
            setFormModal(false);
            setData(undefined);
            loadHook.fetchData();
          }}
        />
      )}
    </>
  );
};
