'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bell, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { flyToCart } from '@/lib/flyToCart';
import { Product } from '@/types';
import { useStore } from '@/context/StoreContext';

function WishlistCard({
  product,
  currencySymbol,
  onAddToBag,
  onRemove,
  onNotifyStock,
}: {
  product: Product;
  currencySymbol: string;
  onAddToBag: (sourceEl: HTMLElement | null, product: Product) => void;
  onRemove: (productId: number) => void;
  onNotifyStock: (product: Product) => void;
}) {
  const imgBoxRef = useRef<HTMLDivElement>(null);
  const hasDiscount =
    product.compareAtPrice !== null &&
    product.compareAtPrice !== undefined &&
    product.compareAtPrice > product.price;
  const discountPct = hasDiscount
    ? Math.round(((product.compareAtPrice! - product.price) / product.compareAtPrice!) * 100)
    : 0;

  return (
    <div className="flex flex-col bg-white border border-ink-100/80 hover:border-brand-600/50 transition">
      {/* Portrait Product Image */}
      <div
        ref={imgBoxRef}
        className="relative aspect-[4/4.8] bg-brand-50 overflow-hidden border-b border-ink-100/60"
      >
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={resolveImageUrl(product.imageUrl)}
            alt={product.name}
            className="h-full w-full object-cover hover:scale-[1.03] transition-transform duration-300"
          />
        </Link>

        {product.stock === 0 && (
          <div className="absolute inset-x-0 bottom-0 bg-white/95 border-t border-ink-100 py-1 text-center text-[11px] font-semibold text-rose-700">
            Out of Stock
          </div>
        )}
      </div>

      {/* Product Info + Action Row */}
      <div className="flex flex-1 flex-col justify-between p-3 space-y-3">
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-ink-900 truncate">
            {product.brand ?? product.category?.name ?? 'CURATED'}
          </p>
          <Link
            href={`/products/${product.slug}`}
            className="block text-xs text-ink-500 hover:text-brand-600 line-clamp-1"
          >
            {product.name}
          </Link>
          <div className="flex flex-wrap items-baseline gap-1.5 pt-1 text-xs">
            <span className="font-bold text-ink-900">
              {formatMoney(product.price, currencySymbol)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-[11px] text-ink-300 line-through">
                  {formatMoney(product.compareAtPrice!, currencySymbol)}
                </span>
                <span className="text-[11px] font-semibold text-emerald-700">
                  {discountPct}% off
                </span>
              </>
            )}
          </div>
        </div>

        {/* Trash + ADD TO BAG / Notify Me Row */}
        <div className="flex items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => onRemove(product.id)}
            className="flex h-9 w-9 shrink-0 items-center justify-center border border-ink-100 bg-white text-ink-700 hover:border-rose-300 hover:text-rose-700 transition"
            aria-label="Remove from wishlist"
            title="Remove from wishlist"
          >
            <Trash2 className="h-4 w-4 stroke-[1.7]" />
          </button>

          {product.stock > 0 ? (
            <button
              type="button"
              onClick={() => onAddToBag(imgBoxRef.current, product)}
              className="flex-1 h-9 bg-ink-900 text-white text-[11px] font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 hover:bg-brand-600 transition"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Add to Bag
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNotifyStock(product)}
              className="flex-1 h-9 bg-ink-900 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-brand-600 transition"
            >
              <Bell className="h-3.5 w-3.5" />
              Notify Me
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function WishlistPage() {
  const {
    user,
    authLoading,
    wishlistIds,
    cartCount,
    settings,
    addToCart,
    toggleWishlist,
    notify,
  } = useStore();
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

  const handleAddToBag = (sourceEl: HTMLElement | null, product: Product) => {
    flyToCart(sourceEl, product.imageUrl);
    void addToCart(product, 1);
  };

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="aspect-[4/5.5] bg-brand-50 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
        <Heart className="mx-auto h-10 w-10 text-brand-600 stroke-[1.5]" />
        <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-wider text-ink-900">
          Sign in to view your wishlist
        </h1>
        <p className="text-sm text-ink-500">
          Save your favorite items and move them straight to your bag anytime.
        </p>
        <Link href="/login?redirect=/wishlist" className="btn-primary inline-flex px-8 py-3">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-[80vh]">
      {/* Top Header Row */}
      <div className="border-b border-ink-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/shop"
              className="text-ink-700 hover:text-brand-600 transition"
              aria-label="Back to shop"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-base sm:text-lg font-semibold text-ink-900 leading-none">
                Wishlist
              </h1>
              <p className="text-[11px] text-ink-500 mt-1">
                {products.length} {products.length === 1 ? 'saved item' : 'saved items'}
              </p>
            </div>
          </div>

          <Link
            href="/cart"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-600 hover:underline"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Bag ({cartCount})</span>
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {products.length === 0 ? (
          <div className="border border-ink-100 bg-brand-50/40 p-16 text-center space-y-4">
            <Heart className="mx-auto h-8 w-8 text-ink-300 stroke-[1.5]" />
            <p className="text-base font-medium text-ink-900">No saved products yet</p>
            <p className="text-xs text-ink-500">
              Tap the heart icon on any product to save it here.
            </p>
            <Link href="/shop" className="btn-primary inline-flex px-8 py-3">
              Explore Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {products.map((product) => (
              <WishlistCard
                key={product.id}
                product={product}
                currencySymbol={settings.currencySymbol}
                onAddToBag={handleAddToBag}
                onRemove={(id) => void toggleWishlist(id)}
                onNotifyStock={(p) =>
                  notify(`We will notify you when ${p.name} is back in stock`)
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
