'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { resolveImageUrl } from '@/lib/api';
import { formatMoney } from '@/lib/format';

export default function CartPage() {
  const { cart, cartSubtotal, settings, updateCartQuantity, removeFromCart } = useStore();

  const freeThreshold = settings.freeShippingThreshold;
  const remainingForFree = Math.max(0, freeThreshold - cartSubtotal);
  const progress = Math.min(100, Math.round((cartSubtotal / Math.max(1, freeThreshold)) * 100));

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="font-serif text-3xl text-ink-900">Your bag is empty</h1>
        <p className="text-sm text-ink-500">
          Discover curated electronics, workspace tools, and home essentials in our catalog.
        </p>
        <Link href="/shop" className="btn-primary">
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <h1 className="font-serif text-4xl text-ink-900">Shopping Bag</h1>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-8 space-y-4">
          {/* Free shipping progress */}
          <div className="rounded-2xl border border-ink-100 bg-white p-4 space-y-2">
            <p className="text-xs font-medium text-ink-700">
              {remainingForFree === 0
                ? 'You have unlocked complimentary standard shipping!'
                : `Add ${formatMoney(remainingForFree, settings.currencySymbol)} more to unlock free shipping.`}
            </p>
            <div className="h-2 w-full rounded-full bg-brand-50 overflow-hidden">
              <div
                className="h-full rounded-full bg-brand-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {cart.map((item) => (
            <div
              key={`${item.productId}-${item.variantId ?? 'default'}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-ink-100 bg-white p-4"
            >
              <div className="flex items-center gap-4">
                <Link href={`/products/${item.product.slug}`} className="shrink-0">
                  <img
                    src={resolveImageUrl(item.product.imageUrl)}
                    alt={item.product.name}
                    className="h-20 w-20 object-cover bg-brand-50 border border-ink-100"
                  />
                </Link>
                <div>
                  <Link
                    href={`/products/${item.product.slug}`}
                    className="font-semibold text-ink-900 hover:text-brand-700"
                  >
                    {item.product.name}
                  </Link>
                  {item.variant && (
                    <p className="text-xs font-medium text-brand-600 mt-0.5">
                      Option: {item.variant.name}
                    </p>
                  )}
                  <p className="text-xs text-ink-500 mt-0.5">
                    {formatMoney(item.product.price, settings.currencySymbol)} each
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4">
                <div className="inline-flex items-center border border-ink-100">
                  <button
                    onClick={() =>
                      updateCartQuantity(item.productId, item.quantity - 1, item.variantId)
                    }
                    className="p-2 text-ink-700 hover:bg-brand-50"
                    aria-label="Decrease"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-9 text-center text-sm font-medium">{item.quantity}</span>
                  <button
                    onClick={() =>
                      updateCartQuantity(item.productId, item.quantity + 1, item.variantId)
                    }
                    disabled={item.quantity >= item.product.stock}
                    className="p-2 text-ink-700 hover:bg-brand-50 disabled:opacity-40"
                    aria-label="Increase"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <span className="w-24 text-right font-semibold text-ink-900">
                  {formatMoney(item.product.price * item.quantity, settings.currencySymbol)}
                </span>

                <button
                  onClick={() => removeFromCart(item.productId, item.variantId)}
                  className="p-2 text-ink-300 hover:text-rose-600 transition"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-4 rounded-2xl border border-ink-100 bg-white p-6 space-y-5 sticky top-24">
          <h2 className="font-serif text-2xl text-ink-900">Order Summary</h2>
          <div className="space-y-2.5 text-sm border-b border-ink-100 pb-4">
            <div className="flex justify-between text-ink-500">
              <span>Subtotal</span>
              <span className="font-medium text-ink-900">
                {formatMoney(cartSubtotal, settings.currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between text-ink-500">
              <span>Estimated Shipping</span>
              <span className="font-medium text-ink-900">
                {remainingForFree === 0
                  ? 'Free'
                  : formatMoney(settings.flatShippingFee, settings.currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between text-ink-500">
              <span>Tax ({settings.taxRatePercent}%)</span>
              <span>Calculated at checkout</span>
            </div>
          </div>

          <Link href="/checkout" className="btn-primary w-full py-3">
            Proceed to Checkout
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
