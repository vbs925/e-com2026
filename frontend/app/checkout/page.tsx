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
    <section className="py-14 lg:py-20 min-h-screen">
      <div className="voltiq-container space-y-12">
        <div className="pb-8 border-b border-[#141413]">
          <p className="section-tracker mb-3">VOLTIQ — CHECKOUT</p>
          <h1
            className="text-[#141413] font-bold tracking-tight leading-[1.05]"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(2.25rem, 4.5vw, 3.5rem)',
            }}
          >
            Guest &amp; Express Checkout<span className="text-[#d9381e]">.</span>
          </h1>
        </div>

        {orderNumber ? (
          <div className="border border-[#141413] bg-[#fcfbf8] p-10 text-center space-y-5 max-w-2xl mx-auto shadow-[6px_6px_0_0_#141413]">
            <p className="font-mono text-xs font-semibold tracking-widest uppercase text-[#1f5c3e]">
              ORDER CONFIRMED (TEST MODE)
            </p>
            <h2
              className="text-3xl sm:text-4xl font-bold font-mono text-[#141413]"
            >
              {orderNumber}
            </h2>
            <p className="text-base text-[#57534e] max-w-md mx-auto leading-relaxed">
              Simulated checkout complete for {recipient} ({email}). Live payment
              gateway integration is deferred to the next plan (OQ-004).
            </p>
            <Link
              href="/catalog"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#d9381e] text-[#fcfbf8] hover:bg-[#b82b14] font-semibold text-sm transition-colors"
            >
              Continue shopping →
            </Link>
          </div>
        ) : items.length === 0 ? (
          <div className="border border-[#141413] bg-[#fcfbf8] p-12 text-center space-y-5 max-w-xl mx-auto">
            <p className="text-[#57534e] text-base">
              Your bag is currently empty.
            </p>
            <Link
              href="/catalog"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#d9381e] text-[#fcfbf8] hover:bg-[#b82b14] font-semibold text-sm transition-colors"
            >
              Browse the catalog →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
            {/* Shipping form */}
            <form
              onSubmit={handlePlaceOrder}
              className="lg:col-span-3 border border-[#141413] bg-[#fcfbf8] p-7 sm:p-9 space-y-6"
            >
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-[#d9381e]">
                01 — SHIPPING DETAILS
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label
                    htmlFor="checkout-name"
                    className="block font-mono text-xs font-semibold uppercase tracking-wider text-[#141413]"
                  >
                    Full Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full px-4 py-3.5 bg-[#f3efe6] border border-[#141413] text-[#141413] placeholder:text-[#78716c] text-base outline-none focus:bg-[#fcfbf8] focus:border-[#d9381e] transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor="checkout-email"
                    className="block font-mono text-xs font-semibold uppercase tracking-wider text-[#141413]"
                  >
                    Contact Email
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@signal.dev"
                    className="w-full px-4 py-3.5 bg-[#f3efe6] border border-[#141413] text-[#141413] placeholder:text-[#78716c] text-base outline-none focus:bg-[#fcfbf8] focus:border-[#d9381e] transition-colors"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label
                  htmlFor="checkout-address"
                  className="block font-mono text-xs font-semibold uppercase tracking-wider text-[#141413]"
                >
                  Street Address
                </label>
                <input
                  id="checkout-address"
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="404 Circuit Ave"
                  className="w-full px-4 py-3.5 bg-[#f3efe6] border border-[#141413] text-[#141413] placeholder:text-[#78716c] text-base outline-none focus:bg-[#fcfbf8] focus:border-[#d9381e] transition-colors"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label
                    htmlFor="checkout-city"
                    className="block font-mono text-xs font-semibold uppercase tracking-wider text-[#141413]"
                  >
                    City
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Austin"
                    className="w-full px-4 py-3.5 bg-[#f3efe6] border border-[#141413] text-[#141413] placeholder:text-[#78716c] text-base outline-none focus:bg-[#fcfbf8] focus:border-[#d9381e] transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor="checkout-postal"
                    className="block font-mono text-xs font-semibold uppercase tracking-wider text-[#141413]"
                  >
                    Postal Code
                  </label>
                  <input
                    id="checkout-postal"
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="78701"
                    className="w-full px-4 py-3.5 bg-[#f3efe6] border border-[#141413] text-[#141413] placeholder:text-[#78716c] text-base outline-none focus:bg-[#fcfbf8] focus:border-[#d9381e] transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-[#d9381e] text-[#fcfbf8] hover:bg-[#b82b14] font-semibold text-sm tracking-wide transition-colors cursor-pointer"
              >
                Place Order (Test Mode) · {formatPrice(totalPrice)}
              </button>
            </form>

            {/* Summary */}
            <aside className="lg:col-span-2 border border-[#141413] bg-[#fcfbf8] p-7 space-y-5 shadow-[5px_5px_0_0_#141413]">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-[#d9381e]">
                02 — ORDER SUMMARY
              </p>
              <ul className="divide-y divide-[#141413]/15">
                {items.map(({ product, qty }) => (
                  <li key={product.slug} className="flex items-center gap-4 py-3.5">
                    <div className="relative w-14 h-14 overflow-hidden bg-[#141413] border border-[#141413] shrink-0">
                      <Image src={product.image} alt={product.name} fill className="object-cover" sizes="56px" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#141413] truncate">{product.name}</p>
                      <p className="text-xs text-[#57534e] font-mono">Qty {qty}</p>
                    </div>
                    <p className="text-sm font-mono font-bold text-[#141413]">
                      {formatPrice(product.price * qty)}
                    </p>
                  </li>
                ))}
              </ul>
              <div className="pt-4 border-t border-[#141413] flex items-center justify-between">
                <span className="font-mono text-xs font-semibold tracking-widest uppercase text-[#57534e]">
                  TOTAL
                </span>
                <span className="text-2xl font-bold font-mono text-[#141413]">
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
