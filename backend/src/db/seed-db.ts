import { loadEnv } from '../config/env.ts';
import { createPgPool, withTransaction } from './client.ts';
import {
  buildSeedCategories,
  buildSeedProducts,
  buildSeedReviews,
  buildSeedUsers,
} from './seed.ts';

async function runSeed(): Promise<void> {
  const env = loadEnv();
  const connStr = env.directDatabaseUrl ?? env.databaseUrl;
  if (!connStr) {
    console.error('ERROR: Set DATABASE_URL (or DIRECT_DATABASE_URL) in backend/.env.local before running db:seed.');
    process.exit(1);
  }

  const pool = createPgPool(connStr);
  try {
    await withTransaction(pool, async (client) => {
      for (const cat of buildSeedCategories()) {
        await client.query(
          `INSERT INTO categories (id, slug, display_index, label, description, image_url, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (slug) DO NOTHING`,
          [cat.id, cat.slug, cat.displayIndex, cat.label, cat.description, cat.imageUrl, cat.createdAt, cat.updatedAt]
        );
      }

      for (const p of buildSeedProducts()) {
        await client.query(
          `INSERT INTO products (
             id, category_id, slug, name, price_cents, original_price_cents, stock,
             rating, review_count, image_url, specs, tags, featured, spotlight, status, version, created_at, updated_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12::text[], $13, $14, $15, $16, $17, $18)
           ON CONFLICT (slug) DO NOTHING`,
          [
            p.id,
            p.categoryId,
            p.slug,
            p.name,
            p.priceCents,
            p.originalPriceCents,
            p.stock,
            p.rating,
            p.reviewCount,
            p.imageUrl,
            JSON.stringify(p.specs),
            p.tags,
            p.featured,
            p.spotlight,
            p.status,
            p.version,
            p.createdAt,
            p.updatedAt,
          ]
        );
      }

      for (const u of buildSeedUsers()) {
        await client.query(
          `INSERT INTO users (id, email, display_name, password_hash, role, status, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (id) DO NOTHING`,
          [u.id, u.email, u.displayName, u.passwordHash, u.role, u.status, u.createdAt, u.updatedAt]
        );
      }

      for (const r of buildSeedReviews()) {
        await client.query(
          `INSERT INTO reviews (id, product_id, user_id, author_name, order_id, rating, quote, status, created_at)
           VALUES ($1, $2, $3, $4, NULL, $5, $6, $7, $8)
           ON CONFLICT (user_id, product_id) DO NOTHING`,
          [r.id, r.productId, r.userId, r.authorName, r.rating, r.quote, r.status, r.createdAt]
        );
      }
    });

    console.log(
      JSON.stringify({
        event: 'db.seed.success',
        categories: buildSeedCategories().length,
        products: buildSeedProducts().length,
        users: buildSeedUsers().length,
        reviews: buildSeedReviews().length,
      })
    );
  } finally {
    await pool.end();
  }
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
