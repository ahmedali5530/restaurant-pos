import {
  Floor,
  FLOOR_BG_IMAGE_OPACITY,
  FLOOR_BG_IMAGE_TILE_PX,
  isAllowedFloorBackgroundMime,
} from "@/api/model/floor.ts";
import useApi, { SettingsData } from "@/api/db/use.api.ts";
import { Table } from "@/api/model/table.ts";
import { Tables } from "@/api/db/tables.ts";
import { FloorTable } from "@/components/settings/floors/layout/table.tsx";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/common/input/button.tsx";
import { faEquals, faMinus, faPlus } from "@fortawesome/free-solid-svg-icons";
import { Input } from "@/components/common/input/input.tsx";
import { useDB } from "@/api/db/db.ts";
import { toast } from "sonner";
import {useTranslation} from 'react-i18next';
import { DialogTrigger } from "react-aria-components";
import { Popover } from "@/components/common/react-aria/popover.tsx";
import { toRecordId } from "@/lib/utils";
import { detectMimeType, toUint8Array } from "@/utils/files.ts";
import {DataImportModal} from "@/components/common/data-import/data-import-modal.tsx";
import {AiSparklesIcon} from "@/components/common/icons/ai-sparkles.tsx";
import {createTableImportConfig} from "@/components/settings/tables/table.import.config.ts";
import {useSecurity} from "@/hooks/useSecurity.ts";
import {getAccessRuleChildLabel} from "@/lib/access.rules.i18n.ts";
import {normalizeTableShape} from "@/components/settings/floors/layout/table-shape.ts";
import {TableShapePicker} from "@/components/settings/floors/layout/table-shape-picker.tsx";

interface Props {
  floor: Floor;
}

