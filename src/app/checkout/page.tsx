'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Tag } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { apiRequest } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { Order } from '@/types';

export default function CheckoutPage() {
  const router = useRouter();
  const { user, authLoading, cart, cartSubtotal, settings, clearCart, notify } = useStore();

  const [shippingName, setShippingName] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingState, setShippingState] = useState('');
  const [shippingPostal, setShippingPostal] = useState('');
  const [shippingCountry, setShippingCountry] = useState('United States');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'CARD_SIMULATED' | 'BANK_TRANSFER'>('CARD_SIMULATED');
  const [notes, setNotes] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    description?: string | null;
  } | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    if (user) {
      setShippingName((v) => v || user.name || '');
      setShippingPhone((v) => v || user.phone || '');
      setShippingAddress((v) => v || user.address || '');
      setShippingCity((v) => v || user.city || '');
      setShippingState((v) => v || user.state || '');
      setShippingPostal((v) => v || user.postalCode || '');
      setShippingCountry((v) => v || user.country || 'United States');
    }
  }, [user]);

  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const discountedSubtotal = Math.max(0, cartSubtotal - discountAmount);
  const shippingFee =
    discountedSubtotal >= settings.freeShippingThreshold ? 0 : settings.flatShippingFee;
  const taxAmount = Number(((discountedSubtotal * settings.taxRatePercent) / 100).toFixed(2));
  const total = Number((discountedSubtotal + shippingFee + taxAmount).toFixed(2));

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    setValidatingCoupon(true);
    try {
      const res = await apiRequest<{
        coupon: { code: string; discountAmount: number; description?: string | null };
      }>('/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponInput.trim(), subtotal: cartSubtotal }),
      });
      setAppliedCoupon(res.coupon);
      notify(`Coupon ${res.coupon.code} applied`);
    } catch (err) {
      setAppliedCoupon(null);
      notify(err instanceof Error ? err.message : 'Invalid coupon', 'error');
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlacingOrder(true);
    try {
      const res = await apiRequest<{ order: Order }>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          shippingName,
          shippingPhone,
          shippingAddress,
          shippingCity,
          shippingState,
          shippingPostal,
          shippingCountry,
          paymentMethod,
          couponCode: appliedCoupon?.code ?? null,
          notes: notes || null,
        }),
      });
      await clearCart();
      notify(`Order ${res.order.orderNumber} confirmed!`);
      router.push(`/orders/${res.order.orderNumber}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to place order', 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (authLoading) {
    return <div className="mx-auto max-w-4xl p-12 text-sm text-ink-500">Loading checkout...</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-5">
        <Lock className="mx-auto h-10 w-10 text-brand-700" />
        <h1 className="font-serif text-3xl text-ink-900">Sign in to complete checkout</h1>
        <p className="text-sm text-ink-500">
          Your shopping bag items will automatically sync to your account once you sign in.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/login?redirect=/checkout" className="btn-primary">
            Sign In
          </Link>
          <Link href="/register?redirect=/checkout" className="btn-secondary">
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl text-ink-900">Your bag is empty</h1>
        <Link href="/shop" className="btn-primary">
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <h1 className="font-serif text-4xl text-ink-900">Checkout</h1>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-ink-100 bg-white p-6 space-y-4">
            <h2 className="font-serif text-2xl text-ink-900">Shipping Information</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">Full Name</label>
                <input
                  required
                  value={shippingName}
                  onChange={(e) => setShippingName(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">Phone Number</label>
                <input
                  required
                  value={shippingPhone}
                  onChange={(e) => setShippingPhone(e.target.value)}
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink-700 mb-1">Street Address</label>
                <input
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">City</label>
                <input
                  required
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">State / Province</label>
                <input
                  required
                  value={shippingState}
                  onChange={(e) => setShippingState(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">Postal Code</label>
                <input
                  required
                  value={shippingPostal}
                  onChange={(e) => setShippingPostal(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">Country</label>
                <input
                  required
                  value={shippingCountry}
                  onChange={(e) => setShippingCountry(e.target.value)}
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink-700 mb-1">Delivery Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-ink-100 bg-white p-6 space-y-4">
            <h2 className="font-serif text-2xl text-ink-900">Payment Method</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { id: 'CARD_SIMULATED', label: 'Card Payment', desc: 'Instant paid status' },
                { id: 'COD', label: 'Cash on Delivery', desc: 'Pay upon arrival' },
                { id: 'BANK_TRANSFER', label: 'Bank Transfer', desc: 'Manual confirmation' },
              ].map((method) => (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => setPaymentMethod(method.id as typeof paymentMethod)}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    paymentMethod === method.id
                      ? 'border-ink-900 bg-brand-50'
                      : 'border-ink-100 hover:border-brand-300'
                  }`}
                >
                  <p className="text-sm font-semibold text-ink-900">{method.label}</p>
                  <p className="text-xs text-ink-500 mt-0.5">{method.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-5 rounded-2xl border border-ink-100 bg-white p-6 space-y-5 sticky top-24">
          <h2 className="font-serif text-2xl text-ink-900">Your Order</h2>

          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div
                key={`${item.productId}-${item.variantId ?? 'default'}`}
                className="flex items-center justify-between text-sm"
              >
                <div className="min-w-0 pr-3">
                  <p className="font-medium text-ink-900 truncate">
                    {item.product.name}
                    {item.variant ? ` (${item.variant.name})` : ''}
                  </p>
                  <p className="text-xs text-ink-500">Qty {item.quantity}</p>
                </div>
                <span className="font-medium text-ink-900">
                  {formatMoney(item.product.price * item.quantity, settings.currencySymbol)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-ink-100 pt-4 space-y-2">
            <label className="block text-xs font-semibold text-ink-700">Promo / Coupon Code</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-300" />
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="WELCOME10 or SAVE25"
                  className="input-field pl-9 uppercase"
                />
              </div>
              <button
                type="button"
                onClick={applyCoupon}
                disabled={validatingCoupon}
                className="btn-secondary"
              >
                {validatingCoupon ? '...' : 'Apply'}
              </button>
            </div>
            {appliedCoupon && (
              <p className="text-xs text-emerald-700 font-medium">
                Applied {appliedCoupon.code}: -{formatMoney(appliedCoupon.discountAmount, settings.currencySymbol)}
              </p>
            )}
          </div>

          <div className="space-y-2 border-t border-ink-100 pt-4 text-sm">
            <div className="flex justify-between text-ink-500">
              <span>Subtotal</span>
              <span>{formatMoney(cartSubtotal, settings.currencySymbol)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({appliedCoupon?.code})</span>
                <span>-{formatMoney(discountAmount, settings.currencySymbol)}</span>
              </div>
            )}
            <div className="flex justify-between text-ink-500">
              <span>Shipping</span>
              <span>
                {shippingFee === 0 ? 'Free' : formatMoney(shippingFee, settings.currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between text-ink-500">
              <span>Tax ({settings.taxRatePercent}%)</span>
              <span>{formatMoney(taxAmount, settings.currencySymbol)}</span>
            </div>
            <div className="flex justify-between border-t border-ink-100 pt-3 text-base font-semibold text-ink-900">
              <span>Total</span>
              <span>{formatMoney(total, settings.currencySymbol)}</span>
            </div>
          </div>

          <button type="submit" disabled={placingOrder} className="btn-primary w-full py-3.5">
            {placingOrder ? 'Placing Order...' : `Place Order • ${formatMoney(total, settings.currencySymbol)}`}
          </button>
        </div>
      </form>
    </div>
  );
}
