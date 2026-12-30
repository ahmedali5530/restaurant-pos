import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { createColumnHelper } from "@tanstack/react-table";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPencil, faPlus } from "@fortawesome/free-solid-svg-icons";
import { Tables } from "@/api/db/tables.ts";
import useApi, { SettingsData } from "@/api/db/use.api.ts";
import { useDB } from "@/api/db/db.ts";
import type { Customer } from "@/api/model/customer.ts";
import type { CustomerGroup } from "@/api/model/loyalty.ts";
import { TableComponent } from "@/components/common/table/table.tsx";
import { Button } from "@/components/common/input/button.tsx";
import { IconTooltipButton } from "@/components/common/input/icon.tooltip.button.tsx";
import { Modal } from "@/components/common/react-aria/modal.tsx";
import { Input } from "@/components/common/input/input.tsx";
import { ReactSelect } from "@/components/common/input/custom.react.select.tsx";
import { slugifyGroup } from "@/lib/loyalty/points.ts";
import { customerInGroup, nextCustomerGroupMembership, qualifiedRecordId } from "@/lib/loyalty/groups.ts";
import { toRecordId } from "@/lib/utils.ts";
import { posStore } from "@/infrastructure/pos-store/pos-store.ts";
import { useSecurity } from "@/hooks/useSecurity.ts";
import { getAccessRuleChildLabel } from "@/lib/access.rules.i18n.ts";

type MemberOption = { label: string; value: string };

const customerLabel = (customer: Customer) => {
  const phone = customer.phone != null && String(customer.phone).trim() !== "" ? ` · ${customer.phone}` : "";
  return `${customer.name || customer.id}${phone}`;
};

const createdRecordId = (created: unknown): string | null => {
  const row = Array.isArray(created) ? created[0] : created;
  const id = (row as { id?: unknown } | undefined)?.id;
  return id != null ? qualifiedRecordId("customer_group", id) || String(id) : null;
};

export const LoyaltyGroupsPanel = () => {
  const { t } = useTranslation(["loyalty", "common"]);
  const db = useDB();
  const { protectAction } = useSecurity();
  const loadHook = useApi<SettingsData<CustomerGroup>>(Tables.customer_groups, [], ["name asc"], 0, 99999);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerGroup | undefined>();
  const [name, setName] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [memberCounts, setMemberCounts] = useState<Record<string, number>>({});
  const columnHelper = createColumnHelper<CustomerGroup>();

  const loadCustomers = async () => {
    const [rows] = await db.query(`SELECT id, name, phone, groups, tags FROM ${Tables.customers} ORDER BY name`);
    const list = Array.isArray(rows) ? rows as Customer[] : [];
    setCustomers(list);
    const counts: Record<string, number> = {};
    for (const row of list) {
      for (const group of Array.isArray(row.groups) ? row.groups : []) {
        const id = qualifiedRecordId("customer_group", group);
        counts[id] = (counts[id] ?? 0) + 1;
      }
    }
    setMemberCounts(counts);
    return list;
  };

  useEffect(() => {
    void loadCustomers().catch(() => {
      setCustomers([]);
      setMemberCounts({});
    });
  }, [loadHook.data]);

  const memberOptions: MemberOption[] = useMemo(
    () => customers.map((customer) => ({ label: customerLabel(customer), value: qualifiedRecordId("customer", customer.id) })),
    [customers],
  );

  const openForm = async (group?: CustomerGroup) => {
    setEditing(group);
    setName(group?.name ?? "");
    const list = await loadCustomers().catch(() => customers);
    const groupId = group?.id ? qualifiedRecordId("customer_group", group.id) : "";
    setMemberIds(groupId ? list.filter((customer) => customerInGroup(customer, groupId)).map((customer) => qualifiedRecordId("customer", customer.id)) : []);
    setOpen(true);
  };

  const columns: any = useMemo(() => [
    columnHelper.accessor("name", { header: t("columns.name") }),
    columnHelper.accessor("slug", { header: t("groups.slug") }),
    columnHelper.accessor("id", {
      id: "members",
      header: t("groups.members"),
      cell: (info) => memberCounts[qualifiedRecordId("customer_group", info.getValue())] ?? 0,
    }),
    columnHelper.accessor("id", {
      id: "actions",
      header: t("columns.actions"),
      enableSorting: false,
      cell: (info) => (
        <IconTooltipButton
          label={t("common:actions.edit")}
          variant="primary"
          onClick={() => {
            protectAction(() => {
              void openForm(info.row.original);
            }, { module: "loyalty.groups.update", description: getAccessRuleChildLabel("loyalty.groups.update") });
          }}
        >
          <FontAwesomeIcon icon={faPencil} />
        </IconTooltipButton>
      ),
    }),
  ], [t, memberCounts, customers]);

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const slug = slugifyGroup(trimmed);
    try {
      let groupId = editing?.id ? qualifiedRecordId("customer_group", editing.id) : "";
      if (editing?.id) {
        await db.merge(toRecordId(groupId), { name: trimmed, slug });
      } else {
        const created = await db.create(Tables.customer_groups, { name: trimmed, slug });
        groupId = qualifiedRecordId("customer_group", createdRecordId(created));
        if (!groupId) throw new Error(t("groups.saveFailed"));
      }

      const selected = new Set(memberIds);
      for (const customer of customers) {
        const customerId = qualifiedRecordId("customer", customer.id);
        const include = selected.has(customerId);
        const currentlyIn = customerInGroup(customer, groupId);
        const slugChanged = Boolean(editing?.slug && editing.slug !== slug && currentlyIn);
        if (include === currentlyIn && !slugChanged) continue;
        const next = nextCustomerGroupMembership(customer, groupId, slug, include, editing?.slug);
        const payload = {
          groups: next.groups.map((id) => toRecordId(qualifiedRecordId("customer_group", id))),
          tags: next.tags,
        };
        await db.merge(toRecordId(customerId), payload);
        await posStore.updateCustomer({ id: customerId, ...payload, groups: next.groups });
      }

      const [rows] = await db.query(`SELECT * FROM ${Tables.customer_groups}`);
      await posStore.upsertCatalogRecords("customer_group", Array.isArray(rows) ? rows : []);
      toast.success(t("groups.saved"));
      setOpen(false);
      loadHook.fetchData();
      await loadCustomers();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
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
            key="new-group"
            variant="primary"
            icon={faPlus}
            data-testid="loyalty-add-group"
            onClick={() => {
              protectAction(() => {
                void openForm();
              }, { module: "loyalty.groups.create", description: getAccessRuleChildLabel("loyalty.groups.create") });
            }}
          >
            {t("groups.add")}
          </Button>,
        ]}
      />
      {open && (
        <Modal
          open={open}
          onClose={() => setOpen(false)}
          title={editing ? t("groups.update", { name: editing.name }) : t("groups.create")}
          size="lg"
        >
          <div className="mb-4">
            <Input label={t("columns.name")} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </div>
          <div className="mb-4">
            <label className="form-label">{t("groups.members")}</label>
            <ReactSelect
              isMulti
              value={memberOptions.filter((option) => memberIds.includes(option.value))}
              onChange={(options) => setMemberIds((options ?? []).map((option: MemberOption) => option.value))}
              options={memberOptions}
              placeholder={t("groups.membersPlaceholder")}
            />
            <p className="mt-2 text-sm text-muted">{t("groups.membersHelp")}</p>
          </div>
          <Button variant="primary" filled onClick={() => void save()}>{t("common:actions.save")}</Button>
        </Modal>
      )}
    </>
  );
};
