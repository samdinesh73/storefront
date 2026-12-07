'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Package } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { formatDate, formatMoney, orderStatusStyle, paymentStatusStyle } from '@/lib/format';
import { Order } from '@/types';
import { useStore } from '@/context/StoreContext';

export default function OrdersPage() {
  const { user, authLoading, settings } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    apiRequest<{ orders: Order[] }>('/orders/my')
      .then((res) => setOrders(res.orders))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  if (authLoading || loading) {
    return <div className="mx-auto max-w-5xl p-10 text-sm text-ink-500">Loading your orders...</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl text-ink-900">Sign in to view your orders</h1>
        <Link href="/login?redirect=/orders" className="btn-primary">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Account</p>
        <h1 className="font-serif text-4xl text-ink-900 mt-1">Order History</h1>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-ink-100 bg-white p-14 text-center space-y-4">
          <Package className="mx-auto h-10 w-10 text-ink-300" />
          <p className="text-base font-medium text-ink-900">You haven&apos;t placed any orders yet</p>
          <Link href="/shop" className="btn-primary">
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.orderNumber}`}
              className="block rounded-2xl border border-ink-100 bg-white p-5 hover:border-brand-300 hover:shadow-sm transition"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-sm font-semibold text-ink-900">{order.orderNumber}</p>
                  <p className="text-xs text-ink-500 mt-0.5">
                    Placed on {formatDate(order.createdAt)} • {order.items.length} item(s)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${orderStatusStyle(
                      order.status
                    )}`}
                  >
                    {order.status}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${paymentStatusStyle(
                      order.paymentStatus
                    )}`}
                  >
                    {order.paymentStatus}
                  </span>
                  <span className="text-base font-semibold text-ink-900 ml-2">
                    {formatMoney(order.total, settings.currencySymbol)}
                  </span>
                  <ArrowRight className="h-4 w-4 text-ink-300" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
