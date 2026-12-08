'use client';

import React, { useMemo, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CreditCard,
  Download,
  Package,
  ShoppingBag,
} from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { formatDate, formatMoney, orderStatusStyle, paymentStatusStyle } from '@/lib/format';
import { downloadOrderInvoicePdf } from '@/lib/invoice';
import { Order, OrderStatus } from '@/types';
import { useStore } from '@/context/StoreContext';

const STATUS_FILTERS: { key: 'ALL' | OrderStatus; label: string }[] = [
  { key: 'ALL', label: 'All Orders' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'PROCESSING', label: 'Processing' },
  { key: 'SHIPPED', label: 'Shipped' },
  { key: 'DELIVERED', label: 'Delivered' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

function formatPaymentMethodLabel(method: string): string {
  switch (method) {
    case 'RAZORPAY':
      return 'Razorpay Online';
    case 'COD':
      return 'Cash on Delivery';
    case 'BANK_TRANSFER':
      return 'Bank Transfer';
    case 'CARD_SIMULATED':
      return 'Card Payment';
    default:
      return method;
  }
}

export default function OrdersPage() {
  const { user, authLoading, settings } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    apiRequest<{ orders: Order[] }>('/orders/my')
      .then((res) => setOrders(res.orders))
      .catch(() => { })
      .finally(() => setLoading(false));
  }, [user]);

  const filteredOrders = useMemo(
    () =>
      statusFilter === 'ALL'
        ? orders
        : orders.filter((o) => o.status === statusFilter),
    [orders, statusFilter]
  );

  if (authLoading || loading) {
    return (
      <div className="bg-[#f7f8f9] min-h-screen py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="h-24 bg-white border border-ink-100 animate-pulse" />
          <div className="h-44 bg-white border border-ink-100 animate-pulse" />
          <div className="h-44 bg-white border border-ink-100 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center border border-ink-100 bg-brand-50 text-brand-600">
          <Package className="h-7 w-7 stroke-[1.5]" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-wider text-ink-900">
          Sign in to view your orders
        </h1>
        <p className="text-sm text-ink-500">
          Track active shipments, download invoices, and review past purchases.
        </p>
        <div className="pt-1">
          <Link href="/login?redirect=/orders" className="btn-primary px-8 py-3">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#f7f8f9] min-h-screen pb-16">
      {/* Top Page Header Bar */}
      <div className="bg-white border-b border-ink-100">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/account"
              className="inline-flex items-center justify-center text-ink-700 hover:text-brand-600 transition"
              aria-label="Back to account"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-600">
                Account • Track &amp; Manage
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-ink-900 mt-0.5">
                Order History{' '}
                <span className="text-sm font-normal text-ink-500">
                  ({orders.length} {orders.length === 1 ? 'order' : 'orders'})
                </span>
              </h1>
            </div>
          </div>

          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-600 hover:underline"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Continue Shopping
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-5">
        {/* Status Filter Strip */}
        {orders.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {STATUS_FILTERS.map((f) => {
              const count =
                f.key === 'ALL'
                  ? orders.length
                  : orders.filter((o) => o.status === f.key).length;
              if (f.key !== 'ALL' && count === 0) return null;
              const active = statusFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatusFilter(f.key)}
                  className={`border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider transition ${active
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-ink-100 bg-white text-ink-700 hover:border-brand-600'
                    }`}
                >
                  {f.label} ({count})
                </button>
              );
            })}
          </div>
        )}

        {orders.length === 0 ? (
          <div className="border border-ink-100 bg-white p-14 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center border border-ink-100 bg-brand-50 text-brand-600">
              <Package className="h-6 w-6 stroke-[1.5]" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-bold uppercase tracking-wider text-ink-900">
                No orders yet
              </p>
              <p className="text-xs text-ink-500">
                Once you place an order, it will appear here for tracking and invoice downloads.
              </p>
            </div>
            <Link href="/shop" className="btn-primary px-8 py-3 inline-flex">
              Explore Products
            </Link>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="border border-ink-100 bg-white p-10 text-center space-y-3">
            <p className="text-sm font-medium text-ink-700">
              No orders matching status &ldquo;{statusFilter}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className="btn-secondary py-2 px-5 text-xs"
            >
              Show All Orders
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);
              const previewItems = order.items.slice(0, 3);
              const extraCount = order.items.length - previewItems.length;

              return (
                <div
                  key={order.id}
                  className="border border-ink-100 bg-white hover:border-brand-600/50 transition"
                >
                  {/* Order Top Meta Strip */}
                  <div className="bg-[#fcfcfd] border-b border-ink-100 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">
                          Order ID
                        </p>
                        <Link
                          href={`/orders/${order.orderNumber}`}
                          className="font-mono text-sm font-bold text-ink-900 hover:text-brand-600 transition"
                        >
                          {order.orderNumber}
                        </Link>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">
                          Placed On
                        </p>
                        <p className="text-xs font-medium text-ink-700">
                          {formatDate(order.createdAt)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">
                          Payment
                        </p>
                        <p className="inline-flex items-center gap-1 text-xs font-medium text-ink-700">
                          <CreditCard className="h-3 w-3 text-brand-600" />
                          {formatPaymentMethodLabel(order.paymentMethod)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${orderStatusStyle(
                          order.status
                        )}`}
                      >
                        {order.status}
                      </span>
                      <span
                        className={`border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${paymentStatusStyle(
                          order.paymentStatus
                        )}`}
                      >
                        {order.paymentStatus}
                      </span>
                      <span className="text-base font-bold text-ink-900 pl-2">
                        {formatMoney(order.total, settings.currencySymbol)}
                      </span>
                    </div>
                  </div>

                  {/* Items Preview List */}
                  <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-3 flex-1 min-w-0">
                      {previewItems.map((item) => (
                        <div key={item.id} className="flex items-center gap-3.5 min-w-0">
                          <Link
                            href={`/orders/${order.orderNumber}`}
                            className="w-12 h-14 shrink-0 border border-ink-100 bg-brand-50 overflow-hidden"
                          >
                            <img
                              src={resolveImageUrl(item.productImage)}
                              alt={item.productName}
                              className="h-full w-full object-cover"
                            />
                          </Link>
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/orders/${order.orderNumber}`}
                              className="text-sm font-semibold text-ink-900 hover:text-brand-600 transition truncate block"
                            >
                              {item.productName}
                            </Link>
                            <p className="text-xs text-ink-500 mt-0.5 truncate">
                              {item.variantName ? `${item.variantName} • ` : ''}
                              Qty: <strong className="text-ink-900">{item.quantity}</strong> •{' '}
                              {formatMoney(item.lineTotal, settings.currencySymbol)}
                            </p>
                          </div>
                        </div>
                      ))}

                      {extraCount > 0 && (
                        <p className="text-xs font-medium text-brand-600">
                          + {extraCount} more {extraCount === 1 ? 'product' : 'products'} in this
                          order
                        </p>
                      )}
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-ink-100">
                      <span className="text-xs text-ink-500 sm:hidden">
                        {totalUnits} {totalUnits === 1 ? 'item' : 'items'}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => downloadOrderInvoicePdf(order, settings)}
                          className="btn-secondary py-2 px-3.5 text-[11px]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Invoice
                        </button>
                        <Link
                          href={`/orders/${order.orderNumber}`}
                          className="btn-primary py-2 px-4 text-[11px]"
                        >
                          View Details
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
