import {useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent} from "react";
import {useTranslation} from "react-i18next";
import {toast} from "sonner";
import {useSetAtom} from "jotai";
import {Modal} from "@/components/common/react-aria/modal.tsx";
import {Button} from "@/components/common/input/button.tsx";
import {Input} from "@/components/common/input/input.tsx";
import {DeleteConfirm} from "@/components/common/table/delete.confirm.tsx";
import {useDB} from "@/api/db/db.ts";
import {Tables} from "@/api/db/tables.ts";
import {Category} from "@/api/model/category.ts";
import {Dish} from "@/api/model/dish.ts";
import {useHqCatalogBranchContext, useHqCatalogBranchEdit} from "@/hooks/useHqCatalogBranchEdit.ts";
import {hqCatalogVisibilityClause} from "@/lib/catalog-row-scope.ts";
import {listCatalogOverrides, mergeCatalogBaseWithPatch} from "@/lib/catalog-overrides.ts";
import {
  assignSequentialPriorities,
  dishInCategory,
  moveId,
  recordKey,
  sortByPriorityName,
  UNCATEGORIZED_ID,
} from "@/lib/menu-priority.ts";
import {menuTileStyle, normalizeHexColor} from "@/lib/menu-tile-style.ts";
import {detectMimeType, formatFileSize, MAX_UPLOAD_BYTES, toUint8Array} from "@/utils/files.ts";
import {toRecordId} from "@/lib/utils.ts";
import {runLocalCatalogRefresh} from "@/lib/catalog-refresh.ts";
import {appSettings} from "@/store/jotai.ts";
import {useSecurity} from "@/hooks/useSecurity.ts";
import {getAccessRuleChildLabel} from "@/lib/access.rules.i18n.ts";
import {emitEntityCrudSave} from "@/integrations/events/entity-write.ts";
import defaultImage from "@/assets/images/default-image.png";
import {cn} from "@/lib/utils.ts";

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

type DesignerCategory = Category & {id: any};
type DesignerDish = Dish & {id: any};

type Selection =
  | {kind: "category"; id: string}
  | {kind: "dish"; id: string}
  | null;

type PhotoDraft = {
  file: File;
  data: ArrayBuffer;
  preview: string;
};

function cloneCategories(rows: DesignerCategory[]): DesignerCategory[] {
  return rows.map((row) => ({...row}));
}

function cloneDishes(rows: DesignerDish[]): DesignerDish[] {
  return rows.map((row) => ({
    ...row,
    categories: Array.isArray(row.categories) ? [...row.categories] : row.categories,
  }));
}

function designerNodeFromPoint(x: number, y: number): HTMLElement | null {
  const stack = document.elementsFromPoint(x, y);
  for (const el of stack) {
    const node = (el as HTMLElement).closest?.("[data-designer-index]") as HTMLElement | null;
    if (node) return node;
  }
  return null;
}

function snapshotOf(
  categories: DesignerCategory[],
  dishes: DesignerDish[],
  categoryOrder: string[],
  dishOrder: Record<string, string[]>,
) {
  return JSON.stringify({
    categories: categories.map((row) => ({
      id: recordKey(row.id),
      color: row.color ?? null,
      background: row.background ?? null,
      priority: row.priority ?? null,
    })),
    dishes: dishes.map((row) => ({
      id: recordKey(row.id),
      color: row.color ?? null,
      background: row.background ?? null,
      priority: row.priority ?? null,
      dish_photo: row.dish_photo ? recordKey(row.dish_photo) : null,
    })),
    categoryOrder,
    dishOrder,
  });
}

