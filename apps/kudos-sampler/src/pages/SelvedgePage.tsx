import { useCallback, useMemo, useState } from 'react';
import { useApp } from '@x10/shared/runtime';
import { useAsync } from '@x10/shared/lib';
import {
  Badge,
  Button,
  EmptyState,
  ErrorPanel,
  InlineError,
  PageHeader,
  Section,
  Skeleton,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { canUndoKudo } from '../domain/rules';
import { loadSamplerSnapshot, undoKudo } from '../domain/sampler';
import { VALUE_LABELS, type Schema } from '../model';

export function SelvedgePage() {
  const { store, me } = useApp<Schema>();
  const loader = useCallback(() => loadSamplerSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);
  const snapshot = state.data ?? null;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const given = useMemo(
    () => (snapshot && me ? snapshot.kudos.filter((k) => k.giverSub === me.sub) : []),
    [snapshot, me],
  );
  const received = useMemo(
    () => (snapshot && me ? snapshot.kudos.filter((k) => k.receiverSub === me.sub) : []),
    [snapshot, me],
  );

  const handleUndo = async (id: string) => {
    if (!me) return;
    setBusy(true);
    setError(null);
    try {
      await undoKudo(store, me, id);
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to undo kudo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 pb-16 pt-6 md:px-6">
      <PageHeader title="Selvedge" subtitle="Your personal recognition thread — given and received" />

      {error && <InlineError error={error} />}

      {state.loading && !snapshot ? (
        <Skeleton className="h-48 w-full" />
      ) : state.error ? (
        <ErrorPanel error={state.error} onRetry={state.reload} />
      ) : snapshot && me ? (
        <div className="space-y-6">
          <Section title={`Given by you (${given.length})`}>
            {given.length === 0 ? (
              <EmptyState title="No kudos given yet">Use Shuttle to send your first thank-you stitch.</EmptyState>
            ) : (
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>To</Th>
                      <Th>Value</Th>
                      <Th>Message</Th>
                      <Th />
                    </Tr>
                  </thead>
                  <tbody>
                    {given.map((k) => {
                      const undoable = canUndoKudo(k, me.sub, Date.now());
                      return (
                        <Tr key={k.id}>
                          <Td className="font-medium text-fg">{k.receiverName}</Td>
                          <Td><Badge tone="info">{VALUE_LABELS[k.value]}</Badge></Td>
                          <Td className="text-muted">{k.message}</Td>
                          <Td className="text-right">
                            {undoable && (
                              <Button size="sm" variant="secondary" disabled={busy} onClick={() => handleUndo(k.id)}>
                                Undo
                              </Button>
                            )}
                          </Td>
                        </Tr>
                      );
                    })}
                  </tbody>
                </Table>
              </TableWrap>
            )}
          </Section>

          <Section title={`Received by you (${received.length})`}>
            {received.length === 0 ? (
              <EmptyState title="No kudos received yet">Recent thank-you stitches addressed to you will appear here.</EmptyState>
            ) : (
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>From</Th>
                      <Th>Team</Th>
                      <Th>Value</Th>
                      <Th>Message</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {received.map((k) => (
                      <Tr key={k.id}>
                        <Td className="font-medium text-fg">{k.giverName}</Td>
                        <Td>{k.giverTeam}</Td>
                        <Td><Badge tone="info">{VALUE_LABELS[k.value]}</Badge></Td>
                        <Td className="text-muted">{k.message}</Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            )}
          </Section>
        </div>
      ) : null}
    </div>
  );
}
