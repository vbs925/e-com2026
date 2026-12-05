import type { Pool, PoolClient } from 'pg';
import type {
  CartEntity,
  CartItemEntity,
  CategoryEntity,
  CategorySlug,
  MerchantInquiryEntity,
  OrderEntity,
  OrderItemEntity,
  OrderStatus,
  ProductEntity,
  ProductStatus,
  ReviewEntity,
  SessionRecord,
  ShippingAddress,
  UserEntity,
} from '../types/index.ts';
import type {
  CheckoutIdempotencyRecord,
  SettleOrderResult,
  VoltiqRepository,
} from './repository.ts';
import { createPgPool, pingDatabase, withTransaction } from './client.ts';
import { newId } from '../lib/crypto.ts';

interface ProductRow {
  id: string;
  category_id: string;
  category_slug: CategorySlug;
  slug: string;
  name: string;
  price_cents: number;
  original_price_cents: number | null;
  stock: number;
  rating: string | number;
  review_count: number;
  image_url: string;
  specs: Record<string, string>;
  tags: string[];
  featured: boolean;
  spotlight: boolean;
  status: ProductStatus;
  version: number;
  created_at: Date;
  updated_at: Date;
}

interface OrderRow {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_email: string;
  guest_lookup_token: string;
  status: OrderStatus;
  currency: 'USD';
  subtotal_cents: number;
  shipping_cents: number;
  tax_cents: number;
  total_cents: number;
  shipping_address: ShippingAddress;
  payment_provider_ref: string | null;
  tracking_number: string | null;
  paid_at: Date | null;
  delivered_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

function mapProduct(row: ProductRow): ProductEntity {
  return {
    id: row.id,
    categoryId: row.category_id,
    category: row.category_slug,
    slug: row.slug,
    name: row.name,
    priceCents: Number(row.price_cents),
    originalPriceCents: row.original_price_cents !== null ? Number(row.original_price_cents) : null,
    stock: Number(row.stock),
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    imageUrl: row.image_url,
    specs: row.specs ?? {},
    tags: row.tags ?? [],
    featured: Boolean(row.featured),
    spotlight: Boolean(row.spotlight),
    status: row.status,
    version: Number(row.version),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

function mapOrder(row: OrderRow): OrderEntity {
  return {
    id: row.id,
    orderNumber: row.order_number,
    userId: row.user_id,
    customerEmail: row.customer_email,
    guestLookupToken: row.guest_lookup_token,
    status: row.status,
    currency: (row.currency.trim() as 'USD') || 'USD',
    subtotalCents: Number(row.subtotal_cents),
    shippingCents: Number(row.shipping_cents),
    taxCents: Number(row.tax_cents),
    totalCents: Number(row.total_cents),
    shippingAddress: row.shipping_address,
    paymentProviderRef: row.payment_provider_ref,
    trackingNumber: row.tracking_number,
    paidAt: row.paid_at ? new Date(row.paid_at).toISOString() : null,
    deliveredAt: row.delivered_at ? new Date(row.delivered_at).toISOString() : null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

const PRODUCT_SELECT = `
  SELECT p.id, p.category_id, c.slug AS category_slug, p.slug, p.name,
         p.price_cents, p.original_price_cents, p.stock, p.rating, p.review_count,
         p.image_url, p.specs, p.tags, p.featured, p.spotlight, p.status,
         p.version, p.created_at, p.updated_at
  FROM products p
  JOIN categories c ON c.id = p.category_id
`;

export class PostgresRepository implements VoltiqRepository {
  readonly driver = 'neon-postgres' as const;
  private pool: Pool;

  constructor(connectionString: string) {
    this.pool = createPgPool(connectionString);
  }

  async healthCheck(): Promise<boolean> {
    return pingDatabase(this.pool);
  }

  async close(): Promise<void> {
    await this.pool.end();
  }

  async listCategories(): Promise<CategoryEntity[]> {
    const res = await this.pool.query(
      `SELECT id, slug, display_index, label, description, image_url, created_at, updated_at
       FROM categories
       ORDER BY display_index ASC`
    );
    return res.rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      displayIndex: r.display_index,
      label: r.label,
      description: r.description,
      imageUrl: r.image_url,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    }));
  }

  async listProducts(filters: {
    category?: string;
    q?: string;
    onlyFeatured?: boolean;
    sort: 'featured' | 'price_asc' | 'price_desc' | 'rating_desc';
    limit: number;
  }): Promise<ProductEntity[]> {
    const conditions: string[] = [`p.status = 'active'`];
    const params: unknown[] = [];

    if (filters.category) {
      params.push(filters.category);
      conditions.push(`c.slug = $${params.length}`);
    }
    if (filters.onlyFeatured) {
      conditions.push(`p.featured = TRUE`);
    }
    if (filters.q) {
      params.push(`%${filters.q.toLowerCase()}%`);
      const idx = params.length;
      conditions.push(
        `(LOWER(p.name) LIKE $${idx} OR LOWER(c.slug) LIKE $${idx} OR LOWER(p.specs::text) LIKE $${idx} OR EXISTS (SELECT 1 FROM unnest(p.tags) t WHERE LOWER(t) LIKE $${idx}))`
      );
    }

    const orderBy =
      filters.sort === 'price_asc'
        ? 'p.price_cents ASC'
        : filters.sort === 'price_desc'
          ? 'p.price_cents DESC'
          : filters.sort === 'rating_desc'
            ? 'p.rating DESC, p.review_count DESC'
            : 'p.featured DESC, p.created_at ASC';

    params.push(filters.limit);
    const sql = `${PRODUCT_SELECT} WHERE ${conditions.join(' AND ')} ORDER BY ${orderBy} LIMIT $${params.length}`;
    const res = await this.pool.query<ProductRow>(sql, params);
    return res.rows.map(mapProduct);
  }

  async findProductBySlug(slug: string, activeOnly = true): Promise<ProductEntity | null> {
    const sql = activeOnly
      ? `${PRODUCT_SELECT} WHERE p.slug = $1 AND p.status = 'active'`
      : `${PRODUCT_SELECT} WHERE p.slug = $1`;
    const res = await this.pool.query<ProductRow>(sql, [slug]);
    return res.rows[0] ? mapProduct(res.rows[0]) : null;
  }

  async findProductById(id: string): Promise<ProductEntity | null> {
    const res = await this.pool.query<ProductRow>(`${PRODUCT_SELECT} WHERE p.id = $1`, [id]);
    return res.rows[0] ? mapProduct(res.rows[0]) : null;
  }

  async updateProductAdmin(
    slug: string,
    patch: {
      priceCents?: number;
      originalPriceCents?: number | null;
      stock?: number;
      status?: ProductStatus;
      featured?: boolean;
      expectedVersion?: number;
    }
  ): Promise<{ product?: ProductEntity; conflict?: boolean; notFound?: boolean }> {
    const existing = await this.findProductBySlug(slug, false);
    if (!existing) return { notFound: true };

    if (patch.expectedVersion !== undefined && patch.expectedVersion !== existing.version) {
      return { conflict: true };
    }

    const nextPrice = patch.priceCents ?? existing.priceCents;
    const nextOriginal =
      patch.originalPriceCents !== undefined ? patch.originalPriceCents : existing.originalPriceCents;
    const nextStock = patch.stock ?? existing.stock;
    const nextStatus = patch.status ?? existing.status;
    const nextFeatured = patch.featured ?? existing.featured;

    const res = await this.pool.query(
      `UPDATE products
       SET price_cents = $1,
           original_price_cents = $2,
           stock = $3,
           status = $4,
           featured = $5,
           version = version + 1,
           updated_at = NOW()
       WHERE slug = $6 AND version = $7
       RETURNING id`,
      [nextPrice, nextOriginal, nextStock, nextStatus, nextFeatured, slug, existing.version]
    );

    if (res.rowCount === 0) return { conflict: true };
    const updated = await this.findProductBySlug(slug, false);
    return { product: updated ?? undefined };
  }

  async findUserByEmail(email: string): Promise<UserEntity | null> {
    const res = await this.pool.query(
      `SELECT id, email, display_name, password_hash, role, status, created_at, updated_at
       FROM users WHERE LOWER(email) = LOWER($1)`,
      [email]
    );
    const r = res.rows[0];
    if (!r) return null;
    return {
      id: r.id,
      email: r.email,
      displayName: r.display_name,
      passwordHash: r.password_hash,
      role: r.role,
      status: r.status,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    };
  }

  async findUserById(id: string): Promise<UserEntity | null> {
    const res = await this.pool.query(
      `SELECT id, email, display_name, password_hash, role, status, created_at, updated_at
       FROM users WHERE id = $1`,
      [id]
    );
    const r = res.rows[0];
    if (!r) return null;
    return {
      id: r.id,
      email: r.email,
      displayName: r.display_name,
      passwordHash: r.password_hash,
      role: r.role,
      status: r.status,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    };
  }

  async createUser(user: UserEntity): Promise<UserEntity> {
    await this.pool.query(
      `INSERT INTO users (id, email, display_name, password_hash, role, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [user.id, user.email, user.displayName, user.passwordHash, user.role, user.status, user.createdAt, user.updatedAt]
    );
    return user;
  }

  async createSession(session: SessionRecord): Promise<void> {
    await this.pool.query(
      `INSERT INTO user_sessions (token_hash, user_id, role, expires_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (token_hash) DO UPDATE SET expires_at = EXCLUDED.expires_at`,
      [session.tokenHash, session.userId, session.role, session.expiresAt]
    );
  }

  async findSession(tokenHash: string): Promise<SessionRecord | null> {
    const res = await this.pool.query(
      `SELECT token_hash, user_id, role, expires_at FROM user_sessions WHERE token_hash = $1`,
      [tokenHash]
    );
    const r = res.rows[0];
    if (!r) return null;
    return {
      tokenHash: r.token_hash,
      userId: r.user_id,
      role: r.role,
      expiresAt: new Date(r.expires_at).toISOString(),
    };
  }

  async deleteSession(tokenHash: string): Promise<void> {
    await this.pool.query(`DELETE FROM user_sessions WHERE token_hash = $1`, [tokenHash]);
  }

  async getOrCreateActiveCart(owner: {
    userId?: string;
    guestTokenHash?: string;
    newGuestTokenHash?: string;
  }): Promise<CartEntity> {
    if (owner.userId) {
      const existing = await this.pool.query(
        `SELECT id, user_id, session_token_hash, status, expires_at, created_at, updated_at
         FROM carts WHERE user_id = $1 AND status = 'active' LIMIT 1`,
        [owner.userId]
      );
      if (existing.rows[0]) return this.mapCart(existing.rows[0]);

      const id = newId();
      const inserted = await this.pool.query(
        `INSERT INTO carts (id, user_id, status) VALUES ($1, $2, 'active')
         RETURNING id, user_id, session_token_hash, status, expires_at, created_at, updated_at`,
        [id, owner.userId]
      );
      return this.mapCart(inserted.rows[0]);
    }

    if (owner.guestTokenHash) {
      const existing = await this.findActiveCartByGuestHash(owner.guestTokenHash);
      if (existing) return existing;
    }

    const id = newId();
    const inserted = await this.pool.query(
      `INSERT INTO carts (id, session_token_hash, status) VALUES ($1, $2, 'active')
       RETURNING id, user_id, session_token_hash, status, expires_at, created_at, updated_at`,
      [id, owner.newGuestTokenHash ?? null]
    );
    return this.mapCart(inserted.rows[0]);
  }

  async findActiveCartByGuestHash(guestTokenHash: string): Promise<CartEntity | null> {
    const res = await this.pool.query(
      `SELECT id, user_id, session_token_hash, status, expires_at, created_at, updated_at
       FROM carts WHERE session_token_hash = $1 AND status = 'active' LIMIT 1`,
      [guestTokenHash]
    );
    return res.rows[0] ? this.mapCart(res.rows[0]) : null;
  }

  async listCartItemsWithProducts(
    cartId: string
  ): Promise<Array<{ item: CartItemEntity; product: ProductEntity }>> {
    const res = await this.pool.query(
      `SELECT ci.id AS ci_id, ci.cart_id, ci.product_id, ci.qty, ci.created_at AS ci_created, ci.updated_at AS ci_updated,
              p.id, p.category_id, c.slug AS category_slug, p.slug, p.name, p.price_cents,
              p.original_price_cents, p.stock, p.rating, p.review_count, p.image_url,
              p.specs, p.tags, p.featured, p.spotlight, p.status, p.version, p.created_at, p.updated_at
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id AND p.status = 'active'
       JOIN categories c ON c.id = p.category_id
       WHERE ci.cart_id = $1
       ORDER BY ci.created_at ASC`,
      [cartId]
    );
    return res.rows.map((r) => ({
      item: {
        id: r.ci_id,
        cartId: r.cart_id,
        productId: r.product_id,
        qty: Number(r.qty),
        createdAt: new Date(r.ci_created).toISOString(),
        updatedAt: new Date(r.ci_updated).toISOString(),
      },
      product: mapProduct(r as ProductRow),
    }));
  }

  async upsertCartItem(cartId: string, productId: string, qty: number): Promise<void> {
    if (qty === 0) {
      await this.pool.query(`DELETE FROM cart_items WHERE cart_id = $1 AND product_id = $2`, [
        cartId,
        productId,
      ]);
      return;
    }

    await this.pool.query(
      `INSERT INTO cart_items (id, cart_id, product_id, qty)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (cart_id, product_id) DO UPDATE SET qty = EXCLUDED.qty, updated_at = NOW()`,
      [newId(), cartId, productId, qty]
    );
  }

  async mergeCarts(guestCartId: string, userCartId: string): Promise<number> {
    return withTransaction(this.pool, async (client) => {
      const guestLines = await client.query(
        `SELECT ci.product_id, ci.qty, p.stock
         FROM cart_items ci
         JOIN products p ON p.id = ci.product_id AND p.status = 'active'
         WHERE ci.cart_id = $1`,
        [guestCartId]
      );

      let merged = 0;
      for (const row of guestLines.rows) {
        const stock = Number(row.stock);
        if (stock <= 0) continue;
        const maxQty = Math.min(10, stock);
        await client.query(
          `INSERT INTO cart_items (id, cart_id, product_id, qty)
           VALUES ($1, $2, $3, LEAST($4, $5))
           ON CONFLICT (cart_id, product_id)
           DO UPDATE SET qty = LEAST($5, cart_items.qty + EXCLUDED.qty), updated_at = NOW()`,
          [newId(), userCartId, row.product_id, Number(row.qty), maxQty]
        );
        merged += Number(row.qty);
      }

      await client.query(`UPDATE carts SET status = 'converted', updated_at = NOW() WHERE id = $1`, [
        guestCartId,
      ]);
      await client.query(`DELETE FROM cart_items WHERE cart_id = $1`, [guestCartId]);
      return merged;
    });
  }

  async markCartConverted(cartId: string): Promise<void> {
    await withTransaction(this.pool, async (client) => {
      await client.query(`UPDATE carts SET status = 'converted', updated_at = NOW() WHERE id = $1`, [
        cartId,
      ]);
      await client.query(`DELETE FROM cart_items WHERE cart_id = $1`, [cartId]);
    });
  }

  async findCheckoutIdempotency(key: string): Promise<CheckoutIdempotencyRecord | null> {
    const res = await this.pool.query(
      `SELECT order_id, order_number, checkout_url FROM checkout_idempotency WHERE idempotency_key = $1`,
      [key]
    );
    const r = res.rows[0];
    if (!r) return null;
    return { orderId: r.order_id, orderNumber: r.order_number, checkoutUrl: r.checkout_url };
  }

  async nextOrderNumber(): Promise<string> {
    const res = await this.pool.query(`SELECT nextval('order_number_seq') AS seq`);
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `VLQ-${datePart}-${String(res.rows[0].seq).padStart(4, '0')}`;
  }

  async createPendingOrder(
    order: OrderEntity,
    items: OrderItemEntity[],
    idempotency?: { key: string; checkoutUrl: string }
  ): Promise<void> {
    await withTransaction(this.pool, async (client) => {
      await client.query(
        `INSERT INTO orders (
           id, order_number, user_id, customer_email, guest_lookup_token, status, currency,
           subtotal_cents, shipping_cents, tax_cents, total_cents, shipping_address,
           payment_provider_ref, created_at, updated_at
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14,$15)`,
        [
          order.id,
          order.orderNumber,
          order.userId,
          order.customerEmail,
          order.guestLookupToken,
          order.status,
          order.currency,
          order.subtotalCents,
          order.shippingCents,
          order.taxCents,
          order.totalCents,
          JSON.stringify(order.shippingAddress),
          order.paymentProviderRef,
          order.createdAt,
          order.updatedAt,
        ]
      );

      for (const item of items) {
        await client.query(
          `INSERT INTO order_items (
             id, order_id, product_id, product_name_snapshot, unit_price_cents, qty, line_total_cents
           ) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [
            item.id,
            item.orderId,
            item.productId,
            item.productNameSnapshot,
            item.unitPriceCents,
            item.qty,
            item.lineTotalCents,
          ]
        );
      }

      if (idempotency) {
        await client.query(
          `INSERT INTO checkout_idempotency (idempotency_key, order_id, order_number, checkout_url)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (idempotency_key) DO NOTHING`,
          [idempotency.key, order.id, order.orderNumber, idempotency.checkoutUrl]
        );
      }
    });
  }

