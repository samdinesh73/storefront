'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { Category } from '@/types';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-4xl bg-white min-h-[75vh]">
      <div className="border-b border-ink-100 px-4 py-4">
        <h1 className="text-base font-semibold text-ink-900">Shop By Category</h1>
      </div>

      <div className="divide-y divide-ink-100">
        <Link
          href="/shop"
          className="flex items-center justify-between px-4 py-4 hover:bg-brand-50 transition"
        >
          <div>
            <p className="text-sm font-semibold text-brand-600 uppercase tracking-wider">
              All Products
            </p>
            <p className="text-xs text-ink-500 mt-0.5">Browse full storefront catalog</p>
          </div>
          <ChevronRight className="h-4 w-4 text-ink-500" />
        </Link>

        <Link
          href="/shop?featured=true"
          className="flex items-center justify-between px-4 py-4 hover:bg-brand-50 transition"
        >
          <div>
            <p className="text-sm font-semibold text-ink-900 uppercase tracking-wider">
              Featured Edit
            </p>
            <p className="text-xs text-ink-500 mt-0.5">Curated seasonal highlights</p>
          </div>
          <ChevronRight className="h-4 w-4 text-ink-500" />
        </Link>

        {loading ? (
          <div className="p-6 text-xs text-ink-500">Loading categories...</div>
        ) : (
          categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="flex items-center justify-between px-4 py-3.5 hover:bg-brand-50 transition"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={resolveImageUrl(cat.imageUrl)}
                  alt={cat.name}
                  className="h-12 w-12 object-cover bg-brand-50 border border-ink-100 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink-900">{cat.name}</p>
                  <p className="text-xs text-ink-500 truncate">
                    {cat.description ?? `${cat._count?.products ?? 0} styles available`}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-ink-500 shrink-0" />
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
