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
  { label: 'Weekly dispatch', href: '/#transmission' },
];

export default async function Footer() {
  'use cache';
  return (
    <footer className="bg-[#141413] text-[#f3efe6] border-t border-[#141413]">
      <div className="voltiq-container py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-10 lg:gap-12">
          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-3 group" aria-label="VOLTIQ Home">
              <span className="w-9 h-9 bg-[#d9381e] text-[#fcfbf8] flex items-center justify-center font-mono text-sm font-semibold">
                VQ
              </span>
              <span
                className="text-[#f3efe6] font-bold tracking-[0.14em] uppercase text-lg"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                VOLTIQ
              </span>
            </Link>
            <p className="text-base text-[#f3efe6]/70 leading-relaxed max-w-xs">
              Industrial-grade audio, wearables, workstations, and imaging hardware.
              Built to measurable tolerances.
            </p>
          </div>

          {/* Shop */}
          <div>
            <h3 className="font-mono text-xs tracking-[0.18em] uppercase text-[#d9381e] mb-5">
              SHOP
            </h3>
            <ul className="space-y-3">
              {SHOP_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="text-base text-[#f3efe6]/75 hover:text-[#f3efe6] transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Sell */}
          <div>
            <h3 className="font-mono text-xs tracking-[0.18em] uppercase text-[#d9381e] mb-5">
              SELL
            </h3>
            <ul className="space-y-3">
              {SELL_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="text-base text-[#f3efe6]/75 hover:text-[#f3efe6] transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account */}
          <div>
            <h3 className="font-mono text-xs tracking-[0.18em] uppercase text-[#d9381e] mb-5">
              ACCOUNT
            </h3>
            <ul className="space-y-3">
              {ACCOUNT_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="text-base text-[#f3efe6]/75 hover:text-[#f3efe6] transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-16 pt-8 border-t border-[#f3efe6]/15 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-mono text-xs text-[#f3efe6]/60 uppercase tracking-wider">
            © {new Date().getFullYear()} VOLTIQ HARDWARE LAB. ALL RIGHTS RESERVED.
          </p>
          <div className="flex items-center gap-6">
            <Link href="/#trust-metrics" className="text-sm text-[#f3efe6]/65 hover:text-[#f3efe6] transition-colors">
              2YR Warranty
            </Link>
            <Link href="/#trust-metrics" className="text-sm text-[#f3efe6]/65 hover:text-[#f3efe6] transition-colors">
              30D Returns
            </Link>
            <Link href="/sell" className="text-sm text-[#f3efe6]/65 hover:text-[#f3efe6] transition-colors">
              Merchant Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
