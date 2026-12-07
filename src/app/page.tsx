'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, RefreshCw, ShieldCheck, ShoppingBag } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { Category, Product } from '@/types';
import { ProductCard } from '@/components/ProductCard';
import { useStore } from '@/context/StoreContext';

const HERO_SLIDES = [
  {
    eyebrow: 'SEASON EDIT',
    title: 'THE ESSENTIAL HARDWARE SALE',
    subtitle: 'Up to 20% off studio acoustics, titanium wearables, and workspace pieces.',
    ctaLabel: 'SHOP THE EDIT',
    ctaHref: '/shop?featured=true',
    image: '/images/products/headphones.svg',
    dark: true,
  },
  {
    eyebrow: 'NEW ARRIVALS',
    title: 'WORKSPACE & DESK ARCHITECTURE',
    subtitle: 'Mechanical keyboards and counterbalanced lighting built for daily focus.',
    ctaLabel: 'EXPLORE WORKSPACE',
    ctaHref: '/shop?category=workspace',
    image: '/images/products/keyboard.svg',
    dark: false,
  },
  {
    eyebrow: 'ATELIER NORD',
    title: 'FULL-GRAIN CARRY & LIVING',
    subtitle: 'Hand-finished leather totes and precision pour-over vessels.',
    ctaLabel: 'SHOP CARRY & HOME',
    ctaHref: '/shop?category=carry-leather',
    image: '/images/products/tote-bag.svg',
    dark: true,
  },
];

