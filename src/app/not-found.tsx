import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">404</p>
      <h1 className="font-serif text-4xl text-ink-900">Page not found</h1>
      <p className="text-sm text-ink-500">
        The page you requested does not exist or may have been moved.
      </p>
      <Link href="/" className="btn-primary">
        Back to Storefront
      </Link>
    </div>
  );
}
