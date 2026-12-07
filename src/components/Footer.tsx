'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore } from '@/context/StoreContext';

export function Footer() {
  const { settings } = useStore();
  const pathname = usePathname();
  if (pathname.startsWith('/admin')) return null;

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
                <Link href="/orders" className="hover:text-white transition">
                  Track Your Order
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
                  Returns & Account
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold uppercase tracking-wider text-white">Shop By</h4>
            <ul className="space-y-2 text-brand-200">
              <li>
                <Link href="/shop?category=audio-tech" className="hover:text-white transition">
                  Audio & Tech
                </Link>
              </li>
              <li>
                <Link href="/shop?category=workspace" className="hover:text-white transition">
                  Workspace
                </Link>
              </li>
              <li>
                <Link href="/shop?category=carry-leather" className="hover:text-white transition">
                  Carry & Leather
                </Link>
              </li>
              <li>
                <Link href="/shop?category=kitchen-living" className="hover:text-white transition">
                  Kitchen & Living
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold uppercase tracking-wider text-white">Account & Admin</h4>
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
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-brand-500 pt-6 text-[11px] text-brand-200">
          <p>
            © {new Date().getFullYear()} {settings.storeName}. All rights reserved.
          </p>
          <p>
            Free delivery on orders above {settings.currencySymbol}
            {settings.freeShippingThreshold.toFixed(0)}
          </p>
        </div>
      </div>
    </footer>
  );
}
