'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCart } from '../../hooks/use-cart';
import { formatPrice } from '../../lib/format';

export default function CheckoutPage() {
  const { items, totalPrice, clearCart } = useCart();
  const [email, setEmail] = useState('');
  const [recipient, setRecipient] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    const code = `VLQ-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    setOrderNumber(code);
    clearCart();
  }

  return (
    <section className="pt-28 pb-24 min-h-screen">
      <div className="max-w-5xl mx-auto px-6 space-y-10">
        <div>
          <p className="section-tracker mb-2">VOLTIQ // CHECKOUT</p>
          <h1
            className="text-white font-bold uppercase"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(2rem, 4.5vw, 3rem)',
            }}
          >
            Guest &amp; Express Checkout
            <span style={{ color: 'var(--color-accent-cyan)' }}>.</span>
          </h1>
        </div>

        {orderNumber ? (
          <div className="rounded-3xl border border-[var(--color-accent-cyan)]/30 bg-[var(--color-surface)] p-10 text-center space-y-5">
            <p className="section-tracker">ORDER CONFIRMED (TEST MODE)</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              {orderNumber}
            </h2>
            <p className="text-sm text-[var(--color-text-dim)] max-w-md mx-auto">
              Simulated checkout complete for {recipient} ({email}). Live payment
              gateway integration is deferred to the next plan (`OQ-004`).
            </p>
            <Link
              href="/catalog"
              className="inline-flex items-center gap-2 px-7 py-3 rounded-full font-bold text-sm text-[#050507] bg-gradient-to-r from-[#00f0ff] to-[#0066ff]"
            >
              Continue shopping →
            </Link>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[var(--color-surface)] p-12 text-center space-y-5">
            <p className="text-[var(--color-text-dim)] text-sm">
              Your cart is currently empty.
            </p>
            <Link
              href="/catalog"
              className="inline-flex items-center gap-2 px-7 py-3 rounded-full font-bold text-sm text-[#050507] bg-gradient-to-r from-[#00f0ff] to-[#0066ff]"
            >
              Browse the catalog →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
            {/* Shipping form */}
            <form
              onSubmit={handlePlaceOrder}
              className="lg:col-span-3 rounded-3xl border border-white/10 bg-[var(--color-surface)] p-7 sm:p-8 space-y-5"
            >
              <p className="font-mono text-xs tracking-widest uppercase text-[var(--color-accent-cyan)]">
                SHIPPING DETAILS
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="checkout-name" className="block font-mono text-xs uppercase text-[var(--color-text-dim)]">
                    Full Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/12 text-white text-sm outline-none focus:border-[var(--color-accent-cyan)]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="checkout-email" className="block font-mono text-xs uppercase text-[var(--color-text-dim)]">
                    Contact Email
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@signal.dev"
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/12 text-white text-sm outline-none focus:border-[var(--color-accent-cyan)]"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="checkout-address" className="block font-mono text-xs uppercase text-[var(--color-text-dim)]">
                  Street Address
                </label>
                <input
                  id="checkout-address"
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="404 Circuit Ave"
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/12 text-white text-sm outline-none focus:border-[var(--color-accent-cyan)]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="checkout-city" className="block font-mono text-xs uppercase text-[var(--color-text-dim)]">
                    City
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Austin"
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/12 text-white text-sm outline-none focus:border-[var(--color-accent-cyan)]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="checkout-postal" className="block font-mono text-xs uppercase text-[var(--color-text-dim)]">
                    Postal Code
                  </label>
                  <input
                    id="checkout-postal"
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="78701"
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/12 text-white text-sm outline-none focus:border-[var(--color-accent-cyan)]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-full font-bold text-sm text-[#050507] bg-gradient-to-r from-[#00f0ff] to-[#0066ff] hover:brightness-110 transition-all shadow-[0_0_24px_rgba(0,240,255,0.3)] cursor-pointer"
              >
                Place Order (Test Mode) · {formatPrice(totalPrice)}
              </button>
            </form>

            {/* Summary */}
            <aside className="lg:col-span-2 rounded-3xl border border-white/10 bg-[var(--color-surface)] p-7 space-y-5">
              <p className="font-mono text-xs tracking-widest uppercase text-[var(--color-accent-cyan)]">
                ORDER SUMMARY
              </p>
              <ul className="divide-y divide-white/8">
                {items.map(({ product, qty }) => (
                  <li key={product.slug} className="flex items-center gap-3 py-3">
                    <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-[#111318] shrink-0">
                      <Image src={product.image} alt={product.name} fill className="object-cover" sizes="48px" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{product.name}</p>
                      <p className="text-xs text-[var(--color-text-muted)] font-mono">Qty {qty}</p>
                    </div>
                    <p className="text-sm font-mono text-[var(--color-accent-lime)]">
                      {formatPrice(product.price * qty)}
                    </p>
                  </li>
                ))}
              </ul>
              <div className="pt-4 border-t border-white/8 flex items-center justify-between">
                <span className="font-mono text-xs tracking-widest uppercase text-[var(--color-text-dim)]">
                  TOTAL
                </span>
                <span className="text-xl font-bold font-mono text-[var(--color-accent-lime)]">
                  {formatPrice(totalPrice)}
                </span>
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
