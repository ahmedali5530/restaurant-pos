import { Table, TABLE_BG_IMAGE_OVERLAY_OPACITY } from "@/api/model/table.ts";
import { isAllowedFloorBackgroundMime } from "@/api/model/floor.ts";
import React, {CSSProperties, useCallback, useEffect, useMemo, useState} from "react";
import { useMove } from 'react-aria';
import { cn, withCurrency } from "@/lib/utils.ts";
import { useDB } from "@/api/db/db.ts";
import { IconTooltipButton } from "@/components/common/input/icon.tooltip.button.tsx";
import { Popover } from "@/components/common/react-aria/popover.tsx";
import { DialogTrigger } from "react-aria-components";
import {
  faEllipsisVertical,
  faExclamationCircle,
  faLock,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Slider } from "@/components/common/react-aria/slider.tsx";
import { Order } from "@/api/model/order.ts";
import { getOrderSettlementFigures } from "@/lib/order.ts";
import { Countdown } from "@/components/floor/countdown.tsx";
import { DateTime } from "luxon";
import { Input } from "@/components/common/input/input.tsx";
import { Button } from "@/components/common/input/button.tsx";
import {useTranslation} from 'react-i18next';
import { toLuxonDateTime } from "@/lib/datetime.ts";
import { useShowFloorTableAmount } from "@/hooks/useShowFloorTableAmount.ts";
import {
  normalizeTableShape,
  resolveTableShapeStyles,
} from "@/components/settings/floors/layout/table-shape.ts";
import { TableShapePicker } from "@/components/settings/floors/layout/table-shape-picker.tsx";
import {
  assertFileWithinLimit,
  detectMimeType,
  formatFileSize,
  MAX_UPLOAD_BYTES,
  toUint8Array,
} from "@/utils/files.ts";
import { toast } from "sonner";
import { posStore } from "@/infrastructure/pos-store/pos-store.ts";
import { Tables } from "@/api/db/tables.ts";

interface Props {
  table: Table
  order?: Order
  isEditing: boolean
  canMove?: boolean
  onClick?: () => void
  onRemove?: () => void
  isLocked?: boolean
  numberOfOrders?: number
  boundaryWidth?: number
  boundaryHeight?: number
  isSelected?: boolean
  positionOverride?: { x: number; y: number }
  onGroupMove?: (deltaX: number, deltaY: number) => void
  onGroupMoveEnd?: () => void
}

function tableBgImageUrl(image: unknown, mime?: string | null): string | null {
  if (image == null) return null;
  try {
    const bytes = toUint8Array(image);
    if (!bytes.byteLength) return null;
    const type = mime && isAllowedFloorBackgroundMime(mime)
      ? mime
      : detectMimeType(bytes, 'image/png');
    return URL.createObjectURL(new Blob([bytes], { type }));
  } catch {
    return null;
  }
}

