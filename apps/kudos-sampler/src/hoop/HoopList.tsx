import { useMemo, useState } from 'react';
import { Badge, FilterSelect, SearchInput, Section, Table, TableWrap, Td, Th, Toolbar, Tr } from '@x10/shared/ui';

import type { SamplerSnapshot } from '../domain/sampler';
import { KUDO_VALUES, VALUE_LABELS, type KudoValue } from '../model';

export interface HoopListProps {
  snapshot: SamplerSnapshot;
  onSelectColleague(personSub: string): void;
}

export function HoopList({ snapshot, onSelectColleague }: HoopListProps) {
  const [query, setQuery] = useState('');
  const [valueFilter, setValueFilter] = useState('all');

  const unseenMap = useMemo(
    () => new Map(snapshot.unseen.map((u) => [u.colleague.personSub, u.daysSinceLast])),
    [snapshot.unseen],
  );

  const filteredKudos = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snapshot.kudos
      .filter((k) => {
        if (valueFilter !== 'all' && k.value !== (valueFilter as KudoValue)) return false;
        if (!q) return true;
        return (
          k.giverName.toLowerCase().includes(q) ||
          k.receiverName.toLowerCase().includes(q) ||
          k.message.toLowerCase().includes(q) ||
          k.receiverTeam.toLowerCase().includes(q)
        );
      })
      .slice(0, 40);
  }, [snapshot.kudos, query, valueFilter]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pb-12 pt-4 md:px-6">
      <Section title={`Colleague coverage (${snapshot.colleagues.length} active · ${snapshot.unseen.length} unseen)`}>
        <TableWrap>
          <Table>
            <thead>
              <Tr>
                <Th>Colleague</Th>
                <Th>Team</Th>
                <Th numeric>Received (60d)</Th>
                <Th numeric>Given (60d)</Th>
                <Th>Status</Th>
              </Tr>
            </thead>
            <tbody>
              {[...snapshot.colleagues]
                .sort((a, b) => (unseenMap.has(b.personSub) ? 1 : 0) - (unseenMap.has(a.personSub) ? 1 : 0))
                .map((c) => {
                  const unseenDays = unseenMap.get(c.personSub);
                  return (
                    <Tr
                      key={c.id}
                      className="cursor-pointer hover:bg-surface-2"
                      onClick={() => onSelectColleague(c.personSub)}
                    >
                      <Td className="font-medium text-fg">{c.displayName}</Td>
                      <Td>{c.team}</Td>
                      <Td numeric>{snapshot.received60dBySub.get(c.personSub) ?? 0}</Td>
                      <Td numeric>{snapshot.given60dBySub.get(c.personSub) ?? 0}</Td>
                      <Td>
                        {unseenDays !== undefined ? (
                          <Badge tone="bad">Unseen ({unseenDays}d)</Badge>
                        ) : (
                          <Badge tone="ok">Seen</Badge>
                        )}
                      </Td>
                    </Tr>
                  );
                })}
            </tbody>
          </Table>
        </TableWrap>
      </Section>

      <Section title={`Recognition ledger (${filteredKudos.length} shown)`}>
        <Toolbar className="mb-3">
          <SearchInput value={query} onChange={setQuery} placeholder="Search colleague, team, or message…" />
          <FilterSelect
            label="Value"
            value={valueFilter}
            onChange={setValueFilter}
            options={[
              { value: 'all', label: 'All values' },
              ...KUDO_VALUES.map((v) => ({ value: v, label: VALUE_LABELS[v] })),
            ]}
          />
        </Toolbar>
        <TableWrap>
          <Table>
            <thead>
              <Tr>
                <Th>From</Th>
                <Th>To</Th>
                <Th>Value</Th>
                <Th>Message</Th>
              </Tr>
            </thead>
            <tbody>
              {filteredKudos.map((k) => (
                <Tr key={k.id}>
                  <Td>
                    <span className="font-medium text-fg">{k.giverName}</span>{' '}
                    <span className="text-xs text-muted">({k.giverTeam})</span>
                  </Td>
                  <Td>
                    <span className="font-medium text-fg">{k.receiverName}</span>{' '}
                    <span className="text-xs text-muted">({k.receiverTeam})</span>
                  </Td>
                  <Td>
                    <Badge tone="info">{VALUE_LABELS[k.value]}</Badge>
                  </Td>
                  <Td className="max-w-md text-muted">{k.message}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>
      </Section>
    </div>
  );
}
