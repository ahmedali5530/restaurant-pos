import {Modal} from "@/components/common/react-aria/modal.tsx";
import {Input, InputError} from "@/components/common/input/input.tsx";
import {Button} from "@/components/common/input/button.tsx";
import { IconTooltipButton } from "@/components/common/input/icon.tooltip.button.tsx";
import {Controller, useFieldArray, useForm, useWatch} from "react-hook-form";
import {useDB} from "@/api/db/db.ts";
import {toast} from "sonner";
import {useTranslation} from 'react-i18next';
import i18n from '@/lib/i18n.ts';
import * as yup from "yup";
import {yupResolver} from "@hookform/resolvers/yup";
import {Dish} from "@/api/model/dish.ts";
import {ReactSelect} from "@/components/common/input/custom.react.select.tsx";
import useApi, {SettingsData} from "@/api/db/use.api.ts";
import {Category} from "@/api/model/category.ts";
import {Tables} from "@/api/db/tables.ts";
import {ModifierGroup} from "@/api/model/modifier_group.ts";
import {Workflow} from "@/api/model/workflow.ts";
import {Switch} from "@/components/common/input/switch.tsx";
import get from "lodash/get";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faPlus, faTrash} from "@fortawesome/free-solid-svg-icons";
import {CategoryForm} from "@/components/settings/categories/category.form.tsx";
import {ModifierGroupForm} from "@/components/settings/modifier_groups/modifier_group.form.tsx";
import {WorkflowForm} from "@/components/settings/workflows/workflow.form.tsx";
import {InventoryItem} from "@/api/model/inventory_item.ts";
import {canUseInDishRecipe} from "@/utils/inventoryItemTypes.ts";
import {StringRecordId, type RecordId} from "surrealdb";
import React, {useEffect, useState} from "react";
import {formatFileSize, MAX_UPLOAD_BYTES} from "@/utils/files";
import {roundInventory, withInventoryCurrency} from "@/lib/inventory/rounding.ts";
import { useHqCatalogBranchEdit } from '@/hooks/useHqCatalogBranchEdit.ts';
import {toStockLine} from "@/lib/inventory/unit.convert.ts";
import {QuantityUomFields} from "@/components/inventory/common/quantity.uom.fields.tsx";
import {normalizeUom} from "@/utils/inventoryUom.ts";

const inventoryItemOptionLabel = (item: InventoryItem) =>
  item.uom ? `${item.name} (${item.uom})` : item.name;

const inventoryItemUnitCost = (item: InventoryItem) =>
  Number(item.price ?? item.average_price ?? 0) || 0;

const findInventoryItem = (items: InventoryItem[] | undefined, id?: string | null) =>
  items?.find((i) => String(i.id) === String(id));

interface Props {
  open: boolean
  onClose: () => void;
  data: Dish[]
}

const numberField = yup
  .number()
  .transform((value, originalValue) => (originalValue === "" || originalValue === null ? undefined : value))
  .typeError(i18n.t('validation:mustBeNumber'));

