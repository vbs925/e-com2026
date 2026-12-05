import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from '../config/env.ts';
import { createPgPool, withTransaction } from './client.ts';

async function runMigrations(): Promise<void> {
  const env = loadEnv();
  const connStr = env.directDatabaseUrl ?? env.databaseUrl;
  if (!connStr) {
    console.error('ERROR: Set DATABASE_URL (or DIRECT_DATABASE_URL) in backend/.env.local before running db:migrate.');
    process.exit(1);
  }

  const __dirname = dirname(fileURLToPath(import.meta.url));
  const sql = await readFile(join(__dirname, 'schema.sql'), 'utf8');

  const pool = createPgPool(connStr);
  try {
    await withTransaction(pool, async (client) => {
      await client.query(sql);
    });
    console.log(JSON.stringify({ event: 'db.migrate.success', schema: 'src/db/schema.sql' }));
  } finally {
    await pool.end();
  }
}

runMigrations().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
