import {useAtom} from "jotai";
import {appAlert, appPage, appSettings, appState, closingEnforcementAtom} from "@/store/jotai.ts";
import {CSSProperties, useCallback, useEffect, useMemo, useRef, useState} from "react";
import {Button} from "@/components/common/input/button.tsx";
import {cn, toRecordId} from "@/lib/utils.ts";
import {Tables} from "@/api/db/tables.ts";
import {Table} from "@/api/model/table.ts";
import {FloorTable} from "@/components/settings/floors/layout/table.tsx";
import {useDB} from "@/api/db/db.ts";
import {useDatabase} from "@/hooks/useDatabase.ts";
import {Order, OrderStatus} from "@/api/model/order.ts";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {faChair} from "@fortawesome/free-solid-svg-icons";
import {LiveSubscription} from "surrealdb";
import {postOrderTracking} from "@/lib/tracking.service.ts";
import {terminalSyncService} from "@/infrastructure/sync/sync-service.ts";
import {getClosingEnforcementStateLocal} from "@/lib/closing.guard.ts";
import {Link} from "react-router";
import {useTranslation} from "react-i18next";
import i18n from "@/lib/i18n.ts";
import {usePosOpenOrders} from "@/hooks/usePosOpenOrders.ts";
import {posStore} from "@/infrastructure/pos-store/pos-store.ts";
import {PosStoreError, type TableLockRecord} from "@/infrastructure/pos-store/types.ts";
import {getSyncStatus, subscribeSyncStatus} from "@/infrastructure/sync/sync-status.ts";
import {isCategoryShownOnMenu} from "@/lib/menu.resolver.ts";
import {detectMimeType, toUint8Array} from "@/utils/files.ts";
import {
  FLOOR_BG_IMAGE_OPACITY,
  FLOOR_BG_IMAGE_TILE_PX,
  isAllowedFloorBackgroundMime,
} from "@/api/model/floor.ts";
import { useShowOnlyOwnOpenOrders } from "@/hooks/useShowOnlyOwnOpenOrders.ts";
import {
  canAccessOpenOrder,
  getOwnOpenOrderBlockedMessage,
  orderUsersMatch,
} from "@/lib/own-open-orders.guard.ts";


