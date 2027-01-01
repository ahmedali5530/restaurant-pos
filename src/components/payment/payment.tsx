import {assertOrderTakingAllowed} from "@/lib/closing.guard.ts";
import {
  findCartAvailabilityViolations,
  findContextualCartAvailabilityViolations,
  getContextualSoldQtySince,
  getSoldQtySince,
} from "@/lib/dish-availability.ts";
import { CheckIcon, CreditCardIcon, PercentIcon, ProhibitIcon } from "@phosphor-icons/react";
import {toast} from "sonner";
import {postOrderTracking} from "@/lib/tracking.service.ts";
import {nowSurrealDateTime} from "@/lib/datetime.ts";
import {useTranslation} from "react-i18next";
import {DateTime} from "luxon";
import {
  publishCustomerCreated,
  publishOrderCreated,
} from "@/integrations/events/index.ts";
import { entityAfterWrite } from "@/integrations/events/publish/entity.ts";
import { posStore } from "@/infrastructure/pos-store/pos-store.ts";
import { kitchenStagesFromDish } from "@/infrastructure/pos-store/kitchen-from-dish.ts";
import type { CreateOrderItemInput } from "@/infrastructure/pos-store/types.ts";
import { PosStoreError } from "@/infrastructure/pos-store/types.ts";
import { terminalSyncService } from "@/infrastructure/sync/sync-service.ts";
import { useDatabase } from "@/hooks/useDatabase.ts";
import {buildOrderItemPayload} from "@/lib/order-item-pricing.ts";
import {dispatchPrint} from "@/lib/print.service.ts";
import {DiscountType} from "@/api/model/discount.ts";
import {MenuItemType} from "@/api/model/cart_item.ts";
import {OrderPayment} from "@/components/orders/order.payment.tsx";
import {OrderTotals, CartTotals} from "@/components/orders/order.totals.tsx";
import {QuickCheckout} from "@/components/payment/quick-checkout.tsx";
import {isRemotePaymentType} from "@/components/orders/payment/remote";
import {useDB} from "@/api/db/db.ts";
import {Tables} from "@/api/db/tables.ts";
import {Order, OrderStatus} from "@/api/model/order.ts";
import type {PaymentType} from "@/api/model/payment_type.ts";
import {fetchOrderFull} from "@/lib/order-fetch.ts";
import {calculateCartItemPrice} from "@/lib/cart.ts";
import {isCashPaymentType} from "@/lib/order.ts";
import {printFinalBillAfterSettle} from "@/lib/order-print.ts";
import {settlePaidOrder} from "@/lib/order-settle.ts";
import {
  resolvePaymentTypeTax,
  resolveQuickCheckoutPayable,
} from "@/lib/payment-type-tax.ts";
import {useAtom} from "jotai";
import {
  appPage,
  appSettings,
  appState,
  closingEnforcementAtom,
  skipFinalPrintOnPayment,
} from "@/store/jotai.ts";
import {Button} from "@/components/common/input/button.tsx";
import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {useSecurity} from "@/hooks/useSecurity.ts";
import {useIntegrationManager} from "@/providers/integration.provider.tsx";
import {nanoid} from "nanoid";
import {useShowOnlyOwnOpenOrders} from "@/hooks/useShowOnlyOwnOpenOrders.ts";
import {
  canAccessOpenOrder,
  getOwnOpenOrderBlockedMessage,
} from "@/lib/own-open-orders.guard.ts";

type PaymentVariant = 'restaurant' | 'quick';

interface PaymentProps {
  variant?: PaymentVariant
}

const formatPayableAmount = (value: number): string => {
  const n = Math.round((Number(value) || 0) * 100) / 100;
  return Number.isFinite(n) ? String(n) : "0";
};

