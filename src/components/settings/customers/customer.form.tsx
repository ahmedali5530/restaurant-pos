import { Modal } from "@/components/common/react-aria/modal.tsx";
import { Input } from "@/components/common/input/input.tsx";
import { Button } from "@/components/common/input/button.tsx";
import { Switch } from "@/components/common/input/switch.tsx";
import { ReactSelect } from "@/components/common/input/custom.react.select.tsx";
import { Controller, useForm } from "react-hook-form";
import { useDB } from "@/api/db/db.ts";
import { Tables } from "@/api/db/tables.ts";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n.ts";
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import { useEffect, useState } from "react";
import { Customer } from "@/api/model/customer.ts";
import type { CustomerGroup } from "@/api/model/loyalty.ts";
import { posStore } from "@/infrastructure/pos-store/pos-store.ts";
import { terminalSyncService } from "@/infrastructure/sync/sync-service.ts";
import { toRecordId } from "@/lib/utils.ts";
import { asPoints, nextCardNumber } from "@/lib/loyalty/points.ts";

interface Props {
  open: boolean;
  onClose: () => void;
  data?: Customer;
  defaultPhone?: string;
  onSaved?: (customer: Customer) => void;
}

const validationSchema = yup.object({
  name: yup.string().trim().required(i18n.t("validation:required")),
  phone: yup.string().trim().nullable(),
  email: yup
    .string()
    .trim()
    .nullable()
    .test("email", i18n.t("validation:invalidEmail"), (value) => {
      if (!value) return true;
      return yup.string().email().isValidSync(value);
    }),
  address: yup.string().trim().nullable(),
  card_number: yup.string().trim().nullable(),
  marketing_opt_in: yup.boolean().optional(),
  groups: yup.array().of(yup.string()).optional(),
});

const contactValue = (value: unknown) => {
  if (value == null) return "";
  return String(value);
};

const groupIds = (customer?: Customer) =>
  (customer?.groups ?? []).map((row) => String((row as any)?.id ?? row));

