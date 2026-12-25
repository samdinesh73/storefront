'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, Truck } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

export function Footer() {
  const { settings } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const [quickOrderNumber, setQuickOrderNumber] = useState('');

  if (pathname.startsWith('/admin')) return null;

  const handleQuickTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickOrderNumber.trim().toUpperCase();
    router.push(
      cleaned ? `/track-order?order=${encodeURIComponent(cleaned)}` : '/track-order'
    );
    setQuickOrderNumber('');
  };

  return (
    <footer className="bg-brand-600 text-white mt-16">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4 text-xs">
          <div className="space-y-3">
            <h4 className="font-semibold uppercase tracking-wider text-white">
              {settings.storeName}
            </h4>
            <ul className="space-y-2 text-brand-200">
              <li>
                <Link href="/shop" className="hover:text-white transition">
                  Who We Are
                </Link>
              </li>
              <li>
                <Link href="/shop?featured=true" className="hover:text-white transition">
                  Featured Edit
                </Link>
              </li>
              <li>
                <Link href="/shop?inStock=true" className="hover:text-white transition">
                  Ready to Ship
                </Link>
              </li>
              <li>
                <span className="text-brand-300">{settings.supportEmail}</span>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold uppercase tracking-wider text-white">Help</h4>
            <ul className="space-y-2 text-brand-200">
              <li>
                <Link href="/track-order" className="hover:text-white transition">
                  Order Tracking
                </Link>
              </li>
              <li>
                <Link href="/orders" className="hover:text-white transition">
                  Order History
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-white transition">
                  Shopping Bag
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:text-white transition">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:text-white transition">
                  Returns &amp; Account
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold uppercase tracking-wider text-white">Shop By</h4>
            <ul className="space-y-2 text-brand-200">
              <li>
                <Link href="/shop?category=audio-tech" className="hover:text-white transition">
                  Audio &amp; Tech
                </Link>
              </li>
              <li>
                <Link href="/shop?category=workspace" className="hover:text-white transition">
                  Workspace
                </Link>
              </li>
              <li>
                <Link href="/shop?category=carry-leather" className="hover:text-white transition">
                  Carry &amp; Leather
                </Link>
              </li>
              <li>
                <Link href="/shop?category=kitchen-living" className="hover:text-white transition">
                  Kitchen &amp; Living
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 col-span-2 md:col-span-1">
            <h4 className="font-semibold uppercase tracking-wider text-white">Account &amp; Admin</h4>
            <ul className="space-y-2 text-brand-200">
              <li>
                <Link href="/login" className="hover:text-white transition">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-white transition">
                  Create Account
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-white transition">
                  Admin Console
                </Link>
              </li>
            </ul>

            <form onSubmit={handleQuickTrack} className="pt-2 space-y-2">
              <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white">
                <Truck className="h-3.5 w-3.5 text-brand-200" />
                Quick Order Track
              </label>
              <div className="flex items-stretch">
                <input
                  type="text"
                  value={quickOrderNumber}
                  onChange={(e) => setQuickOrderNumber(e.target.value.toUpperCase())}
                  placeholder="Order # (ORD-...)"
                  className="min-w-0 flex-1 border border-brand-400 bg-brand-700/60 px-2.5 py-2 text-xs text-white placeholder:text-brand-300 focus:border-white focus:outline-none font-mono uppercase"
                />
                <button
                  type="submit"
                  aria-label="Track order"
                  className="bg-white px-3 text-brand-600 font-bold hover:bg-brand-50 transition inline-flex items-center justify-center"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-brand-500 pt-6 text-[11px] text-brand-200">
          <p>
            © {new Date().getFullYear()} {settings.storeName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/track-order" className="underline hover:text-white transition">
              Order Tracking
            </Link>
            <span>•</span>
            <p>
              Free delivery on orders above {settings.currencySymbol}
              {settings.freeShippingThreshold.toFixed(0)}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