export const Payment = ({variant = 'restaurant'}: PaymentProps) => {
  const {t} = useTranslation(["payment", "toast", "menu"]);
  const db = useDB();
  const { isEffectivelyConnected } = useDatabase();
  const [state, setState] = useAtom(appState);
  const [page] = useAtom(appPage);
  const [settings] = useAtom(appSettings);
  const [enforcement] = useAtom(closingEnforcementAtom);
  const [skipFinalPrint] = useAtom(skipFinalPrintOnPayment);
  const {protectAction} = useSecurity();
  const {manager: integrationManager} = useIntegrationManager();
  const {enabled: showOnlyOwnOpenOrders} = useShowOnlyOwnOpenOrders();
  const currentUserId = page?.user?.id != null ? String(page.user.id) : '';
  const orderTakingBlocked = enforcement.orderTakingBlocked;
  const isQuick = variant === 'quick';

  const [isLoading, setLoading] = useState(false);
  /** Sync re-entry guard: React isLoading alone cannot stop double-click before re-render. */
  const createInFlightRef = useRef(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [order, setOrder] = useState<Order>();
  const [paymentOrder, setPaymentOrder] = useState<Order>();
  const [selectedPaymentTypeId, setSelectedPaymentTypeId] = useState<string | null>(null);
  const [quickAmount, setQuickAmount] = useState("0");
  const quickAmountTouchedRef = useRef(false);

  const total = useMemo(() => {
    return state.cart.reduce((prev, item) => {
      if (!item.deleted_at) {
        return prev + calculateCartItemPrice(item);
      }

      return prev;
    }, 0);
  }, [state.cart]);

  const cartItemCount = useMemo(() => {
    return state.cart.filter(item => !item.deleted_at).length;
  }, [state.cart]);

  const quickPaymentTypes = useMemo(() => {
    return (settings.payment_types ?? []).filter((pt) => !pt?.deleted_at);
  }, [settings.payment_types]);

  const selectedPaymentType = useMemo(() => {
    if (!selectedPaymentTypeId) {
      return null;
    }
    return (
      quickPaymentTypes.find((pt) => String(pt.id) === selectedPaymentTypeId) ?? null
    );
  }, [quickPaymentTypes, selectedPaymentTypeId]);

  const quickPayable = useMemo(() => {
    return resolveQuickCheckoutPayable(state.cart, selectedPaymentType);
  }, [state.cart, selectedPaymentType]);

  // Default to first payment type; keep selection if still in the list.
  useEffect(() => {
    if (!isQuick) {
      return;
    }
    if (!quickPaymentTypes.length) {
      setSelectedPaymentTypeId(null);
      return;
    }
    const stillValid =
      selectedPaymentTypeId &&
      quickPaymentTypes.some((pt) => String(pt.id) === selectedPaymentTypeId);
    if (!stillValid) {
      setSelectedPaymentTypeId(String(quickPaymentTypes[0].id));
      quickAmountTouchedRef.current = false;
    }
  }, [isQuick, quickPaymentTypes, selectedPaymentTypeId]);

  // Sync amount to payable unless the cashier edited it.
  useEffect(() => {
    if (!isQuick) {
      return;
    }
    if (!quickAmountTouchedRef.current) {
      setQuickAmount(formatPayableAmount(quickPayable));
    }
  }, [isQuick, quickPayable]);

  const selectQuickPaymentType = useCallback((paymentType: PaymentType) => {
    setSelectedPaymentTypeId(String(paymentType.id));
    quickAmountTouchedRef.current = false;
    setQuickAmount(
      formatPayableAmount(resolveQuickCheckoutPayable(state.cart, paymentType)),
    );
  }, [state.cart]);

  // PosStore hydrate first; Surreal FETCH only for orders Dexie has never seen.
  const fetchOrderForPayment = async (orderId: unknown): Promise<Order | undefined> => {
    return fetchOrderFull(db, orderId);
  };

  useEffect(() => {
    if (paymentOpen) {
      return;
    }

    let cancelled = false;

    (async () => {
      if (state?.order?.id !== 'new') {
        const freshOrder = await fetchOrderForPayment(state?.order?.id);
        if (!cancelled) {
          setOrder(freshOrder);
        }
      } else {
        setOrder(undefined);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [state?.order?.id, paymentOpen]);

  const hasNewCartItems = () =>
    state.cart.some((item) => item.newOrOld === MenuItemType.new);

  const orderTypeRefId = (value: unknown): string | null => {
    if (value == null) return null;
    if (typeof value === 'string') {
      const raw = value.trim();
      if (!raw) return null;
      return raw.includes(':') ? raw : `order_type:${raw}`;
    }
    if (typeof value === 'object' && 'id' in (value as object)) {
      const id = (value as { id?: unknown }).id;
      return id == null ? null : String(id);
    }
    return null;
  };

  /** True when cashier changed order type on an existing check (no new lines required). */
  const hasOrderTypeChange = () => {
    if (state?.order?.id === 'new') return false;
    const selected = orderTypeRefId(state?.orderType);
    if (!selected) return false;
    const current = orderTypeRefId(state?.order?.order?.order_type);
    return selected !== current;
  };

  /** True when a customer was attached/changed on an existing check (no new lines required). */
  const hasCustomerChange = () => {
    if (state?.order?.id === 'new') return false;
    const selected = state?.customer?.id != null
      ? String(state.customer.id)
      : (state?.customer?.name ? '__new__' : null);
    if (!selected) return false;
    const current = state?.order?.order?.customer
      ? String((state.order.order.customer as any)?.id ?? state.order.order.customer)
      : null;
    if (selected === '__new__') return true;
    return selected !== current;
  };

  const isPersistedCartItem = (item: { id?: unknown; newOrOld?: MenuItemType }) =>
    item.newOrOld === MenuItemType.old || item.id?.toString().includes('order_item:');

  /** Cart/menu taxes may be Tax objects, string ids, or FETCH stubs — never assume `.id`. */
  const taxRecordId = (tax: unknown): string | null => {
    if (tax == null) return null;
    if (typeof tax === 'string') {
      const raw = tax.trim();
      if (!raw) return null;
      return raw.includes(':') ? raw : `tax:${raw}`;
    }
    if (typeof tax === 'object' && 'id' in tax) {
      const id = (tax as { id?: unknown }).id;
      if (id == null) return null;
      return String(id);
    }
    return null;
  };

  const createOrder = async () => {
    const isNewOrder = state?.order?.id === 'new';
    const hasNewItems = hasNewCartItems();
    const orderTypeChanged = hasOrderTypeChange();
    const customerChanged = hasCustomerChange();

    // Existing order with only old lines and no meta changes: nothing to persist.
    if (!isNewOrder && !hasNewItems && !orderTypeChanged && !customerChanged) {
      return state?.order?.order ?? { id: state?.order?.id };
    }

    // Hard re-entry guard (sync) before any await / setState.
    // Callers must not treat this as success (e.g. do not reset cart).
    if (createInFlightRef.current) {
      return 'busy' as const;
    }
    createInFlightRef.current = true;
    setLoading(true);

    let orderObj: any;

    try {
      // Closing gate: atom is primary; Surreal assert when online must not be swallowed.
      if (orderTakingBlocked) {
        toast.warning(enforcement.message ?? t("payment:errors.orderTakingDisabled", {
          defaultValue: "Order taking is disabled for the current closing cycle.",
        }));
        return;
      }
      if (isEffectivelyConnected) {
        await assertOrderTakingAllowed(db);
      }

      {
        const enforceLimits = state.enforceItemAvailability !== false;
        const liveCart = state.cart.filter((line) => !line.deleted_at);
        const violations = await findCartAvailabilityViolations({
          cart: liveCart,
          catalogDishes: settings.dishes,
          enforceLimits,
          soldByDishId: (dishId, setAt) =>
            enforceLimits ? getSoldQtySince(dishId, setAt as any) : 0,
        });
        const contextualViolations = await findContextualCartAvailabilityViolations({
          cart: liveCart,
          overrides: settings.modifier_availability,
          catalogDishes: settings.dishes,
          enforceLimits,
          contextualSoldByKey: (parentId, optionId, setAt) =>
            enforceLimits
              ? getContextualSoldQtySince(parentId, optionId, setAt as any)
              : 0,
        });
        const check = violations[0] ?? contextualViolations[0];
        if (check) {
          const message =
            check.reason === "unavailable"
              ? t("menu:availability.unavailable", {name: check.name})
              : t("menu:availability.cartExceeds", {
                  name: check.name,
                  count: check.remaining ?? 0,
                });
          toast.error(message);
          setLoading(false);
          createInFlightRef.current = false;
          return undefined;
        }
      }

      const date = DateTime.now().toJSDate();
      const kitchenItems: Record<string, any[]> = {};

      const toCreateItems = (): CreateOrderItemInput[] => {
        const lines: CreateOrderItemInput[] = [];
        for (const item of state.cart) {
          if (isPersistedCartItem(item)) continue;
          const pricing = buildOrderItemPayload(item);
          lines.push({
            dishId: item.dish.id.toString(),
            price: pricing.price,
            originalPrice: pricing.original_price,
            quantity: item.quantity,
            comments: item.comments,
            modifiers: pricing.modifiers,
            tax: pricing.tax,
            taxes: (pricing.taxes ?? [])
              .map((tax) => taxRecordId(tax))
              .filter((id): id is string => !!id),
            taxMode: pricing.tax_mode,
            seat: item.seat,
            isHold: item.isHold,
            isAddition: !isNewOrder,
            level: item.level,
            category: item.category,
            categoryId: item.category_id ? String(item.category_id) : null,
            menuName: item.menu_name,
            createdBy: page?.user?.id ? String(page.user.id) : null,
            kitchenStages: item.isHold ? [] : kitchenStagesFromDish(item.dish, settings.kitchens),
          });
        }
        return lines;
      };

      const newLines = toCreateItems();

      // Group kitchen print payload from stages embedded on dishes.
      // Quick Order skips kitchen fire prints by default (counter settle only).
      if (!isQuick) {
        for (const item of state.cart) {
          if (isPersistedCartItem(item) || item.isHold) continue;
          for (const stage of kitchenStagesFromDish(item.dish, settings.kitchens) ?? []) {
            if (stage.status !== 'pending') continue;
            const list = kitchenItems[stage.kitchenId] ?? [];
            list.push({ ...item, item: item.dish });
            kitchenItems[stage.kitchenId] = list;
          }
        }
      }

      let customerId: string | null = state?.customer?.id
        ? String(state.customer.id)
        : null;

      if (state?.customer && state.customer.id === undefined) {
        // Dexie first; CREATE_RECORD customer drains through the outbox.
        const cus = await posStore.createCustomer({ ...state.customer });
        customerId = String(cus.id);
        setState(prev => ({ ...prev, customer: { ...prev.customer, id: cus.id } as any }));
        // Integrations are side effects — never block the order on them.
        void publishCustomerCreated(undefined, {
          customerId,
          name: state.customer.name,
          phone: state.customer.phone != null ? String(state.customer.phone) : undefined,
          email: state.customer.email != null ? String(state.customer.email) : undefined,
        }).catch(() => undefined);
        void entityAfterWrite({
          domain: 'pos',
          table: Tables.customers,
          entityId: customerId,
          action: 'create',
          after: state.customer,
          source: 'payment',
        }).catch(() => undefined);
      }

      let serviceCharge = 0;
      let serviceChargeAmount = 0;
      let serviceChargeType: string = DiscountType.Percent;
      if (isNewOrder && state?.orderType?.allow_service_charges) {
        // Prefer already-loaded settings; avoid remote mid-write.
        serviceChargeType = DiscountType.Percent;
        serviceCharge = 0;
        serviceChargeAmount = 0;
      }

      if (isNewOrder) {
        // Create locally without numbers; when online, wait for gateway mint.
        const created = await posStore.createOrderWithItems({
          covers: parseInt(state?.persons) || 1,
          floorId: state?.floor?.id ? String(state.floor.id) : null,
          tableId: state?.table?.id ? String(state.table.id) : null,
          orderTypeId: state?.orderType?.id ? String(state.orderType.id) : null,
          customerId,
          userId: page?.user?.id ? String(page.user.id) : null,
          serviceCharge,
          serviceChargeAmount,
          serviceChargeType,
          items: newLines,
          createdAt: date.toISOString(),
        });
        let orderRow = created.order;
        if (isEffectivelyConnected && orderRow?.id) {
          const assigned = await terminalSyncService.awaitOrderNumbers(String(orderRow.id), {
            timeoutMs: 15_000,
          });
          const refreshed = await posStore.getOrder(String(orderRow.id)).catch(() => null);
          if (refreshed) orderRow = refreshed;
          const hasInvoice =
            (typeof orderRow?.invoice_display === 'string' && orderRow.invoice_display.trim().length > 0)
            || (orderRow?.invoice_number != null && Number.isFinite(Number(orderRow.invoice_number)));
          // Only warn when invoice is still missing — never after a successful mint.
          if (!assigned && !hasInvoice) {
            toast.message(t('invoiceAssigning', {
              defaultValue: 'Order saved — invoice number still assigning…',
            }));
          }
        }
        orderObj = [orderRow];
      } else {
        const orderId = String(state?.order?.id);
        const seed = {
          order: state?.order?.order ?? { id: orderId },
          items: state?.order?.order?.items,
        };
        const orderTypeId = state?.orderType?.id ? String(state.orderType.id) : null;
        const metaPatch: Record<string, any> = {};
        if (orderTypeId) {
          metaPatch.order_type = orderTypeId;
        }
        const existingCustomerId = state?.order?.order?.customer
          ? String((state.order.order.customer as any)?.id ?? state.order.order.customer)
          : null;
        if (customerId && customerId !== existingCustomerId) {
          metaPatch.customer = customerId;
        }

        if (newLines.length) {
          const updated = await posStore.addItemsToOrder(orderId, newLines, { seed });
          orderObj = Object.keys(metaPatch).length
            ? await posStore.mergeOrder(orderId, metaPatch, { seed })
            : updated.order;
        } else {
          orderObj = await posStore.mergeOrder(orderId, {
            ...metaPatch,
            updated_at: date.toISOString(),
          }, { seed });
        }

      }

      const normalizedOrder = isNewOrder ? orderObj[0] : orderObj;
      const itemsCount = (state.cart?.length ?? 0);

      // Local-first tax rows (order_taxes + tax_amount) — works offline, drains via outbox.
      if (normalizedOrder?.id) {
        await posStore.recomputeOrderTaxes(String(normalizedOrder.id)).catch(() => undefined);
      }

      // New online creates already forced a push above; otherwise drain in background.
      if (!(isNewOrder && isEffectivelyConnected)) {
        void terminalSyncService.synchronize().catch(() => undefined);
      }
      postOrderTracking({
        module: isNewOrder ? t("payment:tracking.createOrder") : t("payment:tracking.appendOrder"),
        page: page?.page,
        orderId: normalizedOrder?.id,
        payload: {
          table: state?.table?.id?.toString(),
          items_count: itemsCount,
          is_new_order: isNewOrder,
        },
        user: page?.user,
      });

      if (isNewOrder && normalizedOrder?.id) {
        void publishOrderCreated(undefined, {
          orderId: String(normalizedOrder.id),
          invoiceNumber: normalizedOrder.invoice_number,
          orderTypeId: state?.orderType?.id ? String(state.orderType.id) : undefined,
          tableId: state?.table?.id ? String(state.table.id) : undefined,
          customerId: customerId ?? undefined,
          itemCount: itemsCount,
          createdBy: page?.user?.id ? String(page.user.id) : undefined,
        }).catch(() => undefined);
        void entityAfterWrite({
          domain: 'pos',
          table: Tables.orders,
          entityId: String(normalizedOrder.id),
          action: 'create',
          after: {
            invoice_number: normalizedOrder.invoice_number,
            status: OrderStatus["In Progress"],
          },
          source: 'payment',
          changedBy: page?.user?.id ? String(page.user.id) : undefined,
        }).catch(() => undefined);
      }

      const hasKitchenPrintItems = Object.keys(kitchenItems).length > 0;
      if (hasKitchenPrintItems && isEffectivelyConnected) {
        // Printers + invoice wait are side effects — do not block return-to-floor.
        void (async () => {
          let printOrder = normalizedOrder;
          // First punch: prefer absolute gateway numbers on KOT.
          // Primary create path already awaited numbers; only poll/push if still pending.
          if (
            isNewOrder
            && normalizedOrder?.id
            && normalizedOrder.invoice_number == null
            && !(typeof normalizedOrder.invoice_display === 'string' && normalizedOrder.invoice_display.trim())
          ) {
            try {
              await terminalSyncService.awaitOrderNumbers(String(normalizedOrder.id), {
                timeoutMs: 8_000,
              });
            } catch {
              // Print with pending label if sync fails.
            }
            try {
              const refreshed = await posStore.getOrder(String(normalizedOrder.id));
              if (
                refreshed &&
                (refreshed.invoice_number != null ||
                  (typeof refreshed.invoice_display === 'string' && refreshed.invoice_display.trim()))
              ) {
                printOrder = {
                  ...normalizedOrder,
                  invoice_number: refreshed.invoice_number,
                  invoice_display: refreshed.invoice_display,
                  invoice_prefix: refreshed.invoice_prefix,
                  auto_id: refreshed.auto_id,
                };
              }
            } catch {
              // Keep pending label on the print payload.
            }
          }

          const [kitchens]: any = await db.query(
            `SELECT * from ${Tables.kitchens} where deleted_at = none FETCH printers`
          ).catch(() => [undefined]);
          if (!kitchens?.length) return;
          for (const k of kitchens) {
            if (!kitchenItems[k.id.toString()]) continue;
            void dispatchPrint(db, 'kitchen', {
              items: kitchenItems[k.id.toString()],
              order: {
                ...printOrder,
                order_type: state?.orderType ?? printOrder.order_type,
                user: page?.user ?? printOrder.user,
              },
              kitchenName: k.name,
              table: state?.table,
              isAddOn: !isNewOrder,
            }, {
              title: t("payment:print.kitchenTitle"),
              copies: 1,
              userId: page?.user?.id,
              printers: k.printers,
            }).catch((error) => {
              console.error('Kitchen print dispatch failed', error);
            });
          }
        })();
      }

      return orderObj;
    } catch (e) {
      if (e instanceof PosStoreError && e.code === 'NOT_OWNER') {
        toast.error(t('payment:errors.notOwner', {
          defaultValue: 'This order is open on another terminal',
        }));
      }
      if (e instanceof PosStoreError && e.code === 'NOT_ORDER_USER') {
        toast.error(getOwnOpenOrderBlockedMessage());
      }
      if (e instanceof PosStoreError && e.code === 'NUMBERS_EXHAUSTED') {
        toast.error(t('payment:errors.numbersExhausted', {
          defaultValue: 'No reserved order IDs left offline — reconnect to continue',
        }));
      }
      throw e;
    } finally {
      createInFlightRef.current = false;
      setLoading(false);
    }
  }

  const createOrderAndBack = async () => {
    try {
      if (hasNewCartItems() || hasOrderTypeChange()) {
        const result = await createOrder();
        if (result === 'busy') {
          return;
        }
      }
      // Floor UI first — release/unlock run in the background inside reset.
      await reset();
    } catch (error) {
      const message = error instanceof Error ? error.message : t("payment:errors.createOrder");
      setLoading(false);
      console.error(error);
      toast.error(message);
    }
  }

  const reset = async () => {
    // Clear table first so the menu heartbeat interval stops before unlock.
    const tableId = state?.table?.id ? String(state.table.id) : undefined;
    const orderId =
      state?.order?.id && state.order.id !== 'new' ? String(state.order.id) : undefined;

    if (isQuick) {
      // Stay on /quick: clear cart and ready the next sale without floor UI.
      setState(prev => ({
        ...prev,
        cart: [],
        customer: undefined,
        persons: '1',
        showFloor: false,
        showPersons: false,
        table: undefined,
        order: {
          id: 'new',
          order: undefined,
        },
      }));
    } else {
      // clear cart and go back to floor screen
      setState(prev => ({
        ...prev,
        cart: [],
        customer: undefined,
        showFloor: true,
        table: undefined,
        persons: '1',
        orderType: undefined,
        order: {
          id: 'new',
          order: undefined
        }
      }));
    }

    if (orderId) {
      void posStore.releaseOrder(orderId).catch(() => undefined);
    }
    if (tableId) {
      void posStore.unlockTable(tableId).catch(() => undefined);
    }
  }

  const openPayment = async () => {
    try {
      const existingOrder =
        state?.order?.id !== 'new' ? (state.order as Order | undefined) : undefined;
      if (
        existingOrder
        && !canAccessOpenOrder(existingOrder, currentUserId, showOnlyOwnOpenOrders)
      ) {
        toast.error(getOwnOpenOrderBlockedMessage());
        return;
      }

      const isExistingOrderOnly =
        state?.order?.id !== 'new' && !hasNewCartItems() && !hasOrderTypeChange();

      let orderId: unknown = state?.order?.id;
      if (!isExistingOrderOnly) {
        const result = await createOrder();
        if (!result || result === 'busy') {
          return;
        }
        orderId = result?.id;
        if (result[0]?.id) {
          orderId = result[0].id;
        }
      }

      // Open immediately with whatever we already have; refresh from Dexie in background.
      const snapshot =
        (order && String(order.id) === String(orderId) ? order : undefined) ??
        (state?.order?.id !== 'new' && String(state.order.id) === String(orderId)
          ? (state.order as Order)
          : undefined);

      if (
        snapshot
        && !canAccessOpenOrder(snapshot, currentUserId, showOnlyOwnOpenOrders)
      ) {
        toast.error(getOwnOpenOrderBlockedMessage());
        return;
      }

      if (snapshot?.items?.length) {
        setPaymentOrder(snapshot);
        setOrder(snapshot);
        setPaymentOpen(true);
      }

      const openId = String(orderId);
      const freshOrder = await fetchOrderForPayment(orderId);
      if (!freshOrder?.items?.length) {
        if (!snapshot?.items?.length) {
          throw new Error(t("payment:errors.openPayment"));
        }
        return;
      }

      if (!canAccessOpenOrder(freshOrder, currentUserId, showOnlyOwnOpenOrders)) {
        setPaymentOpen(false);
        setPaymentOrder(undefined);
        toast.error(getOwnOpenOrderBlockedMessage());
        return;
      }

      setPaymentOrder((current) =>
        !current || String(current.id) === openId ? freshOrder : current,
      );
      setOrder(freshOrder);
      setPaymentOpen(true);
    } catch (error) {
      if (error instanceof PosStoreError && error.code === 'NOT_ORDER_USER') {
        toast.error(getOwnOpenOrderBlockedMessage());
        return;
      }
      const message = error instanceof Error ? error.message : t("payment:errors.openPayment");
      console.error(error);
      toast.error(message);
    }
  }

  const completeQuickCheckout = async () => {
    if (!isQuick || !selectedPaymentType) {
      return;
    }
    if (state.cart.length === 0 || orderTakingBlocked || isLoading) {
      return;
    }
    if (isRemotePaymentType(selectedPaymentType)) {
      toast.message(t("payment:quickCheckout.remoteRequiresFull"));
      await openPayment();
      return;
    }

    const amount = Number(quickAmount);
    const payable = quickPayable;
    if (!Number.isFinite(amount) || amount <= 0 || amount + 0.0001 < payable) {
      toast.error(t("payment:quickCheckout.amountTooLow"));
      return;
    }

    await protectAction(
      async () => {
        if (createInFlightRef.current) {
          return;
        }
        setLoading(true);
        try {
          const isExistingOrderOnly =
            state?.order?.id !== "new" && !hasNewCartItems() && !hasOrderTypeChange();

          let orderId: unknown = state?.order?.id;
          if (!isExistingOrderOnly) {
            const result = await createOrder();
            if (!result || result === "busy") {
              return;
            }
            orderId = result?.id;
            if (Array.isArray(result) && result[0]?.id) {
              orderId = result[0].id;
            }
            // createOrder clears loading in its finally — keep the strip busy through settle.
            setLoading(true);
            createInFlightRef.current = true;
          } else {
            createInFlightRef.current = true;
          }

          if (!orderId || orderId === "new") {
            throw new Error(t("payment:errors.createOrder"));
          }

          const settledOrderId = String(orderId);
          // Prefer hydrated order for settle seed / fiscal (same as full payment).
          let settleOrder =
            (await fetchOrderForPayment(settledOrderId)) ??
            (state?.order?.order as Order | undefined);
          if (!settleOrder?.id) {
            settleOrder = {id: settledOrderId} as Order;
          }

          // Apply payment-type tax on the order before settle so fiscal/print see it.
          const tax = resolvePaymentTypeTax(selectedPaymentType);
          let keepTaxes = false;
          if (tax?.id) {
            await posStore
              .saveOrderDraft(
                settledOrderId,
                {tax: String(tax.id)},
                {order: settleOrder, items: settleOrder.items},
              )
              .catch(() => undefined);
            await posStore.recomputeOrderTaxes(settledOrderId).catch(() => undefined);
            settleOrder =
              (await fetchOrderForPayment(settledOrderId)) ?? settleOrder;
            keepTaxes = true;
          }

          const paymentId = `order_payment:${nanoid()}`;
          const result = await settlePaidOrder({
            db,
            integrationManager,
            order: settleOrder,
            payments: [
              {
                id: paymentId,
                paymentTypeId: String(selectedPaymentType.id),
                paymentTypeName: selectedPaymentType.name,
                amount,
                payable,
                comments: null,
              },
            ],
            cashierId: page?.user?.id ? String(page.user.id) : null,
            tax: tax ?? null,
            taxId: tax?.id ? String(tax.id) : null,
            taxAmount: Number(settleOrder.tax_amount || 0),
            tip: 0,
            tipAmount: 0,
            tipType: DiscountType.Fixed,
            serviceCharge: 0,
            serviceChargeAmount: 0,
            serviceChargeType: DiscountType.Fixed,
            notes: "",
            discountAmount: 0,
            keepTaxes,
            skipDraft: true,
            trackingPage: page?.page,
            trackingUser: page?.user,
            total: payable,
            t: (key, options) => t(`payment:${key}`, options as any),
          });

          if (!result.ok) {
            return;
          }

          // Same post-settle print path as OrderPayment (respects toolbar skip).
          void printFinalBillAfterSettle({
            db,
            orderId: settledOrderId,
            skipFinalPrint,
            hasCashTender: isCashPaymentType(selectedPaymentType),
            userId: page?.user?.id ? String(page.user.id) : null,
          }).catch(() => undefined);
          quickAmountTouchedRef.current = false;
          await reset();
        } catch (error) {
          if ((error as any)?.code === "ALREADY_CLOSED") {
            toast.error(t("payment:receiving.alreadyClosed"));
            await reset();
            return;
          }
          if ((error as any)?.code === "NOT_OWNER") {
            toast.error(t("payment:receiving.notOwner"));
            return;
          }
          if ((error as any)?.code === "NOT_ORDER_USER") {
            toast.error(getOwnOpenOrderBlockedMessage());
            return;
          }
          const message =
            error instanceof Error ? error.message : t("payment:errors.createOrder");
          console.error(error);
          toast.error(message);
        } finally {
          setLoading(false);
          createInFlightRef.current = false;
        }
      },
      {
        module: "orders.complete",
        description: "Complete quick order",
      },
    );
  };

  const cancel = async () => {
    setState(prev => ({
      ...prev,
      seats: [],
      cart: prev.cart.filter(item => item.newOrOld === MenuItemType.old),
      seat: undefined
    }));

    await reset();
  }

  return (
    <>
      <div className="font-bold">
        {order && (
          <>
            <div className="p-3">
              <OrderTotals order={order} cart={state.cart} />
            </div>
            <div className="h-[2px] separator"></div>
          </>
        )}
        {!order && (
          <div className="p-3">
            <CartTotals itemCount={cartItemCount} cart={state.cart} />
          </div>
        )}


        <div className="p-3" data-testid="cart-payment-actions">
          {isQuick ? (
            <div className="mt-3">
              <QuickCheckout
                paymentTypes={quickPaymentTypes}
                selectedPaymentTypeId={selectedPaymentTypeId}
                onSelectPaymentType={selectQuickPaymentType}
                amount={quickAmount}
                onAmountChange={(value) => {
                  quickAmountTouchedRef.current = true;
                  setQuickAmount(value);
                }}
                payable={quickPayable}
                disabled={state.cart.length === 0 || orderTakingBlocked}
                isLoading={isLoading}
                onComplete={() => {
                  void completeQuickCheckout();
                }}
                onFullPayment={() => {
                  void openPayment();
                }}
                onCancel={() => {
                  void cancel();
                }}
              />
            </div>
          ) : (
            <div className="flex gap-3 mt-3">
              <Button variant="success" className="flex-1" size="lg" icon={CheckIcon} onClick={createOrderAndBack}
                      disabled={isLoading || state.cart.length === 0 || orderTakingBlocked} isLoading={isLoading}
                      data-testid="cart-to-kitchen">{t("payment:actions.toKitchen")}</Button>
              <Button variant="warning" filled className="flex-1" size="lg" icon={CreditCardIcon} onClick={openPayment}
                      disabled={isLoading || state.cart.length === 0 || orderTakingBlocked} isLoading={isLoading}
                      data-testid="cart-pay-now">{t("payment:actions.payNow")}</Button>
              <Button variant="danger" className="flex-1" size="lg" icon={ProhibitIcon} onClick={cancel}
                      disabled={isLoading} data-testid="cart-cancel">{t("payment:actions.cancel")}</Button>
            </div>
          )}
        </div>
      </div>
      {paymentOpen && paymentOrder && (
        <OrderPayment
          order={paymentOrder}
          onClose={async () => {
            setPaymentOpen(false);
            setPaymentOrder(undefined);
            await reset();
          }}
        />
      )}
    </>
  )
}
