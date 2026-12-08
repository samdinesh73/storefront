'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, Eye, Search, X } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { formatDate, formatMoney, orderStatusStyle, paymentStatusStyle } from '@/lib/format';
import { downloadOrderInvoicePdf } from '@/lib/invoice';
import { Order, OrderStatus, PaymentStatus } from '@/types';
import { useStore } from '@/context/StoreContext';

const ORDER_STATUSES: OrderStatus[] = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const PAYMENT_STATUSES: PaymentStatus[] = ['UNPAID', 'PAID', 'REFUNDED'];

export default function AdminOrdersPage() {
  const { settings, notify } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== 'ALL') qs.set('status', statusFilter);
      if (search.trim()) qs.set('search', search.trim());

      const res = await apiRequest<{ orders: Order[] }>(`/admin/orders?${qs.toString()}`);
      setOrders(res.orders);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load orders', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const updateOrder = async (
    orderId: number,
    status: OrderStatus,
    paymentStatus?: PaymentStatus
  ) => {
    try {
      await apiRequest(`/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, paymentStatus }),
      });
      notify('Order updated');
      await load();
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) =>
          prev ? { ...prev, status, ...(paymentStatus ? { paymentStatus } : {}) } : null
        );
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
          Fulfillment
        </p>
        <h1 className="font-serif text-4xl text-ink-900 mt-1">Orders</h1>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-100 bg-white p-4">
        <div className="flex flex-wrap gap-1.5">
          {['ALL', ...ORDER_STATUSES].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                statusFilter === s
                  ? 'bg-ink-900 text-white'
                  : 'bg-brand-50 text-ink-700 hover:bg-brand-100'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-300" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order #, name, email..."
            className="input-field pl-9"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-ink-100 bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-xs uppercase text-ink-300">
              <th className="p-4">Order #</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Date</th>
              <th className="p-4">Order Status</th>
              <th className="p-4">Payment</th>
              <th className="p-4 text-right">Total</th>
              <th className="p-4 text-right">Inspect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-ink-500">
                  Loading orders...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-ink-500">
                  No matching orders.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id} className="hover:bg-brand-50/40">
                  <td className="p-4 font-mono text-xs font-semibold text-ink-900">
                    {order.orderNumber}
                  </td>
                  <td className="p-4">
                    <p className="font-medium text-ink-900 text-xs">
                      {order.user?.name ?? order.shippingName}
                    </p>
                    <p className="text-[11px] text-ink-500">{order.user?.email}</p>
                  </td>
                  <td className="p-4 text-xs text-ink-500">{formatDate(order.createdAt)}</td>
                  <td className="p-4">
                    <select
                      value={order.status}
                      onChange={(e) =>
                        updateOrder(order.id, e.target.value as OrderStatus, order.paymentStatus)
                      }
                      className={`rounded-full border px-2.5 py-1 text-xs font-semibold cursor-pointer ${orderStatusStyle(
                        order.status
                      )}`}
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-4">
                    <select
                      value={order.paymentStatus}
                      onChange={(e) =>
                        updateOrder(order.id, order.status, e.target.value as PaymentStatus)
                      }
                      className={`rounded-full border px-2.5 py-1 text-xs font-semibold cursor-pointer ${paymentStatusStyle(
                        order.paymentStatus
                      )}`}
                    >
                      {PAYMENT_STATUSES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-4 text-right font-semibold text-ink-900">
                    {formatMoney(order.total, settings.currencySymbol)}
                  </td>
                  <td className="p-4 text-right space-x-1 whitespace-nowrap">
                    <button
                      onClick={() => downloadOrderInvoicePdf(order, settings)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 hover:bg-brand-50 hover:text-ink-900"
                      title="Download Invoice"
                      aria-label="Download Invoice"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setSelectedOrder(order)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 hover:bg-brand-50 hover:text-ink-900"
                      title="Inspect Order"
                      aria-label="Inspect Order"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 sm:p-8 shadow-xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-ink-100 pb-4 gap-3">
              <div>
                <p className="font-mono text-xs font-semibold text-brand-700">
                  {selectedOrder.orderNumber}
                </p>
                <h2 className="font-serif text-2xl text-ink-900">Order Details</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadOrderInvoicePdf(selectedOrder, settings)}
                  className="btn-primary py-2 px-3.5 text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  Generate Invoice
                </button>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="p-1.5 text-ink-500 hover:text-ink-900"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl bg-brand-50/70 p-4 space-y-1">
                <p className="font-semibold text-ink-900 uppercase tracking-wider">Shipping To</p>
                <p className="font-medium text-ink-900">{selectedOrder.shippingName}</p>
                <p className="text-ink-500">{selectedOrder.shippingAddress}</p>
                <p className="text-ink-500">
                  {selectedOrder.shippingCity}, {selectedOrder.shippingState}{' '}
                  {selectedOrder.shippingPostal}
                </p>
                <p className="text-ink-500">{selectedOrder.shippingCountry}</p>
                <p className="text-ink-500">{selectedOrder.shippingPhone}</p>
              </div>
              <div className="rounded-xl bg-brand-50/70 p-4 space-y-1.5">
                <p className="font-semibold text-ink-900 uppercase tracking-wider">Payment & Method</p>
                <p className="text-ink-700">Method: {selectedOrder.paymentMethod}</p>
                <p className="text-ink-700">Coupon: {selectedOrder.couponCode ?? 'None'}</p>
                {selectedOrder.notes && (
                  <p className="text-ink-700">Notes: {selectedOrder.notes}</p>
                )}
              </div>
            </div>

            <div className="divide-y divide-ink-100 max-h-60 overflow-y-auto">
              {selectedOrder.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between py-2.5 gap-3 text-sm">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={resolveImageUrl(item.productImage)}
                      alt={item.productName}
                      className="h-10 w-10 rounded-lg object-cover bg-brand-50"
                    />
                    <div className="min-w-0">
                      <p className="font-medium text-ink-900 truncate">
                        {item.productName}
                        {item.variantName ? ` (${item.variantName})` : ''}
                      </p>
                      <p className="text-xs text-ink-500">
                        {formatMoney(item.unitPrice, settings.currencySymbol)} × {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-semibold text-ink-900">
                    {formatMoney(item.lineTotal, settings.currencySymbol)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-ink-100 pt-3 space-y-1 text-sm">
              <div className="flex justify-between text-ink-500">
                <span>Subtotal</span>
                <span>{formatMoney(selectedOrder.subtotal, settings.currencySymbol)}</span>
              </div>
              {selectedOrder.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span>-{formatMoney(selectedOrder.discountAmount, settings.currencySymbol)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink-500">
                <span>Shipping & Tax</span>
                <span>
                  {formatMoney(
                    selectedOrder.shippingFee + selectedOrder.taxAmount,
                    settings.currencySymbol
                  )}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-base text-ink-900 pt-1">
                <span>Total</span>
                <span>{formatMoney(selectedOrder.total, settings.currencySymbol)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
