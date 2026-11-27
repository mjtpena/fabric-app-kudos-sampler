import type { DataStore } from '@x10/shared/data';
import { addDays } from '@x10/shared/lib';
import type { SeedContext } from '@x10/shared/runtime';

import { KUDO_VALUES, type Colleague, type KudoValue, type Schema } from './model';

const TEAMS = ['Platform', 'Design', 'Data', 'Field', 'Support'] as const;

const ROSTER: { sub: string; name: string; team: (typeof TEAMS)[number]; tenureDays: number }[] = [
  // Platform (8)
  { sub: 'lead-1', name: 'Nadia Okafor', team: 'Platform', tenureDays: 420 },
  { sub: 'col-1', name: 'Elena Vance', team: 'Platform', tenureDays: 310 },
  { sub: 'col-2', name: 'Marcus Bell', team: 'Platform', tenureDays: 290 },
  { sub: 'col-3', name: 'Hana Sato', team: 'Platform', tenureDays: 240 },
  { sub: 'col-4', name: 'Liam Brooks', team: 'Platform', tenureDays: 195 },
  { sub: 'col-5', name: 'Amina Diallo', team: 'Platform', tenureDays: 180 },
  { sub: 'col-6', name: 'Gavin Patel', team: 'Platform', tenureDays: 95 }, // Unseen 1
  { sub: 'col-7', name: 'Toby Lind', team: 'Platform', tenureDays: 20 }, // New hire (20d, NOT unseen — AC4!)

  // Design (8)
  { sub: 'col-8', name: 'Clara Morales', team: 'Design', tenureDays: 380 },
  { sub: 'col-9', name: 'Julian Mercer', team: 'Design', tenureDays: 260 },
  { sub: 'col-10', name: 'Freya Holm', team: 'Design', tenureDays: 215 },
  { sub: 'col-11', name: 'Devon Park', team: 'Design', tenureDays: 170 },
  { sub: 'col-12', name: 'Sonia Verma', team: 'Design', tenureDays: 145 },
  { sub: 'col-13', name: 'Owen Grant', team: 'Design', tenureDays: 110 },
  { sub: 'col-14', name: 'Maya Chen', team: 'Design', tenureDays: 82 }, // Unseen 2
  { sub: 'col-15', name: 'Rory Walsh', team: 'Design', tenureDays: 31 }, // Unseen 3 (31d tenure — AC4!)

  // Data (8)
  { sub: 'col-16', name: 'Tariq Hassan', team: 'Data', tenureDays: 410 },
  { sub: 'col-17', name: 'Ingrid Solberg', team: 'Data', tenureDays: 330 },
  { sub: 'col-18', name: 'Victor Alvarez', team: 'Data', tenureDays: 280 },
  { sub: 'col-19', name: 'Priya Nair', team: 'Data', tenureDays: 225 },
  { sub: 'col-20', name: 'Noah Reid', team: 'Data', tenureDays: 190 },
  { sub: 'col-21', name: 'Keiko Tanaka', team: 'Data', tenureDays: 160 },
  { sub: 'col-22', name: 'Benji Cho', team: 'Data', tenureDays: 120 },
  { sub: 'col-23', name: 'Sasha Novak', team: 'Data', tenureDays: 74 }, // Unseen 4

  // Field (8 — inward-looking team at ~22% cross-team share!)
  { sub: 'col-24', name: 'Callum Reid', team: 'Field', tenureDays: 360 },
  { sub: 'col-25', name: 'Zara Mensah', team: 'Field', tenureDays: 300 },
  { sub: 'col-26', name: 'Elias Weber', team: 'Field', tenureDays: 255 },
  { sub: 'col-27', name: 'Tessa Quinn', team: 'Field', tenureDays: 210 },
  { sub: 'col-28', name: 'Omar Farooq', team: 'Field', tenureDays: 175 },
  { sub: 'col-29', name: 'Nora Lindqvist', team: 'Field', tenureDays: 140 },
  { sub: 'col-30', name: 'Kieran Shaw', team: 'Field', tenureDays: 105 },
  { sub: 'col-31', name: 'Lina Rossi', team: 'Field', tenureDays: 68 }, // Unseen 5

  // Support (8)
  { sub: 'col-32', name: 'Avery Kim', team: 'Support', tenureDays: 390 },
  { sub: 'col-33', name: 'Dante Cruz', team: 'Support', tenureDays: 315 },
  { sub: 'col-34', name: 'Mei Lin', team: 'Support', tenureDays: 270 },
  { sub: 'col-35', name: 'Theo Laurent', team: 'Support', tenureDays: 220 },
  { sub: 'col-36', name: 'Rosa Delgado', team: 'Support', tenureDays: 185 },
  { sub: 'col-37', name: 'Samir Patel', team: 'Support', tenureDays: 150 },
  { sub: 'col-38', name: 'Fiona Stewart', team: 'Support', tenureDays: 115 },
  { sub: 'col-39', name: 'Caleb Wright', team: 'Support', tenureDays: 90 }, // Unseen 6
];

