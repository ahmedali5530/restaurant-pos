import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import { useTranslation } from 'react-i18next';
import * as yup from "yup";
import {Controller, useFieldArray, useForm, useWatch} from "react-hook-form";
import {yupResolver} from "@hookform/resolvers/yup";
import {toast} from "sonner";
import useApi, {SettingsData} from "@/api/db/use.api.ts";
import {Tables} from "@/api/db/tables.ts";
import {useDB} from "@/api/db/db.ts";
import {Modal} from "@/components/common/react-aria/modal.tsx";
import {Input, InputError} from "@/components/common/input/input.tsx";
import {InputField} from "@/components/common/form/rhf-fields.tsx";
import {Button} from "@/components/common/input/button.tsx";
import {AiSparklesIcon} from "@/components/common/icons/ai-sparkles.tsx";
import {ReactSelect} from "@/components/common/input/custom.react.select.tsx";
import {InventoryIssue} from "@/api/model/inventory_issue.ts";
import {InventoryItem} from "@/api/model/inventory_item.ts";
import {User} from "@/api/model/user.ts";
import {InventoryLocation} from "@/api/model/inventory_location.ts";
import {RecordId} from "surrealdb";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faPlus, faTrash} from "@fortawesome/free-solid-svg-icons";
import get from "lodash/get";
import {appPage} from "@/store/jotai.ts";
import {useAtom} from "jotai";
import {fetchNextSequentialNumber, isUniqueRecordNumber} from "@/utils/recordNumbers.ts";
import {DatePicker} from "@/components/common/antd/datepicker.tsx";
import {DateValue} from "react-aria-components";
import {dateToCalendarDate, getToday} from "@/utils/date.ts";
import {Switch} from "@/components/common/input/switch.tsx";
import { documentCreatedAtFromDateValue, toJsDate } from "@/lib/datetime.ts";
import {fetchNetQuantity} from "@/utils/inventory.ts";
import {syncDishRecipeCostsForItems} from "@/lib/inventory/dish.recipe.cost.ts";
import {InventoryFormLineTotal} from "@/components/inventory/common/form.line.total.tsx";
import { postDocument } from "@/lib/inventory/posting.service.ts";
import { useIntegrationManager } from "@/providers/integration.provider.tsx";
import { canEdit, isLocked } from "@/lib/inventory/lifecycle.ts";
import {
  formatDependencyMessage,
  getDependencies,
} from "@/lib/inventory/dependency-validator.ts";
import { recordIdToString } from "@/api/reports/shared/records.ts";
import { InventoryDocumentStatusBadge } from "@/components/inventory/common/document.status.badge.tsx";
import { useInventoryLocations } from "@/hooks/useInventoryLocations.ts";
import { ensureLocationForKitchen, toLocationRecordId } from "@/lib/inventory/location.service.ts";
import {convertQuantityOnlyLine} from "@/lib/inventory/unit.convert.ts";
import {formatInventoryNumber, withInventoryCurrency} from "@/lib/inventory/rounding.ts";
import {
  lineEnteredDefaults,
  QuantityUomFields,
} from "@/components/inventory/common/quantity.uom.fields.tsx";
import {normalizeUom} from "@/utils/inventoryUom.ts";
import { toRecordId, safeNumber } from "@/lib/utils.ts";
import { IconTooltipButton } from "@/components/common/input/icon.tooltip.button.tsx";
import {DataImportModal} from "@/components/common/data-import/data-import-modal.tsx";
import {createIssueImportConfig} from "@/components/inventory/issues/issue.import.config.ts";
import {getLastPurchaseUnitCostOrNull} from "@/lib/inventory/last.purchase.price.ts";
import {lineAmount} from "@/lib/inventory/line.cost.ts";

/** Convert entered qty × stock-unit price into a money amount for display. */
function issueLineMoney(opts: {
  quantity?: number | string | null;
  price?: number | string | null;
  enteredUom?: string | null;
  stockUom?: string | null;
}): number {
  const qty = safeNumber(opts.quantity);
  const price = safeNumber(opts.price);
  if (!qty || !price) return 0;
  try {
    const stock = convertQuantityOnlyLine({
      enteredQuantity: qty,
      enteredUom: opts.enteredUom || opts.stockUom,
      stockUom: opts.stockUom || opts.enteredUom,
      stockUnitPrice: price,
    });
    return lineAmount(stock.price, stock.quantity);
  } catch {
    return lineAmount(price, qty);
  }
}

