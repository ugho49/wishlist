import { PaginationFiltersSchema } from './common-type.schema';
import { toGqlPagination } from './pagination';
import { describe, expect, it } from 'bun:test';

describe('toGqlPagination', () => {
  it('should count the pages, the last one included when it is not full', () => {
    expect(toGqlPagination({ page: 2, limit: 10 }, 21)).toEqual({
      __typename: 'Pagination',
      pageNumber: 2,
      pageSize: 10,
      totalElements: 21,
      totalPages: 3,
    });
  });

  it('should have no page when there is nothing', () => {
    expect(toGqlPagination(PaginationFiltersSchema.parse({}), 0)).toMatchObject({ pageNumber: 1, totalPages: 0 });
  });
});
