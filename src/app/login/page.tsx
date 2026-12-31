'use client';

/**
 * Sign-in page for the authentication wall (#339).
 *
 * Prism has never had one: setting AUTH_WALL_ENABLED=true without a /login
 * route caused every unauthenticated request to bounce to a 404. This page
 * renders the existing QuickPinModal in an always-open shell and redirects
 * back to `?next=` on success.
 */

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { QuickPinModal } from '@/components/auth/QuickPinModal';
import { safeNextPath } from '@/lib/auth/next-path';

function LoginPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(true);

  const nextParam = searchParams.get('next');

  // If the user is already authenticated, or if auth is disabled, bounce
  // straight to the destination rather than trapping them at /login.
  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated) {
          const destination = safeNextPath(nextParam, window.location.origin);
          router.replace(destination);
        }
      })
      .catch(() => {
        // Stay on /login.
      });
  }, [nextParam, router]);

  const onAuthenticated = useCallback(() => {
    const destination = safeNextPath(nextParam, window.location.origin);
    window.location.assign(destination);
  }, [nextParam, router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="text-center">
        <h1 className="text-2xl font-semibold">Prism</h1>
        <p className="mt-2 text-muted-foreground">Sign in to continue</p>
      </div>

      <QuickPinModal
        open={open}
        onOpenChange={(next) => setOpen(next || true)}
        title="Sign in"
        description="This display requires a sign-in."
        onAuthenticated={onAuthenticated}
      />
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageInner />
    </Suspense>
  );
}
