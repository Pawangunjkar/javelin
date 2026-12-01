import { Suspense } from 'react';
import { AdminConsole } from '@/components/admin/admin-console';
import { isAdminAuthenticated, isAdminConfigured } from '@/lib/admin/auth';
import { getAdminQueueData } from '@/lib/db/queries';

export const metadata = {
  title: 'Admin Console',
};

async function AdminLoader() {
  const configured = isAdminConfigured();
  const authenticated = await isAdminAuthenticated();
  const data = authenticated
    ? await getAdminQueueData()
    : { mode: 'local-preview' as const, questions: [], runs: [] };

  return (
    <AdminConsole
      configured={configured}
      authenticated={authenticated}
      mode={data.mode}
      questions={data.questions}
    />
  );
}

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight">
          Admin Review &amp; Layout Studio
        </h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          Inspect generated specs, drag diagram nodes to tune layout positions, and approve questions for publication.
        </p>
      </div>
      <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading…</div>}>
        <AdminLoader />
      </Suspense>
    </div>
  );
}
