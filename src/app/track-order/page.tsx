'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  MapPin,
  Package,
  Search,
  ShoppingBag,
  Truck,
  XCircle,
} from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { formatDate, formatMoney, orderStatusStyle, paymentStatusStyle } from '@/lib/format';
import { Order, OrderStatus, PaymentStatus } from '@/types';
import { useStore } from '@/context/StoreContext';

interface TrackedOrder {
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  createdAt: string;
  updatedAt: string;
  shippingName: string;
  shippingCity: string;
  shippingState: string;
  shippingCountry: string;
  total: number;
  items: {
    id: number;
    productId: number;
    productName: string;
    variantName?: string | null;
    productImage: string;
    quantity: number;
    lineTotal: number;
  }[];
}

const TRACK_STEPS: {
  key: OrderStatus;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'PENDING', label: 'Order Placed', icon: CheckCircle2 },
  { key: 'PROCESSING', label: 'Processing', icon: Package },
  { key: 'SHIPPED', label: 'Shipped', icon: Truck },
  { key: 'DELIVERED', label: 'Delivered', icon: Check },
];

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialOrder = searchParams.get('order') ?? '';
  const { user, settings, notify } = useStore();

  const [orderNumber, setOrderNumber] = useState(initialOrder);
  const [contact, setContact] = useState('');
  const [tracked, setTracked] = useState<TrackedOrder | null>(null);
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  const loadOrderAuthenticated = useCallback(
    async (ordNum: string) => {
      if (!ordNum.trim()) return;
      setLoading(true);
      try {
        const res = await apiRequest<{ order: Order }>(`/orders/${encodeURIComponent(ordNum.trim())}`);
        setTracked({
          orderNumber: res.order.orderNumber,
          status: res.order.status,
          paymentStatus: res.order.paymentStatus,
          paymentMethod: res.order.paymentMethod,
          createdAt: res.order.createdAt,
          updatedAt: res.order.updatedAt,
          shippingName: res.order.shippingName,
          shippingCity: res.order.shippingCity,
          shippingState: res.order.shippingState,
          shippingCountry: res.order.shippingCountry,
          total: res.order.total,
          items: res.order.items,
        });
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Order not found', 'error');
        setTracked(null);
      } finally {
        setLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    if (!user) {
      setMyOrders([]);
      return;
    }
    apiRequest<{ orders: Order[] }>('/orders/my')
      .then((res) => setMyOrders(res.orders.slice(0, 4)))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (initialOrder) {
      setOrderNumber(initialOrder);
      if (user) {
        void loadOrderAuthenticated(initialOrder);
      }
    }
  }, [initialOrder, loadOrderAuthenticated, user]);

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNum = orderNumber.trim().toUpperCase();
    if (!cleanNum) {
      notify('Enter an order reference number', 'error');
      return;
    }

    // If user is signed in and left contact empty, look up directly from their account
    if (user && !contact.trim()) {
      await loadOrderAuthenticated(cleanNum);
      return;
    }

    if (!contact.trim()) {
      notify('Enter the email or mobile number used for this order', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest<{ tracking: TrackedOrder }>('/orders/track', {
        method: 'POST',
        body: JSON.stringify({ orderNumber: cleanNum, contact: contact.trim() }),
      });
      setTracked(res.tracking);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to locate order', 'error');
      setTracked(null);
    } finally {
      setLoading(false);
    }
  };

  const isCancelled = tracked?.status === 'CANCELLED';
  const currentStepIndex = tracked
    ? Math.max(
        0,
        TRACK_STEPS.findIndex((s) => s.key === tracked.status)
      )
    : 0;

  return (
    <div className="bg-[#f7f8f9] min-h-screen pb-20">
      {/* Header Bar */}
      <div className="bg-brand-600 text-white">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 text-center space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand-200">
            Live Order Status
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Track Your Order</h1>
          <p className="text-xs sm:text-sm text-brand-100 max-w-xl mx-auto">
            Enter your order reference number to check real-time fulfillment and delivery status.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Lookup Card */}
        <form
          onSubmit={handleTrackSubmit}
          className="border border-ink-100 bg-white p-5 sm:p-7 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className={user ? 'sm:col-span-5' : 'sm:col-span-5'}>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-700 mb-1.5">
                Order Number
              </label>
              <input
                type="text"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                placeholder="e.g. ORD-20261208-CE7XX"
                className="input-field font-mono uppercase"
              />
            </div>

            <div className="sm:col-span-5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-700 mb-1.5">
                Email or Mobile Number{' '}
                {user && <span className="font-normal text-ink-400">(optional if signed in)</span>}
              </label>
              <input
                type="text"
                required={!user}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder={user ? 'Optional for your own orders' : 'you@example.com or 9876543210'}
                className="input-field"
              />
            </div>

            <div className="sm:col-span-2">
              <button type="submit" disabled={loading} className="btn-primary w-full py-3">
                <Search className="h-3.5 w-3.5" />
                {loading ? '...' : 'Track'}
              </button>
            </div>
          </div>

          {user && myOrders.length > 0 && (
            <div className="border-t border-ink-100 pt-3.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-ink-500">Your recent orders:</span>
              {myOrders.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    setOrderNumber(o.orderNumber);
                    void loadOrderAuthenticated(o.orderNumber);
                  }}
                  className="border border-ink-100 bg-brand-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-brand-600 hover:border-brand-600 transition"
                >
                  {o.orderNumber}
                </button>
              ))}
            </div>
          )}
        </form>

        {/* Tracking Result */}
        {tracked && (
          <div className="border border-ink-100 bg-white overflow-hidden">
            <div className="bg-[#fcfcfd] border-b border-ink-100 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">
                  Tracking Reference
                </p>
                <p className="font-mono text-base font-bold text-ink-900">{tracked.orderNumber}</p>
                <p className="text-xs text-ink-500 mt-0.5">
                  Placed on {formatDate(tracked.createdAt)} • Last updated{' '}
                  {formatDate(tracked.updatedAt)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${orderStatusStyle(
                    tracked.status
                  )}`}
                >
                  {tracked.status}
                </span>
                <span
                  className={`border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${paymentStatusStyle(
                    tracked.paymentStatus
                  )}`}
                >
                  {tracked.paymentStatus}
                </span>
                <span className="text-sm font-bold text-ink-900 pl-2">
                  {formatMoney(tracked.total, settings.currencySymbol)}
                </span>
              </div>
            </div>

            {/* Stepper / Cancelled Banner */}
            {isCancelled ? (
              <div className="px-6 py-5 bg-rose-50 border-b border-rose-100 flex items-center gap-3 text-xs text-rose-900">
                <XCircle className="h-5 w-5 text-rose-700 shrink-0" />
                <span>
                  This order has been <strong>cancelled</strong>. Stock has been restored and
                  eligible payments refunded.
                </span>
              </div>
            ) : (
              <div className="px-6 py-5 border-b border-ink-100 bg-white">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {TRACK_STEPS.map((step, idx) => {
                    const completed = idx <= currentStepIndex;
                    const active = idx === currentStepIndex;
                    const StepIcon = step.icon;
                    return (
                      <div
                        key={step.key}
                        className={`border px-3.5 py-3 flex items-center gap-3 ${
                          active
                            ? 'border-brand-600 bg-white'
                            : completed
                            ? 'border-ink-100 bg-brand-50/60'
                            : 'border-ink-100 bg-white opacity-55'
                        }`}
                      >
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center border ${
                            completed
                              ? 'border-brand-600 bg-brand-600 text-white'
                              : 'border-ink-100 bg-white text-ink-400'
                          }`}
                        >
                          <StepIcon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                            Step {idx + 1}
                          </p>
                          <p className="text-xs font-bold text-ink-900 truncate">{step.label}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Destination + Items Summary */}
            <div className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border border-ink-100 bg-brand-50/50 px-4 py-3 text-xs">
                <div className="flex items-center gap-2 text-ink-700">
                  <MapPin className="h-4 w-4 text-brand-600 shrink-0" />
                  <span>
                    Shipping to <strong className="text-ink-900">{tracked.shippingName}</strong> —{' '}
                    {tracked.shippingCity}, {tracked.shippingState}, {tracked.shippingCountry}
                  </span>
                </div>
                {user && (
                  <Link
                    href={`/orders/${tracked.orderNumber}`}
                    className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-brand-600 hover:underline"
                  >
                    Full Details &amp; Invoice <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              <div className="divide-y divide-ink-100 border border-ink-100">
                {tracked.items.map((item) => (
                  <div key={item.id} className="p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={resolveImageUrl(item.productImage)}
                        alt={item.productName}
                        className="h-14 w-12 object-cover border border-ink-100 bg-brand-50 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink-900 truncate">
                          {item.productName}
                        </p>
                        <p className="text-xs text-ink-500 mt-0.5 truncate">
                          {item.variantName ? `${item.variantName} • ` : ''}
                          Qty: <strong className="text-ink-900">{item.quantity}</strong>
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-ink-900 shrink-0">
                      {formatMoney(item.lineTotal, settings.currencySymbol)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-center pt-2">
          <Link href="/shop" className="btn-secondary px-6 py-2.5 text-xs">
            <ShoppingBag className="h-3.5 w-3.5" /> Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-ink-500">Loading...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
