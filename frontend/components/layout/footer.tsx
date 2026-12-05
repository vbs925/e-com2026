import Link from 'next/link';

const SHOP_LINKS = [
  { label: 'Full Catalog', href: '/catalog' },
  { label: 'Audio', href: '/catalog?category=audio' },
  { label: 'Wearables', href: '/catalog?category=wearables' },
  { label: 'Workstations', href: '/catalog?category=workstations' },
  { label: 'Gaming', href: '/catalog?category=gaming' },
];

const SELL_LINKS = [
  { label: 'Become a merchant', href: '/sell' },
  { label: 'Merchant hub', href: '/sell' },
  { label: 'Seller policies', href: '/sell#policies' },
];

const ACCOUNT_LINKS = [
  { label: 'Sign in', href: '/account' },
  { label: 'My orders', href: '/account' },
  { label: 'Wishlist', href: '/account' },
  { label: 'Transmission drops', href: '/#transmission' },
];

function Logo() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 group" aria-label="VOLTIQ Home">
      <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect width="36" height="36" rx="8" fill="#070709" />
        <path d="M18 3.5L30 10.5V25.5L18 32.5L6 25.5V10.5L18 3.5Z" stroke="#00F0FF" strokeWidth="2.2" fill="none" />
        <path d="M12 11L24 11L15 20H23L13 27" stroke="#C8FF00" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span
        className="text-white font-bold tracking-widest uppercase text-base group-hover:text-[var(--color-accent-cyan)] transition-colors"
        style={{ fontFamily: 'var(--font-display)', letterSpacing: '0.15em' }}
      >
        VOLTIQ
      </span>
    </Link>
  );
}

export default async function Footer() {
  'use cache';
  return (
    <footer className="border-t border-white/8 bg-[var(--color-canvas)]" style={{ fontFamily: 'var(--font-body)' }}>
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-10 lg:gap-12">
          {/* Brand */}
          <div className="space-y-4">
            <Logo />
            <p className="text-sm text-[var(--color-text-dim)] leading-relaxed max-w-xs">
              Next-generation electronics, engineered to perfection. Curated gear
              for people who demand more from their hardware.
            </p>
          </div>

          {/* Shop */}
          <div>
            <h3 className="font-mono text-xs tracking-widest uppercase text-[var(--color-accent-cyan)] mb-5">
              SHOP
            </h3>
            <ul className="space-y-3">
              {SHOP_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="text-sm text-[var(--color-text-dim)] hover:text-white transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Sell */}
          <div>
            <h3 className="font-mono text-xs tracking-widest uppercase text-[var(--color-accent-cyan)] mb-5">
              SELL
            </h3>
            <ul className="space-y-3">
              {SELL_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="text-sm text-[var(--color-text-dim)] hover:text-white transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account */}
          <div>
            <h3 className="font-mono text-xs tracking-widest uppercase text-[var(--color-accent-cyan)] mb-5">
              ACCOUNT
            </h3>
            <ul className="space-y-3">
              {ACCOUNT_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="text-sm text-[var(--color-text-dim)] hover:text-white transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-16 pt-8 border-t border-white/8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-[var(--color-text-muted)]">
            © {new Date().getFullYear()} VOLTIQ. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link href="/#trust-metrics" className="text-xs text-[var(--color-text-muted)] hover:text-white transition-colors">
              2YR Warranty
            </Link>
            <Link href="/#trust-metrics" className="text-xs text-[var(--color-text-muted)] hover:text-white transition-colors">
              30D Returns
            </Link>
            <Link href="/sell" className="text-xs text-[var(--color-text-muted)] hover:text-white transition-colors">
              Merchant Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
