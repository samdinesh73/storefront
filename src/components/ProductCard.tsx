'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { Product } from '@/types';
import { resolveImageUrl } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { flyToCart } from '@/lib/flyToCart';
import { useStore } from '@/context/StoreContext';

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, toggleWishlist, wishlistIds, settings } = useStore();
  const isSaved = wishlistIds.includes(product.id);
  const imageStageRef = useRef<HTMLDivElement>(null);

  const images = useMemo(() => {
    const raw = [
      product.imageUrl,
      ...(Array.isArray(product.gallery) ? product.gallery : []),
    ].filter((u): u is string => typeof u === 'string' && u.trim().length > 0);
    return Array.from(new Set(raw));
  }, [product.imageUrl, product.gallery]);

  const [autoIdx, setAutoIdx] = useState(0);

  useEffect(() => {
    setAutoIdx(0);
  }, [product.id]);

  useEffect(() => {
    if (images.length <= 1) return;
    const timer = setTimeout(() => {
      setAutoIdx((prev) => (prev + 1) % images.length);
    }, 3000);
    return () => clearTimeout(timer);
  }, [autoIdx, images.length]);

  const activeIdx = autoIdx;

  const hasDiscount =
    product.compareAtPrice !== null &&
    product.compareAtPrice !== undefined &&
    product.compareAtPrice > product.price;
  const discountPct = hasDiscount
    ? Math.round(((product.compareAtPrice! - product.price) / product.compareAtPrice!) * 100)
    : 0;

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    if (product.stock === 0) return;
    flyToCart(imageStageRef.current, images[activeIdx] ?? product.imageUrl);
    void addToCart(product, 1);
  };

  return (
    <div
      onMouseEnter={() => {
        if (images.length > 1) {
          setAutoIdx((prev) => (prev + 1) % images.length);
        }
      }}
      className="group flex flex-col bg-white border border-ink-100/80 hover:border-brand-600/50 hover:shadow-[0_14px_32px_rgba(44,65,82,0.09)] transition-all duration-300"
    >
      {/* Image Stage */}
      <div ref={imageStageRef} className="relative aspect-[4/4.6] overflow-hidden bg-brand-50">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <div
            className="flex h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{ transform: `translateX(-${activeIdx * 100}%)` }}
          >
            {images.map((url, idx) => (
              <img
                key={`${url}-${idx}`}
                src={resolveImageUrl(url)}
                alt={`${product.name} ${idx + 1}`}
                className={`h-full w-full shrink-0 object-cover transition-transform duration-700 ease-out ${
                  images.length === 1 ? 'group-hover:scale-[1.05]' : ''
                }`}
              />
            ))}
          </div>
        </Link>

        {/* Top Badges */}
        <div className="absolute left-0 top-3 flex flex-col gap-1 pointer-events-none">
          {product.stock === 0 ? (
            <span className="bg-ink-900 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-white">
              Sold Out
            </span>
          ) : hasDiscount ? (
            <span className="bg-brand-600 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-white">
              -{discountPct}%
            </span>
          ) : null}
        </div>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            toggleWishlist(product.id);
          }}
          className={`absolute right-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center border bg-white/90 backdrop-blur-sm transition-all duration-200 ${
            isSaved
              ? 'border-brand-600 text-brand-600 opacity-100'
              : 'border-ink-100 text-ink-500 opacity-85 group-hover:opacity-100 hover:border-brand-600 hover:text-brand-600'
          }`}
          aria-label="Toggle wishlist"
        >
          <Heart className={`h-3.5 w-3.5 transition-transform duration-200 ${isSaved ? 'fill-current scale-110' : ''}`} />
        </button>

        {/* Pagination Bars at Bottom of Image */}
        {images.length > 1 && (
          <div className="absolute bottom-3 md:bottom-11 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-2 py-1 bg-black/20 backdrop-blur-[2px]">
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setAutoIdx(idx);
                }}
                aria-label={`View image ${idx + 1}`}
                className={`h-1 transition-all duration-300 ${
                  idx === activeIdx ? 'w-5 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        )}

        {/* Desktop Slide-Up Quick Add Overlay */}
        <div className="hidden md:block absolute inset-x-0 bottom-0 z-10 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
          <button
            type="button"
            onClick={handleAdd}
            disabled={product.stock === 0}
            className="w-full flex items-center justify-center gap-2 bg-brand-600/95 backdrop-blur-sm py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {product.stock === 0 ? 'Sold Out' : 'Quick Add'}
          </button>
        </div>
      </div>

      {/* Editorial Product Meta */}
      <div className="flex flex-1 flex-col justify-between p-3.5 space-y-2.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent-dark truncate">
              {product.brand ?? product.category?.name ?? 'CURATED'}
            </span>
            {(product.reviewCount ?? 0) > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-ink-700 shrink-0">
                {product.avgRating?.toFixed(1)}
                <Star className="h-2.5 w-2.5 fill-brand-600 text-brand-600" />
              </span>
            )}
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="block text-xs sm:text-[13px] font-medium text-ink-900 group-hover:text-brand-600 line-clamp-1 transition-colors"
          >
            {product.name}
          </Link>

          <div className="flex items-baseline gap-2 pt-0.5 text-xs">
            <span className="font-bold text-ink-900">
              {formatMoney(product.price, settings.currencySymbol)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-[11px] text-ink-300 line-through">
                  {formatMoney(product.compareAtPrice!, settings.currencySymbol)}
                </span>
                <span className="text-[11px] font-semibold text-accent-dark">
                  ({discountPct}% off)
                </span>
              </>
            )}
          </div>
        </div>

        {/* Mobile Quick Add (touch devices without hover) */}
        <button
          type="button"
          onClick={handleAdd}
          disabled={product.stock === 0}
          className="md:hidden w-full flex items-center justify-center gap-1.5 bg-brand-600 py-2 text-[11px] font-semibold uppercase tracking-wider text-white hover:bg-brand-700 disabled:opacity-40 transition"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          {product.stock === 0 ? 'Sold Out' : 'Add to Bag'}
        </button>
      </div>
    </div>
  );
}
