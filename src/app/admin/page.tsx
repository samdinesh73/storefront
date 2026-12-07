'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, DollarSign, Package, ShoppingCart, Users } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { formatDate, formatMoney, orderStatusStyle } from '@/lib/format';
import { Order, OrderStatus } from '@/types';
import { useStore } from '@/context/StoreContext';

interface DashboardData {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    activeProducts: number;
  };
  ordersByStatus: { status: OrderStatus; count: number }[];
  lowStockProducts: { id: number; name: string; sku: string; stock: number; price: number }[];
  recentOrders: Order[];
  topProducts: { productId: number; productName: string; unitsSold: number; revenue: number }[];
  salesTrend: { date: string; revenue: number }[];
}

export default function AdminDashboardPage() {
  const { settings, notify } = useStore();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<DashboardData>('/admin/dashboard');
      setData(res);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load dashboard', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const quickRestock = async (productId: number, currentStock: number) => {
    try {
      await apiRequest(`/admin/products/${productId}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ stock: currentStock + 15 }),
      });
      notify('Added +15 units to stock');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Restock failed', 'error');
    }
  };

  if (loading || !data) {
    return <div className="p-6 text-sm text-ink-500">Loading store analytics...</div>;
  }

  const maxTrend = Math.max(1, ...data.salesTrend.map((d) => d.revenue));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Control Center
          </p>
          <h1 className="font-serif text-4xl text-ink-900 mt-1">Store Overview</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/products" className="btn-secondary">
            Manage Products
          </Link>
          <Link href="/admin/orders" className="btn-primary">
            Process Orders
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Net Revenue</span>
            <DollarSign className="h-4 w-4 text-brand-600" />
          </div>
          <p className="text-3xl font-semibold text-ink-900">
            {formatMoney(data.kpis.totalRevenue, settings.currencySymbol)}
          </p>
          <p className="text-xs text-ink-500">Excludes cancelled orders</p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Orders</span>
            <ShoppingCart className="h-4 w-4 text-brand-600" />
          </div>
          <p className="text-3xl font-semibold text-ink-900">{data.kpis.totalOrders}</p>
          <p className="text-xs text-ink-500">Across all fulfillment stages</p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Customers</span>
            <Users className="h-4 w-4 text-brand-600" />
          </div>
          <p className="text-3xl font-semibold text-ink-900">{data.kpis.totalCustomers}</p>
          <p className="text-xs text-ink-500">Registered buyer accounts</p>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-ink-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Catalog SKUs</span>
            <Package className="h-4 w-4 text-brand-600" />
          </div>
          <p className="text-3xl font-semibold text-ink-900">
            {data.kpis.activeProducts}
            <span className="text-base font-normal text-ink-300"> / {data.kpis.totalProducts}</span>
          </p>
          <p className="text-xs text-ink-500">Active storefront products</p>
        </div>
      </div>

      {/* Sales Trend & Status Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-ink-100 bg-white p-6 space-y-5">
          <div>
            <h2 className="font-serif text-2xl text-ink-900">7-Day Revenue</h2>
            <p className="text-xs text-ink-500">Daily order revenue over the past week</p>
          </div>
          <div className="flex items-end gap-3 h-44 pt-4">
            {data.salesTrend.map((day) => {
              const heightPct = Math.max(6, Math.round((day.revenue / maxTrend) * 100));
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] font-medium text-ink-500">
                    {day.revenue > 0 ? formatMoney(day.revenue, settings.currencySymbol) : ''}
                  </span>
                  <div
                    className="w-full max-w-[38px] rounded-t-lg bg-brand-600 transition-all"
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="text-[11px] text-ink-500">{day.date.slice(5)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-ink-100 bg-white p-6 space-y-5">
          <h2 className="font-serif text-2xl text-ink-900">Orders by Status</h2>
          <div className="space-y-2.5">
            {data.ordersByStatus.length === 0 ? (
              <p className="text-sm text-ink-500">No orders yet.</p>
            ) : (
              data.ordersByStatus.map((row) => (
                <div
                  key={row.status}
                  className="flex items-center justify-between rounded-xl border border-ink-100 px-3.5 py-2.5"
                >
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${orderStatusStyle(
                      row.status
                    )}`}
                  >
                    {row.status}
                  </span>
                  <span className="text-sm font-semibold text-ink-900">{row.count} orders</span>
                </div>
              ))
            )}
          </div>

          {data.topProducts.length > 0 && (
            <div className="border-t border-ink-100 pt-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                Top Selling Products
              </h3>
              {data.topProducts.map((tp) => (
                <div key={tp.productId} className="flex items-center justify-between text-xs">
                  <span className="font-medium text-ink-900 truncate pr-2">{tp.productName}</span>
                  <span className="text-ink-500 shrink-0">
                    {tp.unitsSold} sold • {formatMoney(tp.revenue, settings.currencySymbol)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Low Stock & Recent Orders */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-2xl border border-ink-100 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <h2 className="font-serif text-2xl text-ink-900">Low Stock Alerts</h2>
          </div>
          {data.lowStockProducts.length === 0 ? (
            <p className="text-sm text-ink-500">All active products have healthy inventory.</p>
          ) : (
            <div className="space-y-3">
              {data.lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-ink-100 p-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink-900 truncate">{p.name}</p>
                    <p className="text-xs text-ink-500 font-mono">
                      {p.sku} • <span className="text-amber-700 font-semibold">{p.stock} left</span>
                    </p>
                  </div>
                  <button
                    onClick={() => quickRestock(p.id, p.stock)}
                    className="btn-secondary py-1.5 px-3 text-xs shrink-0"
                  >
                    +15 Stock
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-ink-100 bg-white p-6 space-y-4 overflow-x-auto">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl text-ink-900">Recent Orders</h2>
            <Link href="/admin/orders" className="text-xs font-semibold text-brand-700 hover:underline">
              View all
            </Link>
          </div>

          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-xs uppercase text-ink-300">
                <th className="py-2 pr-3">Order</th>
                <th className="py-2 pr-3">Customer</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {data.recentOrders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 pr-3 font-mono text-xs font-semibold text-ink-900">
                    {o.orderNumber}
                  </td>
                  <td className="py-3 pr-3 text-xs text-ink-700">{o.user?.name ?? o.shippingName}</td>
                  <td className="py-3 pr-3">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${orderStatusStyle(
                        o.status
                      )}`}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td className="py-3 pr-3 text-xs text-ink-500">{formatDate(o.createdAt)}</td>
                  <td className="py-3 text-right font-semibold text-ink-900">
                    {formatMoney(o.total, settings.currencySymbol)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