interface InventoryIssueItemFormValue {
  location: { label: string; value: string } | null;
  item: { label: string; value: string } | null;
  requested?: number | string;
  quantity: number | string;
  entered_uom?: string;
  price?: number | string;
  comments?: string;
}

interface InventoryIssueFormValues {
  invoice_number: number | string;
  issued_to?: { label: string; value: string } | null;
  /** Destination stock location (typically a kitchen location). */
  location?: { label: string; value: string } | null;
  date?: DateValue | null;
  documents?: FileList;
  update_item_cost?: boolean;
  update_recipe_cost?: boolean;
  items: InventoryIssueItemFormValue[];
}

interface Props {
  open: boolean;
  onClose: () => void;
  data?: InventoryIssue;
}

const createValidationSchema = (db: ReturnType<typeof useDB>, currentId?: string) => yup.object({
  invoice_number: yup.number().required('This is required').test(
    "unique-issue-invoice",
    "Invoice number already exists",
    async function (value) {
      if (value === undefined || value === null) {
        return true;
      }

      const isUnique = await isUniqueRecordNumber(
        db,
        Tables.inventory_issues,
        "invoice_number",
        value,
        currentId
      );

      if (!isUnique) {
        return this.createError({
          message: "Invoice number already exists",
          path: "invoice_number"
        });
      }

      return true;
    }
  ),
  issued_to: yup.object({
    label: yup.string(),
    value: yup.string()
  }).required('This is required'),
  location: yup.object({
    label: yup.string(),
    value: yup.string()
  }).required('This is required'),
  date: yup.mixed().nullable().optional(),
  documents: yup.mixed().optional(),
  update_item_cost: yup.boolean().optional(),
  update_recipe_cost: yup.boolean().optional(),
  items: yup.array().of(
    yup.object({
      location: yup.object({
        label: yup.string(),
        value: yup.string()
      }).required("Location is required"),
      item: yup.object({
        label: yup.string(),
        value: yup.string()
      }).required("This is required").nullable(),
      requested: yup.number().typeError("This should be a number").nullable().optional(),
      quantity: yup.number().typeError("This should be a number").required("This is required"),
      entered_uom: yup.string().nullable().optional(),
      price: yup.number().typeError("This should be a number").nullable().optional(),
      comments: yup.string().nullable().optional(),
    })
  ).min(1, "Add at least one item"),
}).required();

