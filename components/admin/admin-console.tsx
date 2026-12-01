'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  LogOut,
  RefreshCw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import type { QuestionDetail } from '@/lib/db/queries';
import type { DiagramLayout, Frequency, Level, QuestionStatus } from '@/lib/schema';
import { cn, STATUS_LABELS } from '@/lib/utils';
import { DiagramPlayer } from '@/components/diagram/diagram-player';

interface AdminQuestionRow {
  id: string;
  topicId: string;
  slug: string;
  question: string;
  status: QuestionStatus;
  level: Level;
  frequency: Frequency;
  fromRealInterview: boolean;
}

interface AdminConsoleProps {
  configured: boolean;
  authenticated: boolean;
  mode: 'postgres' | 'local-preview';
  questions: AdminQuestionRow[];
}

export function AdminConsole({
  configured,
  authenticated,
  mode,
  questions,
}: AdminConsoleProps) {
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | QuestionStatus>('ALL');
  const [selectedDetail, setSelectedDetail] = useState<QuestionDetail | null>(null);
  const [activeDiagramIdx, setActiveDiagramIdx] = useState(0);
  const [editedLayout, setEditedLayout] = useState<DiagramLayout | null>(null);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      window.location.reload();
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setAuthError(data.error ?? 'Login failed');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    window.location.reload();
  };

  if (!configured) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 text-center">
        <KeyRound className="mx-auto h-8 w-8 text-[var(--accent)]" />
        <h2 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold">
          Admin Password Not Configured
        </h2>
        <p className="mt-2 text-sm text-[var(--fg-muted)]">
          Set <code className="font-[family-name:var(--font-mono)]">ADMIN_PASSWORD</code> in{' '}
          <code className="font-[family-name:var(--font-mono)]">.env.local</code> (or Vercel environment variables) to enable the review queue and layout editor.
        </p>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <form
        onSubmit={handleLogin}
        className="mx-auto max-w-md space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6"
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[var(--accent)]" />
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
            Admin Sign In
          </h2>
        </div>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter ADMIN_PASSWORD"
          className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
        />
        {authError && <p className="text-xs text-red-500">{authError}</p>}
        <button
          type="submit"
          className="w-full rounded-lg bg-[var(--accent)] py-2 text-sm font-semibold text-[var(--accent-fg)]"
        >
          Unlock Admin Console
        </button>
      </form>
    );
  }

  const filtered = questions.filter((q) =>
    statusFilter === 'ALL' ? true : q.status === statusFilter
  );

  const loadQuestion = async (id: string) => {
    setFeedback(null);
    setBusyMessage(`Loading ${id}…`);
    const res = await fetch(`/api/admin/questions/${id}`);
    setBusyMessage(null);
    if (res.ok) {
      const data = (await res.json()) as QuestionDetail;
      setSelectedDetail(data);
      setActiveDiagramIdx(0);
      setEditedLayout(data.diagrams[0]?.layout ?? null);
    }
  };

  const activeDiagram =
    selectedDetail?.diagrams[activeDiagramIdx] ?? selectedDetail?.diagrams[0];

  const handlePublish = async () => {
    if (!selectedDetail) return;
    setBusyMessage('Publishing…');
    const res = await fetch(
      `/api/admin/questions/${selectedDetail.question.id}/publish`,
      { method: 'POST' }
    );
    setBusyMessage(null);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setFeedback(res.ok ? 'Published and cache revalidated.' : data.error ?? 'Failed');
  };

  const handleSaveLayout = async () => {
    if (!activeDiagram || !editedLayout) return;
    setBusyMessage('Saving diagram layout…');
    const res = await fetch(`/api/admin/diagrams/${activeDiagram.id}/layout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ layout: editedLayout }),
    });
    setBusyMessage(null);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setFeedback(res.ok ? 'Saved custom diagram layout.' : data.error ?? 'Save failed');
  };

  const handleRegenerate = async (section: 'short' | 'code' | 'diagrams') => {
    if (!selectedDetail) return;
    setBusyMessage(`Regenerating ${section}…`);
    const res = await fetch(
      `/api/admin/questions/${selectedDetail.question.id}/regenerate`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section }),
      }
    );
    setBusyMessage(null);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setFeedback(
      res.ok ? `Regenerated ${section}; reloading…` : data.error ?? 'Regen failed'
    );
    if (res.ok) await loadQuestion(selectedDetail.question.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['ALL', 'needs_review', 'published', 'pending', 'failed'] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-xs font-medium',
                  statusFilter === st
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-muted)]'
                )}
              >
                {st === 'ALL' ? `All (${questions.length})` : STATUS_LABELS[st]}
              </button>
            )
          )}
          <span className="rounded-md bg-[var(--bg-subtle)] px-2.5 py-1 font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
            Store: {mode}
          </span>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr]">
        {/* Queue List */}
        <div className="max-h-[680px] space-y-2 overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3">
          {filtered.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => loadQuestion(q.id)}
              className={cn(
                'w-full rounded-xl border p-3 text-left transition-colors',
                selectedDetail?.question.id === q.id
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]/40'
                  : 'border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)]'
              )}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-[family-name:var(--font-mono)] font-bold">
                  {q.id}
                </span>
                <span className="text-[var(--fg-muted)]">
                  {STATUS_LABELS[q.status]}
                </span>
              </div>
              <p className="mt-1 line-clamp-2 text-xs font-medium text-[var(--fg)]">
                {q.question}
              </p>
            </button>
          ))}
        </div>

        {/* Inspector & Layout Editor */}
        <div className="space-y-4">
          {busyMessage && (
            <div className="rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-2 text-xs text-[var(--accent)]">
              {busyMessage}
            </div>
          )}
          {feedback && (
            <div className="rounded-lg border border-[var(--cyan)]/40 bg-[var(--cyan-soft)] px-4 py-2 text-xs text-[var(--cyan)]">
              {feedback}
            </div>
          )}

          {!selectedDetail ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-strong)] p-12 text-center text-sm text-[var(--fg-muted)]">
              Select a question from the queue to inspect its spec, drag nodes to edit its layout, or publish.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
                <div>
                  <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--accent)]">
                    {selectedDetail.question.id}
                  </span>
                  <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
                    {selectedDetail.question.question}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRegenerate('short')}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Regen Short
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRegenerate('diagrams')}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Regen Diagrams
                  </button>
                  <button
                    type="button"
                    onClick={handlePublish}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve &amp; Publish
                  </button>
                </div>
              </div>

              {activeDiagram && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {selectedDetail.diagrams.map((d, idx) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            setActiveDiagramIdx(idx);
                            setEditedLayout(d.layout);
                          }}
                          className={cn(
                            'rounded-lg border px-2.5 py-1 text-xs font-medium',
                            idx === activeDiagramIdx
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                              : 'border-[var(--border)]'
                          )}
                        >
                          {d.spec.id}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveLayout}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)]"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Save Dragged Layout
                    </button>
                  </div>

                  <DiagramPlayer
                    spec={activeDiagram.spec}
                    layout={editedLayout ?? activeDiagram.layout}
                    showCopySpec
                    editable
                    onLayoutChange={setEditedLayout}
                  />

                  <details className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
                    <summary className="cursor-pointer font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--fg-muted)]">
                      Inspect Spec JSON ({activeDiagram.spec.id})
                    </summary>
                    <pre className="mt-3 max-h-80 overflow-auto font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg)]">
                      {JSON.stringify(activeDiagram.spec, null, 2)}
                    </pre>
                  </details>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
