export enum FeatureFlags {
  FRONTEND_MAINTENANCE_PAGE_ENABLED = 'frontend-maintenance-page-enabled',
  FRONTEND_WISHLIST_IMPORT_ITEMS_ENABLED = 'frontend-wishlist-import-items-enabled',
  /** Evaluated by the API and the frontend: hides who reserved what between participants of a started Secret Santa. */
  HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON = 'hide-reserved-by-when-secret-santa-is-on',
}
