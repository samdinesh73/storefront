'use client';

import React from 'react';
import Link from 'next/link';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-rose-700">
        Something went wrong
      </p>
      <h1 className="font-serif text-4xl text-ink-900">Unable to load this page</h1>
      <p className="text-sm text-ink-500">
        {error?.message || 'An unexpected error occurred while rendering this view.'}
      </p>
      <div className="flex justify-center gap-3">
        <button onClick={() => reset()} className="btn-primary">
          Try Again
        </button>
        <Link href="/" className="btn-secondary">
          Return Home
        </Link>
      </div>
    </div>
  );
}
