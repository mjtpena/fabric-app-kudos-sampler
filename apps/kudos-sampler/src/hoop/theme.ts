import type { ThemeColors } from '@x10/shared/ui';

import type { SamplerSnapshot } from '../domain/sampler';
import type { Colleague, Kudo, KudoValue } from '../model';

export interface HoopPalette {
  dark: boolean;
  bgTop: string;
  bgBottom: string;
  woodOuter: string;
  woodInner: string;
  woodHighlight: string;
  brass: string;
  brassLight: string;
  linenBase: string;
  linenThread: string;
  unsewnMargin: string;
  ink: string;
  inkMuted: string;
  accent: string;
  ok: string;
  warn: string;
  bad: string;
  info: string;
  valueColors: Record<KudoValue, string>;
  teamColors: Record<string, string>;
}

const TEAM_PALETTE_LIGHT = ['#4a56a6', '#9b5a8a', '#2f7c8a', '#b57430', '#5a7859'];
const TEAM_PALETTE_DARK = ['#7c8cf0', '#cf87bd', '#55b0c0', '#e09a4e', '#82ad80'];

export function buildHoopPalette(c: ThemeColors): HoopPalette {
  const dark = c.dark;
  return {
    dark,
    bgTop: dark ? '#121420' : '#f1eff7',
    bgBottom: dark ? '#1a1d2e' : '#e4e0ef',
    woodOuter: dark ? '#6e4d30' : '#b88b5a',
    woodInner: dark ? '#4d3520' : '#966b3e',
    woodHighlight: dark ? '#8f6742' : '#d6b084',
    brass: dark ? '#c29954' : '#a87d36',
    brassLight: dark ? '#e8c784' : '#d6b165',
    linenBase: dark ? '#262320' : '#f7f1e3',
    linenThread: dark ? 'rgba(255,244,224,0.05)' : 'rgba(130,108,78,0.08)',
    unsewnMargin: dark ? 'rgba(232,199,132,0.16)' : 'rgba(214,177,101,0.28)',
    ink: c.text,
    inkMuted: c.muted,
    accent: c.accent[9],
    ok: c.ok,
    warn: c.warn,
    bad: c.bad,
    info: c.info,
    valueColors: {
      curiosity: dark ? '#7c8cf0' : '#4353b3',
      craft: dark ? '#e09a4e' : '#b86e20',
      generosity: dark ? '#55b0c0' : '#267885',
      courage: dark ? '#cf7a9e' : '#9e3e6b',
      clarity: dark ? '#8fa8d6' : '#4a6b9e',
    },
    teamColors: {
      Platform: dark ? TEAM_PALETTE_DARK[0] : TEAM_PALETTE_LIGHT[0],
      Design: dark ? TEAM_PALETTE_DARK[1] : TEAM_PALETTE_LIGHT[1],
      Data: dark ? TEAM_PALETTE_DARK[2] : TEAM_PALETTE_LIGHT[2],
      Field: dark ? TEAM_PALETTE_DARK[3] : TEAM_PALETTE_LIGHT[3],
      Support: dark ? TEAM_PALETTE_DARK[4] : TEAM_PALETTE_LIGHT[4],
    },
  };
}

export interface EyeletNode {
  colleague: Colleague;
  angle: number; // radians, starting near -PI/2
  team: string;
  received60d: number;
  given60d: number;
  isUnseen: boolean;
  isTrading: boolean;
}

export interface TeamArc {
  team: string;
  startAngle: number;
  endAngle: number;
  midAngle: number;
  inwardLooking: boolean;
}

export interface StitchedChord {
  key: string;
  aSub: string;
  bSub: string;
  kudos: Kudo[];
  dominantValue: KudoValue;
  isMutualPair: boolean;
  isTrading: boolean;
  isCrossTeam: boolean;
  isThisWeek: boolean;
}

export interface HoopLayout {
  eyelets: EyeletNode[];
  eyeletBySub: Map<string, EyeletNode>;
  teamArcs: TeamArc[];
  chords: StitchedChord[];
}