export default function HomePage() {
  const { settings } = useStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [latest, setLatest] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const [catRes, featRes, latestRes] = await Promise.all([
          apiRequest<{ categories: Category[] }>('/categories'),
          apiRequest<{ products: Product[] }>('/products?featured=true&limit=4'),
          apiRequest<{ products: Product[] }>('/products?limit=8'),
        ]);
        setCategories(catRes.categories);
        setFeatured(featRes.products);
        setLatest(latestRes.products);
      } catch {
        // Backend may not be running yet
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [paused]);

  return (
    <div className="bg-white">
      {/* Full-Width Retail Hero Carousel */}
      <section
        className="relative border-b border-ink-100 overflow-hidden"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchStartX === null) return;
          const delta = e.changedTouches[0].clientX - touchStartX;
          if (Math.abs(delta) > 45) {
            setSlideIdx((prev) =>
              delta < 0
                ? (prev + 1) % HERO_SLIDES.length
                : (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
            );
          }
          setTouchStartX(null);
        }}
      >
        <div
          className="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
          style={{ transform: `translateX(-${slideIdx * 100}%)` }}
        >
          {HERO_SLIDES.map((slide) => (
            <div
              key={slide.title}
              className={`w-full shrink-0 ${
                slide.dark ? 'bg-brand-600 text-white' : 'bg-brand-50 text-ink-900'
              }`}
            >
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-12 items-center min-h-[380px] sm:min-h-[430px] py-10 gap-8">
                  <div className="md:col-span-7 space-y-5 md:pl-8">
                    <p
                      className={`text-xs font-semibold uppercase tracking-[0.25em] ${
                        slide.dark ? 'text-accent' : 'text-brand-600'
                      }`}
                    >
                      {slide.eyebrow}
                    </p>
                    <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] uppercase">
                      {slide.title}
                    </h1>
                    <p
                      className={`max-w-lg text-sm sm:text-base ${
                        slide.dark ? 'text-brand-100' : 'text-ink-500'
                      }`}
                    >
                      {slide.subtitle}
                    </p>
                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      <Link
                        href={slide.ctaHref}
                        className={`inline-block px-7 py-3 text-xs font-semibold uppercase tracking-widest transition ${
                          slide.dark
                            ? 'bg-white text-brand-600 hover:bg-brand-100'
                            : 'bg-brand-600 text-white hover:bg-brand-700'
                        }`}
                      >
                        {slide.ctaLabel}
                      </Link>
                      <Link
                        href="/shop"
                        className={`inline-block border px-6 py-3 text-xs font-semibold uppercase tracking-widest transition ${
                          slide.dark
                            ? 'border-white/50 text-white hover:bg-white/10'
                            : 'border-brand-600 text-brand-600 hover:bg-brand-100'
                        }`}
                      >
                        VIEW ALL
                      </Link>
                    </div>
                  </div>

                  <div className="md:col-span-5 flex justify-center">
                    <div className="w-64 h-64 sm:w-80 sm:h-80 bg-white border border-ink-100 p-4">
                      <img
                        src={slide.image}
                        alt={slide.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Left / Right Arrows */}
        <button
          type="button"
          onClick={() =>
            setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
          }
          aria-label="Previous slide"
          className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 items-center justify-center bg-white/90 border border-ink-100 text-brand-600 hover:bg-white transition"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
          aria-label="Next slide"
          className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 items-center justify-center bg-white/90 border border-ink-100 text-brand-600 hover:bg-white transition"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Bottom Progress Indicators */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              onClick={() => setSlideIdx(idx)}
              aria-label={`Slide ${idx + 1}`}
              className={`h-1 transition-all ${
                idx === slideIdx ? 'w-8 bg-accent' : 'w-4 bg-ink-300/60'
              }`}
            />
          ))}
        </div>
      </section>

      {/* Bank / Coupon Offer Strip */}
      <section className="border-b border-ink-100 bg-brand-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-ink-100 text-center">
            <div className="py-3.5 px-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                CODE: WELCOME10
              </p>
              <p className="text-xs text-ink-500 mt-0.5">
                Flat 10% Off on orders above {settings.currencySymbol}50
              </p>
            </div>
            <div className="py-3.5 px-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                CODE: SAVE25
              </p>
              <p className="text-xs text-ink-500 mt-0.5">
                Save {settings.currencySymbol}25 on orders above {settings.currencySymbol}150
              </p>
            </div>
            <div className="py-3.5 px-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                COMPLIMENTARY DELIVERY
              </p>
              <p className="text-xs text-ink-500 mt-0.5">
                Free standard shipping over {settings.currencySymbol}
                {settings.freeShippingThreshold.toFixed(0)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Shop By Category */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-px flex-1 bg-ink-100" />
          <h2 className="text-sm sm:text-base font-bold uppercase tracking-[0.2em] text-brand-600">
            Shop By Category
          </h2>
          <div className="h-px flex-1 bg-ink-100" />
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="group relative border border-ink-100 bg-brand-50 overflow-hidden"
            >
              <div className="aspect-[4/4] overflow-hidden">
                <img
                  src={resolveImageUrl(cat.imageUrl)}
                  alt={cat.name}
                  className="h-full w-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                />
              </div>
              <div className="bg-brand-600 px-4 py-3 text-white flex items-center justify-between">
                <div>
                  <h3 className="text-xs sm:text-sm font-semibold uppercase tracking-wider">
                    {cat.name}
                  </h3>
                  <p className="text-[11px] text-brand-200">
                    {cat._count?.products ?? 0} Styles
                  </p>
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-accent">
                  Shop
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Edit */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-px flex-1 bg-ink-100" />
          <h2 className="text-sm sm:text-base font-bold uppercase tracking-[0.2em] text-brand-600">
            Featured Edit
          </h2>
          <div className="h-px flex-1 bg-ink-100" />
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-80 bg-brand-50 animate-pulse" />
            ))}
          </div>
        ) : featured.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="border border-ink-100 bg-brand-50 p-8 text-center text-sm text-ink-500">
            Connect MySQL and start the backend API to display products from{' '}
            <code className="font-mono text-ink-900">ecommerce_store</code>.
          </div>
        )}
      </section>

      {/* Mid-Page Monochrome Editorial Strip */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="bg-brand-600 text-white p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-accent">
              LIMITED TIME OFFER
            </p>
            <h3 className="text-xl sm:text-2xl font-bold uppercase tracking-wide">
              GET {settings.currencySymbol}25 OFF ORDERS OVER {settings.currencySymbol}150
            </h3>
            <p className="text-xs sm:text-sm text-brand-200">
              Apply coupon <span className="font-mono font-bold text-white">SAVE25</span> at checkout.
            </p>
          </div>
          <Link
            href="/shop"
            className="shrink-0 bg-white px-7 py-3 text-xs font-semibold uppercase tracking-widest text-brand-600 hover:bg-brand-100 transition"
          >
            SHOP NOW
          </Link>
        </div>
      </section>

      {/* New Arrivals Grid */}
      {latest.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-center gap-4">
            <div className="h-px flex-1 bg-ink-100" />
            <h2 className="text-sm sm:text-base font-bold uppercase tracking-[0.2em] text-brand-600">
              Fresh Arrivals
            </h2>
            <div className="h-px flex-1 bg-ink-100" />
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {latest.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <div className="text-center pt-4">
            <Link href="/shop" className="btn-secondary px-10 py-3">
              View All Products
            </Link>
          </div>
        </section>
      )}

      {/* AJIO-Style 3-Column Trust Bar */}
      <section className="mt-16 border-t border-b border-ink-100 bg-brand-50">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3 text-center">
            <div className="flex flex-col items-center gap-2.5">
              <RefreshCw className="h-7 w-7 text-brand-600 stroke-[1.5]" />
              <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
                Easy Exchange &amp; Cancel
              </p>
              <p className="text-xs text-ink-500 max-w-xs">
                Instant self-serve cancellation for pending orders directly from your order page.
              </p>
            </div>
            <div className="flex flex-col items-center gap-2.5">
              <ShoppingBag className="h-7 w-7 text-brand-600 stroke-[1.5]" />
              <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
                100% Handpicked
              </p>
              <p className="text-xs text-ink-500 max-w-xs">
                Curated hardware, workspace tools, and leather carry goods inspected before dispatch.
              </p>
            </div>
            <div className="flex flex-col items-center gap-2.5">
              <ShieldCheck className="h-7 w-7 text-brand-600 stroke-[1.5]" />
              <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
                Assured Quality
              </p>
              <p className="text-xs text-ink-500 max-w-xs">
                Direct warranty coverage and verified customer product ratings.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
