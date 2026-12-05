import type { Metadata } from 'next';
import { Unbounded, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { CartProvider } from '../context/cart-context';
import Navbar from '../components/layout/navbar';
import Footer from '../components/layout/footer';
import CartDrawer from '../components/layout/cart-drawer';

const unbounded = Unbounded({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['400', '600', '700', '900'],
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: '--font-body',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'VOLTIQ — Next-Gen Electronics',
  description:
    'VOLTIQ — Next-generation electronics engineered to perfection. Premium audio, wearables, workstations and gaming gear.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${unbounded.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <CartProvider>
          <Navbar />
          <main>{children}</main>
          <Footer />
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
