'use client';

import React, { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { StoreSetting } from '@/types';
import { useStore } from '@/context/StoreContext';

export default function AdminSettingsPage() {
  const { refreshSettings, notify } = useStore();
  const [storeName, setStoreName] = useState('Veloce Store');
  const [storeTagline, setStoreTagline] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const [taxRatePercent, setTaxRatePercent] = useState('8');
  const [flatShippingFee, setFlatShippingFee] = useState('12');
  const [freeShippingThreshold, setFreeShippingThreshold] = useState('150');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest<{ settings: StoreSetting }>('/admin/settings')
      .then((res) => {
        const s = res.settings;
        setStoreName(s.storeName);
        setStoreTagline(s.storeTagline);
        setSupportEmail(s.supportEmail);
        setCurrencySymbol(s.currencySymbol);
        setTaxRatePercent(String(s.taxRatePercent));
        setFlatShippingFee(String(s.flatShippingFee));
        setFreeShippingThreshold(String(s.freeShippingThreshold));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          storeName,
          storeTagline,
          supportEmail,
          currencySymbol,
          taxRatePercent: Number(taxRatePercent),
          flatShippingFee: Number(flatShippingFee),
          freeShippingThreshold: Number(freeShippingThreshold),
        }),
      });
      await refreshSettings();
      notify('Store settings saved');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-sm text-ink-500">Loading store settings...</div>;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
          Configuration
        </p>
        <h1 className="font-serif text-4xl text-ink-900 mt-1">Store Settings</h1>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-ink-100 bg-white p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">Store Name</label>
            <input
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">Support Email</label>
            <input
              type="email"
              required
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-ink-700 mb-1">Tagline</label>
            <input
              required
              value={storeTagline}
              onChange={(e) => setStoreTagline(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">Currency Symbol</label>
            <input
              required
              value={currencySymbol}
              onChange={(e) => setCurrencySymbol(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">Tax Rate (%)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="50"
              required
              value={taxRatePercent}
              onChange={(e) => setTaxRatePercent(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">Flat Shipping Fee</label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={flatShippingFee}
              onChange={(e) => setFlatShippingFee(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">
              Free Shipping Threshold
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={freeShippingThreshold}
              onChange={(e) => setFreeShippingThreshold(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : 'Save Store Settings'}
        </button>
      </form>
    </div>
  );
}
