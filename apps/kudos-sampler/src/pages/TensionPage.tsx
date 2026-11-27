import { useCallback } from 'react';
import { useApp } from '@x10/shared/runtime';
import { useAsync } from '@x10/shared/lib';
import {
  Badge,
  Callout,
  ErrorPanel,
  PageHeader,
  Progress,
  Section,
  Skeleton,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { CROSS_TEAM_TARGET, GINI_ALERT, RING_DAYS, RING_MIN } from '../domain/config';
import { loadSamplerSnapshot } from '../domain/sampler';
import type { Schema } from '../model';

export function TensionPage() {
  const { store } = useApp<Schema>();
  const loader = useCallback(() => loadSamplerSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);
  const snapshot = state.data ?? null;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 pb-16 pt-6 md:px-6">
      <PageHeader title="Tension" subtitle="Concentration (Gini), reciprocity rings, and cross-team reach" />

      {state.loading && !snapshot ? (
        <Skeleton className="h-48 w-full" />
      ) : state.error ? (
        <ErrorPanel error={state.error} onRetry={state.reload} />
      ) : snapshot ? (
        <div className="space-y-6">
          <StatStrip>
            <Stat
              label="60-day Gini"
              value={<span data-testid="tension-gini">{snapshot.concentration.gini.toFixed(2)}</span>}
            />
            <Stat label="Trading pairs" value={snapshot.rings.pairs.length} />
            <Stat label="3-cycles" value={snapshot.rings.cycles.length} />
            <Stat label="Cross-team share" value={`${Math.round(snapshot.reach.overallShare * 100)}%`} />
          </StatStrip>

          {snapshot.concentration.alert && (
            <Callout tone="warn" title={`Concentration alert: Gini ${snapshot.concentration.gini.toFixed(2)} exceeds ${GINI_ALERT}`}>
              Recognition over the last {RING_DAYS} days is heavily concentrated in a small group of colleagues. Review
              Unseen colleagues in Tap on the shoulder to broaden visibility.
            </Callout>
          )}

          <Section title={`Reciprocity pairs (≥${RING_MIN} picks each way in ${RING_DAYS} days)`}>
            <TableWrap>
              <Table data-testid="trading-pairs-table">
                <thead>
                  <Tr>
                    <Th>Pair</Th>
                    <Th numeric>A → B</Th>
                    <Th numeric>B → A</Th>
                    <Th numeric>Mutual</Th>
                    <Th>Flag</Th>
                  </Tr>
                </thead>
                <tbody>
                  {snapshot.rings.pairs.map((p) => (
                    <Tr key={`${p.aSub}-${p.bSub}`}>
                      <Td className="font-medium text-fg">
                        {p.aName} ↔ {p.bName}
                      </Td>
                      <Td numeric>{p.aToB}</Td>
                      <Td numeric>{p.bToA}</Td>
                      <Td numeric>{p.mutual}</Td>
                      <Td>
                        <Badge tone="warn">trading</Badge>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </TableWrap>
          </Section>

          <Section title={`Team cross-team reach (target ≥${Math.round(CROSS_TEAM_TARGET * 100)}%)`}>
            <TableWrap>
              <Table>
                <thead>
                  <Tr>
                    <Th>Team</Th>
                    <Th numeric>Given</Th>
                    <Th numeric>Cross-team</Th>
                    <Th>Share</Th>
                    <Th>Status</Th>
                  </Tr>
                </thead>
                <tbody>
                  {snapshot.reach.teams.map((t) => (
                    <Tr key={t.team}>
                      <Td className="font-medium text-fg">{t.team}</Td>
                      <Td numeric>{t.totalGiven}</Td>
                      <Td numeric>{t.crossTeamGiven}</Td>
                      <Td className="w-44">
                        <div className="flex items-center gap-2">
                          <Progress value={Math.round(t.share * 100)} tone={t.inwardLooking ? 'warn' : 'ok'} />
                          <span className="font-mono text-xs">{Math.round(t.share * 100)}%</span>
                        </div>
                      </Td>
                      <Td>
                        <Badge tone={t.inwardLooking ? 'warn' : 'ok'}>
                          {t.inwardLooking ? 'inward-looking' : 'balanced'}
                        </Badge>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </TableWrap>
          </Section>
        </div>
      ) : null}
    </div>
  );
}