export const InventoryIssueForm = ({open, onClose, data}: Props) => {
  const { t } = useTranslation(['inventory', 'common']);
  const db = useDB();
  const { manager } = useIntegrationManager();
  const validationSchema = useMemo(() => createValidationSchema(db, data?.id), [db, data?.id]);
  const resolver = useMemo(() => yupResolver(validationSchema), [validationSchema]);
  const [postingAfterSave, setPostingAfterSave] = useState(false);
  // Missing status means "posted" only for existing legacy rows — new creates are editable.
  const locked = Boolean(data?.id) && isLocked(data?.status);

  const [state, ] = useAtom(appPage);

  const {
    data: items,
    fetchData: fetchItems,
    isFetching: loadingItems,
  } = useApi<SettingsData<InventoryItem>>(Tables.inventory_items, ['deleted_at = none'], [], 0, 9999, ["locations"], {
    enabled: false
  });

  const {
    data: users,
    fetchData: fetchUsers,
    isFetching: loadingUsers,
  } = useApi<SettingsData<User>>(Tables.users, ['deleted_at = none'], [], 0, 9999, [], {
    enabled: false
  });

  const {
    options: sourceLocationOptions,
    loading: loadingSourceLocations,
  } = useInventoryLocations(open);

  const {
    options: destinationLocationOptions,
    loading: loadingDestinationLocations,
  } = useInventoryLocations(open, {types: [], sync: true});

  const {
    control,
    register,
    handleSubmit,
    formState: {errors},
    reset,
    setValue,
    watch,
    setError,
    clearErrors,
    getValues,
  } = useForm({
    resolver
  });

  const watchedItems = useWatch({
    control,
    name: "items"
  });
  const [rowNetQuantities, setRowNetQuantities] = useState<Record<number, number | undefined>>({});
  /** Last purchase unit cost per line index (null = none / not loaded). */
  const [lastPrices, setLastPrices] = useState<Record<number, number | null>>({});
  const netQuantityCacheRef = useRef<Record<string, number>>({});
  const createEmptyItem = useCallback(() => ({
    location: null,
    item: null,
    requested: 1,
    quantity: 1,
    entered_uom: "",
    price: 0,
    comments: ""
  }), []);

  const resetInventoryState = useCallback(() => {
    netQuantityCacheRef.current = {};
    setRowNetQuantities({});
    setLastPrices({});
  }, [setRowNetQuantities]);

  const loadLastPurchaseHint = useCallback(
    async (index: number, itemId: string | null | undefined) => {
      if (!itemId) {
        setLastPrices((prev) => ({...prev, [index]: null}));
        return null;
      }
      try {
        const last = await getLastPurchaseUnitCostOrNull(db, itemId);
        setLastPrices((prev) => ({...prev, [index]: last}));
        return last;
      } catch {
        setLastPrices((prev) => ({...prev, [index]: null}));
        return null;
      }
    },
    // db omitted from deps — including it re-creates this callback and can re-trigger form resets.
    []
  );

  const applyIssuePriceOptions = useCallback(
    async (index: number, itemId: string | null | undefined, catalog?: InventoryItem | null) => {
      if (!itemId) {
        setLastPrices((prev) => ({...prev, [index]: null}));
        setValue(`items.${index}.price`, 0);
        return;
      }

      const last = await loadLastPurchaseHint(index, itemId);

      const itemPrice =
        catalog?.price != null && Number.isFinite(Number(catalog.price))
          ? Number(catalog.price)
          : null;
      const averagePrice =
        catalog?.average_price != null && Number.isFinite(Number(catalog.average_price))
          ? Number(catalog.average_price)
          : null;

      // Prefer last purchase, then catalog item price, then average — never invent a value.
      const preferred =
        last != null && last > 0
          ? last
          : itemPrice != null && itemPrice > 0
            ? itemPrice
            : averagePrice != null && averagePrice > 0
              ? averagePrice
              : last ?? itemPrice ?? averagePrice ?? 0;
      setValue(`items.${index}.price`, preferred);
    },
    [loadLastPurchaseHint, setValue]
  );

  const fetchNetQuantityForLocation = useCallback(async (itemId: string, locationId: string) => {
    return fetchNetQuantity(db, itemId, locationId);
  }, []);

  const {fields, append, remove, replace, update} = useFieldArray({
    control,
    name: "items"
  });

  const [importModal, setImportModal] = useState(false);
  const issueImportConfig = useMemo(
    () => createIssueImportConfig({
      db,
      t,
      append: (line) => append({...line, price: 0}),
      update: (index, line) => update(index, {...line, price: 0}),
      getLines: () => getValues("items") ?? [],
    }),
    [db, t, append, update, getValues]
  );

  useEffect(() => {
    if (open) {
      fetchItems();
      fetchUsers();
    }
  }, [open, fetchItems, fetchUsers]);

  useEffect(() => {
    let cancelled = false;

    const applyReset = async () => {
      if (data) {
        resetInventoryState();

        let destinationLocation: {label: string; value: string} | null = null;
        if (data.location) {
          destinationLocation = {
            label: data.location.name,
            value: recordIdToString(data.location.id),
          };
        } else if (data.kitchen?.id) {
          try {
            const locationId = await ensureLocationForKitchen(
              db,
              recordIdToString(data.kitchen.id)
            );
            if (!cancelled) {
              destinationLocation = {
                label: data.kitchen.name,
                value: locationId,
              };
            }
          } catch (error) {
            console.error("Failed to resolve location for kitchen", error);
          }
        }

        if (cancelled) return;

        reset({
          invoice_number: data?.invoice_number,
          issued_to: data.issued_to ? {
            label: `${data.issued_to.first_name} ${data.issued_to.last_name}`,
            value: recordIdToString(data.issued_to.id)
          } : null,
          location: destinationLocation,
          date: data.created_at ? dateToCalendarDate(toJsDate(data.created_at)) : getToday(),
          documents: undefined,
          update_item_cost: false,
          update_recipe_cost: false,
          items: data.items?.map(item => {
            const loc = item.location;
            const entered = lineEnteredDefaults(item as any);
            return {
              location: loc ? {
                label: loc.name,
                value: recordIdToString(loc.id)
              } : null,
              item: item.item ? {
                label: `${item.item.name}-${item.item.code}`,
                value: recordIdToString(item.item.id)
              } : null,
              requested: item.requested ?? 1,
              quantity: entered.quantity || 1,
              entered_uom: entered.entered_uom,
              price: item.price ?? 0,
              comments: item.comments ?? "",
            };
          })
        });
      } else if (open) {
        resetInventoryState();
        reset({
          invoice_number: 1,
          issued_to: null,
          location: null,
          date: getToday(),
          documents: undefined,
          update_item_cost: false,
          update_recipe_cost: false,
          items: [createEmptyItem()]
        });
      }
    };

    void applyReset();
    return () => {
      cancelled = true;
    };
    // Intentionally omit db / loadLastPurchaseHint — they must not re-reset the form.
  }, [data, open, reset, resetInventoryState, createEmptyItem]);

  // Load last-purchase hints for an existing document without resetting form values.
  useEffect(() => {
    if (!open || !data?.id || !data.items?.length) return;
    let cancelled = false;
    const lines = data.items;
    void (async () => {
      for (let index = 0; index < lines.length; index++) {
        const item = lines[index];
        const itemId = item.item?.id ? recordIdToString(item.item.id) : null;
        if (!itemId || cancelled) continue;
        await loadLastPurchaseHint(index, itemId);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, data?.id, loadLastPurchaseHint]);

  useEffect(() => {
    if (!open || data?.id) {
      return;
    }

    let isMounted = true;

    fetchNextSequentialNumber(db, Tables.inventory_issues, "invoice_number")
      .then((nextNumber) => {
        if (isMounted) {
          setValue("invoice_number", nextNumber);
        }
      })
      .catch((error) => {
        console.error("Failed to fetch next issue number", error);
        toast.error(t('toast:inventory.unableGenerateIssueNumber'));
      });

    return () => {
      isMounted = false;
    };
  }, [open, data?.id, setValue]);

  useEffect(() => {
    if (open && !data && fields.length === 0) {
      append(createEmptyItem());
    }
  }, [open, data, fields.length, append, createEmptyItem]);

  useEffect(() => {
    watchedItems?.forEach((item, index) => {
      const itemId = item?.item?.value;
      const locationId = item?.location?.value;
      
      if (!itemId || !locationId) {
        setRowNetQuantities(prev => {
          if (prev[index] === undefined) return prev;
          const next = {...prev};
          delete next[index];
          return next;
        });
        return;
      }

      const cacheKey = `${itemId}-${locationId}`;
      const cached = netQuantityCacheRef.current[cacheKey];
      if (cached !== undefined) {
        setRowNetQuantities(prev => {
          if (prev[index] === cached) return prev;
          return {...prev, [index]: cached};
        });
        return;
      }

      fetchNetQuantityForLocation(itemId, locationId)
        .then((value) => {
          netQuantityCacheRef.current[cacheKey] = value;
          setRowNetQuantities(prev => ({ ...prev, [index]: value }));
        })
        .catch((error) => {
          console.error("Failed to fetch net quantity", error);
          netQuantityCacheRef.current[cacheKey] = 0;
          setRowNetQuantities(prev => ({ ...prev, [index]: 0 }));
        });
    });
  }, [watchedItems, fetchNetQuantityForLocation]);

  const validateAvailableStock = useCallback(async (formValues: InventoryIssueFormValues) => {
    let isValid = true;

    for (let index = 0; index < formValues.items.length; index++) {
      const row = formValues.items[index];
      const itemId = row.item?.value;
      const locationId = row.location?.value;
      
      if (!itemId || !locationId) continue;

      const catalog = ((items?.data ?? []) as InventoryItem[]).find(
        (it) => String(it.id) === String(itemId)
      );
      let desiredInStock = Number(row.quantity) || 0;
      if (desiredInStock <= 0) continue;
      try {
        desiredInStock = convertQuantityOnlyLine({
          enteredQuantity: desiredInStock,
          enteredUom: row.entered_uom || catalog?.uom,
          stockUom: catalog?.uom,
        }).quantity;
      } catch {
        // leave desired as entered when conversion fails; save will reject
      }

      const cacheKey = `${itemId}-${locationId}`;
      let available = rowNetQuantities[index] ?? netQuantityCacheRef.current[cacheKey];

      if (available === undefined) {
        try {
          available = await fetchNetQuantityForLocation(itemId, locationId);
          netQuantityCacheRef.current[cacheKey] = available;
          setRowNetQuantities(prev => ({ ...prev, [index]: available }));
        } catch (error) {
          console.error("Failed to validate inventory", error);
          available = 0;
        }
      }

      if (available < desiredInStock) {
        setError(`items.${index}.quantity` as const, {
          type: "manual",
          message: `Only ${formatInventoryNumber(available)}${catalog?.uom ? ` ${catalog.uom}` : ""} available`
        });
        isValid = false;
      } else {
        clearErrors(`items.${index}.quantity` as const);
      }
    }

    return isValid;
  }, [rowNetQuantities, fetchNetQuantityForLocation, setError, clearErrors, setRowNetQuantities]);

  const closeModal = () => {
    onClose();
    setPostingAfterSave(false);
    resetInventoryState();
    reset({
      invoice_number: 1,
      issued_to: null,
      location: null,
      date: getToday(),
      documents: undefined,
      update_item_cost: false,
      update_recipe_cost: false,
      items: [createEmptyItem()]
    });
  };

  const convertFilesToDocuments = async (files: FileList | null | undefined): Promise<RecordId[]> => {
    if (!files || files.length === 0) return [];

    const documentRefs: RecordId[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const content = await file.arrayBuffer();

      const [created] = await db.create(Tables.documents, {
        name: file.name,
        content,
        size: file.size,
        type: file.type || undefined,
      });

      if (created?.id) {
        documentRefs.push(created.id as RecordId);
      }
    }

    return documentRefs;
  };

  const onSubmit = async (values: any, options?: { postAfterSave?: boolean }) => {
    try {
      if (data?.id) {
        const deps = await getDependencies(db, "issue", String(data.id));
        if (deps.length > 0) {
          toast.error(formatDependencyMessage("issue", deps));
          return;
        }
        if (!canEdit(data.status)) {
          toast.error("Posted documents cannot be edited");
          return;
        }
      }

      const hasAvailableStock = await validateAvailableStock(values);
      if (!hasAvailableStock) {
        toast.error(t('toast:inventory.itemsExceedQuantity'));
        return;
      }

      const documentRefs = await convertFilesToDocuments(values.documents);

      const destinationLocationId = values.location?.value
        ? recordIdToString(values.location.value)
        : undefined;

      const payload: Record<string, unknown> = {
        issued_to: values.issued_to ? toRecordId(values.issued_to.value) : undefined,
        location: destinationLocationId ? toLocationRecordId(destinationLocationId) : undefined,
        items: [],
        invoice_number: Number(values.invoice_number),
        documents: documentRefs.length > 0 ? documentRefs : undefined,
        status: data?.id ? (data.status && data.status !== "posted" ? data.status : "draft") : "draft",
      };

      if (!data?.id) {
        payload.created_at = documentCreatedAtFromDateValue(values.date ?? null);
        if (state?.user?.id) {
          payload.created_by = toRecordId(state.user.id);
        }
      }

      let issueId: any = data?.id;

      if (issueId) {
        await db.merge(issueId, payload);
        if (data?.items?.length) {
          await Promise.all(
            data.items
              .filter((item) => item.id)
              .map((item) => db.delete(item.id!))
          );
        }
      } else {
        const [created] = await db.create(Tables.inventory_issues, payload);
        issueId = created?.id;
      }

      const issueIdString = issueId
        ? typeof issueId === "string"
          ? issueId
          : issueId
        : undefined;

      if (!issueIdString) {
        throw new Error("Failed to resolve issue identifier");
      }

      const catalogItems = (items?.data ?? []) as InventoryItem[];
      const itemRefs = [];
      await Promise.all(
        values.items.map(async (item) => {
          const catalog = catalogItems.find((it) => String(it.id) === String(item.item?.value));
          const stock = convertQuantityOnlyLine({
            enteredQuantity: Number(item.quantity),
            enteredUom: item.entered_uom || catalog?.uom,
            stockUom: catalog?.uom,
            stockUnitPrice:
              item.price !== undefined && item.price !== "" ? Number(item.price) : catalog?.price,
          });
          const [created] = await db.create(Tables.inventory_issue_items, {
            issue: toRecordId(issueIdString),
            item: item.item ? toRecordId(item.item.value) : undefined,
            location: item.location ? toRecordId(item.location.value) : undefined,
            requested: item.requested !== undefined && item.requested !== "" ? Number(item.requested) : undefined,
            quantity: stock.quantity,
            entered_quantity: stock.entered_quantity,
            entered_uom: stock.entered_uom,
            price: stock.price > 0 ? stock.price : undefined,
            comments: item.comments?.trim() ? item.comments.trim() : undefined,
          });

          if (created?.id) {
            itemRefs.push(created.id);
          }

          // Update item price if switch is enabled (stock-unit price)
          if (values.update_item_cost && item.item?.value && stock.price > 0) {
            await db.merge(toRecordId(item.item.value), {
              price: stock.price
            });
          }
        }
        )
      );

      await db.merge(issueIdString, {
        items: itemRefs,
      });

      if (values.update_recipe_cost) {
        const issuedItemIds = values.items
          .map((item) => item.item?.value)
          .filter((id): id is string => Boolean(id));
        await syncDishRecipeCostsForItems(db, issuedItemIds);
      }

      if (options?.postAfterSave) {
        const userId = state?.user?.id ? recordIdToString(state.user.id) : undefined;
        const result = await postDocument({
          db,
          documentType: "issue",
          documentId: String(issueIdString),
          userId,
          integrationManager: manager,
        });
        toast.success(
          result.skipped
            ? (result.reason || t('toast:inventory.issueSaved'))
            : `Issue posted (${result.ledgerEntryCount} ledger entries)`
        );
      } else {
        toast.success(t('toast:inventory.issueSaved'));
      }
      closeModal();
    } catch (error) {
      console.log(error)
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setPostingAfterSave(false);
    }
  };

  const itemsList = (items?.data ?? []) as (InventoryItem & { locations?: InventoryLocation[] })[];

  const getItemOptionsForLocation = useCallback((locationId?: string) => {
    if (!locationId) {
      return [];
    }
    const filtered = itemsList.filter((item) => {
      const locs = item.locations;
      if (!locs?.length) return true;
      return locs.some((loc) => loc.id.toString() === locationId.toString());
    });
    return filtered.map(item => ({
      label: item.code ? `${item.name}-${item.code}` : item.name,
      value: item.id.toString()
    }));
  }, [itemsList]);

  const userOptions = users?.data?.map(user => ({
    label: `${user.first_name} ${user.last_name}`,
    value: recordIdToString(user.id)
  })) ?? [];

  return (
    <>
    <Modal
      title={data ? `Update issue# ${data?.invoice_number}` : "Create new issue"}
      open={open}
      onClose={closeModal}
      size="xl"
    >
      <form onSubmit={handleSubmit((values) => onSubmit(values))}>
        <div className="flex flex-col gap-3 mb-3">
          <div className="flex gap-3">
            <div className="flex-1">
              <Controller
                name="invoice_number"
                control={control}
                render={({field}) => (
                  <Input value={field.value} onChange={field.onChange} label={t('columns.issueNumber')} error={get(errors, ["invoice_number", "message"])} />
                )}
              />
            </div>
            <div className="flex-1">
              <label className="form-label">{t('columns.issuedTo')}</label>
              <Controller
                name="issued_to"
                control={control}
                render={({field}) => (
                  <ReactSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={userOptions}
                    isLoading={loadingUsers}
                    isClearable
                  />
                )}
              />
              <InputError error={get(errors, ["issued_to", "message"])}/>
            </div>
            <div className="flex-1">
              <label className="form-label">{t('columns.location')}</label>
              <Controller
                name="location"
                control={control}
                render={({field}) => (
                  <ReactSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={destinationLocationOptions}
                    isLoading={loadingDestinationLocations}
                    isClearable
                  />
                )}
              />
              <InputError error={get(errors, ["location", "message"])}/>
            </div>
            <div className="flex-1">
              <Controller
                name="date"
                control={control}
                render={({field}) => (
                  <DatePicker
                    label={t('forms.date')}
                    value={field.value as any}
                    onChange={field.onChange}
                    maxValue={getToday()}
                    isClearable={false}
                  />
                )}
              />
              <InputError error={get(errors, ["date", "message"])}/>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="form-label">Documents</label>
              <input
                type="file"
                multiple
                {...register("documents")}
                className="w-full px-3 py-2 border border-border rounded-lg"
              />
              <InputError error={get(errors, ["documents", "message"])}/>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <Controller
                name="update_item_cost"
                control={control}
                render={({field}) => (
                  <Switch checked={field.value || false} onChange={field.onChange}>
                    Update cost of item itself
                  </Switch>
                )}
              />
            </div>
            <div className="flex-1">
              <Controller
                name="update_recipe_cost"
                control={control}
                render={({field}) => (
                  <Switch checked={field.value || false} onChange={field.onChange}>
                    Update recipe cost
                  </Switch>
                )}
              />
            </div>
          </div>

          <fieldset className="border-2 border-border rounded-lg p-3">
            <legend>{t('tabs.items')}</legend>
            <div className="mb-3 flex gap-2">
              <Button
                type="button"
                icon={faPlus}
                variant="primary"
                onClick={() => append(createEmptyItem())}
              >
                Add item
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setImportModal(true)}
              >
                <span className="mr-2"><AiSparklesIcon /></span>
                {t('common:actions.smartImport', {defaultValue: 'AI Import'})}
              </Button>
              <InputError error={get(errors, ["items", "message"])}/>
            </div>

            {fields.map((field, index) => {
              const rowLocationId = watchedItems?.[index]?.location?.value;
              const rowItemOptions = getItemOptionsForLocation(rowLocationId);
              const selectedItemId = watchedItems?.[index]?.item?.value;
              const catalogForRow = selectedItemId
                ? itemsList.find((it) => String(it.id) === String(selectedItemId))
                : undefined;
              const stockUomForRow =
                normalizeUom(catalogForRow?.uom) ?? catalogForRow?.uom ?? null;
              const rowMoney = issueLineMoney({
                quantity: watchedItems?.[index]?.quantity,
                price: watchedItems?.[index]?.price,
                enteredUom: watchedItems?.[index]?.entered_uom || stockUomForRow,
                stockUom: stockUomForRow,
              });

              return (
              <div className="flex flex-col mb-3" key={field.id}>
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="form-label">{t('columns.location')}</label>
                    <Controller
                      name={`items.${index}.location`}
                      control={control}
                      render={({field}) => (
                        <ReactSelect
                          value={field.value}
                          onChange={(value) => {
                            field.onChange(value);
                            setValue(`items.${index}.item`, null);
                          }}
                          options={sourceLocationOptions}
                          isLoading={loadingSourceLocations}
                        />
                      )}
                    />
                    <InputError error={get(errors, ["items", index, "location", "message"])}/>
                  </div>
                    <div className="flex-1">
                    <label className="form-label">{t('buttons.item')}</label>
                    <Controller
                      name={`items.${index}.item`}
                      control={control}
                      render={({field}) => (
                        <ReactSelect
                          value={field.value}
                          onChange={(option) => {
                            field.onChange(option);
                            const catalog = itemsList.find((it) => it.id.toString() === option?.value);
                            if (catalog?.uom) {
                              setValue(
                                `items.${index}.entered_uom`,
                                normalizeUom(catalog.uom) ?? catalog.uom
                              );
                            }
                            void applyIssuePriceOptions(index, option?.value, catalog);
                          }}
                          options={rowItemOptions}
                          isLoading={loadingItems}
                          isDisabled={!rowLocationId}
                        />
                      )}
                    />
                    <InputError error={get(errors, ["items", index, "item", "message"])}/>
                  </div>
                  <div className="flex-1">
                    <Controller
                      name={`items.${index}.requested`}
                      control={control}
                      render={({field}) => (
                        <Input
                          label={t('forms.requested')}
                          type="number"
                          value={field.value as number | string | undefined}
                          onChange={field.onChange}
                          error={get(errors, ["items", index, "requested", "message"])}
                        />
                      )}
                    />
                  </div>
                  <div className="flex-1">
                    <QuantityUomFields
                      control={control}
                      quantityName={`items.${index}.quantity`}
                      uomName={`items.${index}.entered_uom`}
                      stockUom={
                        itemsList.find(
                          (it) => String(it.id) === String(watchedItems?.[index]?.item?.value)
                        )?.uom
                      }
                      errors={errors}
                      disabled={!rowLocationId}
                    />
                    {rowLocationId && (
                      <p className="text-xs text-muted mt-1">
                        Available: {rowNetQuantities[index] ?? "—"}
                        {(() => {
                          const uom = itemsList.find(
                            (it) => String(it.id) === String(watchedItems?.[index]?.item?.value)
                          )?.uom;
                          return uom ? ` ${uom}` : "";
                        })()}
                      </p>
                    )}
                  </div>
                  <div className="flex-1 self-start min-w-[140px]">
                    {(() => {
                      const catalog = catalogForRow;
                      const stockUom = stockUomForRow;
                      const priceLabel = stockUom
                        ? t("forms.pricePerUom", {
                            uom: stockUom,
                            defaultValue: `Price / ${stockUom}`,
                          })
                        : t("columns.price");
                      const itemPrice =
                        catalog?.price != null && Number.isFinite(Number(catalog.price))
                          ? Number(catalog.price)
                          : null;
                      const averagePrice =
                        catalog?.average_price != null &&
                        Number.isFinite(Number(catalog.average_price))
                          ? Number(catalog.average_price)
                          : null;
                      const last = lastPrices[index];
                      const uomSuffix = stockUom ? `/${stockUom}` : "";

                      return (
                        <>
                          <Controller
                            name={`items.${index}.price`}
                            control={control}
                            render={({field}) => (
                              <Input
                                label={priceLabel}
                                type="number"
                                value={field.value as number | string | undefined}
                                onChange={field.onChange}
                                error={get(errors, ["items", index, "price", "message"])}
                                disabled={!rowLocationId || !selectedItemId}
                              />
                            )}
                          />
                          {selectedItemId &&
                            (itemPrice != null || averagePrice != null || last != null) && (
                            <div className="mt-1 text-xs text-muted flex flex-wrap gap-x-2 gap-y-0.5">
                              {itemPrice != null && (
                                <button
                                  type="button"
                                  className="underline hover:text-foreground"
                                  onClick={() => setValue(`items.${index}.price`, itemPrice)}
                                >
                                  {t("forms.itemPrice", {defaultValue: "Item"})}:{" "}
                                  {withInventoryCurrency(itemPrice)}
                                  {uomSuffix}
                                </button>
                              )}
                              {last != null && (
                                <button
                                  type="button"
                                  className="underline hover:text-foreground"
                                  onClick={() => setValue(`items.${index}.price`, last)}
                                >
                                  {t("forms.lastPrice", {defaultValue: "Last"})}:{" "}
                                  {withInventoryCurrency(last)}
                                  {uomSuffix}
                                </button>
                              )}
                              {averagePrice != null && (
                                <button
                                  type="button"
                                  className="underline hover:text-foreground"
                                  onClick={() => setValue(`items.${index}.price`, averagePrice)}
                                >
                                  {t("forms.averagePrice", {defaultValue: "Avg"})}:{" "}
                                  {withInventoryCurrency(averagePrice)}
                                  {uomSuffix}
                                </button>
                              )}
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                  <div className="flex-1">
                    <InputField
                      name={`items.${index}.comments`}
                      control={control}
                      label={t('forms.comments')}
                    />
                  </div>
                  {selectedItemId && rowMoney > 0 && (
                    <div className="flex-0 self-end min-w-[120px] text-right pb-1">
                      <div className="text-muted">{t("columns.total")}</div>
                      <div className="font-semibold text-foreground">
                        {withInventoryCurrency(rowMoney)}
                      </div>
                    </div>
                  )}
                  <div className="flex-0 self-end">
                    <IconTooltipButton label={t('common:actions.remove')}
                      type="button"
                      variant="danger"
                     
                      onClick={() => remove(index)}
                    >
                      <FontAwesomeIcon icon={faTrash}/>
                    </IconTooltipButton>
                  </div>
                </div>
              </div>
              );
            })}
            <InventoryFormLineTotal
              control={control}
              name="items"
              resolveStockUom={(line) => {
                const catalog = itemsList.find(
                  (it) => String(it.id) === String(line?.item?.value)
                );
                return normalizeUom(catalog?.uom) ?? catalog?.uom ?? null;
              }}
            />
          </fieldset>
        </div>

        <div className="flex gap-2 items-center">
          {data?.status && <InventoryDocumentStatusBadge status={data.status} />}
          {!locked && (
            <>
              <Button type="submit" variant="secondary" disabled={postingAfterSave}>
                {t('common:actions.save')} (Draft)
              </Button>
              <Button
                type="button"
                variant="primary"
                isLoading={postingAfterSave}
                disabled={postingAfterSave}
                onClick={() => {
                  void handleSubmit((values) => {
                    setPostingAfterSave(true);
                    return onSubmit(values, { postAfterSave: true });
                  })();
                }}
              >
                Save &amp; Post
              </Button>
            </>
          )}
        </div>
      </form>
    </Modal>
    {importModal && (
      <DataImportModal
        isOpen
        onClose={() => setImportModal(false)}
        config={issueImportConfig}
        title={t('forms.smartImportIssueTitle', {defaultValue: 'AI Import issue lines'})}
        enableImportModes
        defaultMatchFields={['item']}
        onDone={() => setImportModal(false)}
      />
    )}
    </>
  );
};

