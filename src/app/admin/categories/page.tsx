'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, ImagePlus, Plus, Trash2, Upload, X } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '@/lib/api';
import { Category } from '@/types';
import { useStore } from '@/context/StoreContext';

export default function AdminCategoriesPage() {
  const { notify } = useStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [editId, setEditId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('/images/products/headphones.svg');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ categories: Category[] }>('/admin/categories');
      setCategories(res.categories);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load categories', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => {
    setEditId(null);
    setName('');
    setDescription('');
    setImageUrl('/images/products/headphones.svg');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditId(cat.id);
    setName(cat.name);
    setDescription(cat.description ?? '');
    setImageUrl(cat.imageUrl ?? '');
    setIsActive(cat.isActive);
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append('image', file);
      const res = await apiRequest<{ url: string }>('/admin/upload', {
        method: 'POST',
        body,
      });
      setImageUrl(res.url);
      notify('Category image uploaded');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        description: description || null,
        imageUrl: imageUrl.trim() || null,
        isActive,
      };
      if (editId) {
        await apiRequest(`/admin/categories/${editId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Category updated');
      } else {
        await apiRequest('/admin/categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Category created');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save category', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: Category) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await apiRequest(`/admin/categories/${cat.id}`, { method: 'DELETE' });
      notify('Category deleted');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Cannot delete category', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Taxonomy
          </p>
          <h1 className="font-serif text-4xl text-ink-900 mt-1">Categories</h1>
        </div>
        <button onClick={openNew} className="btn-primary">
          <Plus className="h-4 w-4" /> New Category
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <p className="text-sm text-ink-500">Loading categories...</p>
        ) : (
          categories.map((cat) => (
            <div
              key={cat.id}
              className="border border-ink-100 bg-white p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <img
                  src={resolveImageUrl(cat.imageUrl)}
                  alt={cat.name}
                  className="h-14 w-14 object-cover bg-brand-50 border border-ink-100 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-ink-900 truncate">{cat.name}</h3>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-semibold ${
                        cat.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {cat.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-ink-300">{cat.slug}</p>
                  {cat.description && (
                    <p className="text-xs text-ink-500 mt-1 line-clamp-2">{cat.description}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-ink-100 pt-3 text-xs">
                <span className="text-ink-500 font-medium">
                  {cat._count?.products ?? 0} linked products
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEdit(cat)}
                    className="p-1.5 text-ink-500 hover:bg-brand-50 hover:text-ink-900"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(cat)}
                    className="p-1.5 text-ink-400 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-ink-100 pb-3">
              <h2 className="font-serif text-2xl text-ink-900">
                {editId ? 'Edit Category' : 'New Category'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-ink-500">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                />
              </div>

              <div className="border border-ink-100 bg-brand-50/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-ink-900">
                    Category Image &amp; Preview
                  </span>
                  <label className="btn-primary cursor-pointer py-2 px-3">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? 'Uploading...' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-4">
                  <div className="h-24 w-24 border border-ink-100 bg-white overflow-hidden shrink-0">
                    {imageUrl.trim() ? (
                      <img
                        src={resolveImageUrl(imageUrl)}
                        alt="Category preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex flex-col items-center justify-center text-[10px] text-ink-300">
                        <ImagePlus className="h-5 w-5 mb-1" />
                        No image
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <input
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="/uploads/... or https://..."
                      className="input-field"
                    />
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        className="text-xs text-rose-700 hover:underline"
                      >
                        Clear image
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="input-field"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Visible on storefront
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-ink-100">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
