export const CATALOG_REFRESH_NUDGE_KEY = 'catalog_refresh_nudge';

export interface CatalogRefreshNudgeValues {
  version: number;
  requested_at: string;
  requested_by: string | null;
}

export const DEFAULT_CATALOG_REFRESH_NUDGE: CatalogRefreshNudgeValues = {
  version: 0,
  requested_at: '',
  requested_by: null,
};