const UNSEEN_SUBS = new Set(['col-6', 'col-14', 'col-15', 'col-23', 'col-31', 'col-39', 'col-7']);

const MESSAGES: Record<KudoValue, string[]> = {
  curiosity: [
    'Traced the flaky query plan down to a single stale index.',
    'Asked the sharp question that saved two weeks of rework.',
    'Ran a clean spike comparing both storage layouts before we committed.',
  ],
  craft: [
    'Left the rollout checklist cleaner and clearer than anyone asked.',
    'Refactored the parser edge cases with zero regressions.',
    'Polished the empty states and keyboard flow before launch.',
  ],
  generosity: [
    'Jumped into pairing late Friday so the customer fix landed calmly.',
    'Shared thorough onboarding notes with the new starter on day one.',
    'Covered the support rotation while the release team debugged.',
  ],
  courage: [
    'Flagged the scope risk early instead of letting it slip to review.',
    'Called time on a brittle workaround and proposed the proper fix.',
    'Spoke up for the quietest team in the quarterly planning session.',
  ],
  clarity: [
    'Turned a four-page thread into a three-bullet decision record.',
    'Explained the schema migration trade-offs in plain language.',
    'Documented the failure modes so on-call could resolve it in five minutes.',
  ],
};

function mulberry32(seedNum: number) {
  let a = seedNum >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic seed for Kudos Sampler (Day 2.4):
 * - 40 colleagues across 5 teams
 * - ~180 kudos over 90 days
 * - 60-day Gini ~ 0.60 (> 0.55 alert)
 * - 6 unseen colleagues (>30d tenure, no kudos in 45d) + 1 new hire at 20d tenure (not unseen)
 * - 2 reciprocal trading pairs (>=3 each way in 60d): (col-1 <-> col-2) and (col-8 <-> col-9)
 * - Field team at ~22% cross-team share (inward-looking)
 * - 2 open nudges
 */
export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const rand = mulberry32(20260204);
  const colRepo = store.repo('Colleague');
  const kudoRepo = store.repo('Kudo');
  const nudgeRepo = store.repo('Nudge');

  const colMap = new Map<string, Colleague>();
  for (const r of ROSTER) {
    const created = await colRepo.create({
      personSub: r.sub,
      displayName: r.name,
      team: r.team,
      startedOn: addDays(ctx.now, -r.tenureDays),
      active: true,
    });
    colMap.set(r.sub, created);
  }

  let msgIdx = 0;
  const emit = async (giverSub: string, receiverSub: string, daysAgo: number, value?: KudoValue) => {
    const g = colMap.get(giverSub);
    const r = colMap.get(receiverSub);
    if (!g || !r || g.personSub === r.personSub) return;
    const val = value ?? KUDO_VALUES[Math.floor(rand() * KUDO_VALUES.length)];
    const pool = MESSAGES[val];
    const message = pool[msgIdx++ % pool.length];
    await kudoRepo.create({
      giverSub: g.personSub,
      giverName: g.displayName,
      giverTeam: g.team,
      receiverSub: r.personSub,
      receiverName: r.displayName,
      receiverTeam: r.team,
      value: val,
      message,
      createdAt: addDays(ctx.now, -daysAgo),
    });
  };

  // 1. Two explicit trading pairs (>= 3 each way in last 60 days)
  for (const [a, b] of [
    ['col-1', 'col-2'],
    ['col-8', 'col-9'],
  ] as const) {
    await emit(a, b, 42, 'craft');
    await emit(b, a, 39, 'clarity');
    await emit(a, b, 27, 'curiosity');
    await emit(b, a, 24, 'generosity');
    await emit(a, b, 11, 'craft');
    await emit(b, a, 8, 'courage');
    await emit(a, b, 4, 'clarity');
  }

  // 2. Ensure every non-unseen colleague receives at least 1 kudo in the last 35 days so EXACTLY 6 are unseen
  const stars = ['col-1', 'col-8', 'col-16', 'col-24', 'col-32', 'col-2'];
  const nonFieldGivers = ROSTER.filter((r) => r.team !== 'Field' && r.sub !== 'col-7').map((r) => r.sub);
  const seenRoster = ROSTER.filter((r) => !UNSEEN_SUBS.has(r.sub));

  for (let i = 0; i < seenRoster.length; i++) {
    const target = seenRoster[i];
    const giver = nonFieldGivers[(i * 3 + 1) % nonFieldGivers.length];
    const actualGiver = giver === target.sub ? nonFieldGivers[(i * 3 + 2) % nonFieldGivers.length] : giver;
    await emit(actualGiver, target.sub, (i % 34) + 2);
  }

  // Concentrate 104 kudos on the top 6 stars so 60-day Gini lands around ~0.60 (> 0.55 alert)
  for (let i = 0; i < 104; i++) {
    const giver = nonFieldGivers[Math.floor(rand() * nonFieldGivers.length)];
    const receiver = stars[Math.floor(rand() * stars.length)];
    const daysAgo = Math.floor(rand() * 58) + 1;
    if (giver !== receiver) {
      await emit(giver, receiver, daysAgo);
    }
  }

  // 3. Field team: 27 kudos total — 21 internal (78%) + 6 cross-team (22% -> inward-looking!)
  const fieldMembers = ROSTER.filter((r) => r.team === 'Field' && !UNSEEN_SUBS.has(r.sub)).map((r) => r.sub);
  for (let i = 0; i < 21; i++) {
    const g = fieldMembers[i % fieldMembers.length];
    const r = fieldMembers[(i + 1) % fieldMembers.length];
    await emit(g, r, (i * 2) % 55 + 2);
  }
  for (let i = 0; i < 6; i++) {
    const g = fieldMembers[i % fieldMembers.length];
    const r = stars[i % stars.length];
    await emit(g, r, i * 8 + 3);
  }

  // 4. Historical kudos (61–89 days ago) including older kudos for three unseen colleagues so they are >45d stale
  await emit('col-1', 'col-6', 64, 'clarity');
  await emit('col-8', 'col-14', 71, 'craft');
  await emit('col-16', 'col-23', 68, 'curiosity');
  for (let i = 0; i < 16; i++) {
    const g = nonFieldGivers[i % nonFieldGivers.length];
    const r = stars[i % stars.length];
    if (g !== r) await emit(g, r, 62 + (i % 26));
  }

  // 5. Two open nudges for unseen colleagues
  await nudgeRepo.create({
    personSub: 'col-6',
    note: 'Gavin shipped the auth migration quietly — invite Platform lead to highlight it at Friday demo.',
    status: 'open',
    createdBySub: 'lead-1',
    createdAt: addDays(ctx.now, -4),
  });
  await nudgeRepo.create({
    personSub: 'col-39',
    note: 'Caleb has handled night-shift escalations for 90 days without a peer shout-out.',
    status: 'open',
    createdBySub: 'lead-1',
    createdAt: addDays(ctx.now, -2),
  });
}
