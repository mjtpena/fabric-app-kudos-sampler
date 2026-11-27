import { useCallback, useMemo } from 'react';
import { Printer } from 'lucide-react';
import { useApp } from '@x10/shared/runtime';
import { useAsync } from '@x10/shared/lib';
import {
  Badge,
  Button,
  Card,
  ErrorPanel,
  PageHeader,
  Section,
  Skeleton,
  Stat,
  StatStrip,
} from '@x10/shared/ui';

import { loadSamplerSnapshot } from '../domain/sampler';
import { KUDO_VALUES, VALUE_LABELS, type KudoValue, type Schema } from '../model';

export function PatternCardPage() {
  const { store } = useApp<Schema>();
  const loader = useCallback(() => loadSamplerSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);
  const snapshot = state.data ?? null;

  const valueBreakdown = useMemo(() => {
    if (!snapshot) return [];
    const counts = new Map<KudoValue, number>();
    for (const v of KUDO_VALUES) counts.set(v, 0);
    for (const k of snapshot.kudos) counts.set(k.value, (counts.get(k.value) ?? 0) + 1);
    return KUDO_VALUES.map((v) => ({ value: v, count: counts.get(v) ?? 0 })).sort((a, b) => b.count - a.count);
  }, [snapshot]);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 pb-16 pt-6 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader title="Pattern card" subtitle="Printable monthly recognition health summary" />
        <Button variant="secondary" onClick={() => window.print()} className="print:hidden">
          <Printer className="mr-1.5 h-4 w-4" />
          Print card
        </Button>
      </div>

      {state.loading && !snapshot ? (
        <Skeleton className="h-48 w-full" />
      ) : state.error ? (
        <ErrorPanel error={state.error} onRetry={state.reload} />
      ) : snapshot ? (
        <div className="space-y-6">
          <StatStrip>
            <Stat label="Active colleagues" value={snapshot.colleagues.length} />
            <Stat label="Total stitches (90d)" value={snapshot.kudos.length} />
            <Stat label="60-day Gini" value={snapshot.concentration.gini.toFixed(2)} />
            <Stat label="Cross-team share" value={`${Math.round(snapshot.reach.overallShare * 100)}%`} />
          </StatStrip>

          <Card className="space-y-4 p-5">
            <Section title="Values distribution">
              <div className="grid gap-3 sm:grid-cols-5">
                {valueBreakdown.map((row) => (
                  <div key={row.value} className="rounded-lg border border-line bg-surface-2 p-3">
                    <div className="text-xs font-medium text-muted">{VALUE_LABELS[row.value]}</div>
                    <div className="mt-1 font-mono text-xl font-semibold text-fg">{row.count}</div>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Attention points for leadership review">
              <ul className="space-y-2 text-sm text-fg">
                <li className="flex items-center justify-between gap-2">
                  <span>Unseen colleagues (&gt;30d tenure, 45+ days silent)</span>
                  <Badge tone={snapshot.unseen.length > 0 ? 'bad' : 'ok'}>{snapshot.unseen.length}</Badge>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span>Reciprocal trading pairs (≥3 picks each way in 60d)</span>
                  <Badge tone={snapshot.rings.pairs.length > 0 ? 'warn' : 'ok'}>{snapshot.rings.pairs.length}</Badge>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span>Inward-looking teams (&lt;40% cross-team)</span>
                  <Badge tone={snapshot.reach.teams.some((t) => t.inwardLooking) ? 'warn' : 'ok'}>
                    {snapshot.reach.teams.filter((t) => t.inwardLooking).map((t) => t.team).join(', ') || 'None'}
                  </Badge>
                </li>
              </ul>
            </Section>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
