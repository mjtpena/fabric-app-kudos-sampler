import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '@x10/shared/runtime';
import { useAsync } from '@x10/shared/lib';
import {
  Button,
  Callout,
  Card,
  ErrorPanel,
  Field,
  InlineError,
  PageHeader,
  Select,
  Skeleton,
  Stat,
  StatStrip,
  TextArea,
} from '@x10/shared/ui';

import { ALLOWANCE, PER_RECEIVER_MONTH, UNDO_MIN } from '../domain/config';
import { getMyBudget, loadSamplerSnapshot, sendKudo, undoKudo } from '../domain/sampler';
import { KUDO_VALUES, VALUE_LABELS, type Kudo, type KudoValue, type Schema } from '../model';

export function ShuttlePage() {
  const { store, me } = useApp<Schema>();
  const [params] = useSearchParams();
  const loader = useCallback(() => loadSamplerSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);
  const snapshot = state.data ?? null;

  const [receiverSub, setReceiverSub] = useState(params.get('to') ?? '');
  const [value, setValue] = useState<KudoValue>('craft');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [lastSent, setLastSent] = useState<Kudo | null>(null);

  const candidates = useMemo(
    () => (snapshot?.colleagues ?? []).filter((c) => c.active && c.personSub !== me?.sub),
    [snapshot, me],
  );

  useEffect(() => {
    if (!receiverSub && candidates.length > 0) {
      setReceiverSub(candidates[0].personSub);
    }
  }, [candidates, receiverSub]);

  const budget = useMemo(
    () => (snapshot && me ? getMyBudget(me.sub, snapshot.kudos) : null),
    [snapshot, me],
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!me) return;
    setSaving(true);
    setError(null);
    setWarning(null);
    try {
      const res = await sendKudo(store, me, { receiverSub, value, message });
      setLastSent(res.kudo);
      setWarning(res.tradingWarning);
      setMessage('');
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send kudo.');
    } finally {
      setSaving(false);
    }
  };

  const handleUndo = async () => {
    if (!me || !lastSent) return;
    setSaving(true);
    setError(null);
    try {
      await undoKudo(store, me, lastSent.id);
      setLastSent(null);
      setWarning(null);
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to undo kudo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 pb-16 pt-6 md:px-6">
      <PageHeader title="Shuttle" subtitle="Stitch a values-tagged thank-you across the hoop" />

      {state.loading && !snapshot ? (
        <Skeleton className="h-40 w-full" />
      ) : state.error ? (
        <ErrorPanel error={state.error} onRetry={state.reload} />
      ) : snapshot && budget ? (
        <div className="space-y-6">
          <StatStrip>
            <Stat label="Allowance left" value={<span data-testid="allowance-left">{budget.remaining} / {ALLOWANCE}</span>} />
            <Stat label="Sent this month" value={budget.givenThisMonth} />
            <Stat label="Per-colleague cap" value={`${PER_RECEIVER_MONTH} / month`} />
            <Stat label="Undo window" value={`${UNDO_MIN} min`} />
          </StatStrip>

          <Card className="p-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Colleague" htmlFor="sh-receiver">
                  <Select id="sh-receiver" value={receiverSub} onChange={(e) => setReceiverSub(e.target.value)}>
                    {candidates.map((c) => {
                      const sentTo = budget.perReceiverCounts.get(c.personSub) ?? 0;
                      return (
                        <option key={c.id} value={c.personSub}>
                          {c.displayName} ({c.team}){sentTo > 0 ? ` · ${sentTo}/${PER_RECEIVER_MONTH} this mo` : ''}
                        </option>
                      );
                    })}
                  </Select>
                </Field>
                <Field label="Company value" htmlFor="sh-value">
                  <Select id="sh-value" value={value} onChange={(e) => setValue(e.target.value as KudoValue)}>
                    {KUDO_VALUES.map((v) => (
                      <option key={v} value={v}>
                        {VALUE_LABELS[v]}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field label="Thank-you note" htmlFor="sh-message">
                <TextArea
                  id="sh-message"
                  rows={3}
                  maxLength={280}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Be specific about what they did and why it mattered…"
                  required
                />
              </Field>

              {error && <InlineError error={error} />}

              <div className="flex items-center justify-end gap-2">
                <Button type="submit" disabled={saving}>
                  {saving ? 'Stitching…' : 'Send kudo'}
                </Button>
              </div>
            </form>
          </Card>

          {warning && (
            <Callout tone="warn" title="Trading pair flagged">
              {warning}
            </Callout>
          )}

          {lastSent && (
            <Callout tone="ok" title={`Stitched to ${lastSent.receiverName}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>“{lastSent.message}” ({VALUE_LABELS[lastSent.value]})</span>
                <Button size="sm" variant="secondary" disabled={saving} onClick={handleUndo}>
                  Undo (within {UNDO_MIN}m)
                </Button>
              </div>
            </Callout>
          )}
        </div>
      ) : null}
    </div>
  );
}
