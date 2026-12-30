import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { createColumnHelper } from "@tanstack/react-table";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPaperPlane, faPencil, faPlus } from "@fortawesome/free-solid-svg-icons";
import { Tables } from "@/api/db/tables.ts";
import useApi, { SettingsData } from "@/api/db/use.api.ts";
import { useDB } from "@/api/db/db.ts";
import type { CampaignChannel, CustomerGroup, LoyaltyCampaign } from "@/api/model/loyalty.ts";
import { TableComponent } from "@/components/common/table/table.tsx";
import { Button } from "@/components/common/input/button.tsx";
import { IconTooltipButton } from "@/components/common/input/icon.tooltip.button.tsx";
import { Modal } from "@/components/common/react-aria/modal.tsx";
import { Input } from "@/components/common/input/input.tsx";
import { Textarea } from "@/components/common/input/textarea.tsx";
import { ReactSelect } from "@/components/common/input/custom.react.select.tsx";
import { Checkbox } from "@/components/common/input/checkbox.tsx";
import { DeleteConfirm } from "@/components/common/table/delete.confirm.tsx";
import { sendLoyaltyCampaign } from "@/lib/loyalty/campaign.client.ts";
import { CAMPAIGN_CHANNELS, campaignChannels } from "@/lib/loyalty/campaign.channels.ts";
import { toRecordId } from "@/lib/utils.ts";
import { useSecurity } from "@/hooks/useSecurity.ts";
import { getAccessRuleChildLabel } from "@/lib/access.rules.i18n.ts";

const groupValue = (group: LoyaltyCampaign["group"]) => {
  if (!group) return null;
  if (typeof group === "object") return { label: group.name || String(group.id), value: String(group.id) };
  return { label: String(group), value: String(group) };
};

