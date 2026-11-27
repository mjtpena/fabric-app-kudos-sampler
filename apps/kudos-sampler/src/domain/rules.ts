import type { Colleague, Kudo } from '../model';
import {
  ALLOWANCE,
  CROSS_TEAM_TARGET,
  GINI_ALERT,
  MIN_TENURE_DAYS,
  PER_RECEIVER_MONTH,
  RING_DAYS,
  RING_MIN,
  UNDO_MIN,
  UNSEEN_DAYS,
} from './config';

const DAY_MS = 86_400_000;

export function calendarMonthKey(isoOrMs: string | number): string {
  const d = new Date(isoOrMs);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export interface BudgetStatus {
  givenThisMonth: number;
  remaining: number;
  perReceiverCounts: Map<string, number>;
}

/** Rule 1: Monthly allowance & per-receiver cap. */
export function computeBudget(giverSub: string, kudos: Kudo[], nowMs: number): BudgetStatus {
  const month = calendarMonthKey(nowMs);
  let givenThisMonth = 0;
  const perReceiverCounts = new Map<string, number>();

  for (const k of kudos) {
    if (k.giverSub !== giverSub) continue;
    if (calendarMonthKey(k.createdAt) !== month) continue;
    givenThisMonth += 1;
    perReceiverCounts.set(k.receiverSub, (perReceiverCounts.get(k.receiverSub) ?? 0) + 1);
  }

  return {
    givenThisMonth,
    remaining: Math.max(0, ALLOWANCE - givenThisMonth),
    perReceiverCounts,
  };
}

export function checkKudoBudget(
  giverSub: string,
  receiverSub: string,
  kudos: Kudo[],
  nowMs: number,
): { ok: true } | { ok: false; reason: string } {
  if (giverSub === receiverSub) {
    return { ok: false, reason: 'Self-kudos are not allowed — pick a colleague to recognise.' };
  }
  const budget = computeBudget(giverSub, kudos, nowMs);
  if (budget.givenThisMonth >= ALLOWANCE) {
    return {
      ok: false,
      reason: `Monthly allowance reached (${ALLOWANCE} kudos per calendar month).`,
    };
  }
  const toReceiver = budget.perReceiverCounts.get(receiverSub) ?? 0;
  if (toReceiver >= PER_RECEIVER_MONTH) {
    return {
      ok: false,
      reason: `You have already sent ${PER_RECEIVER_MONTH} kudos to this colleague this month.`,
    };
  }
  return { ok: true };
}

export interface TradingPair {
  aSub: string;
  bSub: string;
  aName: string;
  bName: string;
  aToB: number;
  bToA: number;
  mutual: number;
}

export interface ThreeCycle {
  subs: [string, string, string];
  names: [string, string, string];
  minEdge: number;
}

/** Rule 2: Reciprocal pairs (min(A->B, B->A) >= RING_MIN over RING_DAYS) and 3-cycles. */
export function detectRings(
  kudos: Kudo[],
  nowMs: number,
  colleagueNameBySub: Map<string, string> = new Map(),
  threeCycleMinEdge = 2,
): { pairs: TradingPair[]; cycles: ThreeCycle[] } {
  const cutoff = nowMs - RING_DAYS * DAY_MS;
  const edges = new Map<string, number>();
  const names = new Map(colleagueNameBySub);
  const nodes = new Set<string>();

  for (const k of kudos) {
    const t = Date.parse(k.createdAt);
    if (t < cutoff || t > nowMs + DAY_MS) continue;
    const key = `${k.giverSub}->${k.receiverSub}`;
    edges.set(key, (edges.get(key) ?? 0) + 1);
    if (!names.has(k.giverSub)) names.set(k.giverSub, k.giverName);
    if (!names.has(k.receiverSub)) names.set(k.receiverSub, k.receiverName);
    nodes.add(k.giverSub);
    nodes.add(k.receiverSub);
  }

  const nodeList = Array.from(nodes).sort();
  const pairs: TradingPair[] = [];
  for (let i = 0; i < nodeList.length; i++) {
    for (let j = i + 1; j < nodeList.length; j++) {
      const a = nodeList[i];
      const b = nodeList[j];
      const aToB = edges.get(`${a}->${b}`) ?? 0;
      const bToA = edges.get(`${b}->${a}`) ?? 0;
      const mutual = Math.min(aToB, bToA);
      if (mutual >= RING_MIN) {
        pairs.push({
          aSub: a,
          bSub: b,
          aName: names.get(a) ?? a,
          bName: names.get(b) ?? b,
          aToB,
          bToA,
          mutual,
        });
      }
    }
  }
  pairs.sort((x, y) => y.mutual - x.mutual);

  const cycles: ThreeCycle[] = [];
  const seenCycles = new Set<string>();
  for (const a of nodeList) {
    for (const b of nodeList) {
      if (b === a) continue;
      const ab = edges.get(`${a}->${b}`) ?? 0;
      if (ab < threeCycleMinEdge) continue;
      for (const c of nodeList) {
        if (c === a || c === b) continue;
        const bc = edges.get(`${b}->${c}`) ?? 0;
        const ca = edges.get(`${c}->${a}`) ?? 0;
        const minEdge = Math.min(ab, bc, ca);
        if (minEdge >= threeCycleMinEdge) {
          const canon = [a, b, c].sort().join('|');
          if (!seenCycles.has(canon)) {
            seenCycles.add(canon);
            cycles.push({
              subs: [a, b, c],
              names: [names.get(a) ?? a, names.get(b) ?? b, names.get(c) ?? c],
              minEdge,
            });
          }
        }
      }
    }
  }

  return { pairs, cycles };
}

/**
 * Rule 3: Gini coefficient over ascending counts x (zeros included).
 * G = sum_{i=1..n} (2i - n - 1) * x_i / (n * sum x_i)
 */
export function computeGini(counts: number[]): number {
  const n = counts.length;
  if (n === 0) return 0;
  const sorted = [...counts].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  if (sum <= 0) return 0;
  let weighted = 0;
  for (let i = 0; i < n; i++) {
    weighted += (2 * (i + 1) - n - 1) * sorted[i];
  }
  return weighted / (n * sum);
}

export interface ConcentrationResult {
  gini: number;
  alert: boolean;
  counts: number[];
}

export function computeConcentration(colleagues: Colleague[], kudos: Kudo[], nowMs: number): ConcentrationResult {
  const cutoff = nowMs - RING_DAYS * DAY_MS;
  const active = colleagues.filter((c) => c.active);
  const received = new Map<string, number>();
  for (const c of active) received.set(c.personSub, 0);

  for (const k of kudos) {
    const t = Date.parse(k.createdAt);
    if (t < cutoff || t > nowMs + DAY_MS) continue;
    if (received.has(k.receiverSub)) {
      received.set(k.receiverSub, (received.get(k.receiverSub) ?? 0) + 1);
    }
  }

  const counts = active.map((c) => received.get(c.personSub) ?? 0);
  const gini = computeGini(counts);
  return { gini, alert: gini > GINI_ALERT, counts };
}

export interface UnseenColleague {
  colleague: Colleague;
  daysSinceLast: number;
  tenureDays: number;
  lastKudoAt: string | null;
}

/** Rule 4: Active colleagues past MIN_TENURE_DAYS with nothing received in UNSEEN_DAYS, longest first. */
export function findUnseenColleagues(colleagues: Colleague[], kudos: Kudo[], nowMs: number): UnseenColleague[] {
  const lastReceived = new Map<string, number>();
  for (const k of kudos) {
    const t = Date.parse(k.createdAt);
    const prev = lastReceived.get(k.receiverSub);
    if (prev === undefined || t > prev) {
      lastReceived.set(k.receiverSub, t);
    }
  }

  const results: UnseenColleague[] = [];
  for (const c of colleagues) {
    if (!c.active) continue;
    const tenureDays = Math.floor((nowMs - Date.parse(c.startedOn)) / DAY_MS);
    if (tenureDays <= MIN_TENURE_DAYS) continue;
    const lastMs = lastReceived.get(c.personSub);
    const daysSinceLast = lastMs !== undefined ? Math.floor((nowMs - lastMs) / DAY_MS) : tenureDays;
    if (lastMs === undefined || daysSinceLast >= UNSEEN_DAYS) {
      results.push({
        colleague: c,
        daysSinceLast,
        tenureDays,
        lastKudoAt: lastMs !== undefined ? new Date(lastMs).toISOString() : null,
      });
    }
  }

  results.sort((a, b) => b.daysSinceLast - a.daysSinceLast || a.colleague.displayName.localeCompare(b.colleague.displayName));
  return results;
}

export interface TeamReach {
  team: string;
  totalGiven: number;
  crossTeamGiven: number;
  share: number;
  inwardLooking: boolean;
}

/** Rule 5: Cross-team share overall and per team; below CROSS_TEAM_TARGET is flagged inward-looking. */
export function computeTeamReach(kudos: Kudo[]): { overallShare: number; teams: TeamReach[] } {
  const byTeam = new Map<string, { total: number; cross: number }>();
  let totalAll = 0;
  let crossAll = 0;

  for (const k of kudos) {
    totalAll += 1;
    const isCross = k.giverTeam !== k.receiverTeam;
    if (isCross) crossAll += 1;
    const entry = byTeam.get(k.giverTeam) ?? { total: 0, cross: 0 };
    entry.total += 1;
    if (isCross) entry.cross += 1;
    byTeam.set(k.giverTeam, entry);
  }

  const teams: TeamReach[] = Array.from(byTeam.entries())
    .map(([team, { total, cross }]) => {
      const share = total > 0 ? cross / total : 0;
      return {
        team,
        totalGiven: total,
        crossTeamGiven: cross,
        share,
        inwardLooking: total > 0 && share < CROSS_TEAM_TARGET,
      };
    })
    .sort((a, b) => a.share - b.share);

  return { overallShare: totalAll > 0 ? crossAll / totalAll : 0, teams };
}

/** Undo window: giver may delete their own kudo within UNDO_MIN minutes. */
export function canUndoKudo(kudo: Kudo, actorSub: string, nowMs: number): boolean {
  if (kudo.giverSub !== actorSub) return false;
  const ageMs = nowMs - Date.parse(kudo.createdAt);
  return ageMs >= 0 && ageMs <= UNDO_MIN * 60_000;
}
