'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { formatDate, formatMoney, orderStatusStyle, paymentStatusStyle } from '@/lib/format';
import { Order } from '@/types';
import { useStore } from '@/context/StoreContext';

export default function OrderDetailPage() {
  const params = useParams<{ orderNumber: string }>();
  const { settings, notify } = useStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ order: Order }>(`/orders/${params.orderNumber}`);
      setOrder(res.order);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [params.orderNumber]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      await apiRequest(`/orders/${order.orderNumber}/cancel`, { method: 'PATCH' });
      notify('Order cancelled and stock restored');
      await loadOrder();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to cancel order', 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return <div className="mx-auto max-w-4xl p-10 text-sm text-ink-500">Loading order details...</div>;
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl text-ink-900">Order not found</h1>
        <Link href="/orders" className="btn-primary">
          Back to Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <Link
        href="/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-900"
      >
        <ArrowLeft className="h-4 w-4" /> All Orders
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-ink-100 bg-white p-6">
        <div>
          <p className="font-mono text-sm font-semibold text-brand-700">{order.orderNumber}</p>
          <h1 className="font-serif text-3xl text-ink-900 mt-1">Order Confirmation</h1>
          <p className="text-xs text-ink-500 mt-1">Placed on {formatDate(order.createdAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${orderStatusStyle(
              order.status
            )}`}
          >
            {order.status}
          </span>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${paymentStatusStyle(
              order.paymentStatus
            )}`}
          >
            {order.paymentStatus}
          </span>
          {order.status === 'PENDING' && (
            <button
              onClick={handleCancel}
              disabled={cancelling}
              className="btn-secondary text-rose-700 border-rose-200 hover:bg-rose-50 py-1.5 px-3 text-xs"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="md:col-span-7 rounded-2xl border border-ink-100 bg-white p-6 space-y-4">
          <h2 className="font-serif text-2xl text-ink-900">Items</h2>
          <div className="divide-y divide-ink-100">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-3 gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={resolveImageUrl(item.productImage)}
                    alt={item.productName}
                    className="h-14 w-14 rounded-xl object-cover bg-brand-50 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink-900 truncate">
                      {item.productName}
                      {item.variantName ? ` (${item.variantName})` : ''}
                    </p>
                    <p className="text-xs text-ink-500">
                      {formatMoney(item.unitPrice, settings.currencySymbol)} × {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-semibold text-ink-900">
                  {formatMoney(item.lineTotal, settings.currencySymbol)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="md:col-span-5 space-y-6">
          <div className="rounded-2xl border border-ink-100 bg-white p-6 space-y-3 text-sm">
            <h2 className="font-serif text-xl text-ink-900">Shipping Address</h2>
            <p className="font-medium text-ink-900">{order.shippingName}</p>
            <p className="text-ink-500">{order.shippingAddress}</p>
            <p className="text-ink-500">
              {order.shippingCity}, {order.shippingState} {order.shippingPostal}
            </p>
            <p className="text-ink-500">{order.shippingCountry}</p>
            <p className="text-ink-500">{order.shippingPhone}</p>
          </div>

          <div className="rounded-2xl border border-ink-100 bg-white p-6 space-y-2 text-sm">
            <h2 className="font-serif text-xl text-ink-900 mb-2">Totals</h2>
            <div className="flex justify-between text-ink-500">
              <span>Subtotal</span>
              <span>{formatMoney(order.subtotal, settings.currencySymbol)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({order.couponCode})</span>
                <span>-{formatMoney(order.discountAmount, settings.currencySymbol)}</span>
              </div>
            )}
            <div className="flex justify-between text-ink-500">
              <span>Shipping</span>
              <span>
                {order.shippingFee === 0
                  ? 'Free'
                  : formatMoney(order.shippingFee, settings.currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between text-ink-500">
              <span>Tax</span>
              <span>{formatMoney(order.taxAmount, settings.currencySymbol)}</span>
            </div>
            <div className="flex justify-between border-t border-ink-100 pt-2 text-base font-semibold text-ink-900">
              <span>Total</span>
              <span>{formatMoney(order.total, settings.currencySymbol)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
