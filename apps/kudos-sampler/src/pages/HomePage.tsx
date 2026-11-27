import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { useApp } from '@x10/shared/runtime';
import { useAsync, usePolling } from '@x10/shared/lib';
import {
  Dialog,
  IconButton,
  Kbd,
  Legend,
  LensBar,
  StageMessage,
  StagePage,
  TodayPanel,
  useHotkeys,
  useIsDesktop,
  useThemeColors,
  ViewAsSwitch,
  ViewToggle,
  supportsWebGL,
  type LegendItem,
  type LensOption,
} from '@x10/shared/ui';

import { loadSamplerSnapshot } from '../domain/sampler';
import { buildTodayItems, type HoopLens, type HoopRole, type HoopTodayItem } from '../domain/today';
import { KUDO_VALUES, VALUE_LABELS, type Schema } from '../model';
import { HoopInspector } from '../hoop/HoopInspector';
import { HoopList } from '../hoop/HoopList';
import { HoopSvg } from '../hoop/HoopSvg';
import { buildHoopPalette } from '../hoop/theme';

const HoopCanvas = lazy(() => import('../hoop/HoopCanvas'));

const LENSES: LensOption<HoopLens>[] = [
  { value: 'value', label: 'Value', description: 'Stitched chords coloured by company value' },
  { value: 'unseen', label: 'Unseen gap', description: 'Colleagues along the pale unsewn margin (45+ days)' },
  { value: 'team', label: 'Team balance', description: 'Cross-team threads vs inward-looking teams (<40%)' },
  { value: 'reciprocity', label: 'Reciprocity', description: 'Braided trading pairs (≥3 picks each way in 60d)' },
  { value: 'week', label: 'Week', description: 'Stitches sewn in the last 7 days' },
];

const ROLES: { value: HoopRole; label: string }[] = [
  { value: 'colleague', label: 'Colleague' },
  { value: 'lead', label: 'People lead' },
];

