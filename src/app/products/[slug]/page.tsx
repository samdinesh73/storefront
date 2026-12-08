'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  ImagePlus,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { formatDate, formatMoney } from '@/lib/format';
import { flyToCart } from '@/lib/flyToCart';
import { Product, ProductVariant } from '@/types';
import { useStore } from '@/context/StoreContext';
import { ProductCard } from '@/components/ProductCard';

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const { addToCart, toggleWishlist, wishlistIds, user, settings, notify } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [selectedByGroup, setSelectedByGroup] = useState<Record<string, number>>({});
  const [lastSelectedGroup, setLastSelectedGroup] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState<string>('');
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<'details' | 'shipping' | 'returns' | null>(
    'details'
  );

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewImages, setReviewImages] = useState<string[]>([]);
  const [uploadingReviewImages, setUploadingReviewImages] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const showcaseRef = useRef<HTMLDivElement>(null);
  const reviewFileInputRef = useRef<HTMLInputElement>(null);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ product: Product; related: Product[] }>(
        `/products/${params.slug}`
      );
      setProduct(res.product);
      const activeVariants = (res.product.variants ?? []).filter((v) => v.isActive);
      const initialMap: Record<string, number> = {};
      for (const v of activeVariants) {
        const entries =
          v.attributes && Object.keys(v.attributes).length > 0
            ? Object.entries(v.attributes)
            : [['Option', v.name]];
        for (const [groupKey] of entries) {
          if (initialMap[groupKey] === undefined) {
            initialMap[groupKey] = v.id;
          } else {
            const current = activeVariants.find((x) => x.id === initialMap[groupKey]);
            if (current && current.stock < 1 && v.stock > 0) {
              initialMap[groupKey] = v.id;
            }
          }
        }
      }
      const firstGroup = Object.keys(initialMap)[0] ?? null;
      setSelectedByGroup(initialMap);
      setLastSelectedGroup(firstGroup);
      const firstVariant = firstGroup
        ? activeVariants.find((v) => v.id === initialMap[firstGroup]) ?? null
        : null;
      setActiveImage(firstVariant?.imageUrl || res.product.imageUrl);
      setRelated(res.related);
    } catch {
      setProduct(null);
    } finally {
      setLoading(false);
    }
  }, [params.slug]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const handleReviewImagesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;

    const remaining = Math.max(0, 5 - reviewImages.length);
    if (remaining === 0) {
      notify('You can attach up to 5 photos per review', 'error');
      return;
    }

    const selectedFiles = files.slice(0, remaining);
    const formData = new FormData();
    for (const file of selectedFiles) {
      formData.append('images', file);
    }

    setUploadingReviewImages(true);
    try {
      const res = await apiRequest<{ urls: string[] }>('/products/reviews/upload', {
        method: 'POST',
        body: formData,
      });
      setReviewImages((prev) => [...prev, ...res.urls].slice(0, 5));
      if (files.length > remaining) {
        notify(`Attached ${res.urls.length} photo(s) (maximum 5 per review)`);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to upload review photos', 'error');
    } finally {
      setUploadingReviewImages(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    try {
      await apiRequest(`/products/${product.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          rating,
          comment,
          images: reviewImages,
        }),
      });
      notify('Review submitted');
      setComment('');
      setReviewImages([]);
      await loadProduct();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const copyCoupon = (code: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code);
    }
    notify(`Copied code ${code}`);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-square bg-brand-50 animate-pulse" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-6 w-32 bg-brand-50 animate-pulse" />
            <div className="h-10 w-3/4 bg-brand-50 animate-pulse" />
            <div className="h-8 w-40 bg-brand-50 animate-pulse" />
            <div className="h-32 w-full bg-brand-50 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center space-y-4">
        <h1 className="text-2xl font-semibold text-ink-900">Product not found</h1>
        <Link href="/shop" className="btn-primary">
          Return to Catalog
        </Link>
      </div>
    );
  }

  const activeVariants: ProductVariant[] = (product.variants ?? []).filter((v) => v.isActive);

  // Partition variations by attribute group (e.g. Color, Size, Weight)
  const variationGroups: {
    key: string;
    options: { value: string; variant: ProductVariant }[];
  }[] = [];
  const groupIndexMap = new Map<string, number>();

  for (const v of activeVariants) {
    const entries =
      v.attributes && Object.keys(v.attributes).length > 0
        ? Object.entries(v.attributes)
        : [['Option', v.name]];

    for (const [groupKey, rawVal] of entries) {
      const value = String(rawVal || v.name);
      if (!groupIndexMap.has(groupKey)) {
        groupIndexMap.set(groupKey, variationGroups.length);
        variationGroups.push({ key: groupKey, options: [] });
      }
      const group = variationGroups[groupIndexMap.get(groupKey)!];
      if (!group.options.some((opt) => opt.value.toLowerCase() === value.toLowerCase())) {
        group.options.push({ value, variant: v });
      }
    }
  }

  // Resolve selected variant per partition
  const selectedVariantByGroup: Record<string, ProductVariant> = {};
  for (const group of variationGroups) {
    const chosenId = selectedByGroup[group.key];
    const match =
      group.options.find((o) => o.variant.id === chosenId)?.variant ??
      group.options[0]?.variant;
    if (match) selectedVariantByGroup[group.key] = match;
  }

  // If a combined multi-attribute variant matches all chosen group values, prefer it;
  // otherwise use the most recently clicked group's variant.
  const combinedMatch =
    variationGroups.length > 1
      ? activeVariants.find((v) => {
        if (!v.attributes) return false;
        return variationGroups.every((g) => {
          const chosenOpt = g.options.find(
            (o) => o.variant.id === selectedVariantByGroup[g.key]?.id
          );
          return (
            chosenOpt &&
            String(v.attributes?.[g.key] ?? '').toLowerCase() ===
            chosenOpt.value.toLowerCase()
          );
        });
      })
      : undefined;

  const primaryGroupKey =
    (lastSelectedGroup && selectedVariantByGroup[lastSelectedGroup]
      ? lastSelectedGroup
      : variationGroups[0]?.key) ?? null;

  const selectedVariant: ProductVariant | null =
    combinedMatch ??
    (primaryGroupKey ? selectedVariantByGroup[primaryGroupKey] : null) ??
    activeVariants[0] ??
    null;

  const selectedOptionsForCart = variationGroups
    .map((group) => {
      const chosen = selectedVariantByGroup[group.key];
      const opt = chosen
        ? group.options.find((o) => o.variant.id === chosen.id)
        : group.options[0];
      if (!opt) return null;
      return {
        key: group.key,
        value: opt.value,
        variantId: combinedMatch ? combinedMatch.id : opt.variant.id,
      };
    })
    .filter((o): o is { key: string; value: string; variantId: number } => o !== null);

  const selectedVariantsForCart: ProductVariant[] = combinedMatch
    ? [combinedMatch]
    : Array.from(
      new Map(
        variationGroups
          .map((g) => selectedVariantByGroup[g.key])
          .filter((v): v is ProductVariant => Boolean(v))
          .map((v) => [v.id, v])
      ).values()
    );

  const displayPrice = selectedVariant ? selectedVariant.price : product.price;
  const displayCompareAt = selectedVariant
    ? selectedVariant.compareAtPrice ?? null
    : product.compareAtPrice ?? null;
  const displayStock =
    selectedVariantsForCart.length > 0
      ? Math.min(...selectedVariantsForCart.map((v) => v.stock))
      : product.stock;
  const displaySku = selectedVariant ? selectedVariant.sku : product.sku;

  const getVariantImages = (v?: ProductVariant | null): string[] =>
    v
      ? Array.from(
        new Set(
          [
            v.imageUrl,
            ...(Array.isArray(v.gallery) ? v.gallery : []),
          ].filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        )
      )
      : [];

  // Check active group's variant images first; if none, preserve images from any other selected group (e.g. Color)
  const orderedSelectedVariants = [
    selectedVariant,
    ...Object.values(selectedVariantByGroup),
  ].filter((v): v is ProductVariant => Boolean(v));

  const variantImages =
    orderedSelectedVariants.map(getVariantImages).find((imgs) => imgs.length > 0) ?? [];

  const mainProductImages = Array.from(
    new Set(
      [
        product.imageUrl,
        ...(Array.isArray(product.gallery) ? product.gallery : []),
      ].filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
    )
  );

  // If the selected variation has its own images, show ONLY those variation images;
  // otherwise fall back to the main product images.
  const galleryUrls = variantImages.length > 0 ? variantImages : mainProductImages;
  const currentImg = galleryUrls.includes(activeImage) ? activeImage : galleryUrls[0];
  const currentIdx = Math.max(0, galleryUrls.indexOf(currentImg));

  const isSaved = wishlistIds.includes(product.id);
  const hasDiscount =
    displayCompareAt !== null &&
    displayCompareAt !== undefined &&
    displayCompareAt > displayPrice;
  const discountPct = hasDiscount
    ? Math.round(((displayCompareAt! - displayPrice) / displayCompareAt!) * 100)
    : 0;

  const reviews = product.reviews ?? [];
  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => r.rating === star).length,
  }));

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
        {/* Crisp Retail Breadcrumbs */}
        <nav className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-wider text-ink-500">
          <Link href="/" className="hover:text-brand-600">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-brand-600">
            Shop
          </Link>
          {product.category && (
            <>
              <span>/</span>
              <Link
                href={`/shop?category=${product.category.slug}`}
                className="hover:text-brand-600"
              >
                {product.category.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-ink-900 font-medium truncate max-w-[240px]">
            {product.name}
          </span>
        </nav>

        {/* Main Product Section */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Left: Vertical Thumbnails + Showcase Image */}
          <div className="lg:col-span-7 flex flex-col-reverse md:flex-row gap-3">
            {galleryUrls.length > 1 && (
              <div className="flex md:flex-col gap-2.5 overflow-x-auto md:w-20 shrink-0">
                {galleryUrls.map((url, idx) => {
                  const selected = currentImg === url;
                  return (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() => setActiveImage(url)}
                      className={`w-16 h-20 md:w-20 md:h-24 shrink-0 border bg-brand-50 overflow-hidden transition ${selected
                        ? 'border-brand-600 ring-1 ring-brand-600'
                        : 'border-ink-100 opacity-75 hover:opacity-100'
                        }`}
                    >
                      <img
                        src={resolveImageUrl(url)}
                        alt={`${product.name} view ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}

            <div
              ref={showcaseRef}
              className="relative flex-1 bg-brand-50 border border-ink-100 aspect-[4/4.3] overflow-hidden group"
              onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchStartX === null || galleryUrls.length <= 1) return;
                const delta = e.changedTouches[0].clientX - touchStartX;
                if (Math.abs(delta) > 40) {
                  const nextIdx =
                    delta < 0
                      ? (currentIdx + 1) % galleryUrls.length
                      : (currentIdx - 1 + galleryUrls.length) % galleryUrls.length;
                  setActiveImage(galleryUrls[nextIdx]);
                }
                setTouchStartX(null);
              }}
            >
              <div
                className="flex h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
                style={{ transform: `translateX(-${currentIdx * 100}%)` }}
              >
                {galleryUrls.map((url, idx) => (
                  <img
                    key={`${url}-${idx}`}
                    src={resolveImageUrl(url)}
                    alt={`${product.name} ${idx + 1}`}
                    className="h-full w-full shrink-0 object-cover"
                  />
                ))}
              </div>

              {hasDiscount && (
                <span className="absolute left-0 top-4 bg-brand-600 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-white">
                  {discountPct}% OFF
                </span>
              )}

              {galleryUrls.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const prev =
                        (currentIdx - 1 + galleryUrls.length) % galleryUrls.length;
                      setActiveImage(galleryUrls[prev]);
                    }}
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center bg-white/90 border border-ink-100 text-brand-600 opacity-0 group-hover:opacity-100 transition"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = (currentIdx + 1) % galleryUrls.length;
                      setActiveImage(galleryUrls[next]);
                    }}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center bg-white/90 border border-ink-100 text-brand-600 opacity-0 group-hover:opacity-100 transition"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <span className="absolute bottom-3 right-3 bg-white/90 border border-ink-100 px-2.5 py-0.5 text-[11px] font-medium text-ink-700">
                    {currentIdx + 1} / {galleryUrls.length}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Right: Sticky Purchase Column */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
            <div className="space-y-2 border-b border-ink-100 pb-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent-dark">
                  {product.brand ?? product.category?.name ?? 'COLLECTION'}
                </span>
                <span className="text-[11px] font-mono text-ink-300">
                  SKU {displaySku}
                </span>
              </div>

              <h1 className="text-2xl sm:text-[26px] font-semibold text-ink-900 leading-snug">
                {product.name}
              </h1>

              {(product.reviewCount ?? 0) > 0 && (
                <a
                  href="#reviews"
                  className="inline-flex items-center gap-2 border border-ink-100 bg-brand-50 px-2.5 py-1 text-xs font-medium text-ink-900 hover:border-brand-600 transition"
                >
                  <span className="inline-flex items-center gap-1 font-semibold">
                    {product.avgRating?.toFixed(1)}
                    <Star className="h-3 w-3 fill-brand-600 text-brand-600" />
                  </span>
                  <span className="text-ink-300">|</span>
                  <span className="text-ink-500">{product.reviewCount} Ratings</span>
                </a>
              )}
            </div>

            {/* Pricing */}
            <div className="space-y-1">
              <div className="flex items-baseline gap-3">
                <span className="text-2xl sm:text-3xl font-bold text-ink-900">
                  {formatMoney(displayPrice, settings.currencySymbol)}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-sm text-ink-300 line-through">
                      MRP {formatMoney(displayCompareAt!, settings.currencySymbol)}
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider text-accent-dark">
                      ({discountPct}% OFF)
                    </span>
                  </>
                )}
              </div>
              <p className="text-[11px] text-ink-500">
                Inclusive of standard pricing •{' '}
                {displayStock > 0 ? (
                  <span className="text-brand-600 font-semibold">
                    In Stock ({displayStock} left)
                  </span>
                ) : (
                  <span className="text-rose-700 font-semibold">Out of Stock</span>
                )}
              </p>
            </div>

            {/* Partitioned Product Variations Selectors */}
            {variationGroups.length > 0 && (
              <div className="space-y-4 border-t border-ink-100 pt-4">
                {variationGroups.map((group) => {
                  const activeForGroup = selectedVariantByGroup[group.key];
                  const selectedOpt = group.options.find(
                    (o) => o.variant.id === activeForGroup?.id
                  );
                  return (
                    <div key={group.key} className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold uppercase tracking-wider text-ink-900">
                          Select {group.key}
                        </span>
                        {selectedOpt && (
                          <span className="text-ink-500 font-medium">{selectedOpt.value}</span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {group.options.map((opt) => {
                          const isSelected = activeForGroup?.id === opt.variant.id;
                          const out = opt.variant.stock < 1;
                          return (
                            <button
                              key={`${group.key}-${opt.value}-${opt.variant.id}`}
                              type="button"
                              onClick={() => {
                                setSelectedByGroup((prev) => ({
                                  ...prev,
                                  [group.key]: opt.variant.id,
                                }));
                                setLastSelectedGroup(group.key);
                                setQty(1);
                                const clickedImgs = getVariantImages(opt.variant);
                                if (clickedImgs.length > 0) {
                                  setActiveImage(clickedImgs[0]);
                                }
                              }}
                              className={`border px-3.5 py-2 text-xs transition ${isSelected
                                ? 'border-brand-600 bg-brand-600 text-white font-semibold'
                                : out
                                  ? 'border-ink-100 bg-brand-50 text-ink-300 line-through'
                                  : 'border-ink-100 bg-white text-ink-900 hover:border-brand-600'
                                }`}
                            >
                              <span>{opt.value}</span>
                              {/* <span
                                className={`ml-1.5 text-[11px] ${
                                  isSelected ? 'text-brand-100' : 'text-ink-500'
                                }`}
                              >
                                {formatMoney(opt.variant.price, settings.currencySymbol)}
                              </span> */}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* AJIO-style Coupon Offer Callout */}
            <div className="border border-dashed border-brand-600/50 bg-brand-50/70 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Tag className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                  <span className="text-ink-700 truncate">
                    Extra 10% off above {settings.currencySymbol}50 with{' '}
                    <strong className="font-mono text-ink-900">WELCOME10</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyCoupon('WELCOME10')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-brand-600 hover:underline shrink-0"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs border-t border-ink-100 pt-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Tag className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                  <span className="text-ink-700 truncate">
                    Flat {settings.currencySymbol}25 off above {settings.currencySymbol}150 with{' '}
                    <strong className="font-mono text-ink-900">SAVE25</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyCoupon('SAVE25')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-brand-600 hover:underline shrink-0"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
              </div>
            </div>

            {/* Quantity & Sharp Action Stack */}
            <div className="space-y-3">
              <div className="flex items-stretch gap-3">
                <div className="inline-flex items-center border border-ink-100 bg-white">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="px-3.5 py-3 text-ink-700 hover:bg-brand-50 transition"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-semibold text-ink-900">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(Math.max(1, displayStock), q + 1))}
                    className="px-3.5 py-3 text-ink-700 hover:bg-brand-50 transition"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (displayStock > 0) {
                      flyToCart(showcaseRef.current, currentImg);
                      void addToCart(product, qty, selectedVariant, {
                        selectedVariants: selectedVariantsForCart,
                        selectedOptions: selectedOptionsForCart,
                        imageUrl: variantImages[0] ?? galleryUrls[0] ?? product.imageUrl,
                      });
                    }
                  }}
                  disabled={displayStock === 0}
                  className="btn-primary flex-1 py-3.5 text-xs tracking-[0.18em]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {displayStock === 0 ? 'Sold Out' : 'Add to Bag'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className={`w-full inline-flex items-center justify-center gap-2 border px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] transition ${isSaved
                  ? 'border-brand-600 bg-brand-50 text-brand-600'
                  : 'border-ink-900 bg-white text-ink-900 hover:bg-brand-50'
                  }`}
              >
                <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                {isSaved ? 'Saved in Wishlist' : 'Save to Wishlist'}
              </button>
            </div>

            {/* Structured Product Accordions */}
            <div className="divide-y divide-ink-100 border-t border-b border-ink-100">
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccordion((prev) => (prev === 'details' ? null : 'details'))
                  }
                  className="w-full flex items-center justify-between py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-ink-900"
                >
                  <span>Product Details</span>
                  <ChevronDown
                    className={`h-4 w-4 text-ink-500 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${openAccordion === 'details' ? 'rotate-180' : ''
                      }`}
                  />
                </button>
                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${openAccordion === 'details'
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0'
                    }`}
                >
                  <div className="overflow-hidden">
                    <div className="pb-4 space-y-3 text-xs text-ink-700 leading-relaxed">
                      <p>{product.description}</p>
                      <ul className="space-y-1 text-ink-500 pt-1">
                        <li>• Department: {product.category?.name ?? 'General'}</li>
                        {product.brand && <li>• Brand: {product.brand}</li>}
                        <li>• Product Code: {displaySku}</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccordion((prev) => (prev === 'shipping' ? null : 'shipping'))
                  }
                  className="w-full flex items-center justify-between py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-ink-900"
                >
                  <span className="inline-flex items-center gap-2">
                    <Truck className="h-4 w-4 text-brand-600" />
                    Delivery &amp; Shipping
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-ink-500 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${openAccordion === 'shipping' ? 'rotate-180' : ''
                      }`}
                  />
                </button>
                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${openAccordion === 'shipping'
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0'
                    }`}
                >
                  <div className="overflow-hidden">
                    <div className="pb-4 text-xs text-ink-500 leading-relaxed space-y-1">
                      <p>
                        Complimentary free shipping on orders over{' '}
                        <strong className="text-ink-900">
                          {settings.currencySymbol}
                          {settings.freeShippingThreshold.toFixed(0)}
                        </strong>
                        .
                      </p>
                      <p>
                        Standard flat shipping fee is{' '}
                        {settings.currencySymbol}
                        {settings.flatShippingFee.toFixed(2)}.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccordion((prev) => (prev === 'returns' ? null : 'returns'))
                  }
                  className="w-full flex items-center justify-between py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-ink-900"
                >
                  <span className="inline-flex items-center gap-2">
                    <RotateCcw className="h-4 w-4 text-brand-600" />
                    Returns &amp; Warranty
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-ink-500 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${openAccordion === 'returns' ? 'rotate-180' : ''
                      }`}
                  />
                </button>
                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${openAccordion === 'returns'
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0'
                    }`}
                >
                  <div className="overflow-hidden">
                    <div className="pb-4 text-xs text-ink-500 leading-relaxed space-y-1">
                      <p>30-day return policy and instant self-cancellation for pending orders.</p>
                      <p className="inline-flex items-center gap-1.5 text-ink-700 pt-1">
                        <ShieldCheck className="h-3.5 w-3.5 text-brand-600" /> 100% genuine quality
                        backed by 2-year warranty.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Structured Ratings & Reviews */}
        <section id="reviews" className="border-t border-ink-100 pt-12 space-y-8">
          <div className="flex items-center gap-4">
            <div className="h-px flex-1 bg-ink-100" />
            <h2 className="text-sm sm:text-base font-bold uppercase tracking-[0.2em] text-brand-600">
              Customer Ratings &amp; Reviews
            </h2>
            <div className="h-px flex-1 bg-ink-100" />
          </div>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
            <div className="lg:col-span-5 space-y-6">
              {/* Rating Breakdown Card */}
              <div className="border border-ink-100 bg-brand-50/50 p-6 space-y-4">
                <div className="flex items-baseline gap-3">
                  <span className="text-4xl font-bold text-ink-900">
                    {(product.avgRating ?? 0).toFixed(1)}
                  </span>
                  <span className="text-xs text-ink-500 uppercase tracking-wider">
                    out of 5 ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
                  </span>
                </div>

                <div className="space-y-2">
                  {ratingCounts.map((row) => {
                    const pct =
                      reviews.length > 0 ? Math.round((row.count / reviews.length) * 100) : 0;
                    return (
                      <div key={row.star} className="flex items-center gap-3 text-xs">
                        <span className="w-8 font-medium text-ink-700">{row.star} ★</span>
                        <div className="flex-1 h-1.5 bg-ink-100">
                          <div
                            className="h-full bg-brand-600"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-8 text-right text-ink-500">{row.count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {user ? (
                <form
                  onSubmit={handleReviewSubmit}
                  className="border border-ink-100 bg-white p-5 space-y-4"
                >
                  <h3 className="text-xs font-bold uppercase tracking-wider text-ink-900">
                    Write a Review
                  </h3>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-0.5"
                      >
                        <Star
                          className={`h-5 w-5 ${star <= rating
                            ? 'fill-brand-600 text-brand-600'
                            : 'text-ink-300'
                            }`}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share how it fits into your setup..."
                    className="input-field"
                  />

                  {/* Review Photos Upload */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] uppercase tracking-wider">
                      <span className="font-semibold text-ink-700">
                        Add Photos (Optional)
                      </span>
                      <span className="text-ink-400">{reviewImages.length} / 5</span>
                    </div>

                    <input
                      ref={reviewFileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleReviewImagesUpload}
                      className="hidden"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      {reviewImages.map((imgUrl, idx) => (
                        <div
                          key={`${imgUrl}-${idx}`}
                          className="relative h-16 w-16 border border-ink-100 bg-brand-50 overflow-hidden group"
                        >
                          <img
                            src={resolveImageUrl(imgUrl)}
                            alt={`Review photo ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setReviewImages((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label="Remove photo"
                            className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center bg-ink-900/80 text-white hover:bg-rose-700 transition"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}

                      {reviewImages.length < 5 && (
                        <button
                          type="button"
                          onClick={() => reviewFileInputRef.current?.click()}
                          disabled={uploadingReviewImages}
                          className="flex h-16 w-16 flex-col items-center justify-center gap-1 border border-dashed border-ink-200 bg-brand-50/40 text-ink-600 hover:border-brand-600 hover:text-brand-600 disabled:opacity-50 transition"
                        >
                          <ImagePlus className="h-4 w-4" />
                          <span className="text-[10px] font-semibold uppercase tracking-wider">
                            {uploadingReviewImages ? '...' : 'Add'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submittingReview || uploadingReviewImages}
                    className="btn-primary w-full py-3"
                  >
                    {submittingReview
                      ? 'Submitting...'
                      : uploadingReviewImages
                      ? 'Uploading Photos...'
                      : 'Submit Review'}
                  </button>
                </form>
              ) : (
                <div className="border border-ink-100 bg-white p-5 text-xs text-ink-500">
                  <Link href={`/login?redirect=/products/${product.slug}`} className="font-semibold text-brand-600 underline">
                    Sign in
                  </Link>{' '}
                  to rate or review this product.
                </div>
              )}
            </div>

            <div className="lg:col-span-7 divide-y divide-ink-100 border-t border-b border-ink-100">
              {reviews.length === 0 ? (
                <p className="py-8 text-sm text-ink-500">
                  No customer reviews yet. Be the first to review this piece.
                </p>
              ) : (
                reviews.map((rev) => (
                  <div key={rev.id} className="py-5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex items-center gap-1 bg-brand-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                          {rev.rating} ★
                        </span>
                        <span className="text-sm font-semibold text-ink-900">{rev.user.name}</span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-ink-500">
                          <Check className="h-3 w-3 text-brand-600" /> Verified Buyer
                        </span>
                      </div>
                      <span className="text-xs text-ink-300">{formatDate(rev.createdAt)}</span>
                    </div>
                    {rev.comment && (
                      <p className="text-sm text-ink-700 leading-relaxed">{rev.comment}</p>
                    )}
                    {Array.isArray(rev.images) && rev.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {rev.images.map((imgUrl, idx) => (
                          <button
                            key={`${rev.id}-img-${idx}`}
                            type="button"
                            onClick={() => setLightboxImage(imgUrl)}
                            className="h-16 w-16 sm:h-20 sm:w-20 border border-ink-100 bg-brand-50 overflow-hidden hover:border-brand-600 transition"
                            aria-label={`View review image ${idx + 1}`}
                          >
                            <img
                              src={resolveImageUrl(imgUrl)}
                              alt={`Customer review photo ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Review Photo Lightbox */}
        {lightboxImage && (
          <div
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-2xl w-full bg-white border border-ink-100 p-2"
            >
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Close image preview"
                className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center bg-ink-900 text-white hover:bg-brand-600 transition"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={resolveImageUrl(lightboxImage)}
                alt="Customer review photo preview"
                className="max-h-[80vh] w-full object-contain bg-brand-50"
              />
            </div>
          </div>
        )}

        {/* Related Products */}
        {related.length > 0 && (
          <section className="space-y-6 pt-4">
            <div className="flex items-center gap-4">
              <div className="h-px flex-1 bg-ink-100" />
              <h2 className="text-sm sm:text-base font-bold uppercase tracking-[0.2em] text-brand-600">
                More From This Collection
              </h2>
              <div className="h-px flex-1 bg-ink-100" />
            </div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
