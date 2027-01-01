import {useAtom} from "jotai";
import {appPage, appSettings, appState, closingEnforcementAtom} from "@/store/jotai.ts";
import {Button} from "@/components/common/input/button.tsx";
import {cn} from "@/lib/utils.ts";
import React, {useEffect, useMemo, useState} from "react";
import {Modal} from "@/components/common/react-aria/modal.tsx";
import {MenuItemType} from "@/api/model/cart_item.ts";
import {Payment} from "@/components/payment/payment.tsx";
import {Customers} from "@/components/customer/customer.tsx";
import {getInvoiceNumber} from "@/lib/order.ts";
import ScrollContainer from "react-indiana-drag-scroll";
import {posStore} from "@/infrastructure/pos-store/pos-store.ts";
import {toast} from "sonner";
import {useTranslation} from "react-i18next";
import i18n from "@/lib/i18n.ts";
import {useShowOnlyOwnOpenOrders} from "@/hooks/useShowOnlyOwnOpenOrders.ts";
import {
  canAccessOpenOrder,
  getOwnOpenOrderBlockedMessage,
} from "@/lib/own-open-orders.guard.ts";
import { ArrowLeftIcon, PlusIcon, TableIcon, UserIcon, UsersIcon, XIcon } from "@phosphor-icons/react";

