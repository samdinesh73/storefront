'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Layers, Plus, Trash2, Upload, X } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { Product, ProductVariant, VariationAttribute } from '@/types';
import { useStore } from '@/context/StoreContext';

export default function AdminVariationsPage() {
  const { settings, notify } = useStore();
  const [tab, setTab] = useState<'attributes' | 'products'>('attributes');

  const [attributes, setAttributes] = useState<VariationAttribute[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Attribute Modal
  const [attrModalOpen, setAttrModalOpen] = useState(false);
  const [editAttrId, setEditAttrId] = useState<number | null>(null);
  const [attrName, setAttrName] = useState('');
  const [attrValuesText, setAttrValuesText] = useState('');
  const [savingAttr, setSavingAttr] = useState(false);

  // Product Variant Modal
  const [variantModalOpen, setVariantModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [editVariantId, setEditVariantId] = useState<number | null>(null);
  const [vName, setVName] = useState('');
  const [vAttrKey, setVAttrKey] = useState('');
  const [vSku, setVSku] = useState('');
  const [vPrice, setVPrice] = useState('');
  const [vCompareAt, setVCompareAt] = useState('');
  const [vStock, setVStock] = useState('10');
  const [vImageUrl, setVImageUrl] = useState('');
  const [vGallery, setVGallery] = useState<string[]>([]);
  const [vIsActive, setVIsActive] = useState(true);
  const [savingVariant, setSavingVariant] = useState(false);
  const [uploadingVariantImg, setUploadingVariantImg] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [attrRes, prodRes] = await Promise.all([
        apiRequest<{ attributes: VariationAttribute[] }>('/admin/variations/attributes'),
        apiRequest<{ products: Product[] }>('/admin/products'),
      ]);
      setAttributes(attrRes.attributes);
      setProducts(prodRes.products);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load variations', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openNewAttr = () => {
    setEditAttrId(null);
    setAttrName('');
    setAttrValuesText('');
    setAttrModalOpen(true);
  };

  const openEditAttr = (attr: VariationAttribute) => {
    setEditAttrId(attr.id);
    setAttrName(attr.name);
    setAttrValuesText(Array.isArray(attr.values) ? attr.values.join(', ') : '');
    setAttrModalOpen(true);
  };

  const saveAttribute = async (e: React.FormEvent) => {
    e.preventDefault();
    const values = attrValuesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (values.length === 0) {
      notify('Enter at least one comma-separated option value', 'error');
      return;
    }

    setSavingAttr(true);
    try {
      const payload = { name: attrName.trim(), values };
      if (editAttrId) {
        await apiRequest(`/admin/variations/attributes/${editAttrId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Variation attribute updated');
      } else {
        await apiRequest('/admin/variations/attributes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Variation attribute created');
      }
      setAttrModalOpen(false);
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save attribute', 'error');
    } finally {
      setSavingAttr(false);
    }
  };

  const deleteAttribute = async (attr: VariationAttribute) => {
    if (!window.confirm(`Delete attribute "${attr.name}"?`)) return;
    try {
      await apiRequest(`/admin/variations/attributes/${attr.id}`, { method: 'DELETE' });
      notify('Variation attribute deleted');
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const openAddVariant = (product: Product) => {
    setSelectedProduct(product);
    setEditVariantId(null);
    setVName('');
    setVAttrKey(attributes[0]?.name ?? 'Option');
    setVSku(`${product.sku}-V${(product.variants?.length ?? 0) + 1}`);
    setVPrice(String(product.price));
    setVCompareAt(product.compareAtPrice ? String(product.compareAtPrice) : '');
    setVStock('10');
    setVImageUrl('');
    setVGallery([]);
    setVIsActive(true);
    setVariantModalOpen(true);
  };

  const openEditVariant = (product: Product, variant: ProductVariant) => {
    setSelectedProduct(product);
    setEditVariantId(variant.id);
    setVName(variant.name);
    const firstKey = variant.attributes ? Object.keys(variant.attributes)[0] : '';
    setVAttrKey(firstKey || attributes[0]?.name || 'Option');
    setVSku(variant.sku);
    setVPrice(String(variant.price));
    setVCompareAt(variant.compareAtPrice ? String(variant.compareAtPrice) : '');
    setVStock(String(variant.stock));
    const varImgs = Array.from(
      new Set(
        [
          variant.imageUrl,
          ...(Array.isArray(variant.gallery) ? variant.gallery : []),
        ].filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
      )
    );
    setVImageUrl(variant.imageUrl ?? varImgs[0] ?? '');
    setVGallery(varImgs);
    setVIsActive(variant.isActive);
    setVariantModalOpen(true);
  };

  const handleVariantFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingVariantImg(true);
    try {
      const body = new FormData();
      Array.from(files).forEach((file) => body.append('images', file));
      const res = await apiRequest<{ urls: string[] }>('/admin/upload-multiple', {
        method: 'POST',
        body,
      });
      setVGallery((prev) => Array.from(new Set([...prev, ...res.urls])));
      setVImageUrl((prev) => prev || res.urls[0] || '');
      notify(`Uploaded ${res.urls.length} variation image(s)`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploadingVariantImg(false);
      e.target.value = '';
    }
  };

  const saveVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setSavingVariant(true);
    try {
      const nextGallery = Array.from(
        new Set([vImageUrl.trim(), ...vGallery].filter((u) => u.trim().length > 0))
      );
      const payload = {
        name: vName.trim(),
        attributes: vAttrKey.trim() ? { [vAttrKey.trim()]: vName.trim() } : null,
        sku: vSku.trim().toUpperCase(),
        price: Number(vPrice),
        compareAtPrice: vCompareAt ? Number(vCompareAt) : null,
        stock: Number(vStock),
        imageUrl: vImageUrl.trim() || nextGallery[0] || null,
        gallery: nextGallery.length > 0 ? nextGallery : null,
        isActive: vIsActive,
      };

      if (editVariantId) {
        await apiRequest(`/admin/variants/${editVariantId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Variation updated');
      } else {
        await apiRequest(`/admin/products/${selectedProduct.id}/variants`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Variation added to product');
      }
      setVariantModalOpen(false);
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save variation', 'error');
    } finally {
      setSavingVariant(false);
    }
  };

  const deleteVariant = async (variant: ProductVariant) => {
    if (!window.confirm(`Delete variation "${variant.name}"?`)) return;
    try {
      await apiRequest(`/admin/variants/${variant.id}`, { method: 'DELETE' });
      notify('Variation removed');
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const productGalleryChoices = selectedProduct
    ? Array.from(
        new Set(
          [
            selectedProduct.imageUrl,
            ...(Array.isArray(selectedProduct.gallery) ? selectedProduct.gallery : []),
          ].filter((u): u is string => typeof u === 'string' && u.length > 0)
        )
      )
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Options &amp; SKUs
          </p>
          <h1 className="font-serif text-4xl text-ink-900 mt-1">Variations</h1>
        </div>

        {tab === 'attributes' && (
          <button onClick={openNewAttr} className="btn-primary">
            <Plus className="h-4 w-4" /> New Attribute
          </button>
        )}
      </div>

      {/* Tab Switcher */}
      <div className="flex border-b border-ink-100 bg-white">
        <button
          type="button"
          onClick={() => setTab('attributes')}
          className={`px-5 py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition ${
            tab === 'attributes'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-ink-500 hover:text-ink-900'
          }`}
        >
          Variation Attributes ({attributes.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('products')}
          className={`px-5 py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition ${
            tab === 'products'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-ink-500 hover:text-ink-900'
          }`}
        >
          Product Variants ({products.reduce((s, p) => s + (p.variants?.length ?? 0), 0)})
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-sm text-ink-500">Loading variations...</div>
      ) : tab === 'attributes' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {attributes.map((attr) => (
            <div
              key={attr.id}
              className="border border-ink-100 bg-white p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-brand-600" />
                    <h3 className="font-semibold text-ink-900">{attr.name}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditAttr(attr)}
                      className="p-1.5 text-ink-500 hover:bg-brand-50 hover:text-ink-900"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => deleteAttribute(attr)}
                      className="p-1.5 text-ink-400 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(Array.isArray(attr.values) ? attr.values : []).map((val) => (
                    <span
                      key={val}
                      className="border border-ink-100 bg-brand-50 px-2.5 py-1 text-xs font-medium text-ink-900"
                    >
                      {val}
                    </span>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-ink-300 border-t border-ink-100 pt-2.5">
                Reusable preset options for product creation
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {products.map((product) => {
            const variants = product.variants ?? [];
            return (
              <div key={product.id} className="border border-ink-100 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <img
                      src={resolveImageUrl(product.imageUrl)}
                      alt={product.name}
                      className="h-12 w-12 object-cover bg-brand-50 border border-ink-100"
                    />
                    <div>
                      <p className="font-semibold text-ink-900">{product.name}</p>
                      <p className="text-xs text-ink-500 font-mono">
                        Base SKU: {product.sku} • Base Price:{' '}
                        {formatMoney(product.price, settings.currencySymbol)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => openAddVariant(product)}
                    className="btn-secondary py-2 px-3.5"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Variation
                  </button>
                </div>

                {variants.length > 0 ? (
                  <div className="overflow-x-auto border-t border-ink-100 pt-3">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="text-[11px] uppercase text-ink-300 border-b border-ink-100">
                          <th className="py-2 pr-3">Variation</th>
                          <th className="py-2 pr-3">SKU</th>
                          <th className="py-2 pr-3">Price</th>
                          <th className="py-2 pr-3">Stock</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ink-100">
                        {variants.map((v) => (
                          <tr key={v.id}>
                            <td className="py-2.5 pr-3 font-semibold text-ink-900">
                              <div className="flex items-center gap-2">
                                {v.imageUrl && (
                                  <img
                                    src={resolveImageUrl(v.imageUrl)}
                                    alt={v.name}
                                    className="h-7 w-7 object-cover border border-ink-100"
                                  />
                                )}
                                <span>{v.name}</span>
                              </div>
                            </td>
                            <td className="py-2.5 pr-3 font-mono text-ink-500">{v.sku}</td>
                            <td className="py-2.5 pr-3 font-semibold text-ink-900">
                              {formatMoney(v.price, settings.currencySymbol)}
                            </td>
                            <td className="py-2.5 pr-3">{v.stock}</td>
                            <td className="py-2.5 pr-3">
                              <span
                                className={`px-2 py-0.5 text-[10px] font-semibold ${
                                  v.isActive
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-stone-100 text-stone-600'
                                }`}
                              >
                                {v.isActive ? 'Active' : 'Hidden'}
                              </span>
                            </td>
                            <td className="py-2.5 text-right space-x-1">
                              <button
                                onClick={() => openEditVariant(product, v)}
                                className="p-1 text-ink-500 hover:text-ink-900"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => deleteVariant(v)}
                                className="p-1 text-ink-400 hover:text-rose-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-ink-300 border-t border-ink-100 pt-3">
                    No variations added yet for this product.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Attribute Modal */}
      {attrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-ink-100 pb-3">
              <h2 className="font-serif text-2xl text-ink-900">
                {editAttrId ? 'Edit Attribute' : 'New Variation Attribute'}
              </h2>
              <button onClick={() => setAttrModalOpen(false)} className="text-ink-500">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveAttribute} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Attribute Name (e.g. Weight, Size, Color)
                </label>
                <input
                  required
                  value={attrName}
                  onChange={(e) => setAttrName(e.target.value)}
                  placeholder="Weight"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">
                  Values (comma-separated)
                </label>
                <textarea
                  rows={3}
                  required
                  value={attrValuesText}
                  onChange={(e) => setAttrValuesText(e.target.value)}
                  placeholder="100g, 250g, 500g, 1kg"
                  className="input-field"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-ink-100">
                <button
                  type="button"
                  onClick={() => setAttrModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={savingAttr} className="btn-primary">
                  {savingAttr ? 'Saving...' : 'Save Attribute'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Variant Modal */}
      {variantModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-ink-100 pb-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-brand-700 font-semibold">
                  {selectedProduct.name}
                </p>
                <h2 className="font-serif text-2xl text-ink-900">
                  {editVariantId ? 'Edit Variation' : 'Add Variation'}
                </h2>
              </div>
              <button onClick={() => setVariantModalOpen(false)} className="text-ink-500">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveVariant} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-ink-700 mb-1">
                    Attribute Type
                  </label>
                  <select
                    value={vAttrKey}
                    onChange={(e) => setVAttrKey(e.target.value)}
                    className="input-field"
                  >
                    {attributes.map((a) => (
                      <option key={a.id} value={a.name}>
                        {a.name}
                      </option>
                    ))}
                    <option value="Option">Custom Option</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-700 mb-1">
                    Option Label (e.g. 250g, Large, Navy)
                  </label>
                  <input
                    required
                    value={vName}
                    onChange={(e) => setVName(e.target.value)}
                    placeholder="250g"
                    className="input-field"
                  />
                </div>
              </div>

              {/* Quick preset pills from selected attribute */}
              {(() => {
                const matched = attributes.find((a) => a.name === vAttrKey);
                if (!matched || !Array.isArray(matched.values)) return null;
                return (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-ink-500 mr-1">Quick pick:</span>
                    {matched.values.map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          setVName(val);
                          if (!editVariantId) {
                            const suffix = val.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
                            setVSku(`${selectedProduct.sku}-${suffix || 'VAR'}`);
                          }
                        }}
                        className={`border px-2 py-0.5 text-[11px] font-medium ${
                          vName === val
                            ? 'border-brand-600 bg-brand-600 text-white'
                            : 'border-ink-100 bg-brand-50 text-ink-700 hover:border-brand-600'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-ink-700 mb-1">Variant SKU</label>
                  <input
                    required
                    value={vSku}
                    onChange={(e) => setVSku(e.target.value.toUpperCase())}
                    className="input-field uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-700 mb-1">Stock</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={vStock}
                    onChange={(e) => setVStock(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-700 mb-1">Price</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={vPrice}
                    onChange={(e) => setVPrice(e.target.value)}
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
                    value={vCompareAt}
                    onChange={(e) => setVCompareAt(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="border border-ink-100 bg-brand-50/60 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-ink-900">
                      Variation Images ({vGallery.length})
                    </p>
                    <p className="text-[11px] text-ink-500">
                      Upload multiple images for this variation alone. Falls back to main product images if none uploaded.
                    </p>
                  </div>
                  <label className="btn-secondary cursor-pointer py-1.5 px-3 text-[11px] shrink-0">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingVariantImg ? 'Uploading...' : 'Upload Images'}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleVariantFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-16 w-16 border border-ink-100 bg-white overflow-hidden shrink-0">
                    <img
                      src={resolveImageUrl(vImageUrl || selectedProduct.imageUrl)}
                      alt="Variation preview"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <input
                      value={vImageUrl}
                      onChange={(e) => {
                        const val = e.target.value;
                        setVImageUrl(val);
                      }}
                      placeholder="Optional cover URL (uses main product image if blank)"
                      className="input-field py-1.5 text-xs"
                    />
                    {(vImageUrl || vGallery.length > 0) && (
                      <button
                        type="button"
                        onClick={() => {
                          setVImageUrl('');
                          setVGallery([]);
                        }}
                        className="text-[11px] font-semibold text-ink-500 hover:text-rose-700 underline"
                      >
                        Clear all &amp; use main product images
                      </button>
                    )}
                  </div>
                </div>

                {vGallery.length > 0 && (
                  <div className="grid grid-cols-5 gap-2 pt-2 border-t border-ink-100">
                    {vGallery.map((url, idx) => {
                      const isCover = vImageUrl === url;
                      return (
                        <div
                          key={`${url}-${idx}`}
                          className={`border bg-white p-1 space-y-1 ${
                            isCover ? 'border-brand-600 ring-1 ring-brand-600' : 'border-ink-100'
                          }`}
                        >
                          <div className="aspect-square bg-brand-50 overflow-hidden">
                            <img src={resolveImageUrl(url)} alt="" className="h-full w-full object-cover" />
                          </div>
                          <div className="flex items-center justify-between gap-0.5">
                            <button
                              type="button"
                              onClick={() => setVImageUrl(url)}
                              className={`flex-1 py-0.5 text-[9px] font-semibold uppercase ${
                                isCover ? 'bg-brand-600 text-white' : 'bg-brand-50 text-ink-700'
                              }`}
                            >
                              {isCover ? 'Cover' : 'Set'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = vGallery.filter((g) => g !== url);
                                setVGallery(next);
                                if (vImageUrl === url) setVImageUrl(next[0] ?? '');
                              }}
                              className="p-0.5 text-ink-400 hover:text-rose-700"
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

              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={vIsActive}
                  onChange={(e) => setVIsActive(e.target.checked)}
                />
                Active option
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-ink-100">
                <button
                  type="button"
                  onClick={() => setVariantModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={savingVariant} className="btn-primary">
                  {savingVariant ? 'Saving...' : 'Save Variation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