  /**
   * BR-003 atomic settlement inside a single PostgreSQL transaction:
   * locks product rows in deterministic product_id order, verifies stock >= qty,
   * decrements stock, marks order paid, clears active user cart, and records eventId.
   */
  async settleOrderFromWebhook(eventId: string, orderId: string): Promise<SettleOrderResult> {
    return withTransaction<SettleOrderResult>(this.pool, async (client) => {
      const dup = await client.query(
        `INSERT INTO processed_webhook_events (event_id) VALUES ($1) ON CONFLICT DO NOTHING RETURNING event_id`,
        [eventId]
      );
      if (dup.rowCount === 0) {
        return { outcome: 'duplicate_ignored' };
      }

      const orderRes = await client.query<OrderRow>(
        `SELECT * FROM orders WHERE id = $1 FOR UPDATE`,
        [orderId]
      );
      if (!orderRes.rows[0]) {
        return { outcome: 'not_found' };
      }
      const orderRow = orderRes.rows[0];
      if (orderRow.status !== 'pending_payment') {
        return { outcome: 'already_settled', order: mapOrder(orderRow) };
      }

      const itemsRes = await client.query(
        `SELECT product_id, qty FROM order_items WHERE order_id = $1 ORDER BY product_id ASC`,
        [orderId]
      );

      // Conditional atomic stock decrement per line item (BR-003)
      for (const item of itemsRes.rows) {
        const upd = await client.query(
          `UPDATE products SET stock = stock - $1, updated_at = NOW()
           WHERE id = $2 AND stock >= $1`,
          [Number(item.qty), item.product_id]
        );
        if (upd.rowCount === 0) {
          // Restore any earlier line decrements by throwing to savepoint or reverting explicitly
          throw new InsufficientStockRollbackError(mapOrder(orderRow));
        }
      }

      const paidRes = await client.query<OrderRow>(
        `UPDATE orders SET status = 'paid', paid_at = NOW(), updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [orderId]
      );

      if (orderRow.user_id) {
        await client.query(
          `DELETE FROM cart_items WHERE cart_id IN (SELECT id FROM carts WHERE user_id = $1 AND status = 'active')`,
          [orderRow.user_id]
        );
        await client.query(
          `UPDATE carts SET status = 'converted', updated_at = NOW() WHERE user_id = $1 AND status = 'active'`,
          [orderRow.user_id]
        );
      }

      return { outcome: 'paid', order: mapOrder(paidRes.rows[0]) };
    }).catch(async (err: unknown) => {
      if (err instanceof InsufficientStockRollbackError) {
        const refunded = await this.pool.query<OrderRow>(
          `UPDATE orders SET status = 'refunded', updated_at = NOW() WHERE id = $1 RETURNING *`,
          [orderId]
        );
        await this.pool.query(
          `INSERT INTO processed_webhook_events (event_id) VALUES ($1) ON CONFLICT DO NOTHING`,
          [eventId]
        );
        return {
          outcome: 'refunded_insufficient_stock' as const,
          order: refunded.rows[0] ? mapOrder(refunded.rows[0]) : err.order,
        };
      }
      throw err;
    });
  }

  async listOrdersByUser(userId: string): Promise<Array<{ order: OrderEntity; items: OrderItemEntity[] }>> {
    const res = await this.pool.query<OrderRow>(
      `SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC`,
      [userId]
    );
    return this.attachItems(res.rows);
  }

  async findOrderByGuestToken(
    guestToken: string
  ): Promise<{ order: OrderEntity; items: OrderItemEntity[] } | null> {
    const res = await this.pool.query<OrderRow>(
      `SELECT * FROM orders WHERE guest_lookup_token = $1 LIMIT 1`,
      [guestToken]
    );
    if (!res.rows[0]) return null;
    const attached = await this.attachItems(res.rows);
    return attached[0] ?? null;
  }

  async findOrderById(
    orderId: string
  ): Promise<{ order: OrderEntity; items: OrderItemEntity[] } | null> {
    const res = await this.pool.query<OrderRow>(`SELECT * FROM orders WHERE id = $1 LIMIT 1`, [
      orderId,
    ]);
    if (!res.rows[0]) return null;
    const attached = await this.attachItems(res.rows);
    return attached[0] ?? null;
  }

  async updateOrderStatus(
    orderId: string,
    patch: { status: OrderStatus; trackingNumber?: string; deliveredAt?: string }
  ): Promise<{ order: OrderEntity; items: OrderItemEntity[] } | null> {
    const res = await this.pool.query<OrderRow>(
      `UPDATE orders
       SET status = $1,
           tracking_number = COALESCE($2, tracking_number),
           delivered_at = COALESCE($3::timestamptz, delivered_at),
           updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [patch.status, patch.trackingNumber ?? null, patch.deliveredAt ?? null, orderId]
    );
    if (!res.rows[0]) return null;
    const attached = await this.attachItems(res.rows);
    return attached[0] ?? null;
  }

  async listWishlistProducts(userId: string): Promise<ProductEntity[]> {
    const res = await this.pool.query<ProductRow>(
      `${PRODUCT_SELECT}
       JOIN wishlist_items w ON w.product_id = p.id
       WHERE w.user_id = $1 AND p.status = 'active'
       ORDER BY w.created_at DESC`,
      [userId]
    );
    return res.rows.map(mapProduct);
  }

  async setWishlistItem(
    userId: string,
    productId: string,
    action?: 'add' | 'remove'
  ): Promise<boolean> {
    const existing = await this.pool.query(
      `SELECT id FROM wishlist_items WHERE user_id = $1 AND product_id = $2`,
      [userId, productId]
    );
    const hasRow = (existing.rowCount ?? 0) > 0;
    const desired = action === 'add' ? true : action === 'remove' ? false : !hasRow;

    if (desired && !hasRow) {
      await this.pool.query(
        `INSERT INTO wishlist_items (id, user_id, product_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
        [newId(), userId, productId]
      );
    } else if (!desired && hasRow) {
      await this.pool.query(`DELETE FROM wishlist_items WHERE user_id = $1 AND product_id = $2`, [
        userId,
        productId,
      ]);
    }
    return desired;
  }

  async listPublishedReviews(productId: string): Promise<ReviewEntity[]> {
    const res = await this.pool.query(
      `SELECT id, product_id, user_id, author_name, order_id, rating, quote, status, created_at
       FROM reviews
       WHERE product_id = $1 AND status = 'published'
       ORDER BY created_at DESC`,
      [productId]
    );
    return res.rows.map((r) => ({
      id: r.id,
      productId: r.product_id,
      userId: r.user_id,
      authorName: r.author_name,
      orderId: r.order_id ?? '',
      rating: Number(r.rating),
      quote: r.quote,
      status: r.status,
      createdAt: new Date(r.created_at).toISOString(),
    }));
  }

  async findDeliveredOrderIdForProduct(userId: string, productId: string): Promise<string | null> {
    const res = await this.pool.query(
      `SELECT o.id
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       WHERE o.user_id = $1 AND o.status = 'delivered' AND oi.product_id = $2
       LIMIT 1`,
      [userId, productId]
    );
    return res.rows[0]?.id ?? null;
  }

  async hasUserReviewedProduct(userId: string, productId: string): Promise<boolean> {
    const res = await this.pool.query(
      `SELECT 1 FROM reviews WHERE user_id = $1 AND product_id = $2 LIMIT 1`,
      [userId, productId]
    );
    return (res.rowCount ?? 0) > 0;
  }

  async createReviewAndUpdateProduct(
    review: ReviewEntity
  ): Promise<{ rating: number; reviewCount: number }> {
    return withTransaction(this.pool, async (client: PoolClient) => {
      await client.query(
        `INSERT INTO reviews (id, product_id, user_id, author_name, order_id, rating, quote, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          review.id,
          review.productId,
          review.userId,
          review.authorName,
          review.orderId || null,
          review.rating,
          review.quote,
          review.status,
          review.createdAt,
        ]
      );

      const upd = await client.query(
        `UPDATE products
         SET rating = ROUND(((rating * review_count) + $1) / (review_count + 1), 2),
             review_count = review_count + 1,
             updated_at = NOW()
         WHERE id = $2
         RETURNING rating, review_count`,
        [review.rating, review.productId]
      );

      return {
        rating: Number(upd.rows[0].rating),
        reviewCount: Number(upd.rows[0].review_count),
      };
    });
  }

  async upsertNewsletterSubscriber(email: string): Promise<{ created: boolean }> {
    const existing = await this.pool.query(
      `SELECT id, status FROM newsletter_subscribers WHERE LOWER(email) = LOWER($1)`,
      [email]
    );
    if (existing.rows[0]) {
      if (existing.rows[0].status === 'unsubscribed') {
        await this.pool.query(
          `UPDATE newsletter_subscribers SET status = 'subscribed', consented_at = NOW(), unsubscribed_at = NULL WHERE id = $1`,
          [existing.rows[0].id]
        );
      }
      return { created: false };
    }
    await this.pool.query(
      `INSERT INTO newsletter_subscribers (id, email, status) VALUES ($1, $2, 'subscribed')`,
      [newId(), email]
    );
    return { created: true };
  }

  async createMerchantInquiry(inquiry: MerchantInquiryEntity): Promise<MerchantInquiryEntity> {
    await this.pool.query(
      `INSERT INTO merchant_inquiries (id, company_name, contact_email, category, message, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        inquiry.id,
        inquiry.companyName,
        inquiry.contactEmail,
        inquiry.category,
        inquiry.message,
        inquiry.status,
        inquiry.createdAt,
      ]
    );
    return inquiry;
  }

  private mapCart(r: {
    id: string;
    user_id: string | null;
    session_token_hash: string | null;
    status: CartEntity['status'];
    expires_at: Date;
    created_at: Date;
    updated_at: Date;
  }): CartEntity {
    return {
      id: r.id,
      userId: r.user_id,
      sessionTokenHash: r.session_token_hash,
      status: r.status,
      expiresAt: new Date(r.expires_at).toISOString(),
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    };
  }

  private async attachItems(
    orderRows: OrderRow[]
  ): Promise<Array<{ order: OrderEntity; items: OrderItemEntity[] }>> {
    if (orderRows.length === 0) return [];
    const ids = orderRows.map((o) => o.id);
    const itemsRes = await this.pool.query(
      `SELECT id, order_id, product_id, product_name_snapshot, unit_price_cents, qty, line_total_cents
       FROM order_items WHERE order_id = ANY($1::uuid[])`,
      [ids]
    );

    const byOrder = new Map<string, OrderItemEntity[]>();
    for (const r of itemsRes.rows) {
      const list = byOrder.get(r.order_id) ?? [];
      list.push({
        id: r.id,
        orderId: r.order_id,
        productId: r.product_id,
        productNameSnapshot: r.product_name_snapshot,
        unitPriceCents: Number(r.unit_price_cents),
        qty: Number(r.qty),
        lineTotalCents: Number(r.line_total_cents),
      });
      byOrder.set(r.order_id, list);
    }

    return orderRows.map((row) => ({
      order: mapOrder(row),
      items: byOrder.get(row.id) ?? [],
    }));
  }
}

class InsufficientStockRollbackError extends Error {
  readonly order: OrderEntity;
  constructor(order: OrderEntity) {
    super('Insufficient stock during settlement');
    this.order = order;
  }
}
