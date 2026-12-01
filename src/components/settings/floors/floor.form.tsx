import { Modal } from "@/components/common/react-aria/modal.tsx";
import { Input } from "@/components/common/input/input.tsx";
import { InputField } from "@/components/common/form/rhf-fields.tsx";
import { Button } from "@/components/common/input/button.tsx";
import { Controller, useForm } from "react-hook-form";
import { useDB } from "@/api/db/db.ts";
import { Tables } from "@/api/db/tables.ts";
import { toast } from 'sonner';
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import React, { useEffect, useState } from "react";
import {useTranslation} from 'react-i18next';
import i18n from '@/lib/i18n.ts';
import {
  Floor,
  FLOOR_BG_IMAGE_OPACITY,
  FLOOR_BG_IMAGE_TILE_PX,
  isAllowedFloorBackgroundMime,
} from "@/api/model/floor.ts";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";
import {
  assertFileWithinLimit,
  detectMimeType,
  formatFileSize,
  MAX_UPLOAD_BYTES,
  toUint8Array,
} from "@/utils/files.ts";

import { emitEntityCrudSave } from '@/integrations/events/entity-write.ts';
import { posStore } from '@/infrastructure/pos-store/pos-store.ts';
import { toRecordId } from '@/lib/utils.ts';

interface Props {
  open: boolean
  onClose: () => void;
  data?: Floor
}

const validationSchema = yup.object({
  name: yup.string().required(i18n.t('validation:required')),
  priority: yup.string().required(i18n.t('validation:required')),
  background: yup.string(),
  color: yup.string(),
});

function backgroundImagePreviewUrl(image: unknown, mime?: string | null): string | null {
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

export const FloorForm = ({
  open, onClose, data
}: Props) => {
  const { t } = useTranslation(['admin', 'common', 'validation', 'toast']);

  const [bgImagePreview, setBgImagePreview] = useState<string | null>(null);
  const [bgImageBuffer, setBgImageBuffer] = useState<ArrayBuffer | null>(null);
  const [bgImageMime, setBgImageMime] = useState<string | null>(null);
  const [bgImageRemoved, setBgImageRemoved] = useState(false);

  const revokePreview = (url: string | null) => {
    if (url) URL.revokeObjectURL(url);
  };

  const resetBgImageState = () => {
    setBgImagePreview((prev) => {
      revokePreview(prev);
      return null;
    });
    setBgImageBuffer(null);
    setBgImageMime(null);
    setBgImageRemoved(false);
  };

  const closeModal = () => {
    onClose();
    reset({
      name: null,
      priority: null,
      background: null,
      color: null,
    });
    resetBgImageState();
  }

  useEffect(() => {
    if( data ) {
      reset({
        ...data,
        name: data.name,
        priority: data.priority.toString(),
        background: data.background,
        color: data.color,
      });
      resetBgImageState();
      const url = backgroundImagePreviewUrl(data.background_image, data.background_image_mime);
      setBgImagePreview(url);
      setBgImageMime(data.background_image_mime ?? null);
    } else {
      resetBgImageState();
    }
  }, [data]);

  useEffect(() => {
    return () => {
      revokePreview(bgImagePreview);
    };
  }, [bgImagePreview]);

  const db = useDB();

  const { control, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: yupResolver(validationSchema)
  });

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
    } catch (err) {
      console.error(err);
      toast.error(t('forms.backgroundImageReadFailed'));
    }
  };

  const handleRemoveBgImage = () => {
    setBgImagePreview((prev) => {
      revokePreview(prev);
      return null;
    });
    setBgImageBuffer(null);
    setBgImageMime(null);
    setBgImageRemoved(true);
  };

  const onSubmit = async (values: any) => {
    const vals: Record<string, unknown> = {...values};
    vals.priority = parseInt(vals.priority as string);

    if (bgImageRemoved) {
      vals.background_image = null;
      vals.background_image_mime = null;
    } else if (bgImageBuffer) {
      vals.background_image = bgImageBuffer;
      vals.background_image_mime = bgImageMime;
    }

    try {
      let savedId = data?.id ? String(data.id) : null;
      if( data?.id ) {
        await db.update(data.id, {
          ...vals
        })
      } else {
        const [created] = await db.create(Tables.floors, {
          ...vals
        });
        savedId = created?.id ? String(created.id) : null;
      }

      // POS floor view reads Dexie catalog — push the Surreal row (CBOR bytes intact)
      // so the tiled background shows without a full Refresh catalog.
      if (savedId) {
        try {
          const [row] = await db.query(
            `SELECT * FROM ONLY $id`,
            { id: toRecordId(savedId) },
          );
          const floorRow = Array.isArray(row) ? row[0] : row;
          if (floorRow) {
            await posStore.upsertCatalogRecords(Tables.floors, [floorRow]);
            window.dispatchEvent(new CustomEvent('posr-catalog-ready'));
          }
        } catch (catalogErr) {
          console.warn('Failed to refresh floor catalog after save', catalogErr);
        }
      }

      await emitEntityCrudSave({
        domain: 'manage',
        table: Tables.floors,
        entityId: savedId ?? Tables.floors,
        isUpdate: Boolean(data?.id),
        source: 'settings-form',
      });

      closeModal();
      toast.success(t('toast:admin.floorSaved', { name: values.name }));
    } catch ( e ) {
      toast.error(e);
      console.log(e)
    }
  }

  return (
    <>
      <Modal
        testId="admin-form-floor"
        title={data ? t('forms.updateFloor', { name: data?.name }) : t('forms.createFloor')}
        open={open}
        onClose={closeModal}
      >
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="flex gap-3 mb-3">
            <div className="flex-1">
              <InputField name="name" control={control} label={t('columns.name')} autoFocus error={errors?.name?.message}/>
            </div>
          </div>

          <div className="flex gap-3 mb-3">
            <div className="flex-1">
              <InputField type="color" name="background" control={control} label={t('forms.backgroundColor')}
                     error={errors?.background?.message}/>
            </div>
            <div className="flex-1">
              <InputField type="color" name="color" control={control} label={t('forms.fontColor')} error={errors?.color?.message}/>
            </div>
          </div>

          <div className="mb-3">
            <p className="text-sm font-medium mb-1">{t('forms.backgroundImage')}</p>
            <p className="text-xs text-muted mb-2">{t('forms.backgroundImageHint')}</p>
            {bgImagePreview && !bgImageRemoved ? (
              <div className="relative inline-block">
                <div
                  className="relative w-40 h-24 border border-border rounded bg-canvas overflow-hidden"
                  role="img"
                  aria-label={t('forms.backgroundImagePreview')}
                >
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundImage: `url(${bgImagePreview})`,
                      backgroundRepeat: 'repeat',
                      backgroundSize: `${FLOOR_BG_IMAGE_TILE_PX}px ${FLOOR_BG_IMAGE_TILE_PX}px`,
                      opacity: FLOOR_BG_IMAGE_OPACITY,
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleRemoveBgImage}
                  className="absolute -top-2 -right-2 bg-danger-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-danger-600 transition-colors"
                  aria-label={t('forms.removeBackgroundImage')}
                >
                  <FontAwesomeIcon icon={faTimes} size="xs" />
                </button>
              </div>
            ) : (
              <div>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/gif,image/webp"
                  className="input"
                  data-testid="admin-floor-background-image"
                  onChange={(e) => {
                    void handleBgImageChange(e);
                  }}
                />
              </div>
            )}
          </div>

          <div className="flex gap-3 mb-3">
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

          <div>
            <Button type="submit" variant="primary">{t('common:actions.save')}</Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