export function HomePage() {
  const { store } = useApp<Schema>();
  const colors = useThemeColors();
  const palette = useMemo(() => buildHoopPalette(colors), [colors]);
  const isDesktop = useIsDesktop();

  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<HoopLens>('value');
  const [role, setRole] = useState<HoopRole>('colleague');
  const [focusSub, setFocusSub] = useState<string | null>(null);
  const [sideOpen, setSideOpen] = useState(true);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const loader = useCallback(() => loadSamplerSnapshot(store), [store]);
  const state = useAsync(loader, [loader]);
  usePolling(state.reload, 5000);

  const snapshot = state.data ?? null;
  const today = useMemo(() => (snapshot ? buildTodayItems(snapshot, role) : []), [snapshot, role]);

  // Respect ?nowebgl to force the complete SVG fallback
  const useCanvas = supportsWebGL();

  useHotkeys({
    escape: () => {
      if (shortcutsOpen) setShortcutsOpen(false);
      else setFocusSub(null);
    },
    'shift+?': () => setShortcutsOpen((o) => !o),
  });

  const legendItems = useMemo<LegendItem[]>(() => {
    switch (lens) {
      case 'value':
        return KUDO_VALUES.map((v) => ({
          label: VALUE_LABELS[v],
          color: palette.valueColors[v],
          shape: 'dot' as const,
        }));
      case 'unseen':
        return [
          { label: 'Unseen 45+ days', color: palette.bad, shape: 'ring' },
          { label: 'Unsewn linen margin', color: palette.brassLight, shape: 'square' },
          { label: 'Seen in last 45d', color: palette.accent, shape: 'dot' },
        ];
      case 'team':
        return [
          { label: 'Cross-team stitch', color: palette.info, shape: 'dot' },
          { label: 'Same-team stitch', color: palette.warn, shape: 'dot' },
          { label: 'Inward team (<40%)', color: palette.bad, shape: 'square' },
        ];
      case 'reciprocity':
        return [
          { label: 'Trading pair (≥3×)', color: palette.warn, shape: 'dot' },
          { label: 'Braided gold strand', color: palette.brassLight, shape: 'ring' },
          { label: 'One-way stitch', color: palette.inkMuted, shape: 'dot' },
        ];
      case 'week':
        return [
          { label: 'Last 7 days', color: palette.accent, shape: 'dot' },
          { label: 'Earlier (8–60d)', color: palette.inkMuted, shape: 'dot' },
        ];
    }
  }, [lens, palette]);

  const handleTodaySelect = (item: HoopTodayItem) => {
    setLens(item.targetLens);
    setFocusSub(item.colleagueSub ?? null);
    if (view === 'list') setView('stage');
  };

  const focusedCol = focusSub && snapshot ? snapshot.colleagueBySub.get(focusSub) ?? null : null;
  const stageBg = `radial-gradient(ellipse at 44% 38%, ${palette.bgTop} 0%, ${palette.bgBottom} 100%)`;

  const stageNode =
    state.loading && !snapshot ? (
      <StageMessage title="Stretching the embroidery hoop…">Loading colleague eyelets and stitched kudos.</StageMessage>
    ) : state.error ? (
      <StageMessage title="Unable to open Kudos Sampler">{state.error.message}</StageMessage>
    ) : snapshot ? (
      <div className="relative h-full w-full">
        {useCanvas ? (
          <Suspense
            fallback={
              <HoopSvg
                snapshot={snapshot}
                lens={lens}
                role={role}
                focusSub={focusSub}
                label="Embroidery hoop — peer recognition chords"
                onPick={setFocusSub}
              />
            }
          >
            <HoopCanvas
              snapshot={snapshot}
              lens={lens}
              role={role}
              focusSub={focusSub}
              shiftPx={isDesktop && sideOpen ? 320 : 0}
              label="Embroidery hoop — peer recognition chords across 40 colleagues"
              onPick={setFocusSub}
            />
          </Suspense>
        ) : (
          <HoopSvg
            snapshot={snapshot}
            lens={lens}
            role={role}
            focusSub={focusSub}
            label="Embroidery hoop — peer recognition chords"
            onPick={setFocusSub}
          />
        )}

        {focusSub && (
          <div className="pointer-events-none absolute left-4 top-32 z-20 md:left-6">
            <HoopInspector snapshot={snapshot} personSub={focusSub} onClose={() => setFocusSub(null)} />
          </div>
        )}
      </div>
    ) : null;

  return (
    <>
      <StagePage
        label="The Embroidery Hoop"
        view={view}
        title="The Embroidery Hoop"
        meta={
          snapshot
            ? `${snapshot.colleagues.length} colleagues · Gini ${snapshot.concentration.gini.toFixed(2)} · ${snapshot.unseen.length} unseen · ${Math.round(snapshot.reach.overallShare * 100)}% cross-team`
            : 'Loading recognition hoop…'
        }
        background={stageBg}
        breadcrumb={[
          { label: 'Hoop', onClick: () => setFocusSub(null) },
          { label: focusedCol ? `${focusedCol.displayName} (${focusedCol.team})` : 'All 5 teams' },
        ]}
        topRight={
          <div className="flex items-center gap-1.5">
            <IconButton
              label="Keyboard shortcuts"
              icon={<HelpCircle className="h-4 w-4" />}
              size="sm"
              onClick={() => setShortcutsOpen(true)}
            />
            <ViewToggle value={view} onChange={setView} stageLabel="Hoop" listLabel="List" glass={view === 'stage'} />
          </div>
        }
        lenses={<LensBar lenses={LENSES} value={lens} onChange={setLens} glass />}
        legend={<Legend title={LENSES.find((l) => l.value === lens)?.label ?? 'Key'} items={legendItems} collapsible />}
        bottomRight={<ViewAsSwitch options={ROLES} value={role} onChange={setRole} glass />}
        sideOpen={sideOpen}
        onSideOpenChange={setSideOpen}
        sideCount={today.length}
        side={
          <TodayPanel
            bare
            title="Today"
            items={today}
            activeId={today.find((t) => t.colleagueSub && t.colleagueSub === focusSub)?.id ?? null}
            onSelect={(item) => handleTodaySelect(item as HoopTodayItem)}
          />
        }
        stage={stageNode}
        list={
          snapshot ? (
            <HoopList
              snapshot={snapshot}
              onSelectColleague={(sub) => {
                setFocusSub(sub);
                setView('stage');
              }}
            />
          ) : null
        }
      />

      <Dialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} title="Keyboard shortcuts">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt><Kbd>1</Kbd>–<Kbd>5</Kbd></dt><dd className="text-muted">Switch lens</dd>
          <dt><Kbd>V</Kbd></dt><dd className="text-muted">Switch View as (Colleague / People lead)</dd>
          <dt><Kbd>L</Kbd></dt><dd className="text-muted">Toggle Hoop / List view</dd>
          <dt><Kbd>Esc</Kbd></dt><dd className="text-muted">Clear focused colleague or close dialog</dd>
          <dt><Kbd>?</Kbd></dt><dd className="text-muted">Show or hide this sheet</dd>
        </dl>
      </Dialog>
    </>
  );
}
