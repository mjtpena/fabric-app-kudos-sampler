import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '@x10/shared/runtime';
import { useAsync } from '@x10/shared/lib';
import {
  Badge,
  Button,
  Callout,
  Card,
  ErrorPanel,
  Field,
  InlineError,
  PageHeader,
  Section,
  Select,
  Skeleton,
  Table,
  TableWrap,
  Td,
  TextArea,
  Th,
  Tr,
} from '@x10/shared/ui';

import { MIN_TENURE_DAYS, UNSEEN_DAYS } from '../domain/config';
import { completeNudge, createNudge, loadSamplerSnapshot } from '../domain/sampler';
import type { Schema } from '../model';

export function NudgesPage() {
  const { store, me } = useApp<Schema>();
  const [params] = useSearchParams();
  const loader = useCallback(() => loadSamplerSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);
  const snapshot = state.data ?? null;

  const [personSub, setPersonSub] = useState(params.get('person') ?? '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!personSub && snapshot && snapshot.unseen.length > 0) {
      setPersonSub(snapshot.unseen[0].colleague.personSub);
    }
  }, [snapshot, personSub]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!me || !personSub) return;
    setBusy(true);
    setError(null);
    try {
      await createNudge(store, me, personSub, note);
      setNote('');
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save nudge.');
    } finally {
      setBusy(false);
    }
  };

  const handleDone = async (id: string) => {
    if (!me) return;
    setBusy(true);
    setError(null);
    try {
      await completeNudge(store, me, id);
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to close nudge.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 pb-16 pt-6 md:px-6">
      <PageHeader
        title="Tap on the shoulder"
        subtitle={`Colleagues past ${MIN_TENURE_DAYS}d tenure unseen for ${UNSEEN_DAYS}+ days, and People lead nudges`}
      />

      {state.loading && !snapshot ? (
        <Skeleton className="h-48 w-full" />
      ) : state.error ? (
        <ErrorPanel error={state.error} onRetry={state.reload} />
      ) : snapshot ? (
        <div className="space-y-6">
          <Section title={`Unseen colleagues (${snapshot.unseen.length})`}>
            <TableWrap>
              <Table data-testid="unseen-table">
                <thead>
                  <Tr>
                    <Th>Colleague</Th>
                    <Th>Team</Th>
                    <Th numeric>Tenure</Th>
                    <Th numeric>Days since last kudo</Th>
                  </Tr>
                </thead>
                <tbody>
                  {snapshot.unseen.map((u) => (
                    <Tr key={u.colleague.id}>
                      <Td className="font-medium text-fg">{u.colleague.displayName}</Td>
                      <Td>{u.colleague.team}</Td>
                      <Td numeric>{u.tenureDays} d</Td>
                      <Td numeric>
                        <Badge tone="bad">{u.daysSinceLast} d</Badge>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </TableWrap>
          </Section>

          <Section title="Lead nudges">
            {me?.isAdmin ? (
              <Card className="mb-4 p-4">
                <form onSubmit={handleCreate} className="space-y-3">
                  <Field label="Colleague to surface" htmlFor="nd-person">
                    <Select id="nd-person" value={personSub} onChange={(e) => setPersonSub(e.target.value)}>
                      {snapshot.unseen.map((u) => (
                        <option key={u.colleague.id} value={u.colleague.personSub}>
                          {u.colleague.displayName} ({u.colleague.team} · {u.daysSinceLast}d unseen)
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Gentle prompt for team lead" htmlFor="nd-note">
                    <TextArea
                      id="nd-note"
                      rows={2}
                      maxLength={200}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Suggest a concrete recent contribution worth highlighting…"
                      required
                    />
                  </Field>
                  {error && <InlineError error={error} />}
                  <div className="flex justify-end">
                    <Button type="submit" disabled={busy || !personSub}>
                      Add nudge
                    </Button>
                  </div>
                </form>
              </Card>
            ) : (
              <Callout tone="info" title="People lead action">
                Switch to Nadia Okafor (People lead) in the persona menu to create or complete nudges.
              </Callout>
            )}

            <TableWrap>
              <Table>
                <thead>
                  <Tr>
                    <Th>Colleague</Th>
                    <Th>Note</Th>
                    <Th>Status</Th>
                    <Th />
                  </Tr>
                </thead>
                <tbody>
                  {snapshot.nudges.map((n) => {
                    const col = snapshot.colleagueBySub.get(n.personSub);
                    return (
                      <Tr key={n.id}>
                        <Td className="font-medium text-fg">{col?.displayName ?? n.personSub}</Td>
                        <Td className="text-muted">{n.note}</Td>
                        <Td>
                          <Badge tone={n.status === 'open' ? 'warn' : 'ok'}>{n.status}</Badge>
                        </Td>
                        <Td className="text-right">
                          {me?.isAdmin && n.status === 'open' && (
                            <Button size="sm" variant="secondary" disabled={busy} onClick={() => handleDone(n.id)}>
                              Mark done
                            </Button>
                          )}
                        </Td>
                      </Tr>
                    );
                  })}
                </tbody>
              </Table>
            </TableWrap>
          </Section>
        </div>
      ) : null}
    </div>
  );
}
