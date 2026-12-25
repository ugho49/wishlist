// In its own file: a route importing it from the page would load the page with the app
export enum FilterType {
  NONE = '',
  CHECKED = 'checked',
  UNCHECKED = 'unchecked',
  SUGGESTED = 'suggested',
  NOT_SUGGESTED = 'not_suggested',
}

export enum SortType {
  NAME_ASC = 'name_asc',
  NAME_DESC = 'name_desc',
  CREATED_AT_DESC = 'created_at_desc',
  CREATED_AT_ASC = 'created_at_asc',
  SCORE_DESC = 'score_desc',
  SCORE_ASC = 'score_asc',
}
