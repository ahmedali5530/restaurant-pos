export const SHOW_ONLY_OWN_OPEN_ORDERS_KEY = 'show_only_own_open_orders';

export interface ShowOnlyOwnOpenOrdersSettings {
  enabled: boolean;
}

export const DEFAULT_SHOW_ONLY_OWN_OPEN_ORDERS: ShowOnlyOwnOpenOrdersSettings = {
  enabled: false,
};
