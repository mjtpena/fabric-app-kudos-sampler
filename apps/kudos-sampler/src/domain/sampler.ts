import type { DataStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import { limits, type Colleague, type Kudo, type KudoValue, type Nudge, type Schema } from '../model';
import { PermissionError, RuleError } from './errors';
import {
  canUndoKudo,
  checkKudoBudget,
  computeBudget,
  computeConcentration,
  computeTeamReach,
  detectRings,
  findUnseenColleagues,
  type BudgetStatus,
  type ConcentrationResult,
  type TeamReach,
  type ThreeCycle,
  type TradingPair,
  type UnseenColleague,
} from './rules';

export interface SamplerSnapshot {
  colleagues: Colleague[];
  kudos: Kudo[];
  nudges: Nudge[];
  colleagueBySub: Map<string, Colleague>;
  concentration: ConcentrationResult;
  unseen: UnseenColleague[];
  rings: { pairs: TradingPair[]; cycles: ThreeCycle[] };
  reach: { overallShare: number; teams: TeamReach[] };
  received60dBySub: Map<string, number>;
  given60dBySub: Map<string, number>;
  nowMs: number;
}

const DAY_MS = 86_400_000;

export async function loadSamplerSnapshot(store: DataStore<Schema>, nowMs = Date.now()): Promise<SamplerSnapshot> {
  const [colleagues, kudos, nudges] = await Promise.all([
    store.repo('Colleague').list(),
    store.repo('Kudo').list(),
    store.repo('Nudge').list(),
  ]);

  const sortedKudos = [...kudos].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const colleagueBySub = new Map(colleagues.map((c) => [c.personSub, c]));
  const nameBySub = new Map(colleagues.map((c) => [c.personSub, c.displayName]));

  const concentration = computeConcentration(colleagues, sortedKudos, nowMs);
  const unseen = findUnseenColleagues(colleagues, sortedKudos, nowMs);
  const rings = detectRings(sortedKudos, nowMs, nameBySub);
  const reach = computeTeamReach(sortedKudos);

  const cutoff60 = nowMs - 60 * DAY_MS;
  const received60dBySub = new Map<string, number>();
  const given60dBySub = new Map<string, number>();
  for (const c of colleagues) {
    received60dBySub.set(c.personSub, 0);
    given60dBySub.set(c.personSub, 0);
  }
  for (const k of sortedKudos) {
    if (Date.parse(k.createdAt) >= cutoff60) {
      received60dBySub.set(k.receiverSub, (received60dBySub.get(k.receiverSub) ?? 0) + 1);
      given60dBySub.set(k.giverSub, (given60dBySub.get(k.giverSub) ?? 0) + 1);
    }
  }

  return {
    colleagues,
    kudos: sortedKudos,
    nudges: [...nudges].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    colleagueBySub,
    concentration,
    unseen,
    rings,
    reach,
    received60dBySub,
    given60dBySub,
    nowMs,
  };
}

export function getMyBudget(actorSub: string, kudos: Kudo[], nowMs = Date.now()): BudgetStatus {
  return computeBudget(actorSub, kudos, nowMs);
}

export interface SendKudoInput {
  receiverSub: string;
  value: KudoValue;
  message: string;
}

export interface SendKudoResult {
  kudo: Kudo;
  tradingWarning: string | null;
}

export async function sendKudo(
  store: DataStore<Schema>,
  actor: Person,
  input: SendKudoInput,
  nowMs = Date.now(),
): Promise<SendKudoResult> {
  const message = input.message.trim();
  if (message.length < limits.message.min || message.length > limits.message.max) {
    throw new RuleError(`Message must be ${limits.message.min}–${limits.message.max} characters.`);
  }

  const [colleagues, kudos] = await Promise.all([
    store.repo('Colleague').list(),
    store.repo('Kudo').list(),
  ]);
  const giverCol = colleagues.find((c) => c.personSub === actor.sub);
  const receiverCol = colleagues.find((c) => c.personSub === input.receiverSub && c.active);
  if (!receiverCol) {
    throw new RuleError('Select an active colleague to recognise.');
  }

  const check = checkKudoBudget(actor.sub, receiverCol.personSub, kudos, nowMs);
  if (!check.ok) {
    throw new RuleError(check.reason);
  }

  const created = await store.repo('Kudo').create({
    giverSub: actor.sub,
    giverName: giverCol?.displayName ?? actor.displayName,
    giverTeam: giverCol?.team ?? 'People',
    receiverSub: receiverCol.personSub,
    receiverName: receiverCol.displayName,
    receiverTeam: receiverCol.team,
    value: input.value,
    message,
    createdAt: new Date(nowMs).toISOString(),
  });

  // Rule 2: flags inform; they never block a kudo
  const updatedRings = detectRings([...kudos, created], nowMs);
  const pair = updatedRings.pairs.find(
    (p) =>
      (p.aSub === actor.sub && p.bSub === receiverCol.personSub) ||
      (p.bSub === actor.sub && p.aSub === receiverCol.personSub),
  );
  const tradingWarning = pair
    ? `Reciprocal pair flagged as trading (${pair.aToB}/${pair.bToA} picks in 60 days). Kudo was still saved.`
    : null;

  return { kudo: created, tradingWarning };
}

export async function undoKudo(
  store: DataStore<Schema>,
  actor: Person,
  kudoId: string,
  nowMs = Date.now(),
): Promise<void> {
  const kudo = await store.repo('Kudo').get(kudoId);
  if (!kudo) return;
  if (kudo.giverSub !== actor.sub) {
    throw new PermissionError('You can only undo your own kudos.');
  }
  if (!canUndoKudo(kudo, actor.sub, nowMs)) {
    throw new RuleError('The 10-minute undo window has closed for this kudo.');
  }
  await store.repo('Kudo').remove(kudoId);
}

export async function createNudge(
  store: DataStore<Schema>,
  actor: Person,
  personSub: string,
  note: string,
  nowMs = Date.now(),
): Promise<Nudge> {
  if (!actor.isAdmin) {
    throw new PermissionError('Only a People lead can create nudges.');
  }
  const trimmed = note.trim();
  if (trimmed.length < limits.nudgeNote.min || trimmed.length > limits.nudgeNote.max) {
    throw new RuleError(`Nudge note must be ${limits.nudgeNote.min}–${limits.nudgeNote.max} characters.`);
  }
  return store.repo('Nudge').create({
    personSub,
    note: trimmed,
    status: 'open',
    createdBySub: actor.sub,
    createdAt: new Date(nowMs).toISOString(),
  });
}

export async function completeNudge(store: DataStore<Schema>, actor: Person, nudgeId: string): Promise<Nudge> {
  if (!actor.isAdmin) {
    throw new PermissionError('Only a People lead can resolve nudges.');
  }
  return store.repo('Nudge').update(nudgeId, { status: 'done' });
}

export async function addColleague(
  store: DataStore<Schema>,
  actor: Person,
  input: { personSub: string; displayName: string; team: string; startedOn: string },
): Promise<Colleague> {
  if (!actor.isAdmin) {
    throw new PermissionError('Only a People lead can manage the colleague roster.');
  }
  return store.repo('Colleague').create({
    personSub: input.personSub.trim(),
    displayName: input.displayName.trim(),
    team: input.team.trim(),
    startedOn: input.startedOn,
    active: true,
  });
}