const validationSchema = yup.object({
  price: numberField.min(0, i18n.t('forms.greaterThanOrEqualZero')).optional(),
  cost: numberField.min(0, i18n.t('forms.greaterThanOrEqualZero')).optional(),
  replace_workflow: yup.boolean().default(false),
  workflow: yup.object({
    label: yup.string(),
    value: yup.string()
  }).nullable().default(null),
  replace_categories: yup.boolean().default(false),
  categories: yup.array(yup.object({
    label: yup.string().required(),
    value: yup.string().required()
  })).default([]),
  replace_modifier_groups: yup.boolean().default(false),
  modifier_groups: yup.array(yup.object({
    modifier_group: yup.object({
      label: yup.string(),
      value: yup.string()
    }).required(i18n.t('validation:required')),
    has_required_modifiers: yup.boolean(),
    required_modifiers: yup.number().when("has_required_modifiers", (hasRequiredModifiers, schema) => {
      if (hasRequiredModifiers[0]) {
        return schema.min(1, i18n.t('validation:mustBeGreaterThanZero')).required(i18n.t('validation:required'));
      }

      return schema;
    }),
    should_auto_open: yup.boolean(),
    should_auto_select: yup.boolean(),
    priority: yup.number().required(i18n.t('validation:required')),
  })).default([]),
  replace_recipes: yup.boolean().default(false),
  recipes: yup.array(yup.object({
    item: yup.object({
      label: yup.string(),
      value: yup.string()
    }).required(i18n.t('validation:required')),
    quantity: yup.number().required(i18n.t('validation:required')).min(0.01, i18n.t('validation:quantityMin')),
    entered_uom: yup.string().nullable().optional(),
    cost: yup.number().required(i18n.t('validation:required')).min(0, i18n.t('validation:costMin')),
    is_price_locked: yup.boolean().optional(),
  })).default([]).test('unique-items', i18n.t('validation:uniqueItems'), function (recipes) {
    if (!recipes || recipes.length === 0) return true;
    const itemValues = recipes.map((recipe) => recipe?.item?.value).filter(Boolean);
    return itemValues.length === new Set(itemValues).size;
  })
});

