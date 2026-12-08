'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, List, User } from 'lucide-react';

export function BottomNav() {
  const pathname = usePathname();

  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/cart') ||
    pathname.startsWith('/checkout')
  ) {
    return null;
  }

  const isHome = pathname === '/';
  const isCategories = pathname.startsWith('/categories') || pathname.startsWith('/shop');
  const isAccount =
    pathname.startsWith('/account') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/orders');

  const items = [
    { href: '/', label: 'Home', icon: Home, active: isHome },
    { href: '/categories', label: 'Categories', icon: List, active: isCategories },
    { href: '/account', label: 'Account', icon: User, active: isAccount },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-50"
    >
      <div className="flex items-center gap-1 rounded-full bg-[#3a3f44]/95 px-2.5 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.22)] backdrop-blur-md border border-white/10">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center rounded-full px-5 py-1.5 text-[10px] font-medium transition ${
                item.active
                  ? 'bg-white/20 text-white'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 mb-0.5 stroke-[1.8]" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