export const FloorLayout = () => {
  const { t } = useTranslation(['closing', 'common']);
  const [state, setState] = useAtom(appState);
  const [, setSettings] = useAtom(appSettings);
  const db = useDB();
  const { isEffectivelyConnected } = useDatabase();
  const [page] = useAtom(appPage);
  const { enabled: showOnlyOwnOpenOrders } = useShowOnlyOwnOpenOrders();
  const currentUserId = page?.user?.id != null ? String(page.user.id) : '';
  const [, setAlert] = useAtom(appAlert);
  const [settings] = useAtom(appSettings);
  const [enforcement] = useAtom(closingEnforcementAtom);
  const isClosingLocked = enforcement.orderTakingBlocked;
  const closingLockMessage = enforcement.message;
  const { orders: localOrders, terminalId, refresh: refreshOrders } = usePosOpenOrders();
  const [catalogFloors, setCatalogFloors] = useState<any[] | null>(null);
  const [catalogTables, setCatalogTables] = useState<any[] | null>(null);
  const [catalogReady, setCatalogReady] = useState(false);
  const [ordersHydrated, setOrdersHydrated] = useState(false);
  const [syncPhase, setSyncPhase] = useState(() => getSyncStatus().phase);

  const catalogSnapRef = useRef('');
  const loadCatalog = useCallback(async () => {
    try {
      const cursor = await posStore.getSyncCursor();
      const catalog = await posStore.loadHydratedCatalog();
      const nextFloors = Array.isArray(catalog.floors) ? catalog.floors : [];
      const nextTables = Array.isArray(catalog.tables) ? catalog.tables : [];
      const imageSig = (row: any) => {
        const img = row?.background_image;
        if (img == null) return '0';
        try {
          return String(toUint8Array(img).byteLength);
        } catch {
          return '1';
        }
      };
      const snap = [
        cursor.catalogReady ? 1 : 0,
        cursor.hydrated ? 1 : 0,
        nextFloors.map((floor: any) =>
          `${floor?.id}:${floor?.name ?? ''}:${floor?.background ?? ''}:${imageSig(floor)}`,
        ).join(','),
        nextTables.map((table: any) =>
          `${table?.id}:${table?.is_locked ? 1 : 0}:${table?.locked_by ?? ''}:${table?.x}:${table?.y}:${table?.width}:${table?.height}:${table?.name ?? ''}:${table?.number ?? ''}:${table?.background ?? ''}:${table?.color ?? ''}:${table?.rounded ?? ''}:${imageSig(table)}`,
        ).join(','),
      ].join('|');
      if (snap === catalogSnapRef.current) return;
      catalogSnapRef.current = snap;
      setCatalogReady(!!cursor.catalogReady || !!cursor.hydrated);
      setOrdersHydrated(!!cursor.hydrated);
      setCatalogFloors(nextFloors);
      setCatalogTables(nextTables);
    } catch {
      // Keep last good snapshot; jotai fallback still available.
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    const onCatalogReady = () => { void loadCatalog(); };
    const onOrdersUpdated = () => { void loadCatalog(); };
    const onLocks = () => { void loadCatalog(); };
    window.addEventListener('posr-catalog-ready', onCatalogReady);
    window.addEventListener('posr-operational-orders-updated', onOrdersUpdated);
    window.addEventListener('posr-posstore-write', onOrdersUpdated);
    window.addEventListener('posr-table-locks-updated', onLocks);
    return () => {
      window.removeEventListener('posr-catalog-ready', onCatalogReady);
      window.removeEventListener('posr-operational-orders-updated', onOrdersUpdated);
      window.removeEventListener('posr-posstore-write', onOrdersUpdated);
      window.removeEventListener('posr-table-locks-updated', onLocks);
    };
  }, [loadCatalog]);

  useEffect(() => subscribeSyncStatus((s) => {
    setSyncPhase((prev) => (prev === s.phase ? prev : s.phase));
  }), []);

  const floors = useMemo(() => {
    if (catalogFloors && catalogFloors.length > 0) return catalogFloors;
    if (catalogFloors && catalogReady) return catalogFloors;
    return settings.floors ?? [];
  }, [catalogFloors, catalogReady, settings.floors]);

  const allTables = useMemo(() => {
    if (catalogTables && catalogTables.length > 0) return catalogTables;
    if (catalogTables && catalogReady) return catalogTables;
    return settings.tables ?? [];
  }, [catalogTables, catalogReady, settings.tables]);

  const tables = useMemo(() => {
    if (state.floor) {
      const floorId = String(state.floor.id ?? '');
      return allTables.filter((item) => {
        const raw = item.floor;
        const itemFloorId =
          raw && typeof raw === 'object' && 'id' in raw
            ? String((raw as { id: unknown }).id ?? '')
            : String(raw ?? '');
        return itemFloorId === floorId;
      });
    }

    return allTables;
  }, [allTables, state.floor]);

  const catalogLoading =
    !catalogReady
    && (syncPhase === 'hydrating' || syncPhase === 'initializing' || syncPhase === 'syncing')
    && floors.length === 0;

  const ordersWarming =
    catalogReady
    && !ordersHydrated
    && (syncPhase === 'hydrating' || syncPhase === 'initializing');

  const categories = useMemo(() => {
    return (settings.categories ?? []).filter(isCategoryShownOnMenu);
  }, [settings.categories]);

  const orderTypes = useMemo(() => {
    return settings.order_types;
  }, [settings.order_types]);

  const paymentTypes = useMemo(() => {
    return settings.payment_types;
  }, [settings.payment_types]);

  // Open checks come from the PosStore (Dexie) — the same list online and
  // offline. Surreal `live(order)` below only wakes the sync so other terminals'
  // changes land in Dexie through pull; `usePosOpenOrders` re-reads on write.
  const floorOrders = useMemo<Order[]>(() => {
    return localOrders.filter((order) => String(order?.status) === OrderStatus['In Progress']) as unknown as Order[];
  }, [localOrders]);

  // Lock state lives in Dexie `tableLocks` (written locally, refreshed by pull).
  const fetchTables = async () => {
    const tableLocks: TableLockRecord[] = await posStore.getTableLocks().catch(() => [] as TableLockRecord[]);
    if (tableLocks.length === 0) {
      return;
    }
    const byId = new Map<string, TableLockRecord>(tableLocks.map((lock) => [String(lock.id), lock]));

    setSettings(prev => {
      let changed = false;
      const tables = (prev.tables ?? []).map((cachedTable) => {
        const lock = byId.get(String(cachedTable.id));
        if (!lock) {
          return cachedTable;
        }
        if (
          cachedTable.is_locked === lock.is_locked
          && String(cachedTable.locked_by ?? '') === String(lock.locked_by ?? '')
        ) {
          return cachedTable;
        }
        changed = true;
        return {
          ...cachedTable,
          is_locked: lock.is_locked,
          locked_at: lock.locked_at as any,
          locked_by: lock.locked_by ?? undefined,
        };
      });
      if (!changed) return prev;
      return { ...prev, tables };
    });
  }

  const runLiveQuery = async () => {
    const result = await db.live(Tables.orders, function () {
      // Dexie first — do not wait on sync before refreshing the floor grid.
      void refreshOrders();
      void terminalSyncService.scheduleSynchronize();
    });
    return result;
  }

  // Surreal live on floor_table is only a wake-up: another terminal's lock lands
  // in Dexie through sync pull, then the local read above refreshes the floor.
  const runTablesLiveQuery = async () => {
    const result = await db.live(Tables.tables, function () {
      void fetchTables();
      void terminalSyncService.scheduleSynchronize();
    });
    return result;
  }

  useEffect(() => {
    let cancelled = false;
    const lives: LiveSubscription[] = [];

    void fetchTables();
    void refreshOrders();

    void (async () => {
      try {
        const ordersLive = await runLiveQuery();
        lives.push(ordersLive);
        if (cancelled) {
          await ordersLive.kill().catch(() => undefined);
          return;
        }
        const tablesLive = await runTablesLiveQuery();
        lives.push(tablesLive);
        if (cancelled) {
          await tablesLive.kill().catch(() => undefined);
        }
      } catch (error) {
        console.warn('Floor live subscriptions unavailable', error);
      }
    })();

    return () => {
      cancelled = true;
      for (const live of lives) {
        void live.kill().catch(() => undefined);
      }
    };
  }, [refreshOrders]);

  // Lock state changes (own writes + pulled rows) refresh the table chrome.
  useEffect(() => {
    const onLocalWrite = () => {
      void fetchTables();
      void refreshOrders();
    };
    const onLocks = () => { void fetchTables(); };
    window.addEventListener('posr-posstore-write', onLocalWrite);
    window.addEventListener('posr-operational-orders-updated', onLocalWrite);
    window.addEventListener('posr-table-locks-updated', onLocks);
    return () => {
      window.removeEventListener('posr-posstore-write', onLocalWrite);
      window.removeEventListener('posr-operational-orders-updated', onLocalWrite);
      window.removeEventListener('posr-table-locks-updated', onLocks);
    };
  }, [refreshOrders]);

  useEffect(() => {
    if (isClosingLocked && closingLockMessage) {
      setAlert(prev => ({
        ...prev,
        message: closingLockMessage,
        type: "warning",
        opened: true
      }));
    }
  }, [isClosingLocked, closingLockMessage, setAlert]);

  const activeFloor = useMemo(() => {
    if (!state.floor) return null;
    const floorId = String(state.floor.id ?? '');
    return floors.find((floor) => String(floor?.id ?? '') === floorId) ?? state.floor;
  }, [floors, state.floor]);

  const [floorBgImageUrl, setFloorBgImageUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    const decodeImage = (image: unknown, mimeHint?: string | null): string | null => {
      if (image == null) return null;
      try {
        const bytes = toUint8Array(image);
        if (!bytes.byteLength) return null;
        const mime = mimeHint && isAllowedFloorBackgroundMime(mimeHint)
          ? mimeHint
          : detectMimeType(bytes, 'image/png');
        return URL.createObjectURL(new Blob([bytes], {type: mime}));
      } catch {
        return null;
      }
    };

    const load = async () => {
      let url = decodeImage(
        activeFloor?.background_image,
        activeFloor?.background_image_mime,
      );

      // Catalog/Dexie may lack usable bytes (gateway JSON mangling or stale row).
      // Fall back to Surreal like dish photos do for document blobs.
      if (!url && activeFloor?.id && isEffectivelyConnected) {
        try {
          const [row] = await db.query(
            `SELECT background_image, background_image_mime FROM ONLY $id`,
            { id: toRecordId(String(activeFloor.id)) },
          );
          const floorRow = Array.isArray(row) ? row[0] : row;
          url = decodeImage(
            floorRow?.background_image,
            floorRow?.background_image_mime,
          );
        } catch {
          // Keep null — solid background color still applies.
        }
      }

      if (cancelled) {
        if (url) URL.revokeObjectURL(url);
        return;
      }
      objectUrl = url;
      setFloorBgImageUrl(url);
    };

    void load();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [
    activeFloor?.id,
    activeFloor?.background_image,
    activeFloor?.background_image_mime,
    isEffectivelyConnected,
  ]);

  useEffect(() => {
    if (!floors?.length) return;
    if (!state.floor) {
      setState(prev => ({
        ...prev,
        floor: floors[0]
      }));
      return;
    }
    const floorId = String(state.floor.id ?? '');
    const match = floors.find((floor) => String(floor?.id ?? '') === floorId);
    if (match && match !== state.floor) {
      setState(prev => ({
        ...prev,
        floor: match
      }));
    }
  }, [floors, state.floor]);

  const tableOrders = (tableId: string) => {
    return floorOrders.filter((item) => {
      const tableRef = item?.table;
      const id =
        typeof tableRef === 'object' && tableRef != null && 'id' in tableRef
          ? String((tableRef as any).id)
          : String(tableRef ?? '');
      return id === tableId.toString();
    });
  }

  const tableOrder = (tableId: string) => {
    return floorOrders.find((item) => {
      const tableRef = item?.table;
      const id =
        typeof tableRef === 'object' && tableRef != null && 'id' in tableRef
          ? String((tableRef as any).id)
          : String(tableRef ?? '');
      return id === tableId.toString();
    });
  }

  const onClick = async (item: Table) => {
    // Wait until open/recent orders are in Dexie so we do not start a second
    // check on a table that already has one still downloading.
    const cursor = await posStore.getSyncCursor();
    if (!cursor.hydrated) {
      setAlert(prev => ({
        ...prev,
        message: t('floor.ordersWarming', {
          defaultValue: 'Loading open checks… please wait a moment.',
        }),
        type: 'warning',
        opened: true,
      }));
      return;
    }

    // Prefer the live enforcement atom (Surreal-backed when online). PosStore-only
    // recompute can lag behind Settings saves and wrongly keep the default overnight window.
    if (enforcement.orderTakingBlocked) {
      setAlert(prev => ({
        ...prev,
        message: enforcement.message ?? i18n.t('closing:orderTakingDisabled'),
        type: "warning",
        opened: true
      }));
      return;
    }
    const enforcementState = await getClosingEnforcementStateLocal(
      new Date(),
      enforcement.dayClosingCompleted,
    );
    if (enforcementState.orderTakingBlocked) {
      setAlert(prev => ({
        ...prev,
        message: enforcementState.message ?? i18n.t('closing:orderTakingDisabled'),
        type: "warning",
        opened: true
      }));
      return;
    }

    if (item.is_locked) {
      setAlert(prev => ({
        ...prev,
        message: t('tableLocked', { user: item.locked_by }),
        type: 'error',
        opened: true
      }))
    }

    if (!item.is_block && !item.is_locked) {
      let ordersData = floorOrders;
      let ordersForTable = ordersData.filter(orderItem => {
        const tableRef = orderItem?.table;
        const tableId =
          typeof tableRef === 'object' && tableRef != null && 'id' in tableRef
            ? String((tableRef as any).id)
            : String(tableRef ?? '');
        return tableId === item.id.toString();
      });

      // User-scoped open orders (independent of terminal ownership below).
      if (showOnlyOwnOpenOrders && currentUserId && ordersForTable.length > 0) {
        const ownOrders = ordersForTable.filter((orderItem) =>
          orderUsersMatch(orderItem.user, currentUserId),
        );
        if (ownOrders.length === 0) {
          setAlert(prev => ({
            ...prev,
            message: getOwnOpenOrderBlockedMessage(),
            type: 'error',
            opened: true,
          }));
          return;
        }
        ordersForTable = ownOrders;
      }

      let order = ordersForTable[0];
      let cart = state.cart;

      if (order && !canAccessOpenOrder(order, currentUserId, showOnlyOwnOpenOrders)) {
        setAlert(prev => ({
          ...prev,
          message: getOwnOpenOrderBlockedMessage(),
          type: 'error',
          opened: true,
        }));
        return;
      }

      if (order?.owner_terminal_id && terminalId && order.owner_terminal_id !== terminalId) {
        // Offline-only hard lock — online terminals may open any check.
        if (!isEffectivelyConnected) {
          setAlert(prev => ({
            ...prev,
            message: t('common:offline.ownedElsewhere', {
              defaultValue: 'Open on another terminal',
            }),
            type: 'error',
            opened: true,
          }));
          return;
        }
      }

      if (order?.id && terminalId) {
        try {
          await posStore.ensureLocalOrder({ order });
          if (!order.owner_terminal_id) {
            await posStore.claimOrder(String(order.id), { seed: { order } });
          }
        } catch (error) {
          if (error instanceof PosStoreError && error.code === 'NOT_OWNER') {
            setAlert(prev => ({
              ...prev,
              message: t('common:offline.ownedElsewhere'),
              type: 'error',
              opened: true,
            }));
            return;
          }
          if (error instanceof PosStoreError && error.code === 'NOT_ORDER_USER') {
            setAlert(prev => ({
              ...prev,
              message: getOwnOpenOrderBlockedMessage(),
              type: 'error',
              opened: true,
            }));
            return;
          }
          console.warn('Failed to ensure local order before opening table', error);
        }
      }
      if (state.switchTable) {
        if (state.order.id !== 'new') {
          const fromTableId = state?.table?.id?.toString();
          const movingOrderId = String(state.order.id);
          const targetFloorId =
            item.floor && typeof item.floor === 'object' && 'id' in item.floor
              ? String((item.floor as { id: unknown }).id)
              : item.floor != null
                ? String(item.floor)
                : state.floor?.id != null
                  ? String(state.floor.id)
                  : null;
          // Move the check in Dexie; the outbox carries `table`/`floor` to Surreal.
          try {
            await posStore.mergeOrder(
              movingOrderId,
              { table: String(item.id), ...(targetFloorId ? { floor: targetFloorId } : {}) },
              { seed: { order: state.order.order, items: state.order.order?.items } },
            );
          } catch (error) {
            if (error instanceof PosStoreError && error.code === 'NOT_OWNER') {
              setAlert(prev => ({
                ...prev,
                message: t('common:offline.ownedElsewhere'),
                type: 'error',
                opened: true,
              }));
              return;
            }
            throw error;
          }

          // Read back from Dexie (hydrated) so the cart shows the moved order.
          const hydrated = await posStore.getOpenOrdersHydrated().catch(() => []);
          ordersForTable = hydrated.filter((orderItem: any) => {
            const tableRef = orderItem?.table;
            const tableId =
              typeof tableRef === 'object' && tableRef != null && 'id' in tableRef
                ? String((tableRef as any).id)
                : String(tableRef ?? '');
            return tableId === String(item.id);
          }) as unknown as Order[];
          order = ordersForTable.find(orderItem => orderItem?.id?.toString() === movingOrderId) ?? ordersForTable[0];

          if (!order && state.order.order) {
            order = {
              ...state.order.order,
              table: item
            };
            ordersForTable = [order];
          }

          postOrderTracking({
            module: "orders.move_table",
            page: page?.page,
            orderId: state.order.id,
            payload: {
              from_table: fromTableId,
              to_table: item.id.toString(),
            },
            user: page?.user,
          });
        }
        cart = [];
      }

      if (order) {
        cart = [];
      }

      const seats = new Map();
      order?.items.forEach(item => {
        if (item.seat) {
          seats.set(item.seat, item.seat);
        }
      });

      const seatsArray = Array.from(seats.values());

      const noSeat = state.cart.some(item => item.seat === undefined);

      const availableOrderTypes = item.order_types?.length > 0 ? item.order_types : orderTypes;
      const orderTypeId =
        order?.order_type && typeof order.order_type === 'object' && order.order_type != null && 'id' in order.order_type
          ? String((order.order_type as { id: unknown }).id)
          : order?.order_type != null
            ? String(order.order_type)
            : null;
      const orderTypeFromOrder = orderTypeId
        ? availableOrderTypes.find((ot) => String(ot.id) === orderTypeId)
          ?? (typeof order?.order_type === 'object' ? order.order_type : undefined)
        : undefined;

      setState(prev => ({
        ...prev,
        table: item,
        showFloor: false,
        showPersons: order ? false : item.ask_for_covers,
        persons: order ? order?.covers?.toString() : '1',
        orders: ordersForTable,
        cart: cart,
        seats: seatsArray,
        seat: noSeat ? undefined : (seatsArray.length > 0 ? seatsArray[0] : undefined),
        order: {
          order: order,
          id: order ? order.id : 'new'
        },
        switchTable: false, // turn off switch table flag
        customer: order?.customer, // clear customer
        orderType: orderTypeFromOrder ?? availableOrderTypes[0]
      }));

      // Keep catalog order_types global — MenuHeader filters from state.table.order_types
      // so catalog refresh cannot flash the full list over table-attached types.
      setSettings(prev => ({
        ...prev,
        categories: item.categories?.length > 0 ? item.categories : categories,
        payment_types: item.payment_types?.length > 0 ? item.payment_types : paymentTypes,
      }));

      await posStore
        .lockTable(String(item.id), `${page.user.first_name} ${page.user.last_name}`)
        .catch((error) => console.warn('Failed to lock table', error));
    }
  }

  return (
    <>
      <div
        className="relative flex flex-col h-full min-h-0 transition-all delay-75"
        data-testid="menu-floor"
        style={{backgroundColor: activeFloor?.background}}
      >
        {floorBgImageUrl && (
          <div
            className="pointer-events-none absolute inset-0"
            aria-hidden
            style={{
              backgroundImage: `url(${floorBgImageUrl})`,
              backgroundRepeat: 'repeat',
              backgroundSize: `${FLOOR_BG_IMAGE_TILE_PX}px ${FLOOR_BG_IMAGE_TILE_PX}px`,
              opacity: FLOOR_BG_IMAGE_OPACITY,
            }}
          />
        )}
        <div className="relative h-[80px] bg-surface-elevated p-3 flex items-center">
          {state.switchTable && <div className="text-xl"><FontAwesomeIcon icon={faChair}/> {t('floor.switchTable', {
            table: `${state?.table?.name ?? ''}${state?.table?.number ?? ''}`
          })}</div>}
          {ordersWarming && (
            <div className="alert alert-info w-full" data-testid="floor-orders-warming">
              {t('floor.ordersWarming', {
                defaultValue: 'Loading open checks… please wait a moment.',
              })}
            </div>
          )}
          {isClosingLocked && closingLockMessage && (
            <div className="alert alert-warning w-full">
              {closingLockMessage}
            </div>
          )}
        </div>
        <div className="layout relative z-[1] flex-1 min-h-0 p-3 overflow-hidden" data-testid="menu-floor-tables">
          {catalogLoading && (
            <div className="flex items-center justify-center text-2xl text-muted">
              {t('common:offline.syncing', { count: 0, defaultValue: 'Loading floors…' })}
            </div>
          )}
          {!catalogLoading && floors?.length === 0 && (
            <div className="flex items-center justify-center text-2xl">
              {t('floor.reloadCachePrefix')}{" "}<span className="ml-2 btn btn-secondary"><Link to="/settings">{t('floor.settings')}</Link></span>
            </div>
          )}
          {!catalogLoading && state.floor && (
            <>
              {tables?.map(item => (
                <FloorTable
                  order={tableOrder(item.id)}
                  table={item}
                  isEditing={false}
                  isLocked={item.is_locked}
                  onClick={() => onClick(item)}
                  key={item.id}
                  numberOfOrders={tableOrders(item.id)?.length}
                />
              ))}
            </>
          )}
        </div>
        <div className="floor-btns relative z-[1] flex gap-3 p-3" data-testid="menu-floor-switcher">
          {floors?.map(item => (
            <Button
              variant="custom"
              key={item.id}
              size="lg"
              data-testid="menu-floor-btn"
              className={
                cn(
                  "flex-1 relative outline-none pressable",
                  state?.floor && item.id.toString() === state?.floor?.id?.toString() && 'bg-gradient'
                )
              }
              onClick={() => setState(prev => ({
                ...prev,
                floor: item
              }))}
              style={{
                '--background': item.background,
                '--color': item.color,
                '--scale': 0.98
              } as CSSProperties}
            >{item.name}</Button>
          ))}
        </div>
      </div>
    </>
  );
}
