import { useTestApp } from '@wishlist/api-test-utils';

describe('Foreign keys', () => {
  const { runSql } = useTestApp();

  it('should each have an index: PostgreSQL adds none, and reads the whole table without it', async () => {
    const missing = await runSql(`
      SELECT fk.conrelid::regclass || '.' || col.attname AS foreign_key
      FROM pg_constraint fk
      JOIN pg_attribute col ON col.attrelid = fk.conrelid AND col.attnum = fk.conkey[1]
      WHERE fk.contype = 'f'
        AND NOT EXISTS (
          SELECT 1 FROM pg_index idx WHERE idx.indrelid = fk.conrelid AND idx.indkey[0] = fk.conkey[1]
        )
    `);

    expect([...missing]).toEqual([]);
  });
});
