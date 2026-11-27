import type { TodayItem } from '@x10/shared/ui';

import { VALUE_LABELS, type KudoValue } from '../model';
import type { SamplerSnapshot } from './sampler';

export type HoopLens = 'value' | 'unseen' | 'team' | 'reciprocity' | 'week';
export type HoopRole = 'colleague' | 'lead';

export interface HoopTodayItem extends TodayItem {
  targetLens: HoopLens;
  colleagueSub?: string;
}

export function buildTodayItems(snapshot: SamplerSnapshot, role: HoopRole): HoopTodayItem[] {
  const items: HoopTodayItem[] = [];

  // 1. Unseen colleagues
  if (snapshot.unseen.length > 0) {
    const longest = snapshot.unseen[0];
    items.push({
      id: `unseen-${longest.colleague.personSub}`,
      title: `${snapshot.unseen.length} colleagues unseen for 45+ days`,
      meta: `Longest: ${longest.colleague.displayName} (${longest.colleague.team})`,
      severity: 'bad',
      value: `${longest.daysSinceLast}d`,
      unit: 'unseen',
      lens: 'Unseen gap',
      targetLens: 'unseen',
      colleagueSub: longest.colleague.personSub,
    });
  }

  // 2. Concentration Gini alert
  if (snapshot.concentration.alert) {
    items.push({
      id: 'gini-alert',
      title: `Recognition concentration above 0.55`,
      meta: `60-day Gini is ${snapshot.concentration.gini.toFixed(2)} across ${snapshot.colleagues.length} active colleagues`,
      severity: 'warn',
      value: snapshot.concentration.gini.toFixed(2),
      unit: 'Gini',
      lens: 'Unseen gap',
      targetLens: 'unseen',
    });
  }

  // 3. Reciprocity cluster
  if (snapshot.rings.pairs.length > 0) {
    const top = snapshot.rings.pairs[0];
    items.push({
      id: `ring-${top.aSub}-${top.bSub}`,
      title: `Trading pair: ${top.aName} & ${top.bName}`,
      meta: `${top.aToB} ↔ ${top.bToA} picks in last 60 days`,
      severity: 'warn',
      value: `${top.mutual}×`,
      unit: 'mutual',
      lens: 'Reciprocity',
      targetLens: 'reciprocity',
      colleagueSub: top.aSub,
    });
  }

  // 4. Inward-looking team
  const inward = snapshot.reach.teams.find((t) => t.inwardLooking);
  if (inward) {
    items.push({
      id: `inward-${inward.team}`,
      title: `${inward.team} is inward-looking`,
      meta: `${Math.round(inward.share * 100)}% cross-team share (target 40%)`,
      severity: 'warn',
      value: `${Math.round(inward.share * 100)}%`,
      unit: 'cross-team',
      lens: 'Team balance',
      targetLens: 'team',
    });
  }

  // 5. Pending nudges (lead) or top value this week (colleague)
  const openNudges = snapshot.nudges.filter((n) => n.status === 'open');
  if (role === 'lead' && openNudges.length > 0) {
    const first = openNudges[0];
    const col = snapshot.colleagueBySub.get(first.personSub);
    items.push({
      id: `nudge-${first.id}`,
      title: `${openNudges.length} open nudges awaiting follow-up`,
      meta: col ? `Next: ${col.displayName} — ${first.note}` : first.note,
      severity: 'info',
      value: String(openNudges.length),
      unit: 'open',
      lens: 'Unseen gap',
      targetLens: 'unseen',
      colleagueSub: first.personSub,
    });
  } else {
    const weekCutoff = snapshot.nowMs - 7 * 86_400_000;
    const counts = new Map<KudoValue, number>();
    for (const k of snapshot.kudos) {
      if (Date.parse(k.createdAt) >= weekCutoff) {
        counts.set(k.value, (counts.get(k.value) ?? 0) + 1);
      }
    }
    const topVal = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0];
    if (topVal) {
      items.push({
        id: `top-val-${topVal[0]}`,
        title: `Top value this week: ${VALUE_LABELS[topVal[0]]}`,
        meta: `${topVal[1]} thank-you stitches in the past 7 days`,
        severity: 'info',
        value: String(topVal[1]),
        unit: 'this week',
        lens: 'Week',
        targetLens: 'week',
      });
    }
  }

  return items.slice(0, 5);
}
