'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  Heart,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { formatCartLineOptions, getCartLineKey } from '@/lib/variants';
import { Category, Product } from '@/types';

const megaMenuColumns = [
  {
    title: 'AUDIO & ELECTRONICS',
    links: [
      { label: 'ANC Headphones', href: '/shop?category=audio-tech' },
      { label: 'Smart Wearables', href: '/shop?category=audio-tech' },
      { label: 'Bookshelf Speakers', href: '/shop?category=audio-tech' },
      { label: 'In Stock Tech', href: '/shop?category=audio-tech&inStock=true' },
    ],
  },
  {
    title: 'WORKSPACE & DESK',
    links: [
      { label: 'Mechanical Keyboards', href: '/shop?category=workspace' },
      { label: 'Architectural Lamps', href: '/shop?category=workspace' },
      { label: 'Featured Gear', href: '/shop?featured=true' },
      { label: 'New Arrivals', href: '/shop?sort=newest' },
    ],
  },
  {
    title: 'CARRY & LEATHER',
    links: [
      { label: 'Leather Work Totes', href: '/shop?category=carry-leather' },
      { label: 'Daily Transit Bags', href: '/shop?category=carry-leather' },
      { label: 'Under $250', href: '/shop?maxPrice=250' },
    ],
  },
  {
    title: 'KITCHEN & LIVING',
    links: [
      { label: 'Pour-Over Kettles', href: '/shop?category=kitchen-living' },
      { label: 'Insulated Tumblers', href: '/shop?category=kitchen-living' },
      { label: 'Under $150', href: '/shop?maxPrice=150' },
    ],
  },
];

const featuredBrands = [
  'Klangwerk',
  'Veloce Lab',
  'Keycraft',
  'Atelier Nord',
  'Morningside',
  'Lumen Studio',
];

