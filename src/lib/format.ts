import { OrderStatus, PaymentStatus } from '@/types';

export function formatMoney(amount: number, symbol = '$'): string {
  return `${symbol}${Number(amount || 0).toFixed(2)}`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function orderStatusStyle(status: OrderStatus): string {
  switch (status) {
    case 'PENDING':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'PROCESSING':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    case 'SHIPPED':
      return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    case 'DELIVERED':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'CANCELLED':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    default:
      return 'bg-stone-100 text-stone-700 border-stone-200';
  }
}

export function paymentStatusStyle(status: PaymentStatus): string {
  switch (status) {
    case 'PAID':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'REFUNDED':
      return 'bg-purple-50 text-purple-800 border-purple-200';
    default:
      return 'bg-stone-100 text-stone-700 border-stone-200';
  }
}