export const FloorTable = ({
  table,
  isEditing,
  canMove: canMoveProp,
  onClick,
  onRemove,
  order,
  isLocked,
  numberOfOrders,
  boundaryWidth,
  boundaryHeight,
  isSelected,
  positionOverride,
  onGroupMove,
  onGroupMoveEnd,
}: Props) => {
  const { t } = useTranslation(['admin', 'common', 'validation', 'toast']);
  const { enabled: showFloorTableAmount } = useShowFloorTableAmount();

  const db = useDB();
  const canMove = canMoveProp ?? isEditing;
  const isGroupMoving = Boolean(onGroupMove && isSelected);

  const minHeightWidth = 50;
  const maxHeightWidth = 500;

  const [settings, setSettings] = useState({
    x: table.x || 0,
    y: table.y || 0,
    height: table.height || minHeightWidth,
    width: table.width || minHeightWidth,
    color: table.color || '#ffffff',
    background: table.background || '#000000',
    rounded: normalizeTableShape(table.rounded),
  });

  const [bgImagePreview, setBgImagePreview] = useState<string | null>(null);
  const [bgImageBuffer, setBgImageBuffer] = useState<ArrayBuffer | null>(null);
  const [bgImageMime, setBgImageMime] = useState<string | null>(null);
  const [bgImageRemoved, setBgImageRemoved] = useState(false);

  const revokePreview = (url: string | null) => {
    if (url) URL.revokeObjectURL(url);
  };

  useEffect(() => {
    setSettings(prev => ({
      ...prev,
      x: table.x || 0,
      y: table.y || 0,
      height: table.height || minHeightWidth,
      width: table.width || minHeightWidth,
      color: table.color || '#ffffff',
      background: table.background || '#000000',
      rounded: normalizeTableShape(table.rounded),
    }));
  }, [
    table.x,
    table.y,
    table.height,
    table.width,
    table.color,
    table.background,
    table.rounded
  ]);

  useEffect(() => {
    setBgImageBuffer(null);
    setBgImageRemoved(false);
    setBgImageMime(table.background_image_mime ?? null);
    setBgImagePreview((prev) => {
      revokePreview(prev);
      return tableBgImageUrl(table.background_image, table.background_image_mime);
    });
  }, [table.id, table.background_image, table.background_image_mime]);

  useEffect(() => {
    return () => {
      revokePreview(bgImagePreview);
    };
  }, [bgImagePreview]);

  const getMaxX = useCallback(() => {
    if (!boundaryWidth) {
      return Number.POSITIVE_INFINITY;
    }

    return Math.max(0, boundaryWidth - settings.width);
  }, [boundaryWidth, settings.width]);

  const getMaxY = useCallback(() => {
    if (!boundaryHeight) {
      return Number.POSITIVE_INFINITY;
    }

    return Math.max(0, boundaryHeight - settings.height);
  }, [boundaryHeight, settings.height]);

  const clampAxis = useCallback((pos: number, max: number) => {
    return Math.max(0, Math.min(pos, max));
  }, []);

  const { moveProps } = useMove({
    onMove(e) {
      if (isGroupMoving) {
        onGroupMove?.(e.deltaX, e.deltaY);
        return;
      }

      if (canMove) {
        const maxX = getMaxX();
        const maxY = getMaxY();
        setSettings(prev => {
          return {
            ...prev,
            x: clampAxis(prev.x + e.deltaX, maxX),
            y: clampAxis(prev.y + e.deltaY, maxY)
          }
        });
      }
    },
    onMoveEnd() {
      if (isGroupMoving) {
        onGroupMoveEnd?.();
      }
    }
  });

  const saveTableInfo = async () => {
    const payload: any = {
      ...settings,
      rounded: normalizeTableShape(settings.rounded),
    };
    if (bgImageRemoved) {
      payload.background_image = null;
      payload.background_image_mime = null;
    } else if (bgImageBuffer && bgImageMime) {
      payload.background_image = bgImageBuffer;
      payload.background_image_mime = bgImageMime;
    }
    await db.merge(table.id, payload);
    try {
      await posStore.upsertCatalogRecords(Tables.tables, [{
        ...table,
        ...payload,
        id: table.id,
      }]);
      window.dispatchEvent(new CustomEvent('posr-catalog-ready'));
    } catch {
      // Catalog upsert is best-effort for live POS refresh.
    }
  }

  useEffect(() => {
    if (isEditing && !isGroupMoving) {
      saveTableInfo();
    }
  }, [settings, isEditing, isGroupMoving, bgImageBuffer, bgImageMime, bgImageRemoved]);

  const displayX = positionOverride?.x ?? settings.x;
  const displayY = positionOverride?.y ?? settings.y;

  const shapeStyles = resolveTableShapeStyles(settings.rounded);
  const displayBgUrl = bgImagePreview;

  const total = order && showFloorTableAmount
    ? getOrderSettlementFigures(order).grandTotalDue
    : 0;
  const isLateOrder = useMemo(() => {
    if( order ) {
      const diff = DateTime.now().diff(toLuxonDateTime(order.created_at)).as('hours');
      return diff >= 2;
    }

    return false;
  }, [order]);

  const handleBgImageChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (!file) return;

    try {
      assertFileWithinLimit(file);
    } catch {
      toast.error(
        t('forms.backgroundImageTooLarge', {
          size: formatFileSize(MAX_UPLOAD_BYTES),
          defaultValue: `File exceeds the maximum size of ${formatFileSize(MAX_UPLOAD_BYTES)}.`,
        }),
      );
      return;
    }

    const mime = file.type || 'application/octet-stream';
    if (!isAllowedFloorBackgroundMime(mime)) {
      toast.error(t('forms.backgroundImageInvalidType'));
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const detected = detectMimeType(buffer, mime);
      if (!isAllowedFloorBackgroundMime(detected)) {
        toast.error(t('forms.backgroundImageInvalidType'));
        return;
      }
      const objectUrl = URL.createObjectURL(new Blob([buffer], { type: detected }));
      setBgImagePreview((prev) => {
        revokePreview(prev);
        return objectUrl;
      });
      setBgImageBuffer(buffer);
      setBgImageMime(detected);
      setBgImageRemoved(false);
    } catch {
      toast.error(t('forms.backgroundImageInvalidType'));
    }
  };

  const clearBgImage = () => {
    setBgImagePreview((prev) => {
      revokePreview(prev);
      return null;
    });
    setBgImageBuffer(null);
    setBgImageMime(null);
    setBgImageRemoved(true);
  };

  return (
    <div
      {...moveProps}
      tabIndex={0}
      data-testid="floor-table"
      data-table-name={`${table.name ?? ''}${table.number ?? ''}`}
      style={{
        height: settings.height,
        width: settings.width,
        left: clampAxis(displayX, getMaxX()),
        top: clampAxis(displayY, getMaxY()),
        '--scale': 0.95,
      } as CSSProperties}
      className={cn(
        "absolute z-0 cursor-pointer",
        isSelected && "z-10"
      )}
      onClick={() => {
        onClick && onClick();
      }}
    >
      {/* Shape body only — clip/radius stay here so chrome (⋮, badges) is never clipped */}
      <div
        className={cn(
          "border absolute inset-0 flex flex-col justify-center items-center overflow-hidden",
          shapeStyles.className,
          isSelected && "ring-4 ring-primary"
        )}
        style={{
          backgroundColor: settings.background,
          color: settings.color,
          borderColor: settings.color,
          clipPath: shapeStyles.clipPath,
        }}
      >
        {displayBgUrl && (
          <>
            <div
              className="pointer-events-none absolute inset-0 z-0"
              aria-hidden
              style={{
                backgroundImage: `url(${displayBgUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
              }}
            />
            <div
              className="pointer-events-none absolute inset-0 z-[1]"
              aria-hidden
              style={{
                backgroundColor: settings.background,
                opacity: TABLE_BG_IMAGE_OVERLAY_OPACITY,
              }}
            />
          </>
        )}
        {order && (
          <div className="text-sm relative z-[2]">({order?.user?.first_name})</div>
        )}
        <span className="text-2xl relative z-[2]">{table.name}{table.number}</span>
        {order && showFloorTableAmount && (
          <span className="text-lg font-bold rounded-2xl py-[2px] px-2 relative z-[2]" style={{
            color: table.background,
            background: table.color
          }}>{withCurrency(total)}</span>
        )}
      </div>

      {isSelected && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-xs bg-primary text-white px-2 py-[2px] rounded-full z-[3] pointer-events-none">
          Selected
        </span>
      )}
      {isLocked && (
        <span
          className="absolute -top-3 -right-3 rounded-full h-6 w-6 flex items-center justify-center shadow z-[3]"
          style={{
            color: table.background,
            background: table.color
          }}
        >
          <FontAwesomeIcon icon={faLock} size="sm"/>
        </span>
      )}
      {order && (
        <>
          {isLateOrder && (
            <span
              className="absolute -top-3 -left-3 rounded-full h-6 w-6 flex items-center justify-center bg-surface-elevated text-danger-500 shadow z-[3]"
              title={t('forms.moreThanTwoHours')}
            >
              <FontAwesomeIcon icon={faExclamationCircle}/>
            </span>
          )}
          <span className="text-xs font-bold rounded-2xl py-[2px] px-2 absolute -top-3 left-1/2 -translate-x-1/2 shadow-lg z-[3]" style={{
            color: table.background,
            background: table.color
          }}>
            <Countdown time={order.created_at}/>
          </span>
          {Number(numberOfOrders) > 1 && (
            <span className="text-xs font-bold rounded-2xl py-[2px] px-2 absolute -top-3 -right-3 shadow-lg z-[3]" style={{
              color: table.background,
              background: table.color
            }}>{numberOfOrders}</span>
          )}
        </>
      )}
      {isEditing && (
        <DialogTrigger>
          <IconTooltipButton label={t('forms.tableOptions')}
            variant="custom"
            onClick={(e) => e.stopPropagation()}
            style={{
              '--background': 'black',
              '--color': 'white',
              '--border': 'transparent',
              '--height': '20px',
              '--padding': '0 8px'
            } as CSSProperties}
            className="absolute -top-3 -right-3 z-[4]"
          >
            <FontAwesomeIcon icon={faEllipsisVertical}/>
          </IconTooltipButton>
          <Popover>
            <div className="w-[280px] p-3 flex gap-5 flex-col" onClick={(e) => e.stopPropagation()}>
              <Slider value={settings.height} label={t('forms.height')} onChange={(value) => setSettings(prev => ({
                ...prev,
                height: value
              }))} step={10} maxValue={maxHeightWidth} minValue={minHeightWidth}/>
              <Slider value={settings.width} label={t('forms.width')} onChange={(value) => setSettings(prev => ({
                ...prev,
                width: value
              }))} step={10} maxValue={maxHeightWidth} minValue={minHeightWidth}/>
              <div className="mb-1">
                <label className="form-label">{t('forms.roundness')}</label>
                <TableShapePicker
                  value={settings.rounded}
                  onChange={(shape) => setSettings(prev => ({
                    ...prev,
                    rounded: shape,
                  }))}
                />
              </div>
              <div className="mb-1 flex flex-col gap-3">
                <div>
                  <label className="form-label" htmlFor={`color-${table.id}`}>{t('forms.color')}</label>
                  <Input type="color" value={settings.color} id={`color-${table.id}`} onChange={(e) => {
                    setSettings(prev => ({
                      ...prev,
                      color: e.target.value
                    }));
                  }}/>
                </div>
                <div>
                  <label className="form-label" htmlFor={`background-${table.id}`}>{t('forms.background')}</label>
                  <Input type="color" value={settings.background} id={`background-${table.id}`} onChange={(e) => {
                    setSettings(prev => ({
                      ...prev,
                      background: e.target.value
                    }));
                  }}/>
                </div>
                <div>
                  <label className="form-label" htmlFor={`table-bg-image-${table.id}`}>
                    {t('forms.backgroundImage', {defaultValue: 'Background image'})}
                  </label>
                  {displayBgUrl && (
                    <div className="mb-2 h-16 w-full border border-border relative overflow-hidden">
                      <div
                        className="absolute inset-0 bg-center bg-cover"
                        style={{backgroundImage: `url(${displayBgUrl})`}}
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          backgroundColor: settings.background,
                          opacity: TABLE_BG_IMAGE_OVERLAY_OPACITY,
                        }}
                      />
                    </div>
                  )}
                  <div className="flex gap-2 items-center">
                    <input
                      id={`table-bg-image-${table.id}`}
                      type="file"
                      accept="image/png,image/jpeg,image/gif,image/webp"
                      className="input"
                      onChange={handleBgImageChange}
                    />
                    {displayBgUrl && (
                      <Button
                        type="button"
                        variant="danger"
                        flat
                        icon={faTrash}
                        aria-label={t('forms.removeBackgroundImage', {defaultValue: 'Remove image'})}
                        onClick={clearBgImage}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </Popover>
        </DialogTrigger>
      )}
    </div>
  );
}
