/** Default export for lazy-loaded Canvas embroidery hoop. */
import { useEffect, useMemo, useRef } from 'react';
import { useThemeColors } from '@x10/shared/ui';

import type { SamplerSnapshot } from '../domain/sampler';
import type { HoopLens, HoopRole } from '../domain/today';
import { buildHoopPalette, layoutHoop } from './theme';

export interface HoopCanvasProps {
  snapshot: SamplerSnapshot;
  lens: HoopLens;
  role: HoopRole;
  focusSub: string | null;
  shiftPx: number;
  label: string;
  onPick(personSub: string | null): void;
}

export default function HoopCanvas({
  snapshot,
  lens,
  role,
  focusSub,
  shiftPx,
  label,
  onPick,
}: HoopCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colors = useThemeColors();
  const palette = useMemo(() => buildHoopPalette(colors), [colors]);
  const layout = useMemo(() => layoutHoop(snapshot), [snapshot]);

  const hitNodesRef = useRef<{ sub: string; x: number; y: number }[]>([]);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const draw = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const availW = w > 768 ? Math.max(320, w - shiftPx) : w;
      const cx = availW / 2;
      const cy = h / 2 + 8;
      const maxR = Math.min(availW * (w < 520 ? 0.33 : 0.41), h * 0.36);
      const outerR = Math.max(105, Math.min(255, maxR));
      const innerR = outerR - 14;
      const eyeletR = innerR - 14;

      // Drop shadow under hoop
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy + 6, outerR + 4, 0, Math.PI * 2);
      ctx.fillStyle = palette.dark ? 'rgba(0,0,0,0.45)' : 'rgba(60,44,24,0.16)';
      ctx.fill();
      ctx.restore();

      // Brass tension screw clasp at 12 o'clock
      ctx.save();
      ctx.fillStyle = palette.brass;
      ctx.fillRect(cx - 14, cy - outerR - 16, 28, 18);
      ctx.fillStyle = palette.brassLight;
      ctx.fillRect(cx - 22, cy - outerR - 12, 44, 5);
      ctx.restore();

      // Wooden hoop rings
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.fillStyle = palette.woodOuter;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, outerR - 4, 0, Math.PI * 2);
      ctx.strokeStyle = palette.woodHighlight;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, innerR + 2, 0, Math.PI * 2);
      ctx.fillStyle = palette.woodInner;
      ctx.fill();

      // Stretched linen cloth
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = palette.linenBase;
      ctx.fill();

      // Subtle woven linen crosshatch
      ctx.strokeStyle = palette.linenThread;
      ctx.lineWidth = 1;
      for (let x = cx - innerR; x <= cx + innerR; x += 6) {
        ctx.beginPath();
        ctx.moveTo(x, cy - innerR);
        ctx.lineTo(x, cy + innerR);
        ctx.stroke();
      }
      for (let y = cy - innerR; y <= cy + innerR; y += 6) {
        ctx.beginPath();
        ctx.moveTo(cx - innerR, y);
        ctx.lineTo(cx + innerR, y);
        ctx.stroke();
      }

      // Unsewn pale margin behind unseen colleagues
      for (const node of layout.eyelets) {
        if (!node.isUnseen) continue;
        const a0 = node.angle - 0.08;
        const a1 = node.angle + 0.08;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, innerR, a0, a1);
        ctx.closePath();
        ctx.fillStyle = lens === 'unseen' ? palette.unsewnMargin : 'rgba(214,177,101,0.08)';
        ctx.fill();
      }

      // Stitched thread chords
      for (const chord of layout.chords) {
        const a = layout.eyeletBySub.get(chord.aSub);
        const b = layout.eyeletBySub.get(chord.bSub);
        if (!a || !b) continue;

        const ax = cx + Math.cos(a.angle) * eyeletR;
        const ay = cy + Math.sin(a.angle) * eyeletR;
        const bx = cx + Math.cos(b.angle) * eyeletR;
        const by = cy + Math.sin(b.angle) * eyeletR;

        let alpha = 0.34;
        let width = Math.min(3.2, 1.1 + chord.kudos.length * 0.42);
        let stroke = palette.valueColors[chord.dominantValue];

        if (focusSub) {
          const touches = chord.aSub === focusSub || chord.bSub === focusSub;
          alpha = touches ? 0.92 : 0.06;
          if (touches) width += 0.9;
        } else {
          switch (lens) {
            case 'unseen':
              alpha = 0.14;
              break;
            case 'reciprocity':
              alpha = chord.isTrading ? 0.95 : chord.isMutualPair ? 0.42 : 0.07;
              if (chord.isTrading) {
                stroke = palette.warn;
                width = 3.6;
              }
              break;
            case 'team':
              alpha = chord.isCrossTeam ? 0.56 : 0.18;
              stroke = chord.isCrossTeam ? palette.info : palette.warn;
              break;
            case 'week':
              alpha = chord.isThisWeek ? 0.88 : 0.06;
              if (chord.isThisWeek) width += 0.7;
              break;
            default:
              alpha = role === 'lead' && chord.isTrading ? 0.88 : 0.36;
          }
        }

        // Pull control point slightly toward centre for elegant embroidery arc
        const pull = chord.isTrading ? 0.22 : 0.12;
        const cpx = cx + ((ax + bx) / 2 - cx) * pull;
        const cpy = cy + ((ay + by) / 2 - cy) * pull;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.setLineDash(chord.isTrading ? [] : [5, 3]);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(cpx, cpy, bx, by);
        ctx.stroke();

        // Braided second strand for trading pairs
        if (chord.isTrading) {
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = palette.brassLight;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.quadraticCurveTo(cpx + 4, cpy - 4, bx, by);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore(); // end linen clip

      // Team-dyed rim arcs + labels
      for (const arc of layout.teamArcs) {
        const teamCol = palette.teamColors[arc.team] ?? palette.accent;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, outerR + 7, arc.startAngle, arc.endAngle);
        ctx.strokeStyle = lens === 'team' && arc.inwardLooking ? palette.bad : teamCol;
        ctx.lineWidth = lens === 'team' && arc.inwardLooking ? 5 : 3.5;
        ctx.lineCap = 'round';
        ctx.stroke();

        const lx = cx + Math.cos(arc.midAngle) * (outerR + 24);
        const ly = cy + Math.sin(arc.midAngle) * (outerR + 24);
        ctx.fillStyle = lens === 'team' && arc.inwardLooking ? palette.bad : palette.inkMuted;
        ctx.font = '600 11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = Math.cos(arc.midAngle) > 0.25 ? 'left' : Math.cos(arc.midAngle) < -0.25 ? 'right' : 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(arc.inwardLooking && lens === 'team' ? `${arc.team} (inward)` : arc.team, lx, ly);
        ctx.restore();
      }

      // Colleague eyelets around the rim
      const hits: { sub: string; x: number; y: number }[] = [];
      for (const node of layout.eyelets) {
        const x = cx + Math.cos(node.angle) * eyeletR;
        const y = cy + Math.sin(node.angle) * eyeletR;
        hits.push({ sub: node.colleague.personSub, x, y });

        const isFocused = node.colleague.personSub === focusSub;
        const r = isFocused ? 7.5 : node.isUnseen ? 5.2 : Math.min(7, 3.6 + node.received60d * 0.22);
        const teamCol = palette.teamColors[node.team] ?? palette.accent;

        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        if (node.isUnseen) {
          ctx.fillStyle = palette.linenBase;
          ctx.fill();
          ctx.strokeStyle = lens === 'unseen' ? palette.bad : palette.warn;
          ctx.lineWidth = isFocused ? 3 : 2;
          ctx.stroke();
        } else {
          ctx.fillStyle = teamCol;
          ctx.fill();
          ctx.strokeStyle = isFocused ? palette.brassLight : palette.linenBase;
          ctx.lineWidth = isFocused ? 2.5 : 1.3;
          ctx.stroke();
        }
      }
      hitNodesRef.current = hits;
    };

    draw();
    const obs = new ResizeObserver(draw);
    obs.observe(host);
    return () => obs.disconnect();
  }, [layout, palette, lens, role, focusSub, shiftPx]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let bestSub: string | null = null;
    let bestDist = 18;
    for (const h of hitNodesRef.current) {
      const d = Math.hypot(h.x - mx, h.y - my);
      if (d < bestDist) {
        bestDist = d;
        bestSub = h.sub;
      }
    }
    onPick(bestSub);
  };

  return (
    <div
      ref={hostRef}
      role="group"
      aria-label={label}
      className="absolute inset-0 overflow-hidden"
      data-testid="hoop-canvas"
      data-renderer="canvas"
    >
      <canvas ref={canvasRef} onClick={handleClick} className="h-full w-full cursor-pointer" />
    </div>
  );
}