export function layoutHoop(snapshot: SamplerSnapshot): HoopLayout {
  const active = snapshot.colleagues.filter((c) => c.active);
  const unseenSet = new Set(snapshot.unseen.map((u) => u.colleague.personSub));
  const tradingSubs = new Set<string>();
  const tradingPairKeys = new Set<string>();
  for (const p of snapshot.rings.pairs) {
    tradingSubs.add(p.aSub);
    tradingSubs.add(p.bSub);
    tradingPairKeys.add([p.aSub, p.bSub].sort().join('|'));
  }

  const inwardTeams = new Set(snapshot.reach.teams.filter((t) => t.inwardLooking).map((t) => t.team));

  // Group active colleagues by team, sorted so unseen sit together at the trailing edge of each team
  const byTeam = new Map<string, Colleague[]>();
  for (const c of active) {
    const list = byTeam.get(c.team) ?? [];
    list.push(c);
    byTeam.set(c.team, list);
  }
  const teamNames = Array.from(byTeam.keys()).sort();

  const teamGap = 0.12; // radians gap between teams
  const totalGaps = teamNames.length * teamGap;
  const usableArc = Math.PI * 2 - totalGaps;
  const step = active.length > 0 ? usableArc / active.length : 0.1;

  let cursor = -Math.PI / 2 + teamGap / 2;
  const eyelets: EyeletNode[] = [];
  const eyeletBySub = new Map<string, EyeletNode>();
  const teamArcs: TeamArc[] = [];

  for (const team of teamNames) {
    const members = [...(byTeam.get(team) ?? [])].sort((a, b) => {
      const ua = unseenSet.has(a.personSub) ? 1 : 0;
      const ub = unseenSet.has(b.personSub) ? 1 : 0;
      if (ua !== ub) return ua - ub;
      return (snapshot.received60dBySub.get(b.personSub) ?? 0) - (snapshot.received60dBySub.get(a.personSub) ?? 0);
    });
    const startAngle = cursor;
    for (const c of members) {
      const node: EyeletNode = {
        colleague: c,
        angle: cursor,
        team,
        received60d: snapshot.received60dBySub.get(c.personSub) ?? 0,
        given60d: snapshot.given60dBySub.get(c.personSub) ?? 0,
        isUnseen: unseenSet.has(c.personSub),
        isTrading: tradingSubs.has(c.personSub),
      };
      eyelets.push(node);
      eyeletBySub.set(c.personSub, node);
      cursor += step;
    }
    const endAngle = cursor - step;
    teamArcs.push({
      team,
      startAngle: startAngle - step * 0.35,
      endAngle: endAngle + step * 0.35,
      midAngle: (startAngle + endAngle) / 2,
      inwardLooking: inwardTeams.has(team),
    });
    cursor += teamGap;
  }

  // Group last-60-day kudos into undirected pair chords so braided trading knots stand out
  const cutoff60 = snapshot.nowMs - 60 * 86_400_000;
  const cutoff7 = snapshot.nowMs - 7 * 86_400_000;
  const grouped = new Map<string, Kudo[]>();

  for (const k of snapshot.kudos) {
    if (Date.parse(k.createdAt) < cutoff60) continue;
    if (!eyeletBySub.has(k.giverSub) || !eyeletBySub.has(k.receiverSub)) continue;
    const key = [k.giverSub, k.receiverSub].sort().join('|');
    const arr = grouped.get(key) ?? [];
    arr.push(k);
    grouped.set(key, arr);
  }

  const chords: StitchedChord[] = [];
  for (const [key, list] of grouped.entries()) {
    const [aSub, bSub] = key.split('|');
    const valCounts = new Map<KudoValue, number>();
    let aToB = 0;
    let bToA = 0;
    let isThisWeek = false;
    for (const k of list) {
      valCounts.set(k.value, (valCounts.get(k.value) ?? 0) + 1);
      if (k.giverSub === aSub) aToB++;
      else bToA++;
      if (Date.parse(k.createdAt) >= cutoff7) isThisWeek = true;
    }
    const dominantValue = Array.from(valCounts.entries()).sort((x, y) => y[1] - x[1])[0]?.[0] ?? 'craft';
    const isCrossTeam = list[0].giverTeam !== list[0].receiverTeam;
    chords.push({
      key,
      aSub,
      bSub,
      kudos: list,
      dominantValue,
      isMutualPair: aToB > 0 && bToA > 0,
      isTrading: tradingPairKeys.has(key),
      isCrossTeam,
      isThisWeek,
    });
  }

  return { eyelets, eyeletBySub, teamArcs, chords };
}
