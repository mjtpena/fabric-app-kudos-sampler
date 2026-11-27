import { describe, expect, it } from 'vitest';

import type { Colleague, Kudo } from '../model';
import {
  canUndoKudo,
  checkKudoBudget,
  computeConcentration,
  computeGini,
  computeTeamReach,
  detectRings,
  findUnseenColleagues,
} from './rules';

const NOW = Date.parse('2026-11-26T12:00:00.000Z');
const DAY = 86_400_000;

function makeColleague(sub: string, overrides: Partial<Colleague> = {}): Colleague {
  return {
    id: `c-${sub}`,
    personSub: sub,
    displayName: sub,
    team: 'Platform',
    startedOn: new Date(NOW - 120 * DAY).toISOString(),
    active: true,
    ...overrides,
  };
}

function makeKudo(id: string, giverSub: string, receiverSub: string, overrides: Partial<Kudo> = {}): Kudo {
  return {
    id,
    giverSub,
    giverName: giverSub,
    giverTeam: 'Platform',
    receiverSub,
    receiverName: receiverSub,
    receiverTeam: 'Design',
    value: 'craft',
    message: 'Clean debugging on the pipeline.',
    createdAt: new Date(NOW - 2 * DAY).toISOString(),
    ...overrides,
  };
}

describe('Rule 1: Budget & self-kudo', () => {
  it('blocks self-kudos, 6th kudo in calendar month, and 3rd kudo to same person (AC1)', () => {
    expect(checkKudoBudget('u1', 'u1', [], NOW).ok).toBe(false);

    const fiveKudos: Kudo[] = [
      makeKudo('1', 'u1', 'u2'),
      makeKudo('2', 'u1', 'u2'),
      makeKudo('3', 'u1', 'u3'),
      makeKudo('4', 'u1', 'u4'),
      makeKudo('5', 'u1', 'u5'),
    ];
    // 6th kudo in month blocked
    expect(checkKudoBudget('u1', 'u6', fiveKudos, NOW).ok).toBe(false);

    // 3rd kudo to same person blocked even with allowance left
    expect(checkKudoBudget('u1', 'u2', fiveKudos.slice(0, 2), NOW).ok).toBe(false);
    expect(checkKudoBudget('u1', 'u3', fiveKudos.slice(0, 2), NOW).ok).toBe(true);
  });
});

describe('Rule 2: Rings', () => {
  it('flags reciprocal pairs with >= 3 picks each way in 60 days and 3-cycles (AC3)', () => {
    const kudos: Kudo[] = [
      makeKudo('1', 'a', 'b'),
      makeKudo('2', 'a', 'b'),
      makeKudo('3', 'a', 'b'),
      makeKudo('4', 'b', 'a'),
      makeKudo('5', 'b', 'a'),
      makeKudo('6', 'b', 'a'),
      // 3-cycle x -> y -> z -> x (2 each)
      makeKudo('7', 'x', 'y'),
      makeKudo('8', 'x', 'y'),
      makeKudo('9', 'y', 'z'),
      makeKudo('10', 'y', 'z'),
      makeKudo('11', 'z', 'x'),
      makeKudo('12', 'z', 'x'),
    ];
    const { pairs, cycles } = detectRings(kudos, NOW);
    expect(pairs).toHaveLength(1);
    expect(pairs[0].mutual).toBe(3);
    expect(cycles).toHaveLength(1);
    expect(cycles[0].minEdge).toBe(2);
  });
});

describe('Rule 3: Concentration (Gini)', () => {
  it('matches spec worked examples: [0,0,0,0,10] -> 0.8 and equal counts -> 0 (AC2)', () => {
    expect(computeGini([0, 0, 0, 0, 10])).toBeCloseTo(0.8, 5);
    expect(computeGini([3, 3, 3, 3, 3])).toBeCloseTo(0, 5);
  });

  it('alerts when active-colleague 60-day Gini exceeds 0.55', () => {
    const colleagues = ['a', 'b', 'c', 'd', 'e'].map((s) => makeColleague(s));
    const kudos = Array.from({ length: 10 }, (_, i) => makeKudo(`k${i}`, 'a', 'e'));
    const res = computeConcentration(colleagues, kudos, NOW);
    expect(res.gini).toBeCloseTo(0.8, 2);
    expect(res.alert).toBe(true);
  });
});

describe('Rule 4: Unseen colleagues', () => {
  it('excludes 20-day tenure and includes 31-day tenure with no kudos (AC4)', () => {
    const newHire = makeColleague('new-20', { startedOn: new Date(NOW - 20 * DAY).toISOString() });
    const unseen31 = makeColleague('unseen-31', { startedOn: new Date(NOW - 31 * DAY).toISOString() });
    const seen = makeColleague('seen', { startedOn: new Date(NOW - 90 * DAY).toISOString() });
    const kudos = [makeKudo('k1', 'other', 'seen', { createdAt: new Date(NOW - 10 * DAY).toISOString() })];

    const unseen = findUnseenColleagues([newHire, unseen31, seen], kudos, NOW);
    expect(unseen.map((u) => u.colleague.personSub)).toEqual(['unseen-31']);
  });
});

describe('Rule 5: Team reach & undo window', () => {
  it('flags teams below 40% cross-team share as inward-looking', () => {
    const kudos = [
      makeKudo('1', 'a', 'b', { giverTeam: 'Core', receiverTeam: 'Core' }),
      makeKudo('2', 'a', 'c', { giverTeam: 'Core', receiverTeam: 'Core' }),
      makeKudo('3', 'a', 'd', { giverTeam: 'Core', receiverTeam: 'Core' }),
      makeKudo('4', 'a', 'e', { giverTeam: 'Core', receiverTeam: 'Design' }), // 25% cross-team
    ];
    const reach = computeTeamReach(kudos);
    expect(reach.teams[0].team).toBe('Core');
    expect(reach.teams[0].share).toBeCloseTo(0.25, 2);
    expect(reach.teams[0].inwardLooking).toBe(true);
  });

  it('allows undo at 9 minutes and refuses at 11 minutes (AC5)', () => {
    const k9 = makeKudo('k9', 'u1', 'u2', { createdAt: new Date(NOW - 9 * 60_000).toISOString() });
    const k11 = makeKudo('k11', 'u1', 'u2', { createdAt: new Date(NOW - 11 * 60_000).toISOString() });
    expect(canUndoKudo(k9, 'u1', NOW)).toBe(true);
    expect(canUndoKudo(k11, 'u1', NOW)).toBe(false);
    expect(canUndoKudo(k9, 'u2', NOW)).toBe(false);
  });
});
