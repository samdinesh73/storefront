'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useStore } from '@/context/StoreContext';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') ?? '/';
  const { login, notify } = useStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      if (user.role === 'ADMIN' && redirectTo === '/') {
        router.push('/admin');
      } else {
        router.push(redirectTo);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Sign in failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-3xl border border-ink-100 bg-white p-8 shadow-sm space-y-6">
        <div className="text-center space-y-1">
          <h1 className="font-serif text-3xl text-ink-900">Welcome back</h1>
          <p className="text-sm text-ink-500">Sign in to your customer or admin account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input-field"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="border-t border-ink-100 pt-4 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-300 text-center">
            Quick Demo Fill
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail('admin@store.local');
                setPassword('Admin@123');
              }}
              className="btn-secondary py-2 text-xs"
            >
              Demo Admin
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('customer@store.local');
                setPassword('Customer@123');
              }}
              className="btn-secondary py-2 text-xs"
            >
              Demo Customer
            </button>
          </div>
        </div>

        <p className="text-center text-sm text-ink-500">
          New here?{' '}
          <Link href="/register" className="font-semibold text-ink-900 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-ink-500">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