export const AdminFloorLayout = ({
  floor,
}: Props) => {
  const { t } = useTranslation(['admin', 'common', 'validation', 'toast']);

  const db = useDB();
  const { protectAction } = useSecurity();
  const {
    data: tables,
    fetchData: fetchTables
  } = useApi<SettingsData<Table>>(Tables.tables, [`floor = ${floor.id} and deleted_at = none`], ['priority asc'], 0, 99999, ['floor']);

  const [zoom, setZoom] = useState(1);
  const [layoutGap, setLayoutGap] = useState<number>(20);
  const [layoutGridWidth, setLayoutGridWidth] = useState<number | undefined>(undefined);
  const [layoutGridHeight, setLayoutGridHeight] = useState<number | undefined>(undefined);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [selectedTableIds, setSelectedTableIds] = useState<string[]>([]);
  const [localPositions, setLocalPositions] = useState<Record<string, { x: number; y: number }>>({});
  const localPositionsRef = useRef(localPositions);
  localPositionsRef.current = localPositions;
  const [importModal, setImportModal] = useState(false);
  const [bulkSettings, setBulkSettings] = useState({
    width: 100,
    height: 100,
    color: "#ffffff",
    background: "#000000",
    rounded: "square" as string,
  });

  const smartImportConfig = useMemo(
    () => createTableImportConfig({db, t, defaultFloorName: floor?.name}),
    [db, t, floor?.name]
  );

  const canZoomIn = () => zoom !== 1;
  const canZoomOut = () => zoom > 0.1;

  const safeNumber = (value: number, fallback: number, min = 0) => {
    if (Number.isNaN(value) || !Number.isFinite(value)) {
      return fallback;
    }

    return Math.max(min, value);
  };

  const calculatedGrid = useMemo(() => {
    const floorTables = tables?.data || [];
    if (!floorTables.length) {
      return { width: 0, height: 0 };
    }

    let maxWidth = 0;
    let maxHeight = 0;
    for (const item of floorTables) {
      const x = Math.max(0, Number(item.x) || 0);
      const y = Math.max(0, Number(item.y) || 0);
      const width = Math.max(10, Number(item.width) || 50);
      const height = Math.max(10, Number(item.height) || 50);
      maxWidth = Math.max(maxWidth, x + width);
      maxHeight = Math.max(maxHeight, y + height);
    }

    return { width: maxWidth, height: maxHeight };
  }, [tables?.data]);

  useEffect(() => {
    setLayoutGridWidth(undefined);
    setLayoutGridHeight(undefined);
    setSelectedTableIds([]);
    setLocalPositions({});
    setIsMultiSelectMode(false);
  }, [floor.id]);

  useEffect(() => {
    if (layoutGridWidth === undefined && calculatedGrid.width > 0) {
      setLayoutGridWidth(calculatedGrid.width);
    }

    if (layoutGridHeight === undefined && calculatedGrid.height > 0) {
      setLayoutGridHeight(calculatedGrid.height);
    }
  }, [calculatedGrid.height, calculatedGrid.width, layoutGridHeight, layoutGridWidth]);

  const effectiveGridWidth = safeNumber(
    layoutGridWidth ?? calculatedGrid.width,
    calculatedGrid.width || 1000,
    0
  );

  const effectiveGridHeight = safeNumber(
    layoutGridHeight ?? calculatedGrid.height,
    calculatedGrid.height || 600,
    0
  );

  useEffect(() => {
    const existingIds = new Set((tables?.data || []).map((item) => item.id?.toString()));
    setSelectedTableIds((prev) => prev.filter((id) => existingIds.has(id)));
  }, [tables?.data]);

  useEffect(() => {
    if (!selectedTableIds.length || !tables?.data?.length) {
      return;
    }

    const firstSelected = tables.data.find((item) => item.id.toString() === selectedTableIds[0]);
    if (!firstSelected) {
      return;
    }

    setBulkSettings({
      width: Math.max(10, Number(firstSelected.width) || 50),
      height: Math.max(10, Number(firstSelected.height) || 50),
      color: firstSelected.color || "#ffffff",
      background: firstSelected.background || "#000000",
      rounded: normalizeTableShape(firstSelected.rounded),
    });
  }, [selectedTableIds, tables?.data]);

  const arrangeTablesByGrid = useCallback(async () => {
    if (!tables?.data?.length) {
      toast.info(t('toast:admin.noTablesToArrange'));
      return;
    }

    const gap = safeNumber(layoutGap, 20, 0);
    const gridWidth = effectiveGridWidth;
    let currentX = 0;
    let currentY = 0;
    let rowHeight = 0;
    let arrangedCount = 0;

    for (const item of tables.data) {
      const tableWidth = Math.max(10, Number(item.width) || 50);
      const tableHeight = Math.max(10, Number(item.height) || 50);

      if (currentX > 0 && (currentX + tableWidth) > gridWidth) {
        currentX = 0;
        currentY += rowHeight + gap;
        rowHeight = 0;
      }

      const nextX = Math.max(0, Math.min(currentX, Math.max(0, gridWidth - tableWidth)));
      const nextY = Math.max(0, currentY);
      await db.merge(item.id, { x: nextX, y: nextY });

      arrangedCount += 1;
      currentX += tableWidth + gap;
      rowHeight = Math.max(rowHeight, tableHeight);
    }

    await fetchTables();

    if (arrangedCount > 0) {
      toast.success(t('toast:admin.tablesArranged', { count: arrangedCount }));
    }
  }, [db, effectiveGridWidth, fetchTables, layoutGap, tables?.data]);

  const toggleTableSelection = useCallback((tableId: string) => {
    setSelectedTableIds((prev) => {
      if (prev.includes(tableId)) {
        return prev.filter((id) => id !== tableId);
      }

      return [...prev, tableId];
    });
  }, []);

  const handleGroupMove = useCallback((deltaX: number, deltaY: number) => {
    if (!selectedTableIds.length || !tables?.data?.length) {
      return;
    }

    const selectedSet = new Set(selectedTableIds);
    const selectedTables = tables.data.filter((item) => selectedSet.has(item.id.toString()));
    if (!selectedTables.length) {
      return;
    }

    setLocalPositions((prev) => {
      let safeDeltaX = deltaX;
      let safeDeltaY = deltaY;

      for (const item of selectedTables) {
        const id = item.id.toString();
        const width = Math.max(10, Number(item.width) || 50);
        const height = Math.max(10, Number(item.height) || 50);
        const maxX = Math.max(0, effectiveGridWidth - width);
        const maxY = Math.max(0, effectiveGridHeight - height);
        const current = prev[id] ?? {
          x: Math.max(0, Number(item.x) || 0),
          y: Math.max(0, Number(item.y) || 0),
        };

        if (safeDeltaX > 0) {
          safeDeltaX = Math.min(safeDeltaX, maxX - current.x);
        } else if (safeDeltaX < 0) {
          safeDeltaX = Math.max(safeDeltaX, -current.x);
        }

        if (safeDeltaY > 0) {
          safeDeltaY = Math.min(safeDeltaY, maxY - current.y);
        } else if (safeDeltaY < 0) {
          safeDeltaY = Math.max(safeDeltaY, -current.y);
        }
      }

      if (safeDeltaX === 0 && safeDeltaY === 0) {
        return prev;
      }

      const next = { ...prev };
      for (const item of selectedTables) {
        const id = item.id.toString();
        const current = prev[id] ?? {
          x: Math.max(0, Number(item.x) || 0),
          y: Math.max(0, Number(item.y) || 0),
        };
        next[id] = {
          x: current.x + safeDeltaX,
          y: current.y + safeDeltaY,
        };
      }
      localPositionsRef.current = next;
      return next;
    });
  }, [effectiveGridHeight, effectiveGridWidth, selectedTableIds, tables?.data]);

  const handleGroupMoveEnd = useCallback(async () => {
    if (!selectedTableIds.length) {
      return;
    }

    const positions = localPositionsRef.current;
    const entries = selectedTableIds
      .map((id) => {
        const position = positions[id];
        if (!position) {
          return null;
        }
        return { id, ...position };
      })
      .filter((entry): entry is { id: string; x: number; y: number } => entry !== null);

    if (!entries.length) {
      return;
    }

    for (const entry of entries) {
      await db.merge(toRecordId(entry.id), {
        x: entry.x,
        y: entry.y,
      });
    }

    await fetchTables();
    localPositionsRef.current = {};
    setLocalPositions({});
  }, [db, fetchTables, selectedTableIds]);

  const applyBulkSettings = useCallback(async () => {
    if (!selectedTableIds.length) {
      toast.info(t('toast:admin.selectAtLeastOneTable'));
      return;
    }

    for (const tableId of selectedTableIds) {
      await db.merge(toRecordId(tableId), {
        width: safeNumber(bulkSettings.width, 50, 10),
        height: safeNumber(bulkSettings.height, 50, 10),
        color: bulkSettings.color,
        background: bulkSettings.background,
        rounded: normalizeTableShape(bulkSettings.rounded),
      });
    }

    await fetchTables();
    toast.success(t('toast:admin.tablesUpdated', { count: selectedTableIds.length }));
  }, [bulkSettings.background, bulkSettings.color, bulkSettings.height, bulkSettings.rounded, bulkSettings.width, db, fetchTables, selectedTableIds, t]);

  const [floorBgImageUrl, setFloorBgImageUrl] = useState<string | null>(null);

  useEffect(() => {
    let objectUrl: string | null = null;
    const image = floor?.background_image;
    if (image != null) {
      try {
        const bytes = toUint8Array(image);
        if (bytes.byteLength > 0) {
          const mimeHint = floor?.background_image_mime;
          const mime = mimeHint && isAllowedFloorBackgroundMime(mimeHint)
            ? mimeHint
            : detectMimeType(bytes, 'image/png');
          objectUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
        }
      } catch {
        objectUrl = null;
      }
    }
    setFloorBgImageUrl(objectUrl);
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [floor?.id, floor?.background_image, floor?.background_image_mime]);

  return (
    <div className="flex justify-center items-center">
      {importModal && (
        <DataImportModal
          isOpen
          onClose={() => setImportModal(false)}
          config={smartImportConfig}
          title={t('forms.smartImportFloorLayoutTitle', {
            defaultValue: 'AI Import floor layout (CSV, Excel, PDF, image)',
            name: floor?.name,
          })}
          enableImportModes
          defaultMatchFields={['number']}
          onExport={async () => {
            return (tables?.data || []).map((row) => ({
              name: row.name ?? '',
              number: String(row.number ?? ''),
              ask_for_covers: row.ask_for_covers ? 'true' : 'false',
              allow_multiple_orders: row.allow_multiple_orders ? 'true' : 'false',
              capacity: row.capacity != null ? String(row.capacity) : '',
              background: row.background ?? '',
              color: row.color ?? '',
              floor: floor?.name ?? row.floor?.name ?? '',
              priority: String(row.priority ?? ''),
              x: row.x != null ? String(row.x) : '',
              y: row.y != null ? String(row.y) : '',
              width: row.width != null ? String(row.width) : '',
              height: row.height != null ? String(row.height) : '',
              rounded: normalizeTableShape(row.rounded),
              categories: (row.categories ?? []).map((c) => c.name).join('|'),
              order_types: (row.order_types ?? []).map((o) => o.name).join('|'),
              payment_types: (row.payment_types ?? []).map((p) => p.name).join('|'),
            }));
          }}
          onDone={() => {
            fetchTables();
            setImportModal(false);
          }}
        />
      )}
      <div
        className="h-[calc(100vh_-_80px_-_100px_-_var(--app-toolbar-h))] bg-surface w-[calc(100vw_-_100px)] relative bg-grid overflow-hidden"
        style={{
          backgroundColor: floor?.background || undefined,
        }}
      >
        {floorBgImageUrl && (
          <div
            className="pointer-events-none absolute inset-0 z-0"
            aria-hidden
            style={{
              backgroundImage: `url(${floorBgImageUrl})`,
              backgroundRepeat: 'repeat',
              backgroundSize: `${FLOOR_BG_IMAGE_TILE_PX}px ${FLOOR_BG_IMAGE_TILE_PX}px`,
              opacity: FLOOR_BG_IMAGE_OPACITY,
            }}
          />
        )}
        <div className="relative z-[1] bg-surface-elevated/90 rounded-lg p-3 flex items-end gap-3">
          <div className="w-[100px]">
            <label className="text-sm block mb-1">{t('forms.gap')}</label>
            <Input
              type="number"
              value={layoutGap}
              onChange={(e) => setLayoutGap(safeNumber(Number(e.target.value), 0, 0))}
            />
          </div>
          <div className="w-[130px]">
            <label className="text-sm block mb-1">{t('forms.gridWidth')}</label>
            <Input
              type="number"
              value={layoutGridWidth ?? calculatedGrid.width}
              onChange={(e) => setLayoutGridWidth(safeNumber(Number(e.target.value), effectiveGridWidth, 0))}
            />
          </div>
          <div className="w-[130px]">
            <label className="text-sm block mb-1">{t('forms.gridHeight')}</label>
            <Input
              type="number"
              value={layoutGridHeight ?? calculatedGrid.height}
              onChange={(e) => setLayoutGridHeight(safeNumber(Number(e.target.value), effectiveGridHeight, 0))}
            />
          </div>
          <Button onClick={arrangeTablesByGrid} variant="primary">{t('forms.arrange')}</Button>
          <div className="bg-neutral-500 w-[2px] h-[36px] mx-1"></div>
          <Button onClick={() => {
            setZoom(prev => prev + 0.1);
          }} aria-label={t('buttons.zoomIn')} variant="primary" disabled={!canZoomIn()} icon={faPlus}>{t('buttons.zoomIn')}</Button>
          <Button onClick={() => {
            setZoom(prev => prev - 0.1);
          }}  aria-label={t('buttons.zoomOut')} variant="primary" disabled={!canZoomOut()} icon={faMinus}>{t('buttons.zoomOut')}</Button>
          <Button onClick={() => {
            setZoom(1);
          }}  aria-label={t('buttons.resetZoom')} variant="primary" disabled={zoom === 1} icon={faEquals}>{t('buttons.resetZoom')}</Button>
          <div className="bg-neutral-500 w-[2px] h-[36px] mx-1"></div>
          <Button
            variant="primary"
            flat
            active={isMultiSelectMode}
            onClick={() => {
              setIsMultiSelectMode((prev) => !prev);
              setSelectedTableIds([]);
              setLocalPositions({});
            }}
          >
            {isMultiSelectMode ? t('forms.cancelSelect') : t('forms.selectTables')}
          </Button>
          <DialogTrigger>
            <Button variant="primary" disabled={selectedTableIds.length === 0}>Bulk Edit ({selectedTableIds.length})</Button>
            <Popover>
              <div className="w-[280px] p-3 flex flex-col gap-3">
                <div className="text-sm font-medium">{t('forms.updateSelectedTables')}</div>
                <div>
                  <label className="text-sm block mb-1">{t('forms.width')}</label>
                  <Input
                    type="number"
                    value={bulkSettings.width}
                    onChange={(e) => setBulkSettings((prev) => ({
                      ...prev,
                      width: safeNumber(Number(e.target.value), prev.width, 0)
                    }))}
                  />
                </div>
                <div>
                  <label className="text-sm block mb-1">{t('forms.height')}</label>
                  <Input
                    type="number"
                    value={bulkSettings.height}
                    onChange={(e) => setBulkSettings((prev) => ({
                      ...prev,
                      height: safeNumber(Number(e.target.value), prev.height, 0)
                    }))}
                  />
                </div>
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="text-sm block mb-1">{t('forms.color')}</label>
                    <Input
                      type="color"
                      value={bulkSettings.color}
                      onChange={(e) => setBulkSettings((prev) => ({
                        ...prev,
                        color: e.target.value
                      }))}
                    />
                  </div>
                  <div className="flex-1">
                    <label className="text-sm block mb-1">{t('forms.background')}</label>
                    <Input
                      type="color"
                      value={bulkSettings.background}
                      onChange={(e) => setBulkSettings((prev) => ({
                        ...prev,
                        background: e.target.value
                      }))}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm block mb-2">{t('forms.roundness')}</label>
                  <TableShapePicker
                    value={bulkSettings.rounded}
                    onChange={(shape) => setBulkSettings((prev) => ({...prev, rounded: shape}))}
                  />
                </div>
                <Button onClick={applyBulkSettings} variant="primary">{t('buttons.applyToSelected')}</Button>
              </div>
            </Popover>
          </DialogTrigger>
          <div className="bg-neutral-500 w-[2px] h-[36px] mx-1"></div>
          <Button
            variant="primary"
            onClick={() => {
              protectAction(() => setImportModal(true), {
                module: 'admin.tables.import',
                description: getAccessRuleChildLabel('admin.tables.import'),
              });
            }}
          >
            <span className="mr-2"><AiSparklesIcon /></span>
            {t('buttons.smartImport', {defaultValue: 'AI Import'})}
          </Button>
        </div>
        <div className="w-full h-full relative z-[1]" style={{
          'transform': `scale(${zoom})`
        }}>
          <div
            className="relative border-2 border-dashed border-border"
            style={{
              width: effectiveGridWidth,
              height: effectiveGridHeight,
            }}
          >
            {tables?.data?.map(table => {
              const tableId = table.id.toString();
              const isSelected = selectedTableIds.includes(tableId);
              const canGroupMove = isMultiSelectMode && selectedTableIds.length > 0 && isSelected;

              return (
                <FloorTable
                  key={table.id}
                  table={table}
                  isEditing={!isMultiSelectMode}
                  canMove={!isMultiSelectMode || isSelected}
                  isSelected={isSelected}
                  positionOverride={localPositions[tableId]}
                  onGroupMove={canGroupMove ? handleGroupMove : undefined}
                  onGroupMoveEnd={canGroupMove ? handleGroupMoveEnd : undefined}
                  onClick={isMultiSelectMode ? () => toggleTableSelection(tableId) : undefined}
                  boundaryWidth={effectiveGridWidth}
                  boundaryHeight={effectiveGridHeight}
                  onRemove={() => fetchTables()}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
