import { useMemo } from 'react';
import { useThemeColors } from '@x10/shared/ui';

import type { SamplerSnapshot } from '../domain/sampler';
import type { HoopLens, HoopRole } from '../domain/today';
import { buildHoopPalette, layoutHoop } from './theme';

export interface HoopSvgProps {
  snapshot: SamplerSnapshot;
  lens: HoopLens;
  role: HoopRole;
  focusSub: string | null;
  label: string;
  onPick(personSub: string | null): void;
}

function arcPath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const x0 = cx + Math.cos(a0) * r;
  const y0 = cy + Math.sin(a0) * r;
  const x1 = cx + Math.cos(a1) * r;
  const y1 = cy + Math.sin(a1) * r;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1}`;
}

export function HoopSvg({ snapshot, lens, role, focusSub, label, onPick }: HoopSvgProps) {
  const colors = useThemeColors();
  const p = useMemo(() => buildHoopPalette(colors), [colors]);
  const layout = useMemo(() => layoutHoop(snapshot), [snapshot]);

  const cx = 320;
  const cy = 320;
  const outerR = 236;
  const innerR = 222;
  const eyeletR = 206;

  return (
    <div
      className="flex h-full w-full items-center justify-center p-4 pb-20 pt-20 md:w-[calc(100%-var(--side-w,0px))] md:px-8"
      data-testid="hoop-svg"
      data-renderer="svg"
    >
      <svg
        viewBox="0 0 640 640"
        role="img"
        aria-label={label}
        className="h-full max-h-[620px] w-full max-w-[620px] select-none"
        onClick={(e) => {
          if (e.target === e.currentTarget) onPick(null);
        }}
      >
        <defs>
          <pattern id="ks-linen" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M 8 0 L 0 0 0 8" fill="none" stroke={p.linenThread} strokeWidth="1" />
          </pattern>
          <clipPath id="ks-inner-clip">
            <circle cx={cx} cy={cy} r={innerR} />
          </clipPath>
        </defs>

        {/* Brass clasp at top */}
        <rect x={cx - 14} y={cy - outerR - 18} width={28} height={20} rx={2} fill={p.brass} />
        <rect x={cx - 22} y={cy - outerR - 13} width={44} height={6} rx={2} fill={p.brassLight} />

        {/* Wooden hoop */}
        <circle cx={cx} cy={cy} r={outerR} fill={p.woodOuter} />
        <circle cx={cx} cy={cy} r={outerR - 4} fill="none" stroke={p.woodHighlight} strokeWidth={2} />
        <circle cx={cx} cy={cy} r={innerR + 2} fill={p.woodInner} />

        {/* Stretched linen */}
        <circle cx={cx} cy={cy} r={innerR} fill={p.linenBase} />
        <circle cx={cx} cy={cy} r={innerR} fill="url(#ks-linen)" />

        {/* Chords inside linen clip */}
        <g clipPath="url(#ks-inner-clip)">
          {layout.chords.map((chord) => {
            const a = layout.eyeletBySub.get(chord.aSub);
            const b = layout.eyeletBySub.get(chord.bSub);
            if (!a || !b) return null;
            const ax = cx + Math.cos(a.angle) * eyeletR;
            const ay = cy + Math.sin(a.angle) * eyeletR;
            const bx = cx + Math.cos(b.angle) * eyeletR;
            const by = cy + Math.sin(b.angle) * eyeletR;

            let opacity = 0.36;
            let width = Math.min(3.2, 1.1 + chord.kudos.length * 0.4);
            let stroke = p.valueColors[chord.dominantValue];

            if (focusSub) {
              const touches = chord.aSub === focusSub || chord.bSub === focusSub;
              opacity = touches ? 0.92 : 0.07;
              if (touches) width += 0.9;
            } else if (lens === 'unseen') {
              opacity = 0.14;
            } else if (lens === 'reciprocity') {
              opacity = chord.isTrading ? 0.95 : chord.isMutualPair ? 0.4 : 0.08;
              if (chord.isTrading) {
                stroke = p.warn;
                width = 3.5;
              }
            } else if (lens === 'team') {
              opacity = chord.isCrossTeam ? 0.56 : 0.18;
              stroke = chord.isCrossTeam ? p.info : p.warn;
            } else if (lens === 'week') {
              opacity = chord.isThisWeek ? 0.88 : 0.07;
            } else if (role === 'lead' && chord.isTrading) {
              opacity = 0.85;
            }

            const pull = chord.isTrading ? 0.22 : 0.12;
            const cpx = cx + ((ax + bx) / 2 - cx) * pull;
            const cpy = cy + ((ay + by) / 2 - cy) * pull;

            return (
              <g key={chord.key} opacity={opacity}>
                <path
                  d={`M ${ax} ${ay} Q ${cpx} ${cpy} ${bx} ${by}`}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={width}
                  strokeLinecap="round"
                  strokeDasharray={chord.isTrading ? undefined : '5 3'}
                />
                {chord.isTrading && (
                  <path
                    d={`M ${ax} ${ay} Q ${cpx + 4} ${cpy - 4} ${bx} ${by}`}
                    fill="none"
                    stroke={p.brassLight}
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                  />
                )}
              </g>
            );
          })}
        </g>

        {/* Team arcs & labels */}
        {layout.teamArcs.map((arc) => {
          const col = lens === 'team' && arc.inwardLooking ? p.bad : p.teamColors[arc.team] ?? p.accent;
          const lx = cx + Math.cos(arc.midAngle) * (outerR + 24);
          const ly = cy + Math.sin(arc.midAngle) * (outerR + 24);
          const anchor =
            Math.cos(arc.midAngle) > 0.25 ? 'start' : Math.cos(arc.midAngle) < -0.25 ? 'end' : 'middle';
          return (
            <g key={arc.team}>
              <path
                d={arcPath(cx, cy, outerR + 7, arc.startAngle, arc.endAngle)}
                fill="none"
                stroke={col}
                strokeWidth={lens === 'team' && arc.inwardLooking ? 5 : 3.5}
                strokeLinecap="round"
              />
              <text x={lx} y={ly} textAnchor={anchor} dominantBaseline="middle" fontSize={12} fontWeight={600} fill={col}>
                {arc.team}
              </text>
            </g>
          );
        })}

        {/* Eyelets */}
        {layout.eyelets.map((node) => {
          const x = cx + Math.cos(node.angle) * eyeletR;
          const y = cy + Math.sin(node.angle) * eyeletR;
          const isFocused = node.colleague.personSub === focusSub;
          const r = isFocused ? 8 : node.isUnseen ? 5.5 : Math.min(7.5, 3.8 + node.received60d * 0.22);
          const teamCol = p.teamColors[node.team] ?? p.accent;
          return (
            <circle
              key={node.colleague.personSub}
              cx={x}
              cy={y}
              r={r}
              fill={node.isUnseen ? p.linenBase : teamCol}
              stroke={node.isUnseen ? (lens === 'unseen' ? p.bad : p.warn) : isFocused ? p.brassLight : p.linenBase}
              strokeWidth={isFocused ? 2.5 : node.isUnseen ? 2 : 1.3}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onPick(node.colleague.personSub);
              }}
            >
              <title>{`${node.colleague.displayName} (${node.team}) — ${node.received60d} received in 60d`}</title>
            </circle>
          );
        })}
      </svg>
    </div>
  );
}
