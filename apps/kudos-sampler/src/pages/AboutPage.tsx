import { Callout, Card, PageHeader, Section } from '@x10/shared/ui';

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
} from '../domain/config';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 pb-16 pt-6 md:px-6">
      <PageHeader title="About Kudos Sampler" subtitle="Peer recognition with visibility into who goes unseen" />

      <Section title="What it solves">
        <p className="text-sm leading-relaxed text-fg">
          Peer recognition tools often reward the loudest voices: five people collect most of the thank-yous, pairs
          trade kudos back and forth, and remote or quiet colleagues go unseen for months. Kudos Sampler stitches every
          thank-you onto a shared embroidery hoop so concentration, trading rings, cross-team reach, and unseen margins
          are immediately visible.
        </p>
      </Section>

      <Section title="Rules & thresholds">
        <Card className="p-4">
          <dl className="grid grid-cols-1 gap-y-2.5 text-sm sm:grid-cols-[200px_1fr]">
            <dt className="font-medium text-fg">Monthly budget</dt>
            <dd className="text-muted">
              No self-kudos; at most {ALLOWANCE} kudos per giver per calendar month and {PER_RECEIVER_MONTH} to any one
              colleague per month.
            </dd>
            <dt className="font-medium text-fg">Reciprocity rings</dt>
            <dd className="text-muted">
              Pairs with min(A→B, B→A) ≥ {RING_MIN} over {RING_DAYS} days and directed 3-cycles are flagged as trading.
              Flags inform and never block saving a kudo.
            </dd>
            <dt className="font-medium text-fg">Concentration (Gini)</dt>
            <dd className="text-muted">
              G = Σ(2i − n − 1)xᵢ / (n Σxᵢ) over last {RING_DAYS} days across all active colleagues (zeros included).
              Alerts above {GINI_ALERT}.
            </dd>
            <dt className="font-medium text-fg">Unseen colleagues</dt>
            <dd className="text-muted">
              Active colleagues past {MIN_TENURE_DAYS} days of tenure with zero kudos in {UNSEEN_DAYS} days, ranked
              longest-unseen first.
            </dd>
            <dt className="font-medium text-fg">Cross-team reach</dt>
            <dd className="text-muted">
              Teams with less than {Math.round(CROSS_TEAM_TARGET * 100)}% cross-team kudos are flagged inward-looking.
            </dd>
            <dt className="font-medium text-fg">Undo window</dt>
            <dd className="text-muted">
              A giver can delete their own kudo within {UNDO_MIN} minutes of sending.
            </dd>
          </dl>
        </Card>
      </Section>

      <Callout tone="neutral" title="Note">
        Kudos Sampler supports healthy team recognition habits and visibility; it is not a performance-rating or
        compensation system.
      </Callout>
    </div>
  );
}