export const LoyaltyCampaignsPanel = () => {
  const { t } = useTranslation(["loyalty", "common"]);
  const db = useDB();
  const { protectAction } = useSecurity();
  const loadHook = useApi<SettingsData<LoyaltyCampaign>>(Tables.loyalty_campaigns, [], ["created_at desc"], 0, 99999, ["group"]);
  const groupsHook = useApi<SettingsData<CustomerGroup>>(Tables.customer_groups, [], ["name asc"], 0, 99999);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<LoyaltyCampaign | undefined>();
  const [name, setName] = useState("");
  const [channels, setChannels] = useState<CampaignChannel[]>(["sms"]);
  const [group, setGroup] = useState<{ label: string; value: string } | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [template, setTemplate] = useState("");
  const columnHelper = createColumnHelper<LoyaltyCampaign>();

  const resetForm = (campaign?: LoyaltyCampaign) => {
    setEditing(campaign);
    setName(campaign?.name ?? "");
    setChannels(campaign ? campaignChannels(campaign) : ["sms"]);
    setGroup(campaign ? groupValue(campaign.group) : null);
    setSubject(campaign?.subject ?? "");
    setBody(campaign?.body ?? "");
    setTemplate(campaign?.whatsapp_template ?? "");
  };

  const toggleChannel = (channel: CampaignChannel, checked: boolean) => {
    setChannels((current) => {
      if (checked) return Array.from(new Set([...current, channel]));
      return current.filter((value) => value !== channel);
    });
  };

  const columns: any = useMemo(() => [
    columnHelper.accessor("name", { header: t("columns.name") }),
    columnHelper.accessor("id", {
      id: "channels",
      header: t("campaigns.channelsLabel"),
      cell: (info) => campaignChannels(info.row.original).map((channel) => t(`campaigns.channels.${channel}`)).join(", ") || "—",
    }),
    columnHelper.accessor("status", { header: t("campaigns.status") }),
    columnHelper.accessor("sent_count", { header: t("campaigns.sent"), cell: (info) => info.getValue() ?? 0 }),
    columnHelper.accessor("id", {
      id: "actions",
      header: t("columns.actions"),
      enableSorting: false,
      cell: (info) => {
        const campaign = info.row.original;
        const sending = campaign.status === "sending";
        return (
          <div className="flex gap-2">
            <IconTooltipButton
              label={t("common:actions.edit")}
              variant="primary"
              disabled={sending}
              onClick={() => {
                protectAction(() => {
                  resetForm(campaign);
                  setOpen(true);
                }, { module: "loyalty.campaigns.update", description: getAccessRuleChildLabel("loyalty.campaigns.update") });
              }}
            >
              <FontAwesomeIcon icon={faPencil} />
            </IconTooltipButton>
            <IconTooltipButton
              label={t("campaigns.send")}
              variant="primary"
              disabled={sending}
              onClick={() => {
                protectAction(async () => {
                  try {
                    const result = await sendLoyaltyCampaign(String(campaign.id));
                    toast.success(t("campaigns.sentResult", result));
                    loadHook.fetchData();
                  } catch (error) {
                    toast.error(error instanceof Error ? error.message : String(error));
                  }
                }, { module: "loyalty.campaigns.update", description: getAccessRuleChildLabel("loyalty.campaigns.update") });
              }}
            >
              <FontAwesomeIcon icon={faPaperPlane} />
            </IconTooltipButton>
            {!sending && (
              <DeleteConfirm
                message={t("campaigns.deleteConfirm", { name: campaign.name })}
                onConfirm={() => protectAction(() => deleteCampaign(String(campaign.id)), {
                  module: "loyalty.campaigns.update",
                  description: getAccessRuleChildLabel("loyalty.campaigns.update"),
                })}
              />
            )}
          </div>
        );
      },
    }),
  ], [t]);

  const deleteCampaign = async (id: string) => {
    try {
      await db.query(
        `DELETE ${Tables.loyalty_campaign_recipients} WHERE campaign = $campaign`,
        { campaign: toRecordId(id) },
      );
      await db.delete(toRecordId(id));
      toast.success(t("campaigns.deleted"));
      loadHook.fetchData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  };

  const save = async () => {
    if (!name.trim() || !body.trim() || !group?.value || channels.length === 0) {
      toast.error(t("campaigns.required"));
      return;
    }
    const payload = {
      name: name.trim(),
      group: toRecordId(group.value),
      channel: channels[0],
      channels,
      body: body.trim(),
      subject: subject.trim() || null,
      whatsapp_template: template.trim() || null,
    };
    try {
      if (editing?.id) {
        await db.merge(toRecordId(editing.id), payload);
      } else {
        await db.create(Tables.loyalty_campaigns, {
          ...payload,
          status: "draft",
          sent_count: 0,
          failed_count: 0,
        });
      }
      toast.success(t("campaigns.saved"));
      setOpen(false);
      loadHook.fetchData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <>
      <p className="mb-3 text-sm text-muted">{t("campaigns.help")}</p>
      <TableComponent
        columns={columns}
        loaderHook={loadHook}
        loaderLineItems={columns.length}
        buttons={[
          <Button
            key="new-campaign"
            variant="primary"
            icon={faPlus}
            data-testid="loyalty-add-campaign"
            onClick={() => {
              protectAction(() => {
                resetForm();
                setOpen(true);
              }, { module: "loyalty.campaigns.create", description: getAccessRuleChildLabel("loyalty.campaigns.create") });
            }}
          >
            {t("campaigns.add")}
          </Button>,
        ]}
      />
      {open && (
        <Modal
          open={open}
          onClose={() => setOpen(false)}
          title={editing ? t("campaigns.update", { name: editing.name }) : t("campaigns.create")}
        >
          <div className="grid grid-cols-1 gap-3 mb-4">
            <div>
              <Input label={t("columns.name")} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="form-label">{t("campaigns.channelsLabel")}</label>
              <div className="flex flex-wrap gap-4">
                {CAMPAIGN_CHANNELS.map((channel) => (
                  <div key={channel}>
                    <Checkbox
                      label={t(`campaigns.channels.${channel}`)}
                      checked={channels.includes(channel)}
                      onChange={(e) => toggleChannel(channel, (e.target as HTMLInputElement).checked)}
                    />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <label className="form-label">{t("tabs.groups")}</label>
              <ReactSelect
                value={group}
                onChange={setGroup}
                options={(groupsHook.data?.data ?? []).map((row) => ({ label: row.name, value: String(row.id) }))}
              />
            </div>
            {channels.includes("email") && (
              <div>
                <Input label={t("campaigns.subject")} value={subject} onChange={(e) => setSubject(e.target.value)} />
              </div>
            )}
            {channels.includes("whatsapp") && (
              <div>
                <Input label={t("campaigns.template")} value={template} onChange={(e) => setTemplate(e.target.value)} />
              </div>
            )}
            <div>
              <Textarea label={t("campaigns.body")} value={body} onChange={(e) => setBody(e.currentTarget.value)} />
            </div>
          </div>
          <Button variant="primary" filled onClick={() => void save()}>{t("common:actions.save")}</Button>
        </Modal>
      )}
    </>
  );
};