export const MenuHeader = () => {
  const { t } = useTranslation('menu');

  const [state, setState] = useAtom(appState);
  const [setting] = useAtom(appSettings);
  const [page] = useAtom(appPage);
  const [enforcement] = useAtom(closingEnforcementAtom);
  const {enabled: showOnlyOwnOpenOrders} = useShowOnlyOwnOpenOrders();
  const currentUserId = page?.user?.id != null ? String(page.user.id) : '';
  const orderTakingBlocked = enforcement.orderTakingBlocked;
  const [customerModal, setCustomerModal] = useState(false);
  const [confirmCartAction, setConfirmCartAction] = useState(false);

  /** Table-attached types when set; otherwise full catalog (survives catalog refresh). */
  const visibleOrderTypes = useMemo(() => {
    const tableTypes = state.table?.order_types;
    if (Array.isArray(tableTypes) && tableTypes.length > 0) {
      return tableTypes;
    }
    return setting?.order_types ?? [];
  }, [state.table?.order_types, setting?.order_types]);

  useEffect(() => {
    if (visibleOrderTypes.length === 0) {
      if (state.orderType) {
        setState((prev) => ({...prev, orderType: undefined}));
      }
      return;
    }
    const currentId = state.orderType?.id != null ? String(state.orderType.id) : null;
    const stillValid = currentId
      ? visibleOrderTypes.some((ot) => String(ot.id) === currentId)
      : false;
    if (!stillValid) {
      setState((prev) => ({
        ...prev,
        orderType: visibleOrderTypes[0],
      }));
    }
  }, [visibleOrderTypes, state.orderType]);

  useEffect(() => {
    // load old items into cart
    if (state?.order?.id !== 'new' && state.orders.length > 0) {
      onOrderClick(state?.order?.id);
    }
  }, [state.orders, state?.order?.id]);

  useEffect(() => {
    if (!state.table?.id) {
      return;
    }

    const heartBeat = async () => {
      await posStore.heartbeatTableLock(String(state.table.id)).catch(() => undefined);
    }

    const timer = setInterval(heartBeat, 10000);

    return () => clearInterval(timer);
  }, [state.table?.id])

  const reset = async () => {
    // check if cart has any new items

    if (state.cart.filter(item => item.newOrOld === MenuItemType.new).length > 0) {
      setConfirmCartAction(true);
      return false;
    }

    // Clear table first so the heartbeat interval tears down before unlock.
    const tableId = state.table?.id ? String(state.table.id) : undefined;
    const orderId =
      state.order?.id && state.order.id !== 'new' ? String(state.order.id) : undefined;

    setState(prev => ({
      ...prev,
      orderType: undefined,
      showFloor: true,
      persons: '1',
      cart: [],
      order: undefined,
      orders: [],
      customer: undefined,
      table: undefined
    }));

    if (orderId) {
      await posStore.releaseOrder(orderId).catch(() => undefined);
    }
    if (tableId) {
      await posStore.unlockTable(tableId).catch(() => undefined);
    }
  }

  const onOrderClick = (key: string) => {
    if (key === 'new') {
      if (orderTakingBlocked) {
        toast.warning(enforcement.message ?? i18n.t('closing:orderTakingDisabled'));
        return;
      }

      setState(prev => ({
        ...prev,
        order: {
          id: 'new',
          order: undefined
        },
        cart: []
      }))
    } else {
      const order = state.orders.find(item => item.id === key);
      if (order && !canAccessOpenOrder(order, currentUserId, showOnlyOwnOpenOrders)) {
        toast.error(getOwnOpenOrderBlockedMessage());
        return;
      }
      const seats = new Map();
      order?.items.forEach(item => {
        if (item.seat) {
          seats.set(item.seat, item.seat);
        }
      });

      const seatsArray = Array.from(seats.values());

      const noSeat = state.cart.some(item => item.seat === undefined);

      setState(prev => ({
        ...prev,
        order: {
          order,
          id: order?.id ?? MenuItemType.new,
        },
        cart: order?.items?.map(item => ({
          dish: item.item,
          level: item.level,
          quantity: item.quantity,
          seat: item.seat,
          id: item.id,
          selectedGroups: item.modifiers || [] as any,
          newOrOld: MenuItemType.old,
          price: item.price,
          updated_at: item.updated_at,
          deleted_at: item.deleted_at,
          category: item.category,
          category_id: item.category_id,
          comments: item.comments,
          isHold: item.is_suspended
        })) ?? [],
        seats: seatsArray,
        seat: noSeat ? undefined : (seatsArray.length > 0 ? seatsArray[0] : undefined),
        customer: order?.customer, // attach customer
      }));
    }
  }

  const switchTable = async () => {
    setState(prev => ({
      ...prev,
      showFloor: true,
      switchTable: true
    }));

    // release table
    await posStore.unlockTable(String(state.table.id)).catch(() => undefined);
  }

  const openPersons = async () => {
    setState(prev => ({
      ...prev,
      showPersons: true,
    }));
  }

  const newCartItems = state?.cart?.filter(item => item.newOrOld === MenuItemType.new).length;

  const clear = async () => {
    setState(prev => ({
      ...prev,
      seats: [],
      cart: prev.cart.filter(item => item.newOrOld === MenuItemType.old),
      seat: undefined
    }));
  }

  return (
    <>
      <div className="flex justify-between items-center w-full" data-testid="menu-header">
        <div className="flex items-center gap-2">
          <Button variant="primary" icon={ArrowLeftIcon} onClick={reset} size="lg" data-testid="menu-back-floor">{state?.floor?.name}</Button>
          {state?.orders?.length > 0 ? (
            <>
              <ScrollContainer className="max-w-[300px] flex flex-nowrap gap-3">
                <div className="input-group" data-testid="menu-order-tabs">
                  {state?.orders?.map((order, index) => (
                    <Button
                      key={index}
                      variant="primary"
                      onClick={() => onOrderClick(order.id)}
                      flat
                      size="lg"
                      active={state?.order?.id?.toString() === order?.id.toString()}
                    >
                      {t('header.orderNumber', { number: getInvoiceNumber(order) })}
                    </Button>
                  ))}
                </div>
              </ScrollContainer>
              <Button
                active={state?.order?.id === MenuItemType.new}
                variant="primary"
                flat
                size="lg"
                disabled={orderTakingBlocked}
                onClick={() => onOrderClick('new')}
                icon={PlusIcon}
                data-testid="menu-new-order"
              >{t('header.newOrder')}</Button>
            </>
          ) : null}

          <Button
            type="button"
            className="btn btn-primary lg btn-flat min-w-[50px]"
            onClick={switchTable}
            icon={TableIcon}
            data-testid="menu-table"
          >{state?.table?.name}{state?.table?.number}</Button>
          <Button type="button"
                  className="btn btn-primary lg btn-flat"
                  onClick={openPersons}
                  icon={UsersIcon}
                  data-testid="menu-persons"
          >
            {t('header.pax', { count: Number(state?.persons) || 0 })}
          </Button>

          <div className="input-group">
            <Button flat variant="primary" size="lg" icon={UserIcon} onClick={() => setCustomerModal(true)} data-testid="menu-customer">
              {state?.customer ? state.customer?.name : t('header.customer')}
            </Button>
          </div>
          {state.cart.filter(item => item.newOrOld === MenuItemType.new).length > 0 && (
            <Button variant="danger" className="flex-1" size="lg" icon={XIcon} onClick={clear}
                    data-testid="menu-clear-cart"
            >{t('header.clear')}</Button>
          )}
        </div>

        <div className="flex input-group rounded-full" data-testid="menu-order-types">
          {visibleOrderTypes.map((item, index) => (
            <Button
              variant="primary"
              size="lg"
              className={cn(
                "flex-1",
                index === 0 && '!rounded-l-lg',
                index === visibleOrderTypes.length - 1 && ' !rounded-r-lg'
              )}
              active={item.id.toString() === state?.orderType?.id?.toString()}
              onClick={() => {
                setState(prev => ({
                  ...prev,
                  orderType: item
                }))
              }}
              key={item.id?.toString?.() ?? index}
              flat
              data-testid={`menu-order-type-${index}`}
            >
              {item.name}
            </Button>
          ))}
        </div>
      </div>
      <Modal
        open={customerModal}
        onClose={() => {
          setCustomerModal(false)
        }}
        title={state?.customer?.name || t('header.selectCustomer')}
        size="md"
      >
        <Customers onAttach={() => {
          setCustomerModal(false)
        }}/>
      </Modal>

      {confirmCartAction && (
        <Modal
          open={confirmCartAction}
          onClose={() => {
            setConfirmCartAction(false)
          }}
          title={t('header.confirmTitle')}
          size="sm"
        >
          <div className="alert alert-danger">
            {t('header.confirmCartMessage', { count: newCartItems })}
          </div>
          <Payment/>
        </Modal>
      )}
    </>
  )
}
