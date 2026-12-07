'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, User as UserIcon } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { apiRequest } from '@/lib/api';

interface InfoRowItem {
  id: string;
  label: string;
  content: string;
}

export default function AccountPage() {
  const { user, authLoading, refreshUser, logout, settings, notify } = useStore();

  const [openSection, setOpenSection] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name ?? '');
      setPhone(user.phone ?? '');
      setAddress(user.address ?? '');
      setCity(user.city ?? '');
      setState(user.state ?? '');
      setPostalCode(user.postalCode ?? '');
      setCountry(user.country ?? '');
    }
  }, [user]);

  const toggleSection = (key: string) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name,
          phone: phone || null,
          address: address || null,
          city: city || null,
          state: state || null,
          postalCode: postalCode || null,
          country: country || null,
        }),
      });
      await refreshUser();
      notify('Profile updated');
      setOpenSection(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPass(true);
    try {
      await apiRequest('/auth/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      notify('Password updated');
      setOpenSection(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update password', 'error');
    } finally {
      setSavingPass(false);
    }
  };

  const policyRows: InfoRowItem[] = [
    {
      id: 'how-to-return',
      label: 'How To Return',
      content:
        'Pending orders can be cancelled immediately from your Order Details page. Delivered items may be returned within 30 days by contacting support.',
    },
    {
      id: 'redeem-coupon',
      label: 'How Do I Redeem My Coupon?',
      content: `Enter active codes like WELCOME10 (10% off orders above ${settings.currencySymbol}50) or SAVE25 (${settings.currencySymbol}25 off orders above ${settings.currencySymbol}150) on the Checkout page before placing your order.`,
    },
    {
      id: 'terms',
      label: 'Terms & Conditions',
      content: `Orders placed on ${settings.storeName} are subject to stock availability and verification at checkout.`,
    },
    {
      id: 'promo-terms',
      label: 'Promotions Terms & Conditions',
      content:
        'Promotional codes apply once per order, cannot be combined with other codes, and require the minimum order threshold.',
    },
    {
      id: 'refunds',
      label: 'Returns & Refunds Policy',
      content:
        'Cancelled pre-paid orders are marked as Refunded immediately and inventory is automatically restocked.',
    },
    {
      id: 'privacy',
      label: 'We Respect Your Privacy',
      content:
        'Your account credentials, shipping addresses, and order history are stored securely in your private MySQL database.',
    },
    {
      id: 'fees',
      label: 'Fees & Payments',
      content: `We accept Card (Simulated), Cash on Delivery (COD), and Bank Transfer. Standard tax is ${settings.taxRatePercent}%.`,
    },
    {
      id: 'shipping',
      label: 'Delivery and Shipping Policy',
      content: `Flat shipping is ${settings.currencySymbol}${settings.flatShippingFee.toFixed(
        2
      )}, with complimentary free shipping on orders over ${settings.currencySymbol}${settings.freeShippingThreshold.toFixed(
        0
      )}.`,
    },
    {
      id: 'who-we-are',
      label: 'Who We Are',
      content: `${settings.storeName} — ${settings.storeTagline}.`,
    },
  ];

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '';

  return (
    <div className="mx-auto max-w-2xl bg-white min-h-screen border-x border-ink-100/70">
      {/* Top Page Title */}
      <div className="px-4 py-3.5 border-b border-ink-100 bg-white">
        <h1 className="text-base font-medium text-ink-900">My Account</h1>
      </div>

      {/* Top Profile / Sign In Strip */}
      <div className="bg-[#f1f3f5] px-5 py-7 flex items-center gap-5">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#0f1113] text-white">
          {authLoading ? (
            <UserIcon className="h-8 w-8 stroke-[1.5]" />
          ) : user ? (
            <span className="text-xl font-semibold tracking-wider">{initials}</span>
          ) : (
            <UserIcon className="h-8 w-8 stroke-[1.5]" />
          )}
        </div>

        {user ? (
          <div className="flex-1 min-w-0 space-y-2">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-base font-semibold text-ink-900 truncate">{user.name}</p>
                {user.role === 'ADMIN' && (
                  <span className="bg-brand-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                    Admin
                  </span>
                )}
              </div>
              <p className="text-xs text-ink-500 truncate">{user.email}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => toggleSection('edit-profile')}
                className="bg-[#16191c] px-4 py-2 text-xs font-medium text-white hover:bg-brand-600 transition"
              >
                Edit Profile
              </button>
              <button
                type="button"
                onClick={logout}
                className="border border-ink-300 bg-white px-4 py-2 text-xs font-medium text-ink-900 hover:bg-ink-100 transition"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <Link
            href="/login?redirect=/account"
            className="flex-1 bg-[#16191c] py-3.5 text-center text-sm font-medium text-white rounded-sm hover:bg-brand-600 transition"
          >
            Sign in / Join
          </Link>
        )}
      </div>

      {/* Authenticated Account Shortcuts + Expandable Forms */}
      {user && (
        <div className="divide-y divide-ink-100 border-b border-ink-100">
          {openSection === 'edit-profile' && (
            <form onSubmit={saveProfile} className="bg-brand-50 p-5 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                Profile &amp; Default Shipping Address
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                />
                <input
                  placeholder="Phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input-field"
                />
                <input
                  placeholder="Street Address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="input-field sm:col-span-2"
                />
                <input
                  placeholder="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="input-field"
                />
                <input
                  placeholder="State"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="input-field"
                />
                <input
                  placeholder="Postal Code"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="input-field"
                />
                <input
                  placeholder="Country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="input-field"
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" disabled={savingProfile} className="btn-primary">
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={() => setOpenSection(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <Link
            href="/orders"
            className="flex items-center justify-between px-4 py-4 hover:bg-brand-50 transition"
          >
            <div>
              <p className="text-sm text-ink-900">My Orders</p>
              <p className="text-xs text-ink-500">Track, view details, or cancel pending orders</p>
            </div>
            <ChevronRight className="h-4 w-4 text-ink-500" />
          </Link>

          <Link
            href="/wishlist"
            className="flex items-center justify-between px-4 py-4 hover:bg-brand-50 transition"
          >
            <span className="text-sm text-ink-900">Saved Wishlist</span>
            <ChevronRight className="h-4 w-4 text-ink-500" />
          </Link>

          <button
            type="button"
            onClick={() => toggleSection('password')}
            className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-brand-50 transition"
          >
            <span className="text-sm text-ink-900">Change Password</span>
            <ChevronRight className="h-4 w-4 text-ink-500" />
          </button>

          {openSection === 'password' && (
            <form onSubmit={changePassword} className="bg-brand-50 p-5 space-y-3">
              <input
                type="password"
                required
                placeholder="Current Password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="input-field"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="New Password (min 6 characters)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input-field"
              />
              <button type="submit" disabled={savingPass} className="btn-primary">
                {savingPass ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}

          {user.role === 'ADMIN' && (
            <Link
              href="/admin"
              className="flex items-center justify-between px-4 py-4 bg-brand-50/60 hover:bg-brand-50 transition"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-sm font-semibold text-brand-600">Admin Control Panel</span>
                <span className="bg-brand-600 px-1.5 py-0.5 text-[10px] font-semibold text-white uppercase">
                  Console
                </span>
              </div>
              <ChevronRight className="h-4 w-4 text-brand-600" />
            </Link>
          )}
        </div>
      )}

      {/* Main Support & Program Rows (Reference Screenshot 1) */}
      <div className="divide-y divide-ink-100 border-b border-ink-100">
        <button
          type="button"
          onClick={() => toggleSection('customer-care')}
          className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-brand-50 transition"
        >
          <span className="text-sm text-ink-900">Customer Care</span>
          <ChevronRight className="h-4 w-4 text-ink-500" />
        </button>
        {openSection === 'customer-care' && (
          <div className="bg-brand-50 px-4 py-3 text-xs text-ink-700 space-y-1">
            <p className="font-semibold text-ink-900">Need help with an order?</p>
            <p>
              Email us at <span className="font-medium text-brand-600">{settings.supportEmail}</span>{' '}
              or manage pending orders directly under <Link href="/orders" className="underline">My Orders</Link>.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => toggleSection('invite')}
          className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-brand-50 transition"
        >
          <div>
            <p className="text-sm text-ink-900">Invite Friends &amp; Earn</p>
            <p className="text-xs text-ink-500 mt-0.5">
              Share code WELCOME10 for 10% off orders over {settings.currencySymbol}50
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-ink-500" />
        </button>
        {openSection === 'invite' && (
          <div className="bg-brand-50 px-4 py-3 text-xs text-ink-700">
            Share <span className="font-mono font-bold text-ink-900">WELCOME10</span> with friends to
            save 10% at checkout on orders above {settings.currencySymbol}50.
          </div>
        )}

        <Link
          href="/shop?featured=true"
          className="flex items-center justify-between px-4 py-4 hover:bg-brand-50 transition"
        >
          <div className="flex items-center gap-2.5">
            <span className="text-sm text-ink-900">
              {settings.storeName.split(' ')[0].toUpperCase()} Rewards Edit
            </span>
            <span className="bg-rose-700 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
              NEW
            </span>
          </div>
          <ChevronRight className="h-4 w-4 text-ink-500" />
        </Link>
      </div>

      {/* Editorial Feature Banner (like reference mid-banner) */}
      <Link
        href="/shop?featured=true"
        className="block relative overflow-hidden bg-brand-600 text-white"
      >
        <div className="flex items-center justify-between px-6 py-8">
          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-accent">
              CURATED COLLECTION
            </p>
            <p className="text-xl sm:text-2xl font-bold tracking-[0.2em] uppercase">
              {settings.storeName}
            </p>
            <p className="text-xs text-brand-200">Explore featured hardware &amp; carry</p>
          </div>
          <img
            src="/images/products/tote-bag.svg"
            alt="Featured carry"
            className="h-24 w-24 object-cover border border-white/20 bg-white"
          />
        </div>
      </Link>

      {/* Notifications Row */}
      <div className="divide-y divide-ink-100 border-b border-ink-100">
        <button
          type="button"
          onClick={() => toggleSection('notifications')}
          className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-brand-50 transition"
        >
          <span className="text-sm text-ink-900">Notifications</span>
          <ChevronRight className="h-4 w-4 text-ink-500" />
        </button>
        {openSection === 'notifications' && (
          <div className="bg-brand-50 px-4 py-3 text-xs text-ink-700 space-y-1">
            <p>
              • Active Promo: Use <span className="font-mono font-bold">SAVE25</span> for{' '}
              {settings.currencySymbol}25 off orders over {settings.currencySymbol}150.
            </p>
            <p>
              • Free shipping automatically applies above {settings.currencySymbol}
              {settings.freeShippingThreshold.toFixed(0)}.
            </p>
          </div>
        )}
      </div>

      {/* Promo Strip Banner (matching Reference Screenshot 2 top card) */}
      <Link
        href="/shop"
        className="block bg-[#f5f3ee] border-b border-ink-100 px-6 py-6 hover:bg-[#efece4] transition"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-lg font-bold text-ink-900 leading-tight">
              Flat {settings.currencySymbol}25 Off Storewide
            </p>
            <p className="text-xs text-ink-500">
              Use code <span className="font-mono font-semibold text-brand-600">SAVE25</span> on
              orders above {settings.currencySymbol}150
            </p>
          </div>
          <span className="bg-brand-600 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-white shrink-0">
            Shop Now
          </span>
        </div>
      </Link>

      {/* Policy & Help Rows (Reference Screenshot 2) */}
      <div className="divide-y divide-ink-100 border-b border-ink-100">
        {policyRows.map((row) => (
          <div key={row.id}>
            <button
              type="button"
              onClick={() => toggleSection(row.id)}
              className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-brand-50 transition"
            >
              <span className="text-sm text-ink-900">{row.label}</span>
              <ChevronRight
                className={`h-4 w-4 text-ink-500 transition-transform ${
                  openSection === row.id ? 'rotate-90' : ''
                }`}
              />
            </button>
            {openSection === row.id && (
              <div className="bg-brand-50 px-4 py-3 text-xs text-ink-700 leading-relaxed">
                {row.content}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Version Stamp */}
      <div className="py-7 text-center text-xs text-ink-300">
        Version 1.0.0 &nbsp; Build 2026
      </div>
    </div>
  );
}
