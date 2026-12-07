'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { formatDate, formatMoney } from '@/lib/format';
import { Role } from '@/types';
import { useStore } from '@/context/StoreContext';

interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  role: Role;
  city?: string | null;
  country?: string | null;
  isActive: boolean;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
}

export default function AdminCustomersPage() {
  const { user: currentUser, settings, notify } = useStore();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await apiRequest<{ users: AdminUserRow[] }>(`/admin/users${qs}`);
      setUsers(res.users);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const updateUser = async (id: number, patch: { isActive?: boolean; role?: Role }) => {
    try {
      await apiRequest(`/admin/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      notify('Account updated');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update account', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Accounts & Permissions
          </p>
          <h1 className="font-serif text-4xl text-ink-900 mt-1">Customers & Staff</h1>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-300" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email..."
            className="input-field pl-9"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-ink-100 bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-xs uppercase text-ink-300">
              <th className="p-4">User</th>
              <th className="p-4">Role</th>
              <th className="p-4">Orders</th>
              <th className="p-4">Total Spent</th>
              <th className="p-4">Joined</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-ink-500">
                  Loading users...
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr key={u.id} className="hover:bg-brand-50/40">
                    <td className="p-4">
                      <p className="font-semibold text-ink-900">
                        {u.name} {isSelf && <span className="text-xs text-brand-700">(You)</span>}
                      </p>
                      <p className="text-xs text-ink-500">{u.email}</p>
                    </td>
                    <td className="p-4">
                      <select
                        disabled={isSelf}
                        value={u.role}
                        onChange={(e) => updateUser(u.id, { role: e.target.value as Role })}
                        className="rounded-lg border border-ink-100 bg-white px-2.5 py-1 text-xs font-semibold disabled:opacity-60"
                      >
                        <option value="CUSTOMER">CUSTOMER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td className="p-4 text-xs text-ink-700">{u.orderCount}</td>
                    <td className="p-4 font-semibold text-ink-900">
                      {formatMoney(u.totalSpent, settings.currencySymbol)}
                    </td>
                    <td className="p-4 text-xs text-ink-500">{formatDate(u.createdAt)}</td>
                    <td className="p-4">
                      <button
                        disabled={isSelf}
                        onClick={() => updateUser(u.id, { isActive: !u.isActive })}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold disabled:opacity-50 ${
                          u.isActive
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Suspended'}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
