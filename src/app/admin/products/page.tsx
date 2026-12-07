'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, ImagePlus, Layers, Plus, Search, Star, Trash2, Upload, X } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { Category, Product, VariationAttribute } from '@/types';
import { useStore } from '@/context/StoreContext';

interface VariantDraft {
  id?: number;
  attributeKey: string;
  name: string;
  sku: string;
  price: string;
  compareAtPrice: string;
  stock: string;
  imageUrl: string;
  gallery: string[];
  isActive: boolean;
}

interface ProductFormState {
  id?: number;
  name: string;
  sku: string;
  description: string;
  price: string;
  compareAtPrice: string;
  stock: string;
  imageUrl: string;
  gallery: string[];
  brand: string;
  categoryId: string;
  isFeatured: boolean;
  isActive: boolean;
  variants: VariantDraft[];
}

const emptyForm: ProductFormState = {
  name: '',
  sku: '',
  description: '',
  price: '',
  compareAtPrice: '',
  stock: '10',
  imageUrl: '/images/products/headphones.svg',
  gallery: ['/images/products/headphones.svg'],
  brand: '',
  categoryId: '',
  isFeatured: false,
  isActive: true,
  variants: [],
};

export default function AdminProductsPage() {
  const { settings, notify } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [variationAttributes, setVariationAttributes] = useState<VariationAttribute[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(emptyForm);
  const [newImageUrlInput, setNewImageUrlInput] = useState('');
  const [selectedPresetAttr, setSelectedPresetAttr] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (categoryFilter) qs.set('categoryId', categoryFilter);

      const [prodRes, catRes, attrRes] = await Promise.all([
        apiRequest<{ products: Product[] }>(`/admin/products?${qs.toString()}`),
        apiRequest<{ categories: Category[] }>('/admin/categories'),
        apiRequest<{ attributes: VariationAttribute[] }>('/admin/variations/attributes'),
      ]);
      setProducts(prodRes.products);
      setCategories(catRes.categories);
      setVariationAttributes(attrRes.attributes);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load products', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setForm({
      ...emptyForm,
      categoryId: categories[0] ? String(categories[0].id) : '',
    });
    setNewImageUrlInput('');
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    const existingGallery = Array.isArray(p.gallery)
      ? p.gallery.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
      : [];
    const mergedGallery = Array.from(
      new Set([p.imageUrl, ...existingGallery].filter((u) => u && u.trim().length > 0))
    );

    setForm({
      id: p.id,
      name: p.name,
      sku: p.sku,
      description: p.description,
      price: String(p.price),
      compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : '',
      stock: String(p.stock),
      imageUrl: p.imageUrl,
      gallery: mergedGallery.length > 0 ? mergedGallery : [p.imageUrl],
      brand: p.brand ?? '',
      categoryId: String(p.categoryId),
      isFeatured: p.isFeatured,
      isActive: p.isActive,
      variants: (p.variants ?? []).map((v) => {
        const vGallery = Array.from(
          new Set(
            [
              v.imageUrl,
              ...(Array.isArray(v.gallery) ? v.gallery : []),
            ].filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
          )
        );
        return {
          id: v.id,
          attributeKey: v.attributes ? Object.keys(v.attributes)[0] ?? 'Option' : 'Option',
          name: v.name,
          sku: v.sku,
          price: String(v.price),
          compareAtPrice: v.compareAtPrice ? String(v.compareAtPrice) : '',
          stock: String(v.stock),
          imageUrl: v.imageUrl ?? vGallery[0] ?? '',
          gallery: vGallery,
          isActive: v.isActive,
        };
      }),
    });
    setNewImageUrlInput('');
    setSelectedPresetAttr('');
    setModalOpen(true);
  };

  const handleMultiImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const body = new FormData();
      Array.from(files).forEach((file) => body.append('images', file));

      const res = await apiRequest<{ urls: string[] }>('/admin/upload-multiple', {
        method: 'POST',
        body,
      });

      setForm((prev) => {
        const nextGallery = Array.from(new Set([...prev.gallery, ...res.urls]));
        const nextCover =
          prev.imageUrl && prev.imageUrl !== '/images/products/headphones.svg'
            ? prev.imageUrl
            : res.urls[0] ?? prev.imageUrl;
        return {
          ...prev,
          imageUrl: nextCover,
          gallery: nextGallery,
        };
      });
      notify(`Uploaded ${res.urls.length} image(s)`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = newImageUrlInput.trim();
    if (!trimmed) return;
    setForm((prev) => {
      const nextGallery = Array.from(new Set([...prev.gallery, trimmed]));
      return {
        ...prev,
        imageUrl: prev.imageUrl || trimmed,
        gallery: nextGallery,
      };
    });
    setNewImageUrlInput('');
  };

  const handleSetCover = (url: string) => {
    setForm((prev) => ({ ...prev, imageUrl: url }));
  };

  const handleRemoveImage = (url: string) => {
    setForm((prev) => {
      const nextGallery = prev.gallery.filter((item) => item !== url);
      const nextCover =
        prev.imageUrl === url ? nextGallery[0] ?? '' : prev.imageUrl;
      return {
        ...prev,
        imageUrl: nextCover,
        gallery: nextGallery,
      };
    });
  };

  const handleVariantImageUpload = async (
    variantIdx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const body = new FormData();
      Array.from(files).forEach((file) => body.append('images', file));
      const res = await apiRequest<{ urls: string[] }>('/admin/upload-multiple', {
        method: 'POST',
        body,
      });
      setForm((prev) => ({
        ...prev,
        variants: prev.variants.map((item, i) => {
          if (i !== variantIdx) return item;
          const nextGallery = Array.from(new Set([...item.gallery, ...res.urls]));
          return {
            ...item,
            imageUrl: item.imageUrl || res.urls[0] || '',
            gallery: nextGallery,
          };
        }),
      }));
      notify(`Uploaded ${res.urls.length} variation image(s)`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.imageUrl.trim()) {
      notify('Please upload or add at least one product image', 'error');
      return;
    }

    setSaving(true);
    try {
      const galleryList = Array.from(
        new Set([form.imageUrl.trim(), ...form.gallery].filter((u) => u.trim().length > 0))
      );

      const payload = {
        name: form.name,
        sku: form.sku,
        description: form.description,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
        stock: Number(form.stock),
        imageUrl: form.imageUrl.trim(),
        gallery: galleryList,
        brand: form.brand || null,
        categoryId: Number(form.categoryId),
        isFeatured: form.isFeatured,
        isActive: form.isActive,
        variants: form.variants
          .filter((v) => v.name.trim() && v.sku.trim() && Number(v.price) > 0)
          .map((v) => {
            const vGallery = Array.from(
              new Set([v.imageUrl.trim(), ...v.gallery].filter((u) => u.trim().length > 0))
            );
            return {
              ...(v.id ? { id: v.id } : {}),
              name: v.name.trim(),
              attributes: v.attributeKey.trim()
                ? { [v.attributeKey.trim()]: v.name.trim() }
                : null,
              sku: v.sku.trim().toUpperCase(),
              price: Number(v.price),
              compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : null,
              stock: Number(v.stock || 0),
              imageUrl: v.imageUrl.trim() || vGallery[0] || null,
              gallery: vGallery.length > 0 ? vGallery : null,
              isActive: v.isActive,
            };
          }),
      };

      if (form.id) {
        await apiRequest(`/admin/products/${form.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Product updated');
      } else {
        await apiRequest('/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Product created');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`Delete or archive "${p.name}"?`)) return;
    try {
      const res = await apiRequest<{ archived?: boolean; message?: string }>(
        `/admin/products/${p.id}`,
        { method: 'DELETE' }
      );
      notify(res.message ?? 'Product deleted');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const adjustStock = async (p: Product, stock: number) => {
    try {
      await apiRequest(`/admin/products/${p.id}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ stock: Math.max(0, stock) }),
      });
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Stock update failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Inventory & Catalog
          </p>
          <h1 className="font-serif text-4xl text-ink-900 mt-1">Products</h1>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 border border-ink-100 bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-300" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, SKU, or brand..."
            className="input-field pl-9"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="input-field w-52"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="border border-ink-100 bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-xs uppercase text-ink-300">
              <th className="p-4">Product</th>
              <th className="p-4">SKU</th>
              <th className="p-4">Category</th>
              <th className="p-4">Price</th>
              <th className="p-4">Stock</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-ink-500">
                  Loading catalog...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-ink-500">
                  No products found.
                </td>
              </tr>
            ) : (
              products.map((p) => (
                <tr key={p.id} className="hover:bg-brand-50/40">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveImageUrl(p.imageUrl)}
                        alt={p.name}
                        className="h-11 w-11 object-cover bg-brand-50 border border-ink-100 shrink-0"
                      />
                      <div>
                        <p className="font-semibold text-ink-900">{p.name}</p>
                        <div className="flex items-center gap-2 text-[10px] text-ink-500">
                          {p.isFeatured && (
                            <span className="font-semibold uppercase tracking-wider text-brand-700">
                              Featured
                            </span>
                          )}
                          {Array.isArray(p.gallery) && p.gallery.length > 1 && (
                            <span>{p.gallery.length} images</span>
                          )}
                          {(p.variants?.length ?? 0) > 0 && (
                            <span className="text-brand-600 font-medium">
                              {p.variants!.length} variations
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 font-mono text-xs text-ink-500">{p.sku}</td>
                  <td className="p-4 text-xs text-ink-700">{p.category?.name}</td>
                  <td className="p-4 font-semibold text-ink-900">
                    {formatMoney(p.price, settings.currencySymbol)}
                  </td>
                  <td className="p-4">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => adjustStock(p, p.stock - 1)}
                        className="h-6 w-6 border border-ink-100 text-xs hover:bg-brand-50"
                      >
                        -
                      </button>
                      <span
                        className={`w-8 text-center text-xs font-semibold ${
                          p.stock <= 5 ? 'text-rose-700' : 'text-ink-900'
                        }`}
                      >
                        {p.stock}
                      </span>
                      <button
                        onClick={() => adjustStock(p, p.stock + 1)}
                        className="h-6 w-6 border border-ink-100 text-xs hover:bg-brand-50"
                      >
                        +
                      </button>
                    </div>
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-0.5 text-[11px] font-semibold ${
                        p.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {p.isActive ? 'Active' : 'Archived'}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-1">
                    <button
                      onClick={() => openEdit(p)}
                      className="inline-flex h-8 w-8 items-center justify-center text-ink-500 hover:bg-brand-50 hover:text-ink-900"
                      title="Edit"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(p)}
                      className="inline-flex h-8 w-8 items-center justify-center text-ink-400 hover:bg-rose-50 hover:text-rose-700"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-white p-6 sm:p-8 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-ink-100 pb-3">
              <h2 className="font-serif text-2xl text-ink-900">
                {form.id ? 'Edit Product' : 'Create Product'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-ink-500 hover:text-ink-900">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-ink-700 mb-1">Product Name</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-700 mb-1">SKU</label>
                  <input
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                    className="input-field uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-700 mb-1">Category</label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="input-field"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-700 mb-1">Price</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-700 mb-1">
                    Compare At Price (Optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={form.compareAtPrice}
                    onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-700 mb-1">Stock</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-700 mb-1">Brand</label>
                  <input
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    className="input-field"
                  />
                </div>

                {/* Multi-Image Upload & Live Preview Gallery */}
                <div className="sm:col-span-2 border border-ink-100 bg-brand-50/60 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-ink-900">
                        Product Images &amp; Preview ({form.gallery.length})
                      </p>
                      <p className="text-[11px] text-ink-500">
                        Upload multiple images at once or add URLs. Click &quot;Set Cover&quot; to pick the main photo.
                      </p>
                    </div>
                    <label className="btn-primary cursor-pointer shrink-0">
                      <Upload className="h-3.5 w-3.5" />
                      {uploading ? 'Uploading...' : 'Upload Images'}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleMultiImageUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Primary Cover Preview + Add URL */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    <div className="sm:col-span-4 aspect-square border border-ink-100 bg-white overflow-hidden relative">
                      {form.imageUrl ? (
                        <img
                          src={resolveImageUrl(form.imageUrl)}
                          alt="Cover preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full flex flex-col items-center justify-center text-xs text-ink-300">
                          <ImagePlus className="h-6 w-6 mb-1" />
                          No cover image
                        </div>
                      )}
                      <span className="absolute left-0 top-2 bg-brand-600 px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
                        Cover Preview
                      </span>
                    </div>

                    <div className="sm:col-span-8 space-y-2.5">
                      <label className="block text-xs font-semibold text-ink-700">
                        Primary Cover URL
                      </label>
                      <input
                        required
                        value={form.imageUrl}
                        onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                        placeholder="/uploads/... or https://..."
                        className="input-field"
                      />

                      <label className="block text-xs font-semibold text-ink-700 pt-1">
                        Add Extra Image URL
                      </label>
                      <div className="flex gap-2">
                        <input
                          value={newImageUrlInput}
                          onChange={(e) => setNewImageUrlInput(e.target.value)}
                          placeholder="Paste another image URL..."
                          className="input-field flex-1"
                        />
                        <button
                          type="button"
                          onClick={handleAddImageUrl}
                          className="btn-secondary shrink-0"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Gallery Thumbnails */}
                  {form.gallery.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 pt-2 border-t border-ink-100">
                      {form.gallery.map((url, idx) => {
                        const isCover = form.imageUrl === url;
                        return (
                          <div
                            key={`${url}-${idx}`}
                            className={`relative border bg-white p-1.5 space-y-1.5 ${
                              isCover ? 'border-brand-600 ring-1 ring-brand-600' : 'border-ink-100'
                            }`}
                          >
                            <div className="aspect-square bg-brand-50 overflow-hidden">
                              <img
                                src={resolveImageUrl(url)}
                                alt={`Gallery ${idx + 1}`}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="flex items-center justify-between gap-1">
                              <button
                                type="button"
                                onClick={() => handleSetCover(url)}
                                className={`flex-1 py-0.5 text-[10px] font-semibold uppercase ${
                                  isCover
                                    ? 'bg-brand-600 text-white'
                                    : 'bg-brand-50 text-ink-700 hover:bg-brand-100'
                                }`}
                              >
                                {isCover ? (
                                  <span className="inline-flex items-center gap-0.5">
                                    <Star className="h-2.5 w-2.5 fill-current" /> Cover
                                  </span>
                                ) : (
                                  'Set Cover'
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveImage(url)}
                                className="p-1 text-ink-400 hover:text-rose-700"
                                title="Remove image"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-ink-700 mb-1">Description</label>
                  <textarea
                    rows={3}
                    required
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="input-field"
                  />
                </div>

                {/* Product Variations Builder */}
                <div className="sm:col-span-2 border border-ink-100 bg-brand-50/60 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-brand-600" />
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-ink-900">
                          Product Variations ({form.variants.length})
                        </p>
                        <p className="text-[11px] text-ink-500">
                          Add size, weight, pack, or color options with individual price and stock.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {variationAttributes.length > 0 && (
                        <select
                          value={selectedPresetAttr}
                          onChange={(e) => {
                            const attrName = e.target.value;
                            setSelectedPresetAttr('');
                            const attr = variationAttributes.find((a) => a.name === attrName);
                            if (!attr || !Array.isArray(attr.values)) return;
                            const baseSku = form.sku.trim().toUpperCase() || 'SKU';
                            const basePrice = form.price || '99';
                            setForm((prev) => {
                              const existingNames = new Set(
                                prev.variants.map((v) => v.name.toLowerCase())
                              );
                              const added: VariantDraft[] = attr.values
                                .filter((val) => !existingNames.has(val.toLowerCase()))
                                .map((val) => ({
                                  attributeKey: attr.name,
                                  name: val,
                                  sku: `${baseSku}-${val
                                    .replace(/[^a-zA-Z0-9]/g, '')
                                    .toUpperCase()
                                    .slice(0, 6)}`,
                                  price: basePrice,
                                  compareAtPrice: prev.compareAtPrice,
                                  stock: prev.stock || '10',
                                  imageUrl: '',
                                  gallery: [],
                                  isActive: true,
                                }));
                              return { ...prev, variants: [...prev.variants, ...added] };
                            });
                          }}
                          className="border border-ink-100 bg-white px-2.5 py-1.5 text-xs text-ink-900"
                        >
                          <option value="">+ Generate from Attribute...</option>
                          {variationAttributes.map((a) => (
                            <option key={a.id} value={a.name}>
                              {a.name} ({Array.isArray(a.values) ? a.values.join(', ') : ''})
                            </option>
                          ))}
                        </select>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          const baseSku = form.sku.trim().toUpperCase() || 'SKU';
                          setForm((prev) => ({
                            ...prev,
                            variants: [
                              ...prev.variants,
                              {
                                attributeKey: variationAttributes[0]?.name ?? 'Option',
                                name: '',
                                sku: `${baseSku}-V${prev.variants.length + 1}`,
                                price: prev.price || '',
                                compareAtPrice: prev.compareAtPrice,
                                stock: prev.stock || '10',
                                imageUrl: '',
                                gallery: [],
                                isActive: true,
                              },
                            ],
                          }));
                        }}
                        className="btn-secondary py-1.5 px-3"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Row
                      </button>
                    </div>
                  </div>

                  {form.variants.length > 0 && (
                    <div className="space-y-2.5">
                      {form.variants.map((variant, idx) => (
                        <div
                          key={variant.id ?? `new-${idx}`}
                          className="grid grid-cols-1 sm:grid-cols-12 gap-2 border border-ink-100 bg-white p-3 items-end"
                        >
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-semibold uppercase text-ink-500 mb-1">
                              Type
                            </label>
                            <input
                              value={variant.attributeKey}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  variants: prev.variants.map((item, i) =>
                                    i === idx ? { ...item, attributeKey: e.target.value } : item
                                  ),
                                }))
                              }
                              placeholder="Weight"
                              className="input-field py-1.5 text-xs"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-[10px] font-semibold uppercase text-ink-500 mb-1">
                              Option Value
                            </label>
                            <input
                              required
                              value={variant.name}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  variants: prev.variants.map((item, i) =>
                                    i === idx ? { ...item, name: e.target.value } : item
                                  ),
                                }))
                              }
                              placeholder="250g / Large"
                              className="input-field py-1.5 text-xs"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-semibold uppercase text-ink-500 mb-1">
                              SKU
                            </label>
                            <input
                              required
                              value={variant.sku}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  variants: prev.variants.map((item, i) =>
                                    i === idx
                                      ? { ...item, sku: e.target.value.toUpperCase() }
                                      : item
                                  ),
                                }))
                              }
                              className="input-field py-1.5 text-xs uppercase"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-semibold uppercase text-ink-500 mb-1">
                              Price
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              min="0.01"
                              required
                              value={variant.price}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  variants: prev.variants.map((item, i) =>
                                    i === idx ? { ...item, price: e.target.value } : item
                                  ),
                                }))
                              }
                              className="input-field py-1.5 text-xs"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-semibold uppercase text-ink-500 mb-1">
                              Stock
                            </label>
                            <input
                              type="number"
                              min="0"
                              required
                              value={variant.stock}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  variants: prev.variants.map((item, i) =>
                                    i === idx ? { ...item, stock: e.target.value } : item
                                  ),
                                }))
                              }
                              className="input-field py-1.5 text-xs"
                            />
                          </div>
                          <div className="sm:col-span-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  variants: prev.variants.filter((_, i) => i !== idx),
                                }))
                              }
                              className="p-2 text-ink-400 hover:text-rose-700"
                              title="Remove variation"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="sm:col-span-12 space-y-2.5 pt-2 border-t border-ink-100/70">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <div className="h-10 w-10 border border-ink-100 bg-brand-50 overflow-hidden shrink-0">
                                  <img
                                    src={resolveImageUrl(variant.imageUrl || form.imageUrl)}
                                    alt={variant.name || 'Variation'}
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                                <div className="text-[11px]">
                                  <p className="font-semibold text-ink-900">
                                    {variant.gallery.length > 0
                                      ? `Variation Images (${variant.gallery.length})`
                                      : 'Using Main Product Images'}
                                  </p>
                                  <p className="text-[10px] text-ink-500">
                                    Upload variation-only images (if none uploaded, main product images will show)
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <label className="btn-secondary cursor-pointer py-1 px-2.5 text-[10px]">
                                  <Upload className="h-3 w-3" />
                                  Upload Images
                                  <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={(e) => handleVariantImageUpload(idx, e)}
                                    className="hidden"
                                  />
                                </label>

                                {(variant.imageUrl || variant.gallery.length > 0) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setForm((prev) => ({
                                        ...prev,
                                        variants: prev.variants.map((item, i) =>
                                          i === idx ? { ...item, imageUrl: '', gallery: [] } : item
                                        ),
                                      }))
                                    }
                                    className="text-[10px] font-semibold text-ink-500 hover:text-rose-700 underline"
                                  >
                                    Use Main
                                  </button>
                                )}
                              </div>
                            </div>

                            {variant.gallery.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {variant.gallery.map((url, imgIdx) => {
                                  const isVarCover = variant.imageUrl === url;
                                  return (
                                    <div
                                      key={`${url}-${imgIdx}`}
                                      className={`border bg-white p-1 space-y-1 w-16 ${
                                        isVarCover
                                          ? 'border-brand-600 ring-1 ring-brand-600'
                                          : 'border-ink-100'
                                      }`}
                                    >
                                      <div className="h-12 w-full bg-brand-50 overflow-hidden">
                                        <img
                                          src={resolveImageUrl(url)}
                                          alt=""
                                          className="h-full w-full object-cover"
                                        />
                                      </div>
                                      <div className="flex items-center justify-between gap-0.5">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setForm((prev) => ({
                                              ...prev,
                                              variants: prev.variants.map((item, i) =>
                                                i === idx ? { ...item, imageUrl: url } : item
                                              ),
                                            }))
                                          }
                                          className={`flex-1 text-[9px] font-semibold uppercase py-0.5 ${
                                            isVarCover
                                              ? 'bg-brand-600 text-white'
                                              : 'bg-brand-50 text-ink-700'
                                          }`}
                                        >
                                          {isVarCover ? 'Cover' : 'Set'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setForm((prev) => ({
                                              ...prev,
                                              variants: prev.variants.map((item, i) => {
                                                if (i !== idx) return item;
                                                const nextG = item.gallery.filter((g) => g !== url);
                                                return {
                                                  ...item,
                                                  gallery: nextG,
                                                  imageUrl:
                                                    item.imageUrl === url
                                                      ? nextG[0] ?? ''
                                                      : item.imageUrl,
                                                };
                                              }),
                                            }))
                                          }
                                          className="p-0.5 text-ink-400 hover:text-rose-700"
                                          title="Remove image"
                                        >
                                          <X className="h-3 w-3" />
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-6 pt-1 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  />
                  Featured on Home
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  Active on Storefront
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-ink-100">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : form.id ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
