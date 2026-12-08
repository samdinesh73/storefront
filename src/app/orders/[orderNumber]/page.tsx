'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  CreditCard,
  Download,
  Mail,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Truck,
  XCircle,
} from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { formatDate, formatMoney, orderStatusStyle, paymentStatusStyle } from '@/lib/format';
import { downloadOrderInvoicePdf } from '@/lib/invoice';
import { Order, OrderStatus } from '@/types';
import { useStore } from '@/context/StoreContext';

const ORDER_STEPS: { key: OrderStatus; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'PENDING', label: 'Order Placed', icon: CheckCircle2 },
  { key: 'PROCESSING', label: 'Processing', icon: Package },
  { key: 'SHIPPED', label: 'Shipped', icon: Truck },
  { key: 'DELIVERED', label: 'Delivered', icon: Check },
];

function parseVariantBadges(variantName?: string | null): { key?: string; value: string }[] {
  if (!variantName || !variantName.trim()) return [];
  return variantName
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const colonIdx = part.indexOf(':');
      if (colonIdx > 0) {
        return {
          key: part.slice(0, colonIdx).trim(),
          value: part.slice(colonIdx + 1).trim(),
        };
      }
      return { value: part };
    });
}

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
    return (
      <div className="bg-[#f7f8f9] min-h-screen py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="h-36 bg-white border border-ink-100 animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 h-72 bg-white border border-ink-100 animate-pulse" />
            <div className="lg:col-span-4 h-72 bg-white border border-ink-100 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center border border-ink-100 bg-brand-50 text-brand-600">
          <Package className="h-7 w-7 stroke-[1.5]" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-wider text-ink-900">
          Order not found
        </h1>
        <p className="text-sm text-ink-500">
          We couldn&apos;t locate this order under your account.
        </p>
        <div className="pt-1">
          <Link href="/orders" className="btn-primary px-8 py-3">
            Back to Orders
          </Link>
        </div>
      </div>
    );
  }

  const isCancelled = order.status === 'CANCELLED';
  const currentStepIndex = Math.max(
    0,
    ORDER_STEPS.findIndex((s) => s.key === order.status)
  );
  const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const firstName = order.shippingName.trim().split(/\s+/)[0] || 'Customer';

  return (
    <div className="bg-[#f7f8f9] min-h-screen pb-16">
      {/* Top Utility Navigation Bar */}
      <div className="bg-white border-b border-ink-100">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-700 hover:text-brand-600 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            All Orders
          </Link>

          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-600 hover:underline"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Continue Shopping
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Premium Confirmation Hero Card */}
        <div className="border border-ink-100 bg-white overflow-hidden">
          <div className="bg-brand-600 text-white px-6 py-6 sm:px-8 sm:py-7 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            <div className="flex items-start gap-4">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center border ${isCancelled
                  ? 'border-rose-300/40 bg-rose-500/20 text-rose-100'
                  : 'border-white/25 bg-white/10 text-white'
                  }`}
              >
                {isCancelled ? (
                  <XCircle className="h-5 w-5" />
                ) : (
                  <CheckCircle2 className="h-5 w-5" />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-200">
                  {isCancelled ? 'Order Cancelled' : 'Order Confirmed'}
                </p>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {isCancelled
                    ? `Order ${order.orderNumber} was cancelled`
                    : `Thank you for your order, ${firstName}`}
                </h1>
                <p className="text-xs text-brand-100">
                  {isCancelled
                    ? 'Inventory for this order has been restored and no further items will be dispatched.'
                    : `Placed on ${formatDate(order.createdAt)} • Confirmation sent to your account`}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:items-end gap-1 border-t border-white/15 pt-4 md:border-t-0 md:pt-0 shrink-0">
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-200">
                Order ID
              </span>
              <span className="font-mono text-sm sm:text-base font-bold tracking-wider bg-white/10 border border-white/20 px-3 py-1">
                {order.orderNumber}
              </span>
            </div>
          </div>

          {/* Statuses + Action Strip */}
          <div className="px-6 py-4 sm:px-8 flex flex-wrap items-center justify-between gap-4 border-b border-ink-100 bg-white">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${orderStatusStyle(
                  order.status
                )}`}
              >
                {order.status}
              </span>
              <span
                className={`border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${paymentStatusStyle(
                  order.paymentStatus
                )}`}
              >
                {order.paymentStatus}
              </span>
              <span className="inline-flex items-center gap-1.5 border border-ink-100 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-ink-700">
                <CreditCard className="h-3 w-3 text-brand-600" />
                {formatPaymentMethodLabel(order.paymentMethod)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => downloadOrderInvoicePdf(order, settings)}
                className="btn-primary py-2 px-4 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Download Invoice
              </button>
              {order.status === 'PENDING' && (
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={cancelling}
                  className="inline-flex items-center justify-center gap-2 border border-rose-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-rose-700 hover:bg-rose-50 disabled:opacity-50 transition"
                >
                  {cancelling ? 'Cancelling...' : 'Cancel Order'}
                </button>
              )}
            </div>
          </div>

          {/* Fulfillment Stepper */}
          {!isCancelled && (
            <div className="px-6 py-5 sm:px-8 bg-[#fcfcfd]">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {ORDER_STEPS.map((step, idx) => {
                  const completed = idx <= currentStepIndex;
                  const active = idx === currentStepIndex;
                  const StepIcon = step.icon;
                  return (
                    <div
                      key={step.key}
                      className={`relative border px-3.5 py-3 flex items-center gap-3 transition ${active
                        ? 'border-brand-600 bg-white'
                        : completed
                          ? 'border-ink-100 bg-brand-50/60'
                          : 'border-ink-100 bg-white opacity-55'
                        }`}
                    >
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center border ${completed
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
        </div>

        {/* Main 12-Column Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left: Ordered Items */}
          <div className="lg:col-span-8 border border-ink-100 bg-white">
            <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
              <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-ink-900">
                Items Ordered
              </h2>
              <span className="text-xs text-ink-500">
                {totalUnits} {totalUnits === 1 ? 'item' : 'items'}
              </span>
            </div>

            <div className="divide-y divide-ink-100">
              {order.items.map((item) => {
                const badges = parseVariantBadges(item.variantName);
                return (
                  <div
                    key={item.id}
                    className="p-5 flex items-start justify-between gap-4 hover:bg-[#fcfcfd] transition"
                  >
                    <div className="flex items-start gap-4 min-w-0 flex-1">
                      <Link
                        href={`/products/${item.productId}`}
                        className="w-20 h-24 sm:w-24 sm:h-28 shrink-0 border border-ink-100 bg-brand-50 overflow-hidden"
                      >
                        <img
                          src={resolveImageUrl(item.productImage)}
                          alt={item.productName}
                          className="h-full w-full object-cover"
                        />
                      </Link>

                      <div className="min-w-0 flex-1 space-y-2">
                        <div>
                          <Link
                            href={`/products/${item.productId}`}
                            className="text-sm sm:text-base font-semibold text-ink-900 hover:text-brand-600 transition line-clamp-2"
                          >
                            {item.productName}
                          </Link>
                          <p className="text-xs text-ink-500 mt-1">
                            Unit Price: {formatMoney(item.unitPrice, settings.currencySymbol)} • Qty{' '}
                            <strong className="text-ink-900">{item.quantity}</strong>
                          </p>
                        </div>

                        {badges.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {badges.map((badge, bIdx) => (
                              <span
                                key={`${badge.key ?? 'opt'}-${badge.value}-${bIdx}`}
                                className="border border-ink-100 bg-brand-50 px-2.5 py-0.5 text-[11px] font-medium text-ink-900"
                              >
                                {badge.key ? (
                                  <>
                                    {badge.key}: <strong>{badge.value}</strong>
                                  </>
                                ) : (
                                  badge.value
                                )}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-sm sm:text-base font-bold text-ink-900">
                        {formatMoney(item.lineTotal, settings.currencySymbol)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Summary & Shipping Details */}
          <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
            {/* Order Summary */}
            <div className="border border-ink-100 bg-white p-5 space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-ink-900 border-b border-ink-100 pb-3">
                Order Details
              </h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-ink-500">
                  <span>Subtotal</span>
                  <span className="text-ink-900">
                    {formatMoney(order.subtotal, settings.currencySymbol)}
                  </span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                    <span>-{formatMoney(order.discountAmount, settings.currencySymbol)}</span>
                  </div>
                )}
                <div className="flex justify-between text-ink-500">
                  <span>Delivery Fee</span>
                  <span className="text-ink-900">
                    {order.shippingFee === 0
                      ? 'Free'
                      : formatMoney(order.shippingFee, settings.currencySymbol)}
                  </span>
                </div>
                <div className="flex justify-between text-ink-500">
                  <span>Tax</span>
                  <span className="text-ink-900">
                    {formatMoney(order.taxAmount, settings.currencySymbol)}
                  </span>
                </div>
              </div>

              <div className="flex justify-between border-t border-ink-100 pt-3.5 text-base font-bold text-ink-900">
                <span>Order Total</span>
                <span>{formatMoney(order.total, settings.currencySymbol)}</span>
              </div>

              {order.discountAmount > 0 && (
                <div className="bg-emerald-50 border border-emerald-200/70 px-3 py-2 text-center text-xs font-medium text-emerald-900">
                  You saved{' '}
                  <strong>{formatMoney(order.discountAmount, settings.currencySymbol)}</strong> on
                  this order
                </div>
              )}

              <div className="flex items-center gap-2 border-t border-ink-100 pt-3 text-[11px] text-ink-500">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                <span>
                  Payment: <strong className="text-ink-900">{formatPaymentMethodLabel(order.paymentMethod)}</strong> ({order.paymentStatus})
                </span>
              </div>
            </div>

            {/* Delivery Address Card */}
            <div className="border border-ink-100 bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 border-b border-ink-100 pb-3">
                <MapPin className="h-3.5 w-3.5 text-brand-600" />
                <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-ink-900">
                  Shipping Address
                </h2>
              </div>

              <div className="space-y-1 text-xs leading-relaxed text-ink-600">
                <p className="text-sm font-bold text-ink-900">{order.shippingName}</p>
                <p>{order.shippingAddress}</p>
                <p>
                  {order.shippingCity}, {order.shippingState} {order.shippingPostal}
                </p>
                <p>{order.shippingCountry}</p>
                <p className="inline-flex items-center gap-1.5 pt-1 text-ink-700 font-medium">
                  <Phone className="h-3 w-3 text-brand-600" />
                  {order.shippingPhone}
                </p>
              </div>

              {order.notes && (
                <div className="border-t border-ink-100 pt-3 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">
                    Delivery Note
                  </p>
                  <p className="text-ink-700 mt-0.5">{order.notes}</p>
                </div>
              )}
            </div>

            {/* Concierge Support Strip */}
            <div className="border border-ink-100 bg-white p-4 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <Mail className="h-4 w-4 text-brand-600 shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold text-ink-900">Need assistance?</p>
                  <p className="text-ink-500 truncate">{settings.supportEmail}</p>
                </div>
              </div>
              <Link
                href="/shop"
                className="text-[11px] font-semibold uppercase tracking-wider text-brand-600 hover:underline shrink-0"
              >
                Shop
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