export function Navbar() {
  const { user, cart, cartSubtotal, cartCount, wishlistIds, wishlistItems, settings, logout } =
    useStore();
  const pathname = usePathname();
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [megaTab, setMegaTab] = useState<'CATEGORIES' | 'BRANDS'>('CATEGORIES');
  const [bagOpen, setBagOpen] = useState(false);
  const [bagExpanded, setBagExpanded] = useState(false);
  const [wishOpen, setWishOpen] = useState(false);
  const [wishExpanded, setWishExpanded] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const bagBoxRef = useRef<HTMLDivElement>(null);
  const wishBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (bagBoxRef.current && !bagBoxRef.current.contains(e.target as Node)) {
        setBagOpen(false);
        setBagExpanded(false);
      }
      if (wishBoxRef.current && !wishBoxRef.current.contains(e.target as Node)) {
        setWishOpen(false);
        setWishExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const q = searchTerm.trim();
    if (!q) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest<{ products: Product[] }>(
          `/products?search=${encodeURIComponent(q)}&limit=6`
        );
        if (!cancelled) {
          setSearchResults(res.products);
        }
      } catch {
        if (!cancelled) {
          setSearchResults([]);
        }
      } finally {
        if (!cancelled) {
          setSearching(false);
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchTerm]);

  const isAdminRoute = pathname.startsWith('/admin');
  if (isAdminRoute) return null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchFocused(false);
    setMobileOpen(false);
    router.push(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const renderSearchDropdown = (isMobile = false) => {
    const q = searchTerm.trim();
    if (!searchFocused || !q) return null;

    return (
      <div
        className={`${
          isMobile ? 'mt-2 w-full' : 'absolute right-0 top-full mt-1.5 w-80 sm:w-96'
        } z-50 border border-ink-100 bg-white shadow-xl`}
      >
        {searching ? (
          <div className="px-4 py-4 text-xs text-ink-500">Searching products...</div>
        ) : searchResults.length === 0 ? (
          <div className="px-4 py-4 text-xs text-ink-500">
            No matching products found for &quot;{q}&quot;.
          </div>
        ) : (
          <div className="divide-y divide-ink-100 max-h-80 overflow-y-auto">
            {searchResults.map((item) => (
              <Link
                key={item.id}
                href={`/products/${item.slug}`}
                onClick={() => {
                  setSearchFocused(false);
                  setMobileOpen(false);
                }}
                className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-brand-50 transition"
              >
                <img
                  src={resolveImageUrl(item.imageUrl)}
                  alt={item.name}
                  className="h-12 w-12 object-cover bg-brand-50 border border-ink-100 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-ink-900 truncate">{item.name}</p>
                  <p className="text-[11px] text-ink-500 truncate">
                    {item.brand ?? item.category?.name ?? 'Product'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-brand-600">
                    {formatMoney(item.price, settings.currencySymbol)}
                  </p>
                  {item.compareAtPrice && item.compareAtPrice > item.price && (
                    <p className="text-[10px] text-ink-300 line-through">
                      {formatMoney(item.compareAtPrice, settings.currencySymbol)}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            setSearchFocused(false);
            setMobileOpen(false);
            router.push(`/shop?search=${encodeURIComponent(q)}`);
          }}
          className="w-full border-t border-ink-100 bg-brand-50 px-4 py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-brand-600 hover:bg-brand-100 transition"
        >
          View all results for &quot;{q}&quot;
        </button>
      </div>
    );
  };

  return (
    <header
      className="sticky top-0 z-40 bg-white border-b border-ink-100 shadow-[0_2px_6px_rgba(0,0,0,0.05)]"
      onMouseLeave={() => setMegaOpen(false)}
    >
      {/* Top Utility Strip (AJIO style) */}
      <div className="bg-white border-b border-ink-100/70">
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-end gap-5 px-4 sm:px-6 lg:px-8 text-[11px] text-ink-500">
          {user ? (
            <>
              <Link href="/account" className="hover:text-brand-600 transition">
                Hi, {user.name.split(' ')[0]}
              </Link>
              <Link href="/orders" className="hover:text-brand-600 transition">
                Track Orders
              </Link>
              {user.role === 'ADMIN' && (
                <Link
                  href="/admin"
                  className="font-semibold text-brand-600 hover:underline"
                >
                  Admin Panel
                </Link>
              )}
              <button
                onClick={logout}
                className="inline-flex items-center gap-1 hover:text-ink-900 transition"
              >
                <LogOut className="h-3 w-3" /> Sign Out
              </button>
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link href="/login" className="hover:text-brand-600 transition">
                Sign In
              </Link>
              <span>/</span>
              <Link href="/register" className="hover:text-brand-600 transition">
                Join {settings.storeName.split(' ')[0].toUpperCase()}
              </Link>
            </div>
          )}
          <Link href="/shop" className="hidden sm:inline hover:text-brand-600 transition">
            Customer Care
          </Link>
          <Link
            href="/shop?featured=true"
            className="bg-black px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-white hover:bg-brand-600 transition"
          >
            Visit LUXE
          </Link>
        </div>
      </div>

      {/* Main Header Row */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0">
          <span className="text-2xl sm:text-[28px] font-bold tracking-[0.18em] text-brand-600 uppercase">
            {settings.storeName.split(' ')[0]}
          </span>
        </Link>

        {/* Center Category Links */}
        <nav className="hidden lg:flex items-center gap-6 text-xs font-medium tracking-wider text-ink-700">
          <button
            type="button"
            onMouseEnter={() => setMegaOpen(true)}
            onClick={() => router.push('/shop')}
            className={`inline-flex items-center gap-1 py-5 uppercase border-b-2 transition ${
              pathname === '/shop'
                ? 'border-brand-600 text-brand-600 font-semibold'
                : 'border-transparent hover:border-brand-600 hover:text-brand-600'
            }`}
          >
            Shop All <ChevronDown className="h-3 w-3 opacity-60" />
          </button>

          {categories.slice(0, 4).map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              onMouseEnter={() => setMegaOpen(true)}
              className="inline-flex items-center gap-1 py-5 uppercase border-b-2 border-transparent hover:border-brand-600 hover:text-brand-600 transition whitespace-nowrap"
            >
              {cat.name}
            </Link>
          ))}
        </nav>

        {/* Search + Circular Wishlist & Bag */}
        <div className="flex items-center gap-2.5 sm:gap-3 flex-1 lg:flex-initial justify-end">
          <div ref={searchBoxRef} className="hidden sm:block relative w-56 md:w-72">
            <form onSubmit={handleSearch} className="flex items-center relative w-full">
              <input
                type="text"
                value={searchTerm}
                onFocus={() => setSearchFocused(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setSearchFocused(false);
                }}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder={`Search ${settings.storeName.split(' ')[0].toUpperCase()}`}
                className="w-full rounded-full border border-brand-600/70 bg-[#fffdf7] pl-4 pr-10 py-1.5 text-xs text-ink-900 placeholder:text-ink-500 focus:border-brand-600 focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-3 text-ink-500 hover:text-brand-600"
                aria-label="Search"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>
            {renderSearchDropdown(false)}
          </div>

          <div
            ref={wishBoxRef}
            className="relative"
            onMouseEnter={() => {
              if (typeof window !== 'undefined' && window.innerWidth >= 640) {
                setWishOpen(true);
              }
            }}
            onMouseLeave={() => {
              if (typeof window !== 'undefined' && window.innerWidth >= 640) {
                setWishOpen(false);
                setWishExpanded(false);
              }
            }}
          >
            <Link
              href="/wishlist"
              onClick={(e) => {
                if (typeof window !== 'undefined' && window.innerWidth < 640) {
                  e.preventDefault();
                  setMobileOpen(false);
                  setBagOpen(false);
                  setWishOpen((v) => !v);
                } else {
                  setWishOpen(false);
                }
              }}
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white hover:bg-brand-700 transition"
              aria-label="Wishlist"
            >
              <Heart className="h-4 w-4" />
              {wishlistIds.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-ink-900 px-1 text-[10px] font-semibold text-white">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            {wishOpen && (
              <div className="fixed inset-x-3 top-[100px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:pt-2 z-50 sm:w-96">
                <div className="border border-ink-100 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3 bg-brand-50">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                      Wishlist ({wishlistIds.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setWishOpen(false)}
                      className="sm:hidden text-ink-500 hover:text-ink-900"
                      aria-label="Close wishlist preview"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {!user ? (
                    <div className="px-4 py-6 text-center space-y-2.5">
                      <p className="text-xs text-ink-500">Sign in to save items to your wishlist.</p>
                      <Link
                        href="/login?redirect=/wishlist"
                        onClick={() => setWishOpen(false)}
                        className="btn-primary py-2 px-5 inline-flex"
                      >
                        Sign In
                      </Link>
                    </div>
                  ) : wishlistItems.length === 0 ? (
                    <div className="px-4 py-6 text-center space-y-2.5">
                      <p className="text-xs text-ink-500">No saved items in your wishlist yet.</p>
                      <Link
                        href="/shop"
                        onClick={() => setWishOpen(false)}
                        className="btn-secondary py-2 px-4 inline-flex"
                      >
                        Explore Shop
                      </Link>
                    </div>
                  ) : (
                    <>
                      <div className="divide-y divide-ink-100 max-h-72 overflow-y-auto">
                        {(wishExpanded ? wishlistItems : wishlistItems.slice(0, 3)).map((item) => (
                          <Link
                            key={item.id}
                            href={`/products/${item.slug}`}
                            onClick={() => setWishOpen(false)}
                            className="flex items-center gap-3 px-4 py-3 hover:bg-brand-50/60 transition"
                          >
                            <img
                              src={resolveImageUrl(item.imageUrl)}
                              alt={item.name}
                              className="h-12 w-12 object-cover bg-brand-50 border border-ink-100 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-ink-900 truncate">
                                {item.name}
                              </p>
                              <p className="text-[11px] text-ink-500 truncate">
                                {item.brand ?? item.category?.name ?? 'Saved item'}
                              </p>
                            </div>
                            <span className="text-xs font-bold text-ink-900 shrink-0">
                              {formatMoney(item.price, settings.currencySymbol)}
                            </span>
                          </Link>
                        ))}
                      </div>

                      {wishlistItems.length > 3 && (
                        <button
                          type="button"
                          onClick={() => setWishExpanded((v) => !v)}
                          className="w-full border-t border-ink-100 bg-brand-50/70 py-2 text-[11px] font-semibold uppercase tracking-wider text-brand-600 hover:bg-brand-100 transition"
                        >
                          {wishExpanded
                            ? 'Show Less'
                            : `Show More (+${wishlistItems.length - 3} more)`}
                        </button>
                      )}

                      <div className="grid grid-cols-2 gap-2 border-t border-ink-100 p-3 bg-white">
                        <Link
                          href="/wishlist"
                          onClick={() => setWishOpen(false)}
                          className="btn-secondary py-2.5 text-center"
                        >
                          View Wishlist
                        </Link>
                        <Link
                          href="/shop"
                          onClick={() => setWishOpen(false)}
                          className="btn-primary py-2.5 text-center"
                        >
                          Shop More
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <div
            ref={bagBoxRef}
            className="relative"
            onMouseEnter={() => {
              if (typeof window !== 'undefined' && window.innerWidth >= 640) {
                setBagOpen(true);
              }
            }}
            onMouseLeave={() => {
              if (typeof window !== 'undefined' && window.innerWidth >= 640) {
                setBagOpen(false);
                setBagExpanded(false);
              }
            }}
          >
            <Link
              href="/cart"
              data-cart-target="true"
              onClick={(e) => {
                if (typeof window !== 'undefined' && window.innerWidth < 640) {
                  e.preventDefault();
                  setMobileOpen(false);
                  setWishOpen(false);
                  setBagOpen((v) => !v);
                } else {
                  setBagOpen(false);
                }
              }}
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white hover:bg-brand-700 transition"
              aria-label="Shopping Bag"
            >
              <ShoppingBag className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-ink-900 px-1 text-[10px] font-semibold text-white">
                  {cartCount}
                </span>
              )}
            </Link>

            {bagOpen && (
              <div className="fixed inset-x-3 top-[100px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:pt-2 z-50 sm:w-96">
                <div className="border border-ink-100 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3 bg-brand-50">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-600">
                      Shopping Bag ({cartCount})
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-ink-900">
                        {formatMoney(cartSubtotal, settings.currencySymbol)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setBagOpen(false)}
                        className="sm:hidden text-ink-500 hover:text-ink-900"
                        aria-label="Close bag preview"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {cart.length === 0 ? (
                    <div className="px-4 py-6 text-center space-y-2.5">
                      <p className="text-xs text-ink-500">Your shopping bag is empty.</p>
                      <Link
                        href="/shop"
                        onClick={() => setBagOpen(false)}
                        className="btn-secondary py-2 px-4 inline-flex"
                      >
                        Browse Products
                      </Link>
                    </div>
                  ) : (
                    <>
                      <div className="divide-y divide-ink-100 max-h-72 overflow-y-auto">
                        {(bagExpanded ? cart : cart.slice(0, 3)).map((item) => {
                          const optionText = formatCartLineOptions(item, ' • ');
                          return (
                          <Link
                            key={`${item.productId}-${getCartLineKey(item)}`}
                            href={`/products/${item.product.slug}`}
                            onClick={() => setBagOpen(false)}
                            className="flex items-center gap-3 px-4 py-3 hover:bg-brand-50/60 transition"
                          >
                            <img
                              src={resolveImageUrl(item.product.imageUrl)}
                              alt={item.product.name}
                              className="h-12 w-12 object-cover bg-brand-50 border border-ink-100 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-ink-900 truncate">
                                {item.product.name}
                              </p>
                              {optionText && (
                                <p className="text-[11px] text-brand-600 truncate">
                                  {optionText}
                                </p>
                              )}
                              <p className="text-[11px] text-ink-500 mt-0.5">
                                Qty: <strong className="text-ink-900">{item.quantity}</strong>
                              </p>
                            </div>
                            <span className="text-xs font-bold text-ink-900 shrink-0">
                              {formatMoney(
                                item.product.price * item.quantity,
                                settings.currencySymbol
                              )}
                            </span>
                          </Link>
                          );
                        })}
                      </div>

                      {cart.length > 3 && (
                        <button
                          type="button"
                          onClick={() => setBagExpanded((v) => !v)}
                          className="w-full border-t border-ink-100 bg-brand-50/70 py-2 text-[11px] font-semibold uppercase tracking-wider text-brand-600 hover:bg-brand-100 transition"
                        >
                          {bagExpanded
                            ? 'Show Less'
                            : `Show More (+${cart.length - 3} more)`}
                        </button>
                      )}

                      <div className="grid grid-cols-2 gap-2 border-t border-ink-100 p-3 bg-white">
                        <Link
                          href="/cart"
                          onClick={() => setBagOpen(false)}
                          className="btn-secondary py-2.5 text-center"
                        >
                          View Bag
                        </Link>
                        <Link
                          href="/checkout"
                          onClick={() => setBagOpen(false)}
                          className="btn-primary py-2.5 text-center"
                        >
                          Checkout
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden inline-flex h-9 w-9 items-center justify-center border border-ink-100 text-ink-900"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Desktop Mega Menu matching reference */}
      {megaOpen && (
        <div
          className="hidden lg:block absolute left-0 right-0 top-full bg-white border-t border-b border-ink-100 shadow-lg z-50"
          onMouseEnter={() => setMegaOpen(true)}
          onMouseLeave={() => setMegaOpen(false)}
        >
          <div className="mx-auto max-w-7xl px-8">
            <div className="flex items-center gap-6 border-b border-ink-100 text-xs">
              <span className="text-ink-300 py-3">Shop By:</span>
              <button
                type="button"
                onMouseEnter={() => setMegaTab('CATEGORIES')}
                onClick={() => setMegaTab('CATEGORIES')}
                className={`px-4 py-3 font-semibold uppercase tracking-wider transition ${
                  megaTab === 'CATEGORIES'
                    ? 'bg-brand-50 text-ink-900 border-b-2 border-brand-600'
                    : 'text-ink-500 hover:text-ink-900'
                }`}
              >
                Categories
              </button>
              <button
                type="button"
                onMouseEnter={() => setMegaTab('BRANDS')}
                onClick={() => setMegaTab('BRANDS')}
                className={`px-4 py-3 font-semibold uppercase tracking-wider transition ${
                  megaTab === 'BRANDS'
                    ? 'bg-brand-50 text-ink-900 border-b-2 border-brand-600'
                    : 'text-ink-500 hover:text-ink-900'
                }`}
              >
                Brands
              </button>
            </div>

            {megaTab === 'CATEGORIES' ? (
              <div className="grid grid-cols-5 gap-6 py-6 text-xs">
                <div className="space-y-2.5 border-r border-ink-100 pr-4 font-semibold uppercase tracking-wider text-ink-900">
                  <Link
                    href="/shop"
                    onClick={() => setMegaOpen(false)}
                    className="block hover:text-brand-600"
                  >
                    All Products
                  </Link>
                  <Link
                    href="/shop?featured=true"
                    onClick={() => setMegaOpen(false)}
                    className="block hover:text-brand-600"
                  >
                    Featured Edit
                  </Link>
                  <Link
                    href="/shop?inStock=true"
                    onClick={() => setMegaOpen(false)}
                    className="block hover:text-brand-600"
                  >
                    Ready to Ship
                  </Link>
                  <Link
                    href="/shop?sort=price_asc"
                    onClick={() => setMegaOpen(false)}
                    className="block hover:text-brand-600"
                  >
                    Value Finds
                  </Link>
                </div>

                {megaMenuColumns.map((col) => (
                  <div key={col.title} className="space-y-2">
                    <p className="font-semibold uppercase tracking-wider text-ink-900 mb-2.5">
                      {col.title}
                    </p>
                    <ul className="space-y-1.5 text-ink-500">
                      {col.links.map((item) => (
                        <li key={item.label}>
                          <Link
                            href={item.href}
                            onClick={() => setMegaOpen(false)}
                            className="hover:text-brand-600 hover:underline transition"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-4 py-6 text-xs">
                {featuredBrands.map((brand) => (
                  <Link
                    key={brand}
                    href={`/shop?search=${encodeURIComponent(brand)}`}
                    onClick={() => setMegaOpen(false)}
                    className="border border-ink-100 px-4 py-3 font-semibold uppercase tracking-wider text-ink-900 hover:border-brand-600 hover:text-brand-600 transition"
                  >
                    {brand}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-ink-100 bg-white px-4 py-4 space-y-3">
          <div>
            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                type="text"
                value={searchTerm}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search products..."
                className="input-field py-2"
              />
              <button type="submit" className="btn-primary px-4 py-2">
                Search
              </button>
            </form>
            {renderSearchDropdown(true)}
          </div>
          <div className="flex flex-col divide-y divide-ink-100 text-xs font-semibold uppercase tracking-wider">
            <Link href="/shop" onClick={() => setMobileOpen(false)} className="py-2.5">
              Shop All
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/shop?category=${cat.slug}`}
                onClick={() => setMobileOpen(false)}
                className="py-2.5"
              >
                {cat.name}
              </Link>
            ))}
            {user ? (
              <>
                <Link href="/orders" onClick={() => setMobileOpen(false)} className="py-2.5">
                  My Orders
                </Link>
                <Link href="/account" onClick={() => setMobileOpen(false)} className="py-2.5 inline-flex items-center gap-1.5">
                  <UserIcon className="h-3.5 w-3.5" /> Account
                </Link>
                {user.role === 'ADMIN' && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="py-2.5 text-brand-600"
                  >
                    Admin Panel
                  </Link>
                )}
              </>
            ) : (
              <div className="flex gap-2 pt-3">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-secondary flex-1"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary flex-1"
                >
                  Join
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
