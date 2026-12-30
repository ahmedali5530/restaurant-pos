import { Modal } from "@/components/common/react-aria/modal.tsx";
import { Input } from "@/components/common/input/input.tsx";
import { InputField } from "@/components/common/form/rhf-fields.tsx";
import { Button } from "@/components/common/input/button.tsx";
import { IconTooltipButton } from "@/components/common/input/icon.tooltip.button.tsx";
import { Controller, useForm } from "react-hook-form";
import { useDB } from "@/api/db/db.ts";
import { Tables } from "@/api/db/tables.ts";
import { toast } from 'sonner';
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import { useEffect, useState } from "react";
import { PaymentType } from "@/api/model/payment_type.ts";
import { ReactSelect } from "@/components/common/input/custom.react.select.tsx";
import useApi, { SettingsData } from "@/api/db/use.api.ts";
import { Tax } from "@/api/model/tax.ts";
import {toRecordId} from "@/lib/utils.ts";
import {useTranslation} from 'react-i18next';
import i18n from '@/lib/i18n.ts';
import { getGatewayDescriptor } from "@/lib/payment/gateway-catalog.ts";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { TaxForm } from "@/components/settings/taxes/tax.form.tsx";
import { fetchPaymentGateways, type PaymentGatewayPublicConfig } from "@/lib/payment.service.ts";

import { emitEntityCrudSave } from '@/integrations/events/entity-write.ts';
import { useHqCatalogBranchEdit } from '@/hooks/useHqCatalogBranchEdit.ts';

interface Props {
  open: boolean
  onClose: () => void;
  data?: PaymentType
}

const selectOptionSchema = yup.object({
  label: yup.string(),
  value: yup.string()
});

const validationSchema = yup.object({
  name: yup.string().required(i18n.t('validation:required')),
  priority: yup.string().required(i18n.t('validation:required')),
  type: selectOptionSchema.required(i18n.t('validation:required')),
  gateway: selectOptionSchema.nullable().optional(),
  tax: selectOptionSchema.optional().nullable(),
  points_per_currency_unit: yup.mixed().optional().nullable(),
  min_redeem_points: yup.mixed().optional().nullable(),
  max_redeem_points: yup.mixed().optional().nullable(),
});

function resolveSelectRecordId(option: { value?: unknown } | null | undefined) {
  const raw = option?.value;
  if (raw === undefined || raw === null || raw === '') {
    return null;
  }
  return toRecordId(raw);
}