export const MenuDesignerModal = ({open, onClose, onSaved}: Props) => {
  const {t} = useTranslation(["admin", "common", "toast"]);
  const db = useDB();
  const setAppSettings = useSetAtom(appSettings);
  const {protectAction} = useSecurity();
  const {enabled: hqEnabled, branchIds, soleBranchId} = useHqCatalogBranchContext();
  const dishEdit = useHqCatalogBranchEdit(Tables.dishes);
  const categoryEdit = useHqCatalogBranchEdit(Tables.categories);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<DesignerCategory[]>([]);
  const [dishes, setDishes] = useState<DesignerDish[]>([]);
  const [categoryOrder, setCategoryOrder] = useState<string[]>([]);
  const [dishOrder, setDishOrder] = useState<Record<string, string[]>>({});
  const [activeCategoryId, setActiveCategoryId] = useState<string>("");
  const [selection, setSelection] = useState<Selection>(null);
  const [photoDrafts, setPhotoDrafts] = useState<Record<string, PhotoDraft>>({});
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [baseline, setBaseline] = useState("");
  const [discardOpen, setDiscardOpen] = useState(false);
  const originalRef = useRef<{categories: DesignerCategory[]; dishes: DesignerDish[]}>({
    categories: [],
    dishes: [],
  });
  const photoUrlsRef = useRef<Record<string, string>>({});

  const dirty = useMemo(() => {
    if (!baseline) return false;
    return (
      snapshotOf(categories, dishes, categoryOrder, dishOrder) !== baseline ||
      Object.keys(photoDrafts).length > 0
    );
  }, [baseline, categories, dishes, categoryOrder, dishOrder, photoDrafts]);

  const categoryById = useMemo(() => {
    const map = new Map<string, DesignerCategory>();
    for (const category of categories) {
      map.set(recordKey(category.id), category);
    }
    return map;
  }, [categories]);

  const dishById = useMemo(() => {
    const map = new Map<string, DesignerDish>();
    for (const dish of dishes) {
      map.set(recordKey(dish.id), dish);
    }
    return map;
  }, [dishes]);

  const visibleDishes = useMemo(() => {
    const ids = dishOrder[activeCategoryId] ?? [];
    return ids.map((id) => dishById.get(id)).filter(Boolean) as DesignerDish[];
  }, [activeCategoryId, dishById, dishOrder]);

  const selectedCategory =
    selection?.kind === "category" ? categoryById.get(selection.id) : undefined;
  const selectedDish = selection?.kind === "dish" ? dishById.get(selection.id) : undefined;
  const photoLocked = Boolean(
    selectedDish && dishEdit.lockStructuralFields(selectedDish),
  );

  const revokePhotoUrls = useCallback((urls: Record<string, string>) => {
    for (const url of Object.values(urls)) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const visibility = hqEnabled ? hqCatalogVisibilityClause(branchIds) : null;
      const where = visibility
        ? `deleted_at = none AND ${visibility.filter}`
        : "deleted_at = none";
      const params = visibility?.params ?? {};

      const [catResult, dishResult] = await Promise.all([
        db.query(
          `SELECT * FROM ${Tables.categories} WHERE ${where} ORDER BY priority ASC`,
          params,
        ),
        db.query(
          `SELECT * FROM ${Tables.dishes} WHERE ${where} ORDER BY priority ASC FETCH categories`,
          params,
        ),
      ]);

      let nextCategories = (
        Array.isArray(catResult) ? catResult[0] : catResult
      ) as DesignerCategory[];
      let nextDishes = (
        Array.isArray(dishResult) ? dishResult[0] : dishResult
      ) as DesignerDish[];
      nextCategories = Array.isArray(nextCategories) ? nextCategories : [];
      nextDishes = Array.isArray(nextDishes) ? nextDishes : [];

      if (soleBranchId) {
        const [categoryOverrides, dishOverrides] = await Promise.all([
          listCatalogOverrides(db, {branchId: soleBranchId, table: Tables.categories}),
          listCatalogOverrides(db, {branchId: soleBranchId, table: Tables.dishes}),
        ]);
        const catPatch = new Map(categoryOverrides.map((row) => [row.base_id, row.patch]));
        const dishPatch = new Map(dishOverrides.map((row) => [row.base_id, row.patch]));
        nextCategories = nextCategories.map((row) =>
          mergeCatalogBaseWithPatch(
            Tables.categories,
            row as any,
            catPatch.get(recordKey(row.id)),
          ),
        ) as unknown as DesignerCategory[];
        nextDishes = nextDishes.map((row) =>
          mergeCatalogBaseWithPatch(
            Tables.dishes,
            row as any,
            dishPatch.get(recordKey(row.id)),
          ),
        ) as unknown as DesignerDish[];
      }

      nextCategories = [...nextCategories].sort(sortByPriorityName);
      nextDishes = [...nextDishes].sort(sortByPriorityName);

      const nextCategoryOrder = nextCategories.map((row) => recordKey(row.id));
      const hasUncategorized = nextDishes.some((dish) => dishInCategory(dish, UNCATEGORIZED_ID));
      if (hasUncategorized) {
        nextCategoryOrder.push(UNCATEGORIZED_ID);
      }

      const nextDishOrder: Record<string, string[]> = {};
      for (const categoryId of nextCategoryOrder) {
        nextDishOrder[categoryId] = nextDishes
          .filter((dish) => dishInCategory(dish, categoryId))
          .sort(sortByPriorityName)
          .map((dish) => recordKey(dish.id));
      }

      const urls: Record<string, string> = {};
      const photoIds = nextDishes
        .map((dish) => (dish.dish_photo ? recordKey(dish.dish_photo) : ""))
        .filter(Boolean);
      if (photoIds.length > 0) {
        const [docs] = await db.query(
          `SELECT id, content, type FROM ${Tables.documents} WHERE id IN $ids`,
          {ids: photoIds.map((id) => toRecordId(id.includes(":") ? id : `document:${id}`))},
        );
        const byId = new Map<string, any>();
        for (const doc of Array.isArray(docs) ? docs : []) {
          byId.set(recordKey(doc.id), doc);
        }
        for (const dish of nextDishes) {
          const photoId = dish.dish_photo ? recordKey(dish.dish_photo) : "";
          const doc = photoId ? byId.get(photoId) : null;
          if (!doc?.content) continue;
          try {
            const bytes = toUint8Array(doc.content);
            if (!bytes.byteLength) continue;
            const mime = detectMimeType(bytes, doc.type ? String(doc.type) : "image/png");
            urls[recordKey(dish.id)] = URL.createObjectURL(new Blob([bytes as BlobPart], {type: mime}));
          } catch {
            // keep default image
          }
        }
      }

      revokePhotoUrls(photoUrlsRef.current);
      photoUrlsRef.current = urls;
      setPhotoUrls(urls);
      setPhotoDrafts({});
      setCategories(cloneCategories(nextCategories));
      setDishes(cloneDishes(nextDishes));
      setCategoryOrder(nextCategoryOrder);
      setDishOrder(nextDishOrder);
      originalRef.current = {
        categories: cloneCategories(nextCategories),
        dishes: cloneDishes(nextDishes),
      };
      const firstCategory = nextCategoryOrder[0] ?? "";
      setActiveCategoryId(firstCategory);
      setSelection(firstCategory ? {kind: "category", id: firstCategory} : null);
      setBaseline(
        snapshotOf(nextCategories, nextDishes, nextCategoryOrder, nextDishOrder),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [branchIds, db, hqEnabled, revokePhotoUrls, soleBranchId]);

  useEffect(() => {
    if (open) {
      void load();
    }
    return () => {
      revokePhotoUrls(photoUrlsRef.current);
      photoUrlsRef.current = {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- never put db in hook deps
  }, [open]);

  const requestClose = () => {
    if (dirty) {
      setDiscardOpen(true);
      return;
    }
    onClose();
  };

  const updateCategory = (id: string, patch: Partial<DesignerCategory>) => {
    setCategories((prev) =>
      prev.map((row) => (recordKey(row.id) === id ? {...row, ...patch} : row)),
    );
  };

  const updateDish = (id: string, patch: Partial<DesignerDish>) => {
    setDishes((prev) =>
      prev.map((row) => (recordKey(row.id) === id ? {...row, ...patch} : row)),
    );
  };

  const reorderCategories = (fromIndex: number, toIndex: number) => {
    setCategoryOrder((prev) => {
      const movable = prev.filter((id) => id !== UNCATEGORIZED_ID);
      const nextMovable = moveId(movable, fromIndex, toIndex);
      return prev.includes(UNCATEGORIZED_ID)
        ? [...nextMovable, UNCATEGORIZED_ID]
        : nextMovable;
    });
  };

  const reorderDishes = (fromIndex: number, toIndex: number) => {
    setDishOrder((prev) => ({
      ...prev,
      [activeCategoryId]: moveId(prev[activeCategoryId] ?? [], fromIndex, toIndex),
    }));
  };

  const onPhotoChange = async (file: File | null) => {
    if (!selectedDish || photoLocked) return;
    const dishId = recordKey(selectedDish.id);
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error(
        t("common:csvImport.fileTooLarge", {max: formatFileSize(MAX_UPLOAD_BYTES)}),
      );
      return;
    }
    const data = await file.arrayBuffer();
    const preview = URL.createObjectURL(file);
    setPhotoDrafts((prev) => {
      const previous = prev[dishId];
      if (previous?.preview) URL.revokeObjectURL(previous.preview);
      return {...prev, [dishId]: {file, data, preview}};
    });
  };

  const save = async () => {
    await protectAction(async () => {
      setSaving(true);
      try {
        const originalCategories = new Map(
          originalRef.current.categories.map((row) => [recordKey(row.id), row]),
        );
        const originalDishes = new Map(
          originalRef.current.dishes.map((row) => [recordKey(row.id), row]),
        );

        const originalCategoryOrder = originalRef.current.categories
          .slice()
          .sort(sortByPriorityName)
          .map((row) => recordKey(row.id));
        const nextCategoryOrder = categoryOrder.filter((id) => id !== UNCATEGORIZED_ID);
        const categoryOrderChanged =
          originalCategoryOrder.join("|") !== nextCategoryOrder.join("|");

        const persistCategories = async () => {
          for (const category of categories) {
            const id = recordKey(category.id);
            const original = originalCategories.get(id);
            const color = normalizeHexColor(category.color);
            const background = normalizeHexColor(category.background);
            const nextPriority = categoryOrderChanged
              ? nextCategoryOrder.indexOf(id) + 1
              : Number(category.priority ?? 0);
            const changed =
              !original ||
              normalizeHexColor(original.color) !== color ||
              normalizeHexColor(original.background) !== background ||
              (categoryOrderChanged && Number(original.priority ?? 0) !== nextPriority);
            if (!changed) continue;

            await categoryEdit.save({
              id: category.id,
              existing: category,
              nextValues: {
                priority: nextPriority,
                color,
                background,
              },
              structuralWrite: async () => {
                await db.merge(toRecordId(id), {
                  priority: nextPriority,
                  color,
                  background,
                });
                await emitEntityCrudSave({
                  domain: "manage",
                  table: Tables.categories,
                  entityId: id,
                  isUpdate: true,
                  source: "menu-designer",
                  label: category.name,
                });
              },
            });
          }
        };

        const categoryStyleChanged = categories.some((category) => {
          const original = originalCategories.get(recordKey(category.id));
          return (
            !original ||
            normalizeHexColor(original.color) !== normalizeHexColor(category.color) ||
            normalizeHexColor(original.background) !== normalizeHexColor(category.background)
          );
        });

        if (categoryOrderChanged || categoryStyleChanged) {
          await protectAction(persistCategories, {
            module: "admin.categories.update",
            description: getAccessRuleChildLabel("admin.categories.update"),
          });
        }

        const dirtyDishOrderCategories = Object.keys(dishOrder).filter((categoryId) => {
          const originalIds = originalRef.current.dishes
            .filter((dish) => dishInCategory(dish, categoryId))
            .sort(sortByPriorityName)
            .map((dish) => recordKey(dish.id));
          return (dishOrder[categoryId] ?? []).join("|") !== originalIds.join("|");
        });

        const dishPriority = new Map<string, number>();
        for (const categoryId of dirtyDishOrderCategories) {
          for (const item of assignSequentialPriorities(dishOrder[categoryId] ?? [])) {
            dishPriority.set(item.id, item.priority);
          }
        }

        for (const dish of dishes) {
          const id = recordKey(dish.id);
          const original = originalDishes.get(id);
          const nextPriority = dishPriority.has(id)
            ? dishPriority.get(id)!
            : Number(dish.priority ?? 0);
          const color = normalizeHexColor(dish.color);
          const background = normalizeHexColor(dish.background);
          const photoDraft = photoDrafts[id];
          const changed =
            !original ||
            Number(original.priority ?? 0) !== nextPriority ||
            normalizeHexColor(original.color) !== color ||
            normalizeHexColor(original.background) !== background ||
            Boolean(photoDraft);
          if (!changed) continue;

          await dishEdit.save({
            id: dish.id,
            existing: dish,
            nextValues: {
              priority: nextPriority,
              color,
              background,
            },
            structuralWrite: async () => {
              const patch: Record<string, unknown> = {
                priority: nextPriority,
                color,
                background,
              };
              if (photoDraft && !dishEdit.lockStructuralFields(dish)) {
                const [photo] = await db.create(Tables.documents, {
                  name: photoDraft.file.name,
                  content: photoDraft.data,
                  size: photoDraft.file.size,
                  type: photoDraft.file.type || undefined,
                });
                patch.dish_photo = photo.id;
              }
              await db.merge(toRecordId(id), patch);
              await emitEntityCrudSave({
                domain: "manage",
                table: Tables.dishes,
                entityId: id,
                isUpdate: true,
                source: "menu-designer",
                label: dish.name,
              });
            },
          });
        }

        await runLocalCatalogRefresh({db, setAppSettings});
        toast.success(t("menuDesigner.saved", {defaultValue: "Menu layout saved"}));
        onSaved?.();
        await load();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : String(err));
      } finally {
        setSaving(false);
      }
    }, {
      module: "admin.dishes.update",
      description: getAccessRuleChildLabel("admin.dishes.update"),
    });
  };

  const dragState = useRef<{
    kind: "category" | "dish";
    index: number;
    startX: number;
    startY: number;
    active: boolean;
  } | null>(null);

  const onPointerDown = (
    kind: "category" | "dish",
    index: number,
    event: PointerEvent,
  ) => {
    if (event.button !== 0) return;
    dragState.current = {
      kind,
      index,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
    };
    try {
      (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    } catch {
      // Capture can fail if the pointer is already released.
    }
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const state = dragState.current;
    if (!state) return;
    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;
    if (!state.active && Math.hypot(dx, dy) < 8) return;
    state.active = true;
    const node = designerNodeFromPoint(event.clientX, event.clientY);
    if (!node) return;
    if (node.dataset.designerKind !== state.kind) return;
    const toIndex = Number(node.dataset.designerIndex);
    if (!Number.isFinite(toIndex) || toIndex === state.index) return;
    if (state.kind === "category") {
      reorderCategories(state.index, toIndex);
    } else {
      reorderDishes(state.index, toIndex);
    }
    state.index = toIndex;
  };

  const onPointerUp = () => {
    dragState.current = null;
  };

  const onItemKeyDown = (
    kind: "category" | "dish",
    index: number,
    event: KeyboardEvent,
  ) => {
    const last =
      kind === "category"
        ? categoryOrder.filter((id) => id !== UNCATEGORIZED_ID).length - 1
        : (dishOrder[activeCategoryId] ?? []).length - 1;
    let next = index;
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = Math.max(0, index - 1);
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = Math.min(last, index + 1);
    if (next === index) return;
    event.preventDefault();
    if (kind === "category") reorderCategories(index, next);
    else reorderDishes(index, next);
  };

  const movableCategories = categoryOrder.filter((id) => id !== UNCATEGORIZED_ID);

  return (
    <>
      <Modal
        open={open}
        onClose={requestClose}
        title={t("menuDesigner.title", {defaultValue: "Menu designer"})}
        size="full"
        testId="menu-designer-modal"
        shouldCloseOnOverlayClick={false}
      >
        <div className="flex flex-col gap-3 h-[calc(100vh-10rem)] min-h-[50vh]">
          <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
            <p className="text-sm text-muted">
              {t("menuDesigner.dragHint", {
                defaultValue: "Drag categories and dishes to change their order.",
              })}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={requestClose}
                data-testid="menu-designer-close"
              >
                {t("common:actions.close")}
              </Button>
              <Button
                type="button"
                variant="primary"
                filled
                isLoading={saving}
                disabled={!dirty || saving || loading}
                onClick={() => void save()}
                data-testid="menu-designer-save"
              >
                {t("common:actions.save")}
              </Button>
            </div>
          </div>

          {loading && (
            <p className="text-muted">{t("menuDesigner.loading", {defaultValue: "Loading menu…"})}</p>
          )}
          {error && <p className="text-danger">{error}</p>}

          {!loading && !error && (
            <div className="flex min-h-0 flex-1 gap-3">
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div
                  className="flex flex-row gap-1 overflow-x-auto p-1"
                  data-testid="menu-designer-categories"
                >
                  {movableCategories.map((id, index) => {
                    const category = categoryById.get(id);
                    if (!category) return null;
                    const selected = activeCategoryId === id;
                    const custom = menuTileStyle(category);
                    return (
                      <button
                        key={id}
                        type="button"
                        data-designer-kind="category"
                        data-designer-index={index}
                        data-testid={`menu-designer-category-${index}`}
                        className={cn(
                          "flex-auto whitespace-nowrap h-[56px] rounded-full px-5 select-none touch-none",
                          selected && !custom ? "bg-gradient" : "bg-surface-elevated",
                          selected && "ring-2 ring-warning",
                          selection?.kind === "category" && selection.id === id && "outline outline-2 outline-primary",
                        )}
                        style={custom}
                        onPointerDown={(event) => onPointerDown("category", index, event)}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerUp}
                        onKeyDown={(event) => onItemKeyDown("category", index, event)}
                        onClick={() => {
                          setActiveCategoryId(id);
                          setSelection({kind: "category", id});
                        }}
                      >
                        {category.name}
                      </button>
                    );
                  })}
                  {categoryOrder.includes(UNCATEGORIZED_ID) && (
                    <button
                      type="button"
                      data-testid="menu-designer-category-uncategorized"
                      className={cn(
                        "flex-auto whitespace-nowrap h-[56px] rounded-full px-5 select-none bg-surface-elevated",
                        activeCategoryId === UNCATEGORIZED_ID && "ring-2 ring-warning",
                      )}
                      onClick={() => {
                        setActiveCategoryId(UNCATEGORIZED_ID);
                        setSelection(null);
                      }}
                    >
                      {t("menuDesigner.uncategorized", {defaultValue: "Uncategorized"})}
                    </button>
                  )}
                </div>

                <div
                  className="grid min-h-0 flex-1 content-start auto-rows-max grid-cols-2 gap-2 overflow-y-auto md:grid-cols-3 xl:grid-cols-4"
                  data-testid="menu-designer-dishes"
                >
                  {visibleDishes.length === 0 && (
                    <p className="col-span-full text-muted">
                      {t("menuDesigner.empty", {defaultValue: "No dishes in this category."})}
                    </p>
                  )}
                  {visibleDishes.map((dish, index) => {
                    const id = recordKey(dish.id);
                    const preview = photoDrafts[id]?.preview || photoUrls[id] || defaultImage;
                    const selected = selection?.kind === "dish" && selection.id === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        data-designer-kind="dish"
                        data-designer-index={index}
                        data-testid={`menu-designer-dish-${index}`}
                        className={cn(
                          "flex h-[90px] overflow-hidden rounded-xl bg-surface-elevated text-left shadow-lg touch-none",
                          selected && "outline outline-2 outline-primary",
                        )}
                        style={menuTileStyle(dish)}
                        onPointerDown={(event) => onPointerDown("dish", index, event)}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerUp}
                        onKeyDown={(event) => onItemKeyDown("dish", index, event)}
                        onClick={() => setSelection({kind: "dish", id})}
                      >
                        <img
                          src={preview}
                          alt=""
                          className="h-[90px] w-[90px] shrink-0 object-cover pointer-events-none"
                        />
                        <span className="flex flex-1 flex-col justify-center px-3 py-2 min-w-0">
                          <span className="text-sm font-bold">{dish.name}</span>
                          <span className="text-xs opacity-80">#{dish.number}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <aside className="w-[280px] shrink-0 overflow-y-auto rounded-xl bg-surface-elevated p-3">
                {!selectedCategory && !selectedDish && (
                  <p className="text-sm text-muted">
                    {t("menuDesigner.selectHint", {
                      defaultValue: "Select a category or dish to change its look.",
                    })}
                  </p>
                )}

                {selectedCategory && (
                  <div className="flex flex-col gap-3">
                    <h3 className="font-semibold">
                      {t("menuDesigner.categoryStyle", {defaultValue: "Category"})}: {selectedCategory.name}
                    </h3>
                    <div>
                      <Input
                        type="color"
                        label={t("forms.backgroundColor")}
                        value={normalizeHexColor(selectedCategory.background) ?? "#ffffff"}
                        onChange={(event) =>
                          updateCategory(recordKey(selectedCategory.id), {
                            background: event.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <Input
                        type="color"
                        label={t("forms.fontColor")}
                        value={normalizeHexColor(selectedCategory.color) ?? "#404040"}
                        onChange={(event) =>
                          updateCategory(recordKey(selectedCategory.id), {
                            color: event.target.value,
                          })
                        }
                      />
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() =>
                        updateCategory(recordKey(selectedCategory.id), {
                          color: null,
                          background: null,
                        })
                      }
                    >
                      {t("menuDesigner.clearColors", {defaultValue: "Use theme colors"})}
                    </Button>
                  </div>
                )}

                {selectedDish && (
                  <div className="flex flex-col gap-3">
                    <h3 className="font-semibold">
                      {t("menuDesigner.dishStyle", {defaultValue: "Dish"})}: {selectedDish.name}
                    </h3>
                    <div>
                      <Input
                        type="color"
                        label={t("forms.backgroundColor")}
                        value={normalizeHexColor(selectedDish.background) ?? "#ffffff"}
                        onChange={(event) =>
                          updateDish(recordKey(selectedDish.id), {
                            background: event.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <Input
                        type="color"
                        label={t("forms.fontColor")}
                        value={normalizeHexColor(selectedDish.color) ?? "#404040"}
                        onChange={(event) =>
                          updateDish(recordKey(selectedDish.id), {
                            color: event.target.value,
                          })
                        }
                      />
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() =>
                        updateDish(recordKey(selectedDish.id), {
                          color: null,
                          background: null,
                        })
                      }
                    >
                      {t("menuDesigner.clearColors", {defaultValue: "Use theme colors"})}
                    </Button>
                    <div>
                      <label className="form-label">{t("forms.photo")}</label>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={photoLocked}
                        onChange={(event) => void onPhotoChange(event.target.files?.[0] ?? null)}
                        className="block w-full text-sm text-foreground file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-neutral-600 file:text-white hover:file:bg-neutral-700"
                      />
                      {photoLocked && (
                        <p className="mt-2 text-xs text-muted">
                          {t("menuDesigner.photoLocked", {
                            defaultValue:
                              "Photo can only be changed on the shared catalog or a branch-owned dish.",
                          })}
                        </p>
                      )}
                    </div>
                    <img
                      src={
                        photoDrafts[recordKey(selectedDish.id)]?.preview ||
                        photoUrls[recordKey(selectedDish.id)] ||
                        defaultImage
                      }
                      alt={t("forms.dishPhotoPreview")}
                      className="h-24 w-24 rounded-lg object-cover border border-border"
                    />
                  </div>
                )}
              </aside>
            </div>
          )}
        </div>
      </Modal>

      <DeleteConfirm
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        title={t("menuDesigner.unsavedTitle", {defaultValue: "Discard menu changes?"})}
        message={t("menuDesigner.unsavedMessage", {
          defaultValue: "You have unsaved menu layout or style changes.",
        })}
        onConfirm={() => {
          setDiscardOpen(false);
          onClose();
        }}
      />
    </>
  );
};
