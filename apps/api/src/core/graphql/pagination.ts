import type { Pagination } from '../../gql/generated-types';
import type { PageFilters } from './common-type.schema';

/** What every paged answer says about its page, next to its `data`. */
export function toGqlPagination({ page, limit }: PageFilters, totalElements: number): Pagination {
  return {
    __typename: 'Pagination',
    pageNumber: page,
    pageSize: limit,
    totalElements,
    totalPages: Math.ceil(totalElements / limit),
  };
}
