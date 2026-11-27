import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { Badge, FloatingPanel, IconButton } from '@x10/shared/ui';

import type { SamplerSnapshot } from '../domain/sampler';

export interface HoopInspectorProps {
  snapshot: SamplerSnapshot;
  personSub: string | null;
  onClose(): void;
}

export function HoopInspector({ snapshot, personSub, onClose }: HoopInspectorProps) {
  if (!personSub) return null;
  const col = snapshot.colleagueBySub.get(personSub);
  if (!col) return null;

  const unseen = snapshot.unseen.find((u) => u.colleague.personSub === personSub) ?? null;
  const pair = snapshot.rings.pairs.find((p) => p.aSub === personSub || p.bSub === personSub) ?? null;
  const received60d = snapshot.received60dBySub.get(personSub) ?? 0;
  const given60d = snapshot.given60dBySub.get(personSub) ?? 0;
  const recent = snapshot.kudos.filter((k) => k.receiverSub === personSub).slice(0, 2);

  return (
    <FloatingPanel className="pointer-events-auto w-72 max-w-[calc(100vw-2rem)] p-3.5" data-testid="hoop-inspector">
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-muted">{col.team}</div>
            <h3 className="text-sm font-semibold text-fg">{col.displayName}</h3>
          </div>
          <IconButton label="Close inspector" icon={<X className="h-3.5 w-3.5" />} size="sm" onClick={onClose} />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {unseen ? (
            <Badge tone="bad">Unseen {unseen.daysSinceLast}d</Badge>
          ) : (
            <Badge tone="ok">{received60d} received (60d)</Badge>
          )}
          {pair && <Badge tone="warn">Trading pair ({pair.mutual}×)</Badge>}
        </div>

        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
          <dt className="text-muted">Received (60d)</dt>
          <dd className="text-right font-mono text-fg">{received60d}</dd>
          <dt className="text-muted">Given (60d)</dt>
          <dd className="text-right font-mono text-fg">{given60d}</dd>
        </dl>

        {recent.length > 0 && (
          <div className="space-y-1 border-t border-line pt-2">
            <div className="text-[11px] font-medium text-muted">Latest stitch</div>
            <p className="text-xs text-fg">“{recent[0].message}”</p>
            <div className="text-[11px] text-muted">— {recent[0].giverName}</div>
          </div>
        )}

        <div className="flex items-center gap-3 pt-1 text-xs font-medium">
          <Link to={`/shuttle?to=${col.personSub}`} className="text-accent-11 hover:underline">
            Send kudo →
          </Link>
          {unseen && (
            <Link to={`/nudges?person=${col.personSub}`} className="text-accent-11 hover:underline">
              Nudge lead →
            </Link>
          )}
        </div>
      </div>
    </FloatingPanel>
  );
}
