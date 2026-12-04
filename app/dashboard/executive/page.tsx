'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DeprecatedExecutiveRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard');
  }, [router]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6 text-xs text-slate-500">
      Redirecting to Plant Dashboard...
    </div>
  );
}
