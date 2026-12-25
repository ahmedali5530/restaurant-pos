import { Modal } from "@/components/common/react-aria/modal.tsx";
import { Input } from "@/components/common/input/input.tsx";
import { Button } from "@/components/common/input/button.tsx";
import { Controller, useForm } from "react-hook-form";
import { useDB } from "@/api/db/db.ts";
import { Tables } from "@/api/db/tables.ts";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n.ts";
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import { useEffect } from "react";
import { Customer } from "@/api/model/customer.ts";
import { posStore } from "@/infrastructure/pos-store/pos-store.ts";
import { terminalSyncService } from "@/infrastructure/sync/sync-service.ts";
import { toRecordId } from "@/lib/utils.ts";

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
});

const contactValue = (value: unknown) => {
  if (value == null) return "";
  return String(value);
};

export const CustomerForm = ({ open, onClose, data, defaultPhone, onSaved }: Props) => {
  const { t } = useTranslation(["loyalty", "common", "toast", "validation"]);
  const db = useDB();
  const { control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: yupResolver(validationSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      address: "",
    },
  });

  useEffect(() => {
    reset({
      name: data?.name ?? "",
      phone: contactValue(data?.phone) || defaultPhone || "",
      email: data?.email ?? "",
      address: data?.address ?? "",
    });
  }, [data, defaultPhone, open, reset]);

  const closeModal = () => {
    reset();
    onClose();
  };

  const onSubmit = async (values: any) => {
    const payload = {
      name: String(values.name ?? "").trim(),
      phone: String(values.phone ?? "").trim(),
      email: String(values.email ?? "").trim(),
      address: String(values.address ?? "").trim(),
    };

    try {
      let saved: Customer;
      if (data?.id) {
        await db.merge(toRecordId(data.id), payload);
        await posStore.updateCustomer({ id: data.id, ...payload });
        saved = { ...data, ...payload };
      } else {
        const created = await db.create(Tables.customers, payload);
        const [row] = Array.isArray(created) ? created : [created];
        const createdId = (row as any)?.id;
        if (!createdId) {
          throw new Error("Customer was not created");
        }
        await posStore.updateCustomer({ id: createdId, ...payload });
        saved = { id: createdId, ...payload };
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