export const DishBulkForm = ({ open, onClose, data }: Props) => {
  const { t } = useTranslation(['admin', 'common', 'validation', 'toast']);
  const { isBranchEditMode } = useHqCatalogBranchEdit(Tables.dishes);
  const defaultValues = {
    price: undefined,
    cost: undefined,
    replace_workflow: false,
    workflow: null,
    replace_categories: false,
    categories: [],
    replace_modifier_groups: false,
    modifier_groups: [],
    replace_recipes: false,
    recipes: [],
  };
  const [categoriesModal, setCategoriesModal] = useState(false);
  const [modifierGroupsModal, setModifierGroupsModal] = useState(false);
  const [workflowModal, setWorkflowModal] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoData, setPhotoData] = useState<ArrayBuffer | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  const db = useDB();

  const closeModal = () => {
    setPhotoData(null);
    setPhotoPreview(null);
    setPhotoFile(null);
    reset(defaultValues);
    onClose();
  };

  const {control, handleSubmit, formState: {errors}, reset, watch, setValue} = useForm({
    resolver: yupResolver(validationSchema),
    // defaultValues
  });

  const {
    data: categories,
    fetchData: fetchCategories,
    isFetching: loadingCategories
  } = useApi<SettingsData<Category>>(Tables.categories, [], [], 0, 99999, [], {
    enabled: false
  });

  const {
    data: modifierGroups,
    fetchData: fetchModifierGroups,
    isFetching: loadingModifierGroups
  } = useApi<SettingsData<ModifierGroup>>(Tables.modifier_groups, [], [], 0, 99999, ["modifiers", "modifiers.modifier"], {
    enabled: false
  });

  const {
    data: inventoryItems,
    fetchData: fetchInventoryItems,
    isFetching: loadingInventoryItems
  } = useApi<SettingsData<InventoryItem>>(Tables.inventory_items, ['deleted_at = none'], [], 0, 99999, ["category"], {
    enabled: false
  });

  const {
    data: workflows,
    fetchData: fetchWorkflows,
    isFetching: loadingWorkflows
  } = useApi<SettingsData<Workflow>>(Tables.workflows, ["deleted_at = none"], ["name asc"], 0, 99999, [], {
    enabled: false
  });

  useEffect(() => {
    if (open) {
      fetchCategories();
      fetchModifierGroups();
      fetchInventoryItems();
      fetchWorkflows();
      reset(defaultValues);
    }
  }, [open]);

  const {
    fields: modifierGroupFields,
    append: appendModifierGroup,
    remove: removeModifierGroup
  } = useFieldArray({
    name: "modifier_groups",
    control
  });

  const {
    fields: recipeFields,
    append: appendRecipe,
    remove: removeRecipe
  } = useFieldArray({
    name: "recipes",
    control
  });

  const replaceWorkflow = useWatch({control, name: "replace_workflow", defaultValue: false});
  const replaceCategories = useWatch({control, name: "replace_categories", defaultValue: false});
  const replaceModifierGroups = useWatch({control, name: "replace_modifier_groups", defaultValue: false});
  const replaceRecipes = useWatch({control, name: "replace_recipes", defaultValue: false});

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setPhotoFile(null);
      setPhotoData(null);
      setPhotoPreview(null);
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error(
        t('common:csvImport.fileTooLarge', { max: formatFileSize(MAX_UPLOAD_BYTES) })
      );
      setPhotoFile(null);
      setPhotoData(null);
      setPhotoPreview(null);
      event.target.value = '';
      return;
    }

    setPhotoFile(file);

    try {
      const buffer = await file.arrayBuffer();
      setPhotoData(buffer);
      const blob = new Blob([buffer], {type: file.type || "application/octet-stream"});
      setPhotoPreview(URL.createObjectURL(blob));
    } catch (error) {
      setPhotoFile(null);
      setPhotoData(null);
      setPhotoPreview(null);
      toast.error(t('toast:admin.failedReadPhoto'));
      console.log(error);
    }
  };

  const onSubmit = async (values: any) => {
    if (isBranchEditMode) {
      toast.error(t('admin:hqBranchEdit.bulkBlocked'));
      return;
    }
    if (!data?.length) {
      toast.error(t('toast:admin.noDishesSelected'));
      return;
    }

    const payload: any = {};
    if (values.price !== undefined) {
      payload.price = parseFloat(String(values.price));
    }
    if (values.cost !== undefined) {
      payload.cost = parseFloat(String(values.cost));
    }
    if (values.replace_categories) {
      payload.categories = values.categories.map((category) => new StringRecordId(category.value.toString()));
    }
    if (values.replace_workflow) {
      payload.workflow = values.workflow?.value ? new StringRecordId(values.workflow.value.toString()) : null;
      // Per-stage overrides are product/stage specific, so reset them on bulk assignment.
      payload.stage_overrides = null;
    }

    try {
      let photoDocumentId: string | undefined | RecordId;
      if (photoData && photoFile) {
        const [photo] = await db.create(Tables.documents, {
          name: photoFile.name,
          content: photoData,
          size: photoFile.size,
          type: photoFile.type || undefined,
        });
        photoDocumentId = photo.id;
      }

      for (const dish of data) {
        if (Object.keys(payload).length > 0) {
          await db.merge(dish.id, payload);
        }

        if (photoDocumentId) {
          await db.merge(dish.id, {dish_photo: photoDocumentId});
        }

        if (values.replace_modifier_groups) {
          await db.query(`DELETE ${dish.id}->${Tables.dish_modifier_groups} where in = ${dish.id}`);

          for (const modifierGroup of values.modifier_groups) {
            await db.query(
              `RELATE ${dish.id}->${Tables.dish_modifier_groups}->${modifierGroup.modifier_group.value}
               set has_required_modifiers = $has_required_modifiers,
               should_auto_open = $should_auto_open,
               required_modifiers = $required_modifiers,
               should_auto_select = $should_auto_select,
               priority = $priority`,
              {
                has_required_modifiers: modifierGroup.has_required_modifiers,
                should_auto_open: modifierGroup.should_auto_open,
                required_modifiers: modifierGroup.required_modifiers,
                should_auto_select: modifierGroup.should_auto_select,
                priority: Number(modifierGroup.priority ?? 0)
              }
            );
          }
        }

        if (values.replace_recipes) {
          await db.query(`DELETE ${Tables.dishes_recipes} WHERE menu_item = $dish`, {dish: dish.id});

          const recipeIds: RecordId[] = [];
          for (const recipe of values.recipes) {
            const invItem = findInventoryItem(inventoryItems?.data, recipe.item?.value);
            const stock = toStockLine({
              enteredQuantity: parseFloat(String(recipe.quantity)),
              enteredUom: recipe.entered_uom || invItem?.uom,
              stockUom: invItem?.uom || recipe.entered_uom,
              stockUnitPrice: parseFloat(String(recipe.cost)),
              mode: "quantity_only",
            });
            const [recipeRecord] = await db.create(Tables.dishes_recipes, {
              menu_item: dish.id,
              item: new StringRecordId(recipe.item.value.toString()),
              quantity: stock.quantity,
              entered_quantity: stock.entered_quantity,
              entered_uom: stock.entered_uom,
              cost: roundInventory(stock.price),
              is_price_locked: recipe.is_price_locked || false
            });
            recipeIds.push(recipeRecord.id);
          }

          await db.merge(dish.id, {
            items: recipeIds
          });
        }
      }

      toast.success(t('toast:admin.dishesBulkUpdated', { count: data.length }));
      closeModal();
    } catch (error) {
      const message = error instanceof Error ? error.message : t('forms.failedUpdateDishes');
      toast.error(message);
      console.log(error);
    }
  };

  return (
    <>
      <Modal
        title={t('forms.bulkUpdateDishes', { count: data?.length || 0 })}
        open={open}
        onClose={closeModal}
        size="full"
      >
        <form onSubmit={handleSubmit(onSubmit)}>
          {isBranchEditMode && (
            <p className="text-xs text-muted mb-3">{t('admin:hqBranchEdit.bulkBlocked')}</p>
          )}
          <div className="flex gap-3 mb-3">
            <div className="flex-1">
              <Controller
                name="price"
                control={control}
                render={({field}) => (
                  <Input
                    value={field.value}
                    onChange={field.onChange}
                    type="number"
                    label={t('columns.salePrice')}
                    error={errors?.price?.message}
                  />
                )}
              />
            </div>
            <div className="flex-1">
              <Controller
                name="cost"
                control={control}
                render={({field}) => (
                  <Input
                    value={field.value}
                    onChange={field.onChange}
                    type="number"
                    label={t('forms.cost')}
                    error={errors?.cost?.message}
                  />
                )}
              />
            </div>
          </div>

          <div className="flex mb-3">
            <fieldset className="border-2 border-border rounded-lg p-3 flex-1">
              <legend className="px-2">{t('forms.productionWorkflow')}</legend>
              <div className="mb-3">
                <Controller
                  name="replace_workflow"
                  control={control}
                  render={({field}) => (
                    <Switch checked={field.value} onChange={field.onChange}>
                      Set workflow for selected dishes
                    </Switch>
                  )}
                />
              </div>
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <label className="form-label">{t('forms.workflowClearHint')}</label>
                  <Controller
                    name="workflow"
                    control={control}
                    render={({field}) => (
                      <ReactSelect
                        isClearable
                        value={field.value}
                        onChange={field.onChange}
                        isLoading={loadingWorkflows}
                        isDisabled={!replaceWorkflow}
                        options={workflows?.data?.map((item) => ({
                          label: item.name,
                          value: item.id.toString()
                        }))}
                      />
                    )}
                  />
                </div>
                <IconTooltipButton label={t('common:actions.add')}
                  type="button"
                  variant="primary"
                  disabled={!replaceWorkflow}
                  onClick={() => setWorkflowModal(true)}
                ><FontAwesomeIcon icon={faPlus}/></IconTooltipButton>
              </div>
            </fieldset>
          </div>

          <div className="mb-3">
            <Controller
              name="replace_categories"
              control={control}
              render={({field}) => (
                <Switch checked={field.value} onChange={field.onChange}>
                  Replace categories for selected dishes
                </Switch>
              )}
            />
          </div>

          <div className="flex gap-3 mb-3 items-end">
            <div className="flex-1">
              <label className="form-label">{t('columns.categories')}</label>
              <Controller
                name="categories"
                render={({field}) => (
                  <ReactSelect
                    options={categories?.data?.map((item) => ({
                      label: item.name,
                      value: item.id
                    }))}
                    isMulti
                    value={field.value}
                    onChange={field.onChange}
                    isLoading={loadingCategories}
                    isDisabled={!replaceCategories}
                  />
                )}
                control={control}
              />
              {errors?.categories?.message && <InputError error={errors?.categories?.message}/>}
            </div>
            <div className="flex-0">
              <IconTooltipButton label={t('common:actions.add')} onClick={() => setCategoriesModal(true)} type="button" variant="primary" disabled={!replaceCategories}><FontAwesomeIcon icon={faPlus}/></IconTooltipButton>
            </div>
          </div>

          <div className="flex gap-3 mb-3 items-end">
            <div className="flex-1">
              <label className="form-label">{t('forms.photo')}</label>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="block w-full text-sm text-foreground
                           file:mr-4 file:py-2 file:px-4
                           file:rounded-full file:border-0
                           file:text-sm file:font-semibold
                           file:bg-neutral-600 file:text-white
                           hover:file:bg-neutral-700"
              />
            </div>
            {photoPreview && (
              <div className="w-24 h-24 rounded-lg overflow-hidden border border-border flex items-center justify-center bg-surface">
                <img
                  src={photoPreview}
                  alt={t('forms.dishPhotoPreview')}
                  className="object-cover w-full h-full"
                />
              </div>
            )}
          </div>

          <div className="flex mb-3">
            <fieldset className="border-2 border-border rounded-lg p-3 flex-1">
              <legend className="px-2">{t('columns.modifierGroups')}</legend>
              <div className="mb-3">
                <Controller
                  name="replace_modifier_groups"
                  control={control}
                  render={({field}) => (
                    <Switch checked={field.value} onChange={field.onChange}>
                      Replace modifier groups for selected dishes
                    </Switch>
                  )}
                />
              </div>

              <div className="mb-3 flex gap-3">
                <Button
                  type="button"
                  icon={faPlus}
                  variant="primary"
                  onClick={() => appendModifierGroup({
                    modifier_group: null,
                    has_required_modifiers: false,
                    required_modifiers: 0,
                    should_auto_open: false,
                    should_auto_select: false,
                    priority: 0
                  })}
                  disabled={!replaceModifierGroups}
                >
                  {t('entities.modifierGroup')}
                </Button>

                <Button
                  type="button"
                  icon={faPlus}
                  variant="primary"
                  flat
                  onClick={() => setModifierGroupsModal(true)}
                  disabled={!replaceModifierGroups}
                >
                  {t('forms.createModifierGroup')}
                </Button>
              </div>

              {modifierGroupFields.map((item, index) => (
                <div className="flex gap-3 mb-3" key={item.id}>
                  <div className="flex-1">
                    <label className="form-label">{t('entities.modifierGroup')}</label>
                    <Controller
                      name={`modifier_groups.${index}.modifier_group`}
                      control={control}
                      render={({field}) => (
                        <ReactSelect
                          value={field.value}
                          onChange={field.onChange}
                          isLoading={loadingModifierGroups}
                          options={modifierGroups?.data?.map((modifierGroup) => ({
                            label: modifierGroup.name,
                            value: modifierGroup.id,
                          }))}
                          isDisabled={!replaceModifierGroups}
                        />
                      )}
                    />
                    <InputError error={get(errors, ["modifier_groups", index, "modifier_group", "message"])}/>
                  </div>
                  <div className="flex-1 self-end">
                    <Controller
                      name={`modifier_groups.${index}.should_auto_select`}
                      control={control}
                      render={({field}) => (
                        <Switch checked={field.value} onChange={field.onChange} disabled={!replaceModifierGroups}>
                          Auto select modifiers?
                        </Switch>
                      )}
                    />
                  </div>
                  <div className="flex-1 self-end">
                    <Controller
                      name={`modifier_groups.${index}.should_auto_open`}
                      control={control}
                      render={({field}) => (
                        <Switch checked={field.value} onChange={field.onChange} disabled={!replaceModifierGroups}>
                          Auto open modifiers?
                        </Switch>
                      )}
                    />
                  </div>
                  <div className="flex-1 self-end">
                    <Controller
                      name={`modifier_groups.${index}.has_required_modifiers`}
                      control={control}
                      render={({field}) => (
                        <Switch checked={field.value} onChange={field.onChange} disabled={!replaceModifierGroups}>
                          Has required modifiers
                        </Switch>
                      )}
                    />
                  </div>
                  <div className="flex-1 self-end">
                    <Controller
                      name={`modifier_groups.${index}.required_modifiers`}
                      control={control}
                      render={({field}) => (
                        <Input
                          type="number"
                          value={field.value}
                          onChange={field.onChange}
                          label={t('forms.requiredModifiers')}
                          disabled={!replaceModifierGroups || !watch(`modifier_groups.${index}.has_required_modifiers`)}
                          error={get(errors, ["modifier_groups", index, "required_modifiers", "message"])}
                        />
                      )}
                    />
                  </div>
                  <div className="flex-1">
                    <Controller
                      name={`modifier_groups.${index}.priority`}
                      control={control}
                      render={({field}) => (
                        <Input
                          type="number"
                          value={field.value}
                          onChange={field.onChange}
                          label={t('columns.priority')}
                          disabled={!replaceModifierGroups}
                          error={get(errors, ["modifier_groups", index, "priority", "message"])}
                        />
                      )}
                    />
                  </div>
                  <div className="flex-0 self-end">
                    <IconTooltipButton label={t('common:actions.remove')} variant="danger" onClick={() => removeModifierGroup(index)} disabled={!replaceModifierGroups}><FontAwesomeIcon icon={faTrash}/></IconTooltipButton>
                  </div>
                </div>
              ))}
            </fieldset>
          </div>

          <div className="flex mb-3">
            <fieldset className="border-2 border-border rounded-lg p-3 flex-1">
              <legend className="px-2">{t('forms.recipe')}</legend>
              <div className="mb-3">
                <Controller
                  name="replace_recipes"
                  control={control}
                  render={({field}) => (
                    <Switch checked={field.value} onChange={field.onChange}>
                      Replace recipe for selected dishes
                    </Switch>
                  )}
                />
              </div>

              <div className="mb-3">
                <Button
                  type="button"
                  icon={faPlus}
                  variant="primary"
                  onClick={() => appendRecipe({
                    item: null,
                    quantity: 1,
                    entered_uom: "",
                    cost: 0,
                    is_price_locked: false
                  })}
                  disabled={!replaceRecipes}
                >
                  Add recipe item
                </Button>
              </div>

              {recipeFields.map((item, index) => {
                const selectedItemId = watch(`recipes.${index}.item`)?.value;
                const selectedInvItem = findInventoryItem(inventoryItems?.data, selectedItemId);
                const rowQuantity = parseFloat(String(watch(`recipes.${index}.quantity`) ?? 0)) || 0;
                const rowCost = parseFloat(String(watch(`recipes.${index}.cost`) ?? 0)) || 0;
                const rowEnteredUom = watch(`recipes.${index}.entered_uom`) || selectedInvItem?.uom;
                let rowTotal = rowQuantity * rowCost;
                try {
                  if (selectedInvItem?.uom && rowEnteredUom) {
                    const stock = toStockLine({
                      enteredQuantity: rowQuantity,
                      enteredUom: rowEnteredUom,
                      stockUom: selectedInvItem.uom,
                      stockUnitPrice: rowCost,
                      mode: "quantity_only",
                    });
                    rowTotal = roundInventory(stock.quantity * stock.price);
                  }
                } catch {
                  // keep entered × cost while the unit pair is invalid
                  rowTotal = roundInventory(rowTotal);
                }
                const availableOptions = inventoryItems?.data
                  ?.filter((inventoryItem) => canUseInDishRecipe(inventoryItem))
                  ?.map((inventoryItem) => ({
                  label: inventoryItemOptionLabel(inventoryItem),
                  value: inventoryItem.id.toString()
                })) || [];

                return (
                  <div className="flex gap-3 mb-3" key={item.id}>
                    <div className="flex-[2]">
                      <label className="form-label">{t('forms.inventoryItem')}</label>
                      <Controller
                        name={`recipes.${index}.item`}
                        control={control}
                        render={({field}) => (
                          <ReactSelect
                            value={field.value}
                            onChange={(selected) => {
                              field.onChange(selected);
                              if (selected) {
                                const invItem = findInventoryItem(inventoryItems?.data, selected.value);
                                if (invItem) {
                                  setValue(`recipes.${index}.cost`, inventoryItemUnitCost(invItem));
                                  setValue(
                                    `recipes.${index}.entered_uom`,
                                    normalizeUom(invItem.uom) ?? invItem.uom ?? ""
                                  );
                                }
                              }
                            }}
                            isLoading={loadingInventoryItems}
                            options={availableOptions}
                            isDisabled={!replaceRecipes}
                          />
                        )}
                      />
                      <InputError error={get(errors, ["recipes", index, "item", "message"])}/>
                    </div>
                    <QuantityUomFields
                      control={control}
                      quantityName={`recipes.${index}.quantity`}
                      uomName={`recipes.${index}.entered_uom`}
                      stockUom={selectedInvItem?.uom}
                      errors={errors}
                      disabled={!replaceRecipes}
                    />
                    <div className="flex-1">
                      <Controller
                        name={`recipes.${index}.cost`}
                        control={control}
                        render={({field}) => (
                          <Input
                            type="number"
                            value={field.value}
                            onChange={field.onChange}
                            label={t('forms.unitCost')}
                            disabled={!replaceRecipes}
                            error={get(errors, ["recipes", index, "cost", "message"])}
                          />
                        )}
                      />
                    </div>
                    <div className="flex-1">
                      <Input
                        type="text"
                        value={withInventoryCurrency(rowTotal)}
                        label={t('forms.lineTotal')}
                        readOnly
                        disabled
                      />
                    </div>
                    <div className="flex-1 self-end">
                      <Controller
                        name={`recipes.${index}.is_price_locked`}
                        control={control}
                        render={({field}) => (
                          <Switch checked={field.value} onChange={field.onChange} disabled={!replaceRecipes}>
                            {t('forms.priceLocked')}
                          </Switch>
                        )}
                      />
                    </div>
                    <div className="flex-0 self-end">
                      <IconTooltipButton label={t('common:actions.remove')} variant="danger" onClick={() => removeRecipe(index)} disabled={!replaceRecipes}><FontAwesomeIcon icon={faTrash}/></IconTooltipButton>
                    </div>
                  </div>
                );
              })}
              {errors?.recipes && typeof errors.recipes === "object" && "message" in errors.recipes && (
                <InputError error={errors.recipes.message as string}/>
              )}
            </fieldset>
          </div>

          <div>
            <Button type="submit" variant="primary">{t('common:actions.save')}</Button>
          </div>
        </form>
      </Modal>

      {categoriesModal && (
        <CategoryForm
          open={categoriesModal}
          onClose={() => {
            setCategoriesModal(false);
            fetchCategories();
          }}
        />
      )}

      {modifierGroupsModal && (
        <ModifierGroupForm
          open={modifierGroupsModal}
          onClose={() => {
            setModifierGroupsModal(false);
            fetchModifierGroups();
          }}
        />
      )}

      {workflowModal && (
        <WorkflowForm
          open={true}
          onClose={() => {
            fetchWorkflows();
            setWorkflowModal(false);
          }}
        />
      )}
    </>
  );
};