export const PaymentTypeForm = ({
  open, onClose, data
}: Props) => {
  const { t } = useTranslation(['admin', 'common', 'validation', 'toast']);
  const { isBranchEditMode, loadMerged, save, soleBranchId, lockStructuralFields, canCreateEntities, isBranchOwnedBy } = useHqCatalogBranchEdit(Tables.payment_types);
  const structuralLocked = lockStructuralFields(data);

  const closeModal = () => {
    onClose();
    reset({
      name: null,
      type: null,
      gateway: null,
      priority: null,
      tax: null,
    });
  }

  useEffect(() => {
    if (!data) return;
    let cancelled = false;
    (async () => {
      const merged = isBranchEditMode ? await loadMerged(data.id) : null;
      if (cancelled) return;
      const src: any = merged || data;
      const gatewayId = data.gateway ? String(data.gateway) : "";
      const descriptor = getGatewayDescriptor(gatewayId);
      reset({
        name: src.name ?? data.name,
        priority: String(src.priority ?? data.priority),
        type: {
          label: data.type,
          value: data.type
        },
        gateway: (gatewayId ? {
          label: descriptor?.label || gatewayId,
          value: gatewayId
        } : null),
          tax: (data.tax ? {
          label: `${data?.tax?.name} ${data?.tax?.rate}%`,
          value: data?.tax?.id != null ? String(data.tax.id) : undefined
        } : null),
        points_per_currency_unit: src.points_per_currency_unit ?? data.points_per_currency_unit ?? 100,
        min_redeem_points: src.min_redeem_points ?? data.min_redeem_points ?? "",
        max_redeem_points: src.max_redeem_points ?? data.max_redeem_points ?? "",
      });
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, isBranchEditMode]);

  const db = useDB();

  const {
    data: taxes,
    fetch: fetchTaxes
  } = useApi<SettingsData<Tax>>(Tables.taxes, [], ['priority asc'], 0, 99999, [], {
    enabled: false
  });

  const { control, handleSubmit, formState: {errors}, reset, watch } = useForm({
    resolver: yupResolver(validationSchema)
  });

  const types = [
    'Cash', 'Card', 'Points', 'Remote'
  ];
  const selectedType = watch('type');
  const isRemoteType = selectedType?.value === 'Remote';
  const isPointsType = selectedType?.value === 'Points';
  const [enabledGateways, setEnabledGateways] = useState<PaymentGatewayPublicConfig[]>([]);
  const [gatewaysLoaded, setGatewaysLoaded] = useState(false);

  const onSubmit = async (values: any) => {
    const isRemote = values.type?.value === 'Remote';
    const selectedGateway = isRemote ? String(values.gateway?.value || "") : "";
    if (isRemote && !selectedGateway) {
      toast.error(t('admin:forms.selectEnabledGateway'));
      return;
    }
    const gatewayRow = enabledGateways.find((item) => item.id === selectedGateway);

    const payload: Record<string, unknown> = {
      name: values.name,
      priority: Number(values.priority),
      type: values.type.value,
      gateway: isRemote ? selectedGateway : null,
      gateway_mode: isRemote ? (gatewayRow?.mode || data?.gateway_mode || null) : null,
      gateway_config: null,
      tax: resolveSelectRecordId(values.tax),
      discounts: null,
      has_discount: false,
      points_per_currency_unit: values.type?.value === 'Points'
        ? (Number.isFinite(Number(values.points_per_currency_unit)) ? Number(values.points_per_currency_unit) : 100)
        : null,
      min_redeem_points: values.type?.value === 'Points' && values.min_redeem_points !== '' && values.min_redeem_points != null
        ? (Number.isFinite(Number(values.min_redeem_points)) ? Number(values.min_redeem_points) : null)
        : null,
      max_redeem_points: values.type?.value === 'Points' && values.max_redeem_points !== '' && values.max_redeem_points != null
        ? (Number.isFinite(Number(values.max_redeem_points)) ? Number(values.max_redeem_points) : null)
        : null,
    };

    try {
      if (!canCreateEntities && !data?.id) {
        toast.error(
          isBranchEditMode && !soleBranchId
            ? t('admin:hqBranchEdit.createMultiBlocked')
            : t('admin:hqBranchEdit.createBlocked')
        );
        return;
      }

      await save({
        id: data?.id,
        existing: data,
        nextValues: {
          priority: Number(values.priority),
          has_discount: false,
        },
        structuralWrite: async () => {
          const stamped = {
            ...payload,
            ...(soleBranchId && (!data?.id || isBranchOwnedBy(data))
              ? { branch_id: soleBranchId }
              : {}),
          };
          if(data?.id){
            await db.update(toRecordId(data.id), stamped);
          }else{
            await db.create(Tables.payment_types, stamped);
          }

          await emitEntityCrudSave({
            domain: 'manage',
            table: Tables.payment_types,
            entityId: data?.id ? String(data.id) : Tables.payment_types,
            isUpdate: Boolean(data?.id),
            source: 'settings-form',
          });
        },
      });

      closeModal();
      toast.success(
        isBranchEditMode
          ? t('admin:hqBranchEdit.overrideSaved')
          : t('toast:admin.paymentTypeSaved', { name: values.name })
      );
    }catch(e){
      toast.error(e instanceof Error ? e.message : String(e));
      console.log(e)
    }
  }

  useEffect(() => {
    if(open){
      fetchTaxes();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      try {
        const rows = await fetchPaymentGateways();
        if (cancelled) return;
        setEnabledGateways(rows.filter((row) => row.enabled && (row.configured || row.hasCredentials)));
      } catch (error) {
        if (!cancelled) {
          setEnabledGateways([]);
          toast.error(error instanceof Error ? error.message : String(error));
        }
      } finally {
        if (!cancelled) setGatewaysLoaded(true);
      }
    })();
    return () => { cancelled = true; };
  }, [open]);

  const [taxModal, setTaxModal] = useState(false);
  const gatewayOptions = enabledGateways.map((item) => ({
    label: item.label || item.id,
    value: item.id,
  }));
  if (data?.gateway && !gatewayOptions.some((item) => item.value === data.gateway)) {
    const descriptor = getGatewayDescriptor(String(data.gateway));
    gatewayOptions.push({
      label: descriptor?.label || String(data.gateway),
      value: String(data.gateway),
    });
  }

  return (
    <>
      <Modal
        testId="admin-form-payment-type"
        title={data ? t('forms.updatePaymentType', { name: data?.name }) : t('forms.createPaymentType')}
        open={open}
        onClose={closeModal}
      >
        <form onSubmit={handleSubmit(onSubmit)}>
          {isBranchEditMode && (
            <p className="text-xs text-muted mb-3">{t('admin:hqBranchEdit.structuralLocked')}</p>
          )}
          <div className="flex gap-3 mb-3">
            <div className="flex-1">
              <InputField name="name" control={control} label={t('columns.name')} autoFocus error={errors?.name?.message} disabled={structuralLocked}/>
            </div>
            <div className="flex-1">
              <Controller
                render={({ field }) => (
                  <Input
                    type="number"
                    label={t('columns.priority')}
                    error={errors?.priority?.message}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
                name="priority"
                control={control}
              />
            </div>
          </div>

          <div className="flex gap-3 mb-3">
            <div className="flex-1">
              <label className="form-label" htmlFor="">{t('columns.type')}</label>
              <Controller
                render={({ field }) => (
                  <ReactSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={types.map(item => ({
                      label: item,
                      value: item
                    }))}
                    isDisabled={structuralLocked}
                  />
                )}
                name="type"
                control={control}
              />
            </div>
          </div>

          {isPointsType && (
            <div className="grid grid-cols-3 gap-3 mb-3">
              <div>
                <Controller
                  name="points_per_currency_unit"
                  control={control}
                  render={({ field }) => (
                    <Input
                      type="number"
                      label={t('forms.pointsPerCurrency')}
                      value={String(field.value ?? 100)}
                      onChange={field.onChange}
                    />
                  )}
                />
              </div>
              <div>
                <Controller
                  name="min_redeem_points"
                  control={control}
                  render={({ field }) => (
                    <Input
                      type="number"
                      label={t('forms.minRedeemPoints')}
                      value={String(field.value ?? "")}
                      onChange={field.onChange}
                    />
                  )}
                />
              </div>
              <div>
                <Controller
                  name="max_redeem_points"
                  control={control}
                  render={({ field }) => (
                    <Input
                      type="number"
                      label={t('forms.maxRedeemPoints')}
                      value={String(field.value ?? "")}
                      onChange={field.onChange}
                    />
                  )}
                />
              </div>
            </div>
          )}

          {isRemoteType && (
            <div className="mb-3">
              <label className="form-label" htmlFor="">{t('forms.gatewayProvider')}</label>
              <Controller
                render={({ field }) => (
                  <ReactSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={gatewayOptions}
                    isClearable
                    isDisabled={structuralLocked}
                    placeholder={t('forms.selectEnabledGateway')}
                  />
                )}
                name="gateway"
                control={control}
              />
              {gatewaysLoaded && enabledGateways.length === 0 && (
                <p className="text-sm text-muted mt-2">{t('forms.noEnabledPaymentGateways')}</p>
              )}
              <p className="text-sm text-muted mt-2">{t('forms.configureGatewayInIntegrations')}</p>
            </div>
          )}

          <div className="flex gap-3 mb-3 items-end">
            <div className="flex-1">
              <label className="form-label" htmlFor="">{t('columns.tax')}</label>
              <Controller
                render={({ field }) => (
                  <ReactSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={taxes?.data?.map(item => ({
                      label: `${item.name} ${item.rate}%`,
                      value: item.id.toString()
                    }))}
                    isClearable
                  />
                )}
                name="tax"
                control={control}
              />
            </div>
            <IconTooltipButton label={t('common:actions.add')} type="button" variant="primary" onClick={() => setTaxModal(true)}><FontAwesomeIcon icon={faPlus}/></IconTooltipButton>
          </div>

          <div>
            <Button type="submit" variant="primary">{t('common:actions.save')}</Button>
          </div>
        </form>
      </Modal>

      {taxModal && (
        <TaxForm
          open={true}
          onClose={() => {
            fetchTaxes();
            setTaxModal(false);
          }}
        />
      )}
    </>
  )
}
