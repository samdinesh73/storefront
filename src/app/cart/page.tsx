'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Heart,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { resolveImageUrl } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { getCartLineKey, getCartLineOptions } from '@/lib/variants';

export default function CartPage() {
  const { user, cart, cartSubtotal, settings, updateCartQuantity, removeFromCart } = useStore();

  const freeThreshold = settings.freeShippingThreshold;
  const remainingForFree = Math.max(0, freeThreshold - cartSubtotal);
  const progress = Math.min(100, Math.round((cartSubtotal / Math.max(1, freeThreshold)) * 100));

  const { totalMrp, totalSavings } = useMemo(() => {
    let mrp = 0;
    let savings = 0;
    for (const item of cart) {
      const compare = item.product.compareAtPrice;
      const unitMrp = compare && compare > item.product.price ? compare : item.product.price;
      mrp += unitMrp * item.quantity;
      if (compare && compare > item.product.price) {
        savings += (compare - item.product.price) * item.quantity;
      }
    }
    return {
      totalMrp: Number(mrp.toFixed(2)),
      totalSavings: Number(savings.toFixed(2)),
    };
  }, [cart]);

  const estimatedShipping = remainingForFree === 0 ? 0 : settings.flatShippingFee;
  const estimatedTotal = Number((cartSubtotal + estimatedShipping).toFixed(2));

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center border border-ink-100 bg-brand-50 text-brand-600">
          <ShoppingBag className="h-7 w-7 stroke-[1.5]" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-wider text-ink-900">
          Your bag is empty
        </h1>
        <p className="text-sm text-ink-500">
          Add items to your bag to review savings and proceed to checkout.
        </p>
        <div className="flex justify-center gap-3 pt-1">
          <Link href="/shop" className="btn-primary px-8 py-3">
            Start Shopping
          </Link>
          <Link href="/wishlist" className="btn-secondary px-6 py-3">
            Add from Wishlist
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#f7f8f9] min-h-screen pb-32 md:pb-16">
      {/* Top Bag Header */}
      <div className="bg-white border-b border-ink-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/shop"
              className="inline-flex items-center justify-center text-ink-700 hover:text-brand-600"
              aria-label="Back to shop"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <h1 className="text-base sm:text-lg font-semibold text-ink-900">
              Bag{' '}
              <span className="text-xs sm:text-sm font-normal text-ink-500">
                ({cart.length} {cart.length === 1 ? 'product' : 'products'})
              </span>
            </h1>
          </div>

          <Link
            href="/wishlist"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-600 hover:underline"
          >
            <Heart className="h-4 w-4" />
            <span className="hidden sm:inline">Wishlist</span>
          </Link>
        </div>
      </div>

      {/* Address Bar (Reference Screenshot) */}
      <div className="bg-white border-b border-ink-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 min-w-0 text-ink-700">
            <MapPin className="h-4 w-4 text-brand-600 shrink-0" />
            {user ? (
              <p className="truncate">
                <strong className="text-ink-900">{user.name}</strong>
                {user.address ? (
                  <span className="text-ink-500">
                    {' '}
                    | {user.address}
                    {user.city ? `, ${user.city}` : ''}
                    {user.postalCode ? `, ${user.postalCode}` : ''}
                  </span>
                ) : (
                  <span className="text-ink-500"> | Add a default delivery address</span>
                )}
              </p>
            ) : (
              <p className="truncate text-ink-500">
                Sign in to use your saved delivery address &amp; sync bag
              </p>
            )}
          </div>

          <Link
            href={user ? '/account' : '/login?redirect=/cart'}
            className="text-xs font-semibold text-brand-600 hover:underline shrink-0"
          >
            {user ? 'Change' : 'Sign In'}
          </Link>
        </div>
      </div>

      {/* Promo Strip */}
      <div className="bg-brand-600 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="font-medium">
            {remainingForFree === 0
              ? 'Complimentary free standard shipping unlocked on this order.'
              : `Add ${formatMoney(remainingForFree, settings.currencySymbol)} more for free standard delivery.`}
          </p>
          <span className="text-[11px] uppercase tracking-wider text-brand-200">
            Codes: <strong className="font-mono text-white">WELCOME10</strong> •{' '}
            <strong className="font-mono text-white">SAVE25</strong>
          </span>
        </div>
        <div className="h-1 w-full bg-brand-700">
          <div
            className="h-full bg-accent transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Bag Item Cards */}
          <div className="lg:col-span-8 space-y-3">
            {cart.map((item) => {
              const compare = item.product.compareAtPrice;
              const hasItemDiscount = Boolean(compare && compare > item.product.price);
              const unitSaving = hasItemDiscount ? compare! - item.product.price : 0;
              const lineSaving = unitSaving * item.quantity;
              const discountPct = hasItemDiscount
                ? Math.round((unitSaving / compare!) * 100)
                : 0;
              const lineKey = getCartLineKey(item);
              const selectedOpts = getCartLineOptions(item);

              return (
                <div
                  key={`${item.productId}-${lineKey}`}
                  className="border border-ink-100 bg-white p-4 sm:p-5"
                >
                  <div className="flex gap-4">
                    {/* Left Portrait Product Image */}
                    <Link
                      href={`/products/${item.product.slug}`}
                      className="w-28 sm:w-36 aspect-[4/4.8] shrink-0 border border-ink-100 bg-brand-50 overflow-hidden"
                    >
                      <img
                        src={resolveImageUrl(item.product.imageUrl)}
                        alt={item.product.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    {/* Right Details */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold uppercase tracking-wider text-ink-900">
                              {item.product.brand ?? item.product.category?.name ?? settings.storeName}
                            </p>
                            <Link
                              href={`/products/${item.product.slug}`}
                              className="block text-sm text-ink-500 hover:text-brand-600 line-clamp-1 mt-0.5"
                            >
                              {item.product.name}
                            </Link>
                          </div>
                        </div>

                        {/* Option Pills + PRESERVED Quantity Stepper + Selling Fast */}
                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                          {selectedOpts.map((opt) => (
                            <span
                              key={`${opt.key}-${opt.value}`}
                              className="border border-ink-100 bg-brand-50 px-2.5 py-1 text-xs font-medium text-ink-900"
                            >
                              {opt.key}: <strong>{opt.value}</strong>
                            </span>
                          ))}

                          {/* Exact Preserved Quantity Stepper Design */}
                          <div className="inline-flex items-center border border-ink-100 bg-white">
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQuantity(
                                  item.productId,
                                  item.quantity - 1,
                                  item.variantId,
                                  lineKey
                                )
                              }
                              className="p-2 text-ink-700 hover:bg-brand-50"
                              aria-label="Decrease"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-9 text-center text-sm font-medium">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQuantity(
                                  item.productId,
                                  item.quantity + 1,
                                  item.variantId,
                                  lineKey
                                )
                              }
                              disabled={item.quantity >= item.product.stock}
                              className="p-2 text-ink-700 hover:bg-brand-50 disabled:opacity-40"
                              aria-label="Increase"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {item.product.stock > 0 && item.product.stock <= 10 && (
                            <span className="text-[11px] font-semibold text-rose-700">
                              Selling Fast
                            </span>
                          )}
                        </div>

                        {/* Pricing & Savings */}
                        <div className="pt-1 space-y-0.5">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-sm sm:text-base font-bold text-ink-900">
                              {formatMoney(
                                item.product.price * item.quantity,
                                settings.currencySymbol
                              )}
                            </span>
                            {hasItemDiscount && (
                              <>
                                <span className="text-xs text-ink-300 line-through">
                                  {formatMoney(
                                    compare! * item.quantity,
                                    settings.currencySymbol
                                  )}
                                </span>
                                <span className="text-xs font-semibold text-emerald-700">
                                  ({discountPct}%)
                                </span>
                              </>
                            )}
                          </div>
                          {lineSaving > 0 && (
                            <p className="text-xs font-medium text-emerald-700">
                              You save {formatMoney(lineSaving, settings.currencySymbol)}
                            </p>
                          )}
                        </div>

                        {/* Return & Standard Delivery Info */}
                        <div className="pt-1.5 space-y-1 text-xs text-ink-700">
                          <p className="flex items-center gap-1.5">
                            <Check className="h-3.5 w-3.5 text-ink-900 shrink-0" />
                            <span>30-Day Return and Exchange</span>
                          </p>
                          <p className="flex items-center gap-1.5 text-ink-500">
                            <span className="inline-flex items-center gap-1 border border-ink-100 bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-600">
                              <Truck className="h-3 w-3" /> Standard
                            </span>
                            <span>
                              {remainingForFree === 0 ? 'Free Delivery' : 'Dispatch in 24h'}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Bottom-Right Outlined Remove Button */}
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId, item.variantId, lineKey)}
                          className="inline-flex items-center gap-1.5 border border-ink-100 bg-white px-3.5 py-1.5 text-xs font-medium text-ink-900 hover:border-rose-300 hover:text-rose-700 transition"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Order Summary Column */}
          <div className="lg:col-span-4 space-y-3 lg:sticky lg:top-24">
            <div id="bag-summary" className="border border-ink-100 bg-white p-5 space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-ink-900 border-b border-ink-100 pb-3">
                Order Details
              </h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-ink-500">
                  <span>Bag Total</span>
                  <span className="text-ink-900">
                    {formatMoney(totalMrp, settings.currencySymbol)}
                  </span>
                </div>
                {totalSavings > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Bag Discount</span>
                    <span>-{formatMoney(totalSavings, settings.currencySymbol)}</span>
                  </div>
                )}
                <div className="flex justify-between text-ink-500">
                  <span>Delivery Fee</span>
                  <span className="text-ink-900">
                    {estimatedShipping === 0
                      ? 'Free'
                      : formatMoney(estimatedShipping, settings.currencySymbol)}
                  </span>
                </div>
                <div className="flex justify-between text-ink-500 text-xs">
                  <span>Estimated Tax ({settings.taxRatePercent}%)</span>
                  <span>Calculated at checkout</span>
                </div>
              </div>

              <div className="flex justify-between border-t border-ink-100 pt-3.5 text-base font-bold text-ink-900">
                <span>Order Total</span>
                <span>{formatMoney(estimatedTotal, settings.currencySymbol)}</span>
              </div>

              {totalSavings > 0 && (
                <div className="bg-emerald-50 border border-emerald-200/70 px-3 py-2 text-center text-xs font-medium text-emerald-900">
                  Cheers! You saved{' '}
                  <strong>{formatMoney(totalSavings, settings.currencySymbol)}</strong>
                </div>
              )}

              <Link href="/checkout" className="btn-primary w-full py-3.5 text-xs tracking-[0.15em]">
                Proceed to Payment
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Checkout Bar (Matches Reference) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-ink-100 bg-white shadow-[0_-4px_16px_rgba(0,0,0,0.08)]">
        {totalSavings > 0 && (
          <div className="bg-emerald-50 px-4 py-1.5 text-center text-xs font-medium text-emerald-900 border-b border-emerald-100">
            Cheers! You saved{' '}
            <strong>{formatMoney(totalSavings, settings.currencySymbol)}</strong>
          </div>
        )}
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <div>
            <p className="text-base font-bold text-ink-900">
              {formatMoney(estimatedTotal, settings.currencySymbol)}
            </p>
            <a
              href="#bag-summary"
              className="text-[11px] font-semibold text-brand-600 hover:underline"
            >
              View details
            </a>
          </div>
          <Link
            href="/checkout"
            className="flex-1 max-w-[230px] bg-ink-900 py-3.5 text-center text-xs font-semibold uppercase tracking-wider text-white hover:bg-brand-600 transition"
          >
            Proceed to Payment
          </Link>
        </div>
      </div>
    </div>
  );
}
