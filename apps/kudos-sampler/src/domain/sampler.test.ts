import { describe, expect, it } from 'vitest';
import { createMemoryStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import { defs, type Schema } from '../model';
import { seed } from '../seed';
import { PermissionError, RuleError } from './errors';
import { createNudge, loadSamplerSnapshot, sendKudo, undoKudo } from './sampler';

const NOW = Date.parse('2026-11-26T12:00:00.000Z');
const LEAD: Person = {
  id: 'p-lead',
  sub: 'lead-1',
  displayName: 'Nadia Okafor',
  email: 'nadia@example.com',
  isAdmin: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};
const GIVER: Person = {
  id: 'p-giver',
  sub: 'col-1',
  displayName: 'Elena Vance',
  email: 'elena@example.com',
  isAdmin: false,
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('sampler store operations & seed invariants', () => {
  it('enforces 5/month allowance and 2/receiver/month cap (AC1)', async () => {
    const store = createMemoryStore<Schema>(defs);
    for (let i = 1; i <= 7; i++) {
      await store.repo('Colleague').create({
        personSub: `col-${i}`,
        displayName: `Person ${i}`,
        team: i % 2 === 0 ? 'Design' : 'Platform',
        startedOn: '2026-01-01T00:00:00.000Z',
        active: true,
      });
    }

    await sendKudo(store, GIVER, { receiverSub: 'col-2', value: 'craft', message: 'Great work 1' }, NOW);
    await sendKudo(store, GIVER, { receiverSub: 'col-2', value: 'clarity', message: 'Great work 2' }, NOW);
    // 3rd to same receiver refused
    await expect(
      sendKudo(store, GIVER, { receiverSub: 'col-2', value: 'courage', message: 'Great work 3' }, NOW),
    ).rejects.toBeInstanceOf(RuleError);

    await sendKudo(store, GIVER, { receiverSub: 'col-3', value: 'craft', message: 'Helpful review' }, NOW);
    await sendKudo(store, GIVER, { receiverSub: 'col-4', value: 'generosity', message: 'Paired on migration' }, NOW);
    await sendKudo(store, GIVER, { receiverSub: 'col-5', value: 'curiosity', message: 'Found root cause' }, NOW);
    // 6th in calendar month refused
    await expect(
      sendKudo(store, GIVER, { receiverSub: 'col-6', value: 'clarity', message: 'Clear RFC' }, NOW),
    ).rejects.toThrow(/allowance/i);
  });

  it('allows undo at 9 minutes and refuses at 11 minutes (AC5)', async () => {
    const store = createMemoryStore<Schema>(defs);
    await store.repo('Colleague').create({
      personSub: 'col-1',
      displayName: 'Elena Vance',
      team: 'Platform',
      startedOn: '2026-01-01T00:00:00.000Z',
      active: true,
    });
    await store.repo('Colleague').create({
      personSub: 'col-2',
      displayName: 'Marcus Bell',
      team: 'Design',
      startedOn: '2026-01-01T00:00:00.000Z',
      active: true,
    });

    const r1 = await sendKudo(store, GIVER, { receiverSub: 'col-2', value: 'craft', message: 'Undoable kudo' }, NOW);
    await undoKudo(store, GIVER, r1.kudo.id, NOW + 9 * 60_000);
    expect(await store.repo('Kudo').get(r1.kudo.id)).toBeNull();

    const r2 = await sendKudo(store, GIVER, { receiverSub: 'col-2', value: 'craft', message: 'Expired undo' }, NOW);
    await expect(undoKudo(store, GIVER, r2.kudo.id, NOW + 11 * 60_000)).rejects.toBeInstanceOf(RuleError);
  });

  it('seeds 40 colleagues, ~180 kudos, Gini > 0.55, 6 unseen, 2 trading pairs, inward team, 2 open nudges', async () => {
    const store = createMemoryStore<Schema>(defs);
    await seed(store, { now: new Date(NOW), people: [LEAD, GIVER], personas: [] });
    const snap = await loadSamplerSnapshot(store, NOW);

    expect(snap.colleagues).toHaveLength(40);
    expect(snap.kudos.length).toBeGreaterThanOrEqual(165);
    expect(snap.concentration.gini).toBeGreaterThan(0.55);
    expect(snap.concentration.alert).toBe(true);
    expect(snap.unseen.length).toBe(6);
    expect(snap.rings.pairs.length).toBeGreaterThanOrEqual(2);
    expect(snap.reach.teams.some((t) => t.inwardLooking && t.share < 0.3)).toBe(true);
    expect(snap.nudges.filter((n) => n.status === 'open')).toHaveLength(2);

    // Non-lead cannot create nudge
    await expect(createNudge(store, GIVER, 'col-2', 'Check in soon')).rejects.toBeInstanceOf(PermissionError);
  });
});
