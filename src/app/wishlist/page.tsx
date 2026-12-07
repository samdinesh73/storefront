'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { Product } from '@/types';
import { useStore } from '@/context/StoreContext';
import { ProductCard } from '@/components/ProductCard';

export default function WishlistPage() {
  const { user, authLoading, wishlistIds } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    apiRequest<{ items: { product: Product }[] }>('/wishlist')
      .then((res) => setProducts(res.items.map((i) => i.product)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, wishlistIds]);

  if (authLoading || loading) {
    return <div className="mx-auto max-w-6xl p-10 text-sm text-ink-500">Loading wishlist...</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <Heart className="mx-auto h-10 w-10 text-brand-700" />
        <h1 className="font-serif text-3xl text-ink-900">Sign in to view your wishlist</h1>
        <Link href="/login?redirect=/wishlist" className="btn-primary">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Saved</p>
        <h1 className="font-serif text-4xl text-ink-900 mt-1">Your Wishlist</h1>
      </div>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-ink-100 bg-white p-14 text-center space-y-4">
          <p className="text-base font-medium text-ink-900">No saved products yet</p>
          <Link href="/shop" className="btn-primary">
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