export const CustomerForm = ({ open, onClose, data, defaultPhone, onSaved }: Props) => {
  const { t } = useTranslation(["loyalty", "common", "toast", "validation"]);
  const db = useDB();
  const [groups, setGroups] = useState<CustomerGroup[]>([]);
  const { control, handleSubmit, reset, watch, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: yupResolver(validationSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      address: "",
      card_number: "",
      marketing_opt_in: false,
      groups: [] as string[],
    },
  });
  const selectedGroups = watch("groups") ?? [];

  useEffect(() => {
    reset({
      name: data?.name ?? "",
      phone: contactValue(data?.phone) || defaultPhone || "",
      email: data?.email ?? "",
      address: data?.address ?? "",
      card_number: data?.card_number ?? "",
      marketing_opt_in: Boolean(data?.marketing_opt_in),
      groups: groupIds(data),
    });
  }, [data, defaultPhone, open, reset]);

  useEffect(() => {
    if (!open) return;
    void db.query(`SELECT * FROM ${Tables.customer_groups} ORDER BY name`).then(([rows]) => {
      setGroups(Array.isArray(rows) ? rows : []);
    }).catch(() => setGroups([]));
  }, [open]);

  const closeModal = () => {
    reset();
    onClose();
  };

  const onSubmit = async (values: any) => {
    const selected = groups.filter((row) => (values.groups ?? []).includes(String(row.id)));
    let cardNumber = String(values.card_number ?? "").trim();
    if (!cardNumber) {
      const [existing] = await db.query(`SELECT card_number FROM ${Tables.customers} WHERE card_number != NONE`);
      const [programs] = await db.query(`SELECT card_prefix FROM ${Tables.loyalty_programs} LIMIT 1`);
      const prefix = Array.isArray(programs) && programs[0]?.card_prefix ? String(programs[0].card_prefix) : "LC";
      cardNumber = nextCardNumber(prefix, (Array.isArray(existing) ? existing : []).map((row: any) => String(row.card_number || "")));
    }
    const payload = {
      name: String(values.name ?? "").trim(),
      phone: String(values.phone ?? "").trim(),
      email: String(values.email ?? "").trim(),
      address: String(values.address ?? "").trim(),
      card_number: cardNumber,
      marketing_opt_in: Boolean(values.marketing_opt_in),
      groups: selected.map((row) => toRecordId(row.id)),
      tags: Array.from(new Set([...(data?.tags ?? []).filter((tag) => !groups.some((group) => group.slug === tag)), ...selected.map((row) => row.slug)])),
    };

    try {
      let saved: Customer;
      if (data?.id) {
        await db.merge(toRecordId(data.id), payload);
        await posStore.updateCustomer({ id: data.id, ...payload, groups: selected.map((row) => String(row.id)) });
        saved = { ...data, ...payload, groups: selected };
      } else {
        const created = await db.create(Tables.customers, payload);
        const [row] = Array.isArray(created) ? created : [created];
        const createdId = (row as any)?.id;
        if (!createdId) {
          throw new Error("Customer was not created");
        }
        await posStore.updateCustomer({ id: createdId, ...payload, groups: selected.map((item) => String(item.id)) });
        saved = { id: createdId, ...payload, groups: selected };
      }
      void terminalSyncService.synchronize().catch(() => undefined);
      toast.success(t("toast:admin.customerSaved", { name: payload.name }));
      onSaved?.(saved);
      closeModal();
    } catch (error) {
      console.error("Failed to save customer", error);
      toast.error(t("toast:admin.customerSaveFailed"));
    }
  };

  return (
    <Modal
      testId="loyalty-form-customer"
      title={data ? t("forms.updateCustomer", { name: data.name }) : t("forms.createCustomer")}
      open={open}
      onClose={closeModal}
    >
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <div>
                <Input
                  label={t("columns.name")}
                  autoFocus
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  hasError={Boolean(errors.name)}
                  error={errors.name?.message}
                  enableKeyboard
                />
              </div>
            )}
          />
          <Controller
            name="phone"
            control={control}
            render={({ field }) => (
              <div>
                <Input
                  label={t("columns.phone")}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  enableKeyboard
                />
              </div>
            )}
          />
          <Controller
            name="email"
            control={control}
            render={({ field }) => (
              <div>
                <Input
                  type="email"
                  label={t("columns.email")}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  hasError={Boolean(errors.email)}
                  error={errors.email?.message}
                  enableKeyboard
                />
              </div>
            )}
          />
          <Controller
            name="address"
            control={control}
            render={({ field }) => (
              <div>
                <Input
                  label={t("columns.address")}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  enableKeyboard
                />
              </div>
            )}
          />
          <Controller
            name="card_number"
            control={control}
            render={({ field }) => (
              <div>
                <Input
                  label={t("columns.card")}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  enableKeyboard
                />
              </div>
            )}
          />
          <div>
            <Input label={t("columns.points")} value={String(asPoints(data?.points))} disabled />
          </div>
        </div>
        <div className="mb-3">
          <label className="form-label">{t("tabs.groups")}</label>
          <ReactSelect
            isMulti
            value={groups.filter((row) => selectedGroups.includes(String(row.id))).map((row) => ({ label: row.name, value: String(row.id) }))}
            onChange={(options) => setValue("groups", (options ?? []).map((option: any) => option.value))}
            options={groups.map((row) => ({ label: row.name, value: String(row.id) }))}
          />
        </div>
        <div className="mb-4">
          <Controller
            name="marketing_opt_in"
            control={control}
            render={({ field }) => (
              <div>
                <Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)}>
                  {t("forms.marketingOptIn")}
                </Switch>
              </div>
            )}
          />
        </div>
        <div className="flex justify-end">
          <Button type="submit" variant="primary" filled isLoading={isSubmitting} data-testid="loyalty-save-customer">
            {t("common:actions.save")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
