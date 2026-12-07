'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ChevronDown,
  LayoutGrid,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { Category, Product } from '@/types';
import { ProductCard } from '@/components/ProductCard';
import { useStore } from '@/context/StoreContext';

function ShopContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { settings } = useStore();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [category, setCategory] = useState(searchParams.get('category') ?? '');
  const [sort, setSort] = useState(searchParams.get('sort') ?? 'newest');
  const [featured, setFeatured] = useState(searchParams.get('featured') === 'true');
  const [inStock, setInStock] = useState(searchParams.get('inStock') === 'true');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') ?? '');
  const [page, setPage] = useState(Number(searchParams.get('page') ?? 1));

  const [gridCols, setGridCols] = useState<3 | 4>(3);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState({
    category: true,
    price: true,
    availability: true,
  });

  useEffect(() => {
    setSearch(searchParams.get('search') ?? '');
    setCategory(searchParams.get('category') ?? '');
    setFeatured(searchParams.get('featured') === 'true');
    setInStock(searchParams.get('inStock') === 'true');
    setMinPrice(searchParams.get('minPrice') ?? '');
    setMaxPrice(searchParams.get('maxPrice') ?? '');
    setSort(searchParams.get('sort') ?? 'newest');
  }, [searchParams]);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (category) qs.set('category', category);
      if (sort) qs.set('sort', sort);
      if (featured) qs.set('featured', 'true');
      if (inStock) qs.set('inStock', 'true');
      if (minPrice) qs.set('minPrice', minPrice);
      if (maxPrice) qs.set('maxPrice', maxPrice);
      qs.set('page', String(page));
      qs.set('limit', '12');

      const res = await apiRequest<{
        products: Product[];
        pagination: { total: number; totalPages: number };
      }>(`/products?${qs.toString()}`);

      setProducts(res.products);
      setTotal(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [search, category, sort, featured, inStock, minPrice, maxPrice, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setSort('newest');
    setFeatured(false);
    setInStock(false);
    setMinPrice('');
    setMaxPrice('');
    setPage(1);
    router.push('/shop');
  };

  const activeCategoryObj = categories.find((c) => c.slug === category);
  const pageTitle = activeCategoryObj
    ? activeCategoryObj.name
    : featured
    ? 'Featured Edit'
    : search
    ? `Search: "${search}"`
    : 'All Products';

  const hasActiveFilters = Boolean(
    search || category || featured || inStock || minPrice || maxPrice
  );

  const toggleGroup = (key: keyof typeof openGroups) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const applyPricePreset = (min: string, max: string) => {
    setMinPrice(min);
    setMaxPrice(max);
    setPage(1);
  };

  const renderFilterSidebar = () => (
    <div className="space-y-1 divide-y divide-ink-100 border-t border-b border-ink-100">
      {/* Category Group */}
      <div className="py-4">
        <button
          type="button"
          onClick={() => toggleGroup('category')}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-ink-900"
        >
          <span>Category</span>
          <ChevronDown
            className={`h-4 w-4 text-ink-500 transition-transform ${
              openGroups.category ? 'rotate-180' : ''
            }`}
          />
        </button>
        {openGroups.category && (
          <div className="mt-3 space-y-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setCategory('');
                setPage(1);
              }}
              className={`w-full flex items-center justify-between py-1 text-left transition ${
                category === ''
                  ? 'font-semibold text-brand-600'
                  : 'text-ink-500 hover:text-ink-900'
              }`}
            >
              <span>All Products</span>
              {category === '' && <span className="h-1.5 w-1.5 bg-brand-600" />}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.slug);
                  setPage(1);
                }}
                className={`w-full flex items-center justify-between py-1 text-left transition ${
                  category === cat.slug
                    ? 'font-semibold text-brand-600'
                    : 'text-ink-500 hover:text-ink-900'
                }`}
              >
                <span>{cat.name}</span>
                <span className="text-[11px] text-ink-300">
                  ({cat._count?.products ?? 0})
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Price Group */}
      <div className="py-4">
        <button
          type="button"
          onClick={() => toggleGroup('price')}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-ink-900"
        >
          <span>Price</span>
          <ChevronDown
            className={`h-4 w-4 text-ink-500 transition-transform ${
              openGroups.price ? 'rotate-180' : ''
            }`}
          />
        </button>
        {openGroups.price && (
          <div className="mt-3 space-y-3 text-xs">
            <div className="space-y-1.5">
              {[
                { label: `Under ${settings.currencySymbol}100`, min: '', max: '100' },
                {
                  label: `${settings.currencySymbol}100 – ${settings.currencySymbol}200`,
                  min: '100',
                  max: '200',
                },
                { label: `Above ${settings.currencySymbol}200`, min: '200', max: '' },
              ].map((preset) => {
                const active = minPrice === preset.min && maxPrice === preset.max;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      active
                        ? applyPricePreset('', '')
                        : applyPricePreset(preset.min, preset.max)
                    }
                    className={`w-full flex items-center justify-between py-1 text-left transition ${
                      active
                        ? 'font-semibold text-brand-600'
                        : 'text-ink-500 hover:text-ink-900'
                    }`}
                  >
                    <span>{preset.label}</span>
                    {active && <span className="h-1.5 w-1.5 bg-brand-600" />}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="number"
                min="0"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(1);
                }}
                className="input-field py-1.5 text-xs"
              />
              <span className="text-ink-300">–</span>
              <input
                type="number"
                min="0"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                className="input-field py-1.5 text-xs"
              />
            </div>
          </div>
        )}
      </div>

      {/* Availability & Edit */}
      <div className="py-4">
        <button
          type="button"
          onClick={() => toggleGroup('availability')}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-ink-900"
        >
          <span>Edit &amp; Stock</span>
          <ChevronDown
            className={`h-4 w-4 text-ink-500 transition-transform ${
              openGroups.availability ? 'rotate-180' : ''
            }`}
          />
        </button>
        {openGroups.availability && (
          <div className="mt-3 space-y-2.5 text-xs text-ink-700">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => {
                  setInStock(e.target.checked);
                  setPage(1);
                }}
                className="accent-brand-600 h-3.5 w-3.5"
              />
              <span>In Stock Only</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => {
                  setFeatured(e.target.checked);
                  setPage(1);
                }}
                className="accent-brand-600 h-3.5 w-3.5"
              />
              <span>Featured Collection</span>
            </label>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-ink-500">
          <Link href="/" className="hover:text-brand-600">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-brand-600">
            Shop
          </Link>
          {activeCategoryObj && (
            <>
              <span>/</span>
              <span className="text-ink-900 font-medium">{activeCategoryObj.name}</span>
            </>
          )}
        </nav>

        {/* Centered Editorial Title */}
        <div className="border-b border-ink-100 pb-6 text-center space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-accent-dark">
            {activeCategoryObj ? 'Department' : 'Catalog'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-[0.12em] text-brand-600">
            {pageTitle}
          </h1>
          {activeCategoryObj?.description && (
            <p className="text-xs sm:text-sm text-ink-500 max-w-xl mx-auto">
              {activeCategoryObj.description}
            </p>
          )}
        </div>

        {/* Two-Column Retail PLP Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Refine Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-24 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-ink-900">
                Refine By
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-[11px] font-semibold uppercase tracking-wider text-brand-600 hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>

            {/* Sidebar Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-300" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter by keyword or SKU..."
                className="input-field pl-9 py-2 text-xs"
              />
            </div>

            {renderFilterSidebar()}
          </aside>

          {/* Main Catalog Column */}
          <div className="lg:col-span-9 space-y-5">
            {/* Slim Utility Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-b border-ink-100 py-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((v) => !v)}
                  className="lg:hidden inline-flex items-center gap-1.5 border border-ink-100 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink-900"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Refine
                </button>
                <span className="text-xs font-medium text-ink-500">
                  <strong className="text-ink-900">{total}</strong>{' '}
                  {total === 1 ? 'Item Found' : 'Items Found'}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden md:flex items-center gap-1 border border-ink-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setGridCols(3)}
                    className={`px-2.5 py-1 text-[11px] font-semibold uppercase ${
                      gridCols === 3
                        ? 'bg-brand-600 text-white'
                        : 'text-ink-500 hover:text-ink-900'
                    }`}
                    title="3 columns"
                  >
                    3 Col
                  </button>
                  <button
                    type="button"
                    onClick={() => setGridCols(4)}
                    className={`px-2.5 py-1 text-[11px] font-semibold uppercase ${
                      gridCols === 4
                        ? 'bg-brand-600 text-white'
                        : 'text-ink-500 hover:text-ink-900'
                    }`}
                    title="4 columns"
                  >
                    4 Col
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline text-[11px] uppercase tracking-wider text-ink-500">
                    Sort By
                  </span>
                  <select
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value);
                      setPage(1);
                    }}
                    className="border border-ink-100 bg-white px-3 py-1.5 text-xs font-medium text-ink-900 focus:border-brand-600 focus:outline-none"
                  >
                    <option value="newest">What&apos;s New</option>
                    <option value="price_asc">Price (Lowest First)</option>
                    <option value="price_desc">Price (Highest First)</option>
                    <option value="name_asc">Name (A to Z)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Mobile Filter Drawer */}
            {mobileFiltersOpen && (
              <div className="lg:hidden border border-ink-100 bg-brand-50/40 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-ink-900">
                    Refine Results
                  </span>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="text-xs font-semibold text-brand-600 underline"
                    >
                      Clear All
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search keyword or SKU..."
                  className="input-field py-2 text-xs"
                />
                {renderFilterSidebar()}
              </div>
            )}

            {/* Active Filter Chips */}
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2">
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setPage(1);
                    }}
                    className="inline-flex items-center gap-1.5 border border-ink-100 bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-ink-900 hover:border-brand-600"
                  >
                    Search: {search} <X className="h-3 w-3" />
                  </button>
                )}
                {activeCategoryObj && (
                  <button
                    type="button"
                    onClick={() => {
                      setCategory('');
                      setPage(1);
                    }}
                    className="inline-flex items-center gap-1.5 border border-ink-100 bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-ink-900 hover:border-brand-600"
                  >
                    {activeCategoryObj.name} <X className="h-3 w-3" />
                  </button>
                )}
                {(minPrice || maxPrice) && (
                  <button
                    type="button"
                    onClick={() => applyPricePreset('', '')}
                    className="inline-flex items-center gap-1.5 border border-ink-100 bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-ink-900 hover:border-brand-600"
                  >
                    Price: {minPrice || '0'} – {maxPrice || '∞'} <X className="h-3 w-3" />
                  </button>
                )}
                {inStock && (
                  <button
                    type="button"
                    onClick={() => {
                      setInStock(false);
                      setPage(1);
                    }}
                    className="inline-flex items-center gap-1.5 border border-ink-100 bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-ink-900 hover:border-brand-600"
                  >
                    In Stock <X className="h-3 w-3" />
                  </button>
                )}
                {featured && (
                  <button
                    type="button"
                    onClick={() => {
                      setFeatured(false);
                      setPage(1);
                    }}
                    className="inline-flex items-center gap-1.5 border border-ink-100 bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-ink-900 hover:border-brand-600"
                  >
                    Featured <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}

            {/* Product Grid */}
            {loading ? (
              <div
                className={`grid grid-cols-2 gap-4 ${
                  gridCols === 4 ? 'md:grid-cols-4' : 'md:grid-cols-3'
                }`}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="aspect-[4/5] bg-brand-50 animate-pulse" />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="border border-ink-100 bg-brand-50/40 p-16 text-center space-y-4">
                <LayoutGrid className="mx-auto h-8 w-8 text-ink-300 stroke-[1.5]" />
                <div className="space-y-1">
                  <p className="text-base font-semibold text-ink-900">
                    No matching products found
                  </p>
                  <p className="text-xs text-ink-500">
                    Adjust or clear your active filters to explore the full collection.
                  </p>
                </div>
                <button onClick={clearFilters} className="btn-primary">
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div
                className={`grid grid-cols-2 gap-4 ${
                  gridCols === 4 ? 'md:grid-cols-4' : 'md:grid-cols-3'
                }`}
              >
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-1.5 border-t border-ink-100 pt-6">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="btn-secondary px-3 py-2 text-[11px]"
                >
                  Prev
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setPage(pNum)}
                    className={`h-9 w-9 border text-xs font-semibold transition ${
                      pNum === page
                        ? 'border-brand-600 bg-brand-600 text-white'
                        : 'border-ink-100 bg-white text-ink-700 hover:border-brand-600'
                    }`}
                  >
                    {pNum}
                  </button>
                ))}
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-secondary px-3 py-2 text-[11px]"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl p-10 text-sm text-ink-500">
          Loading catalog...
        </div>
      }
    >
      <ShopContent />
    </Suspense>
  );
}
