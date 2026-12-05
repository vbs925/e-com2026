export type CategorySlug = 'audio' | 'wearables' | 'workstations' | 'gaming';

export interface Product {
  slug: string;
  name: string;
  category: CategorySlug;
  price: number; // USD cents — display with formatPrice()
  originalPrice?: number; // present when product is discounted
  stock?: number; // when <= 10, shows "N LEFT" badge
  rating: number; // 0–5
  reviewCount: number;
  image: string; // path under /public/images/products/
  specs: Record<string, string>;
  tags: string[];
  featured: boolean;
}

export interface Category {
  slug: CategorySlug;
  index: string; // "01" | "02" ...
  label: string; // "Audio"
  description: string; // "Headphones, buds & sound systems"
  image: string; // path under /public/images/categories/
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  quote: string;
  product: string; // product slug
}

export interface CartItem {
  product: Product;
  qty: number;
}
