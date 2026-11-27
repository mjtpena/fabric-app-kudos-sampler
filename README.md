# Kudos Sampler

Peer recognition stitched onto a shared linen embroidery hoop so concentration, trading rings, cross-team reach, and unseen colleagues are visible before review time — built on Microsoft Fabric Apps.

![Kudos Sampler Screenshot](apps/kudos-sampler/docs/screenshot.png)


## This repository

```text
apps/kudos-sampler/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## 1. The problem

Peer recognition tools tend to reward the loudest contributors: five people collect the majority of thank-yous, pairs trade kudos back and forth, and quiet or remote colleagues go unseen for months. Leads only discover the blind spots during annual reviews.

Kudos Sampler enforces a calm monthly recognition budget (5 per giver, max 2 to one colleague), measures 60-day Gini concentration across all active colleagues (zeros included), detects reciprocal trading pairs and 3-cycles, flags inward-looking teams below 40% cross-team share, and lists unseen colleagues past 30 days of tenure.

## 2. What it looks like

A circular beechwood embroidery hoop stretched with woven linen rendered on HiDPI HTML5 Canvas with a complete interactive SVG fallback (`?nowebgl`). Colleagues are eyelets grouped by team along the rim, kudos are stitched chords coloured by company value, mutual trading pairs thicken into braided knots, and unseen colleagues sit along a pale unsewn margin.

- **Lenses (`1`–`5`):** Value, Unseen gap, Team balance, Reciprocity, Week.
- **View as (`V`):** Colleague or People lead.
- **Today panel:** Ranked alerts for unseen colleagues, Gini concentration alerts, trading pairs, inward-looking teams, and open nudges / top weekly value.
- **Tools:** **Shuttle** (send a kudo with live monthly allowance & 10-minute undo), **Selvedge** (personal given & received ledger), **Tension** (Gini, rings, cross-team reach), **Tap on the shoulder** (unseen list & lead nudges), **Pattern card** (printable monthly summary).
- **Accessible fallback:** `ViewToggle` switches to a searchable recognition ledger and colleague coverage table.

## 3. Prerequisites

- Microsoft Fabric workspace on a supported capacity with the Fabric Apps workload enabled
- Edit permission in the target workspace
- Node.js 20+ (Node 24 recommended)

## 4. Run locally

From the monorepo root:

```bash
npm install
cd apps/kudos-sampler
npm run dev          # Offline demo mode on port 5246 with deterministic seed & persona switcher
npm run dev:fabric   # Connected to Rayfin local / Fabric backend
```

## 5. Deploy to Fabric

```bash
cd apps/kudos-sampler
npx rayfin up --workspace-id <your-workspace-id>
```

## 6. Seed Fabric data

```bash
cd apps/kudos-sampler
npm run seed:fabric -- --admin-email you@org.com
```

To grant People lead access to another user, set `isAdmin = true` on their `Person` row.

## 7. How it works

### Entities

| Entity | Key fields | Row-level security |
| --- | --- | --- |
| `Colleague` | `personSub`, `displayName`, `team`, `startedOn`, `active` | Read: `authenticated`. Roster writes enforced as People lead (`actor.isAdmin`) in `src/domain/sampler.ts`. |
| `Kudo` | `giverSub`, `giverName`, `giverTeam`, `receiverSub`, `receiverName`, `receiverTeam`, `value`, `message`, `createdAt` | Read: `authenticated`. Create: `claims.sub.eq(item.giverSub)`. No update role. Delete: `claims.sub.eq(item.giverSub)` (10-minute undo window enforced in domain). |
| `Nudge` | `personSub`, `note`, `status`, `createdBySub`, `createdAt` | Read: `authenticated`. Create: `claims.sub.eq(item.createdBySub)`. People lead role enforced in domain. |

### Domain rules

- **Budget:** No self-kudos; `5` per giver per calendar month; `2` per receiver per calendar month.
- **Rings:** Pair `min(A→B, B→A) ≥ 3` over 60 days or directed 3-cycle flagged as trading; flags inform and never block saving.
- **Concentration:** 60-day Gini across all active colleagues (zeros included); alerts above `0.55`.
- **Unseen:** Active colleagues past `30` days tenure with no kudos in `45` days, ranked longest-unseen first.
- **Reach:** Cross-team share below `40%` flags a team as inward-looking.
- **Undo window:** Giver may delete their own kudo within `10` minutes of creation.

## 8. Known limits

- People lead write checks on `Colleague` and `Nudge`, and the 10-minute `UNDO_MIN` delete window on `Kudo`, are enforced in `src/domain/sampler.ts` because Rayfin's row-policy DSL compares claims to row fields rather than wall-clock deltas or an admin role table.
- Monthly allowance resets on UTC calendar month boundaries.

## 9. Later

- Weekly digest export for team leads
- Customisable company value taxonomy per workspace
- Anonymous opt-in pulse prompt for remote teams

## 10. Gallery

**Title:** 12 Days of Fabric Apps: Day 2.4 – Kudos Sampler

**Blurb:** Peer recognition tools often reward the loudest voices while quiet and remote colleagues go unseen for months. Kudos Sampler stitches every thank-you onto a linen embroidery hoop on Microsoft Fabric Apps, built for AI at Work. Track monthly recognition budgets, spot braided trading pairs, compute the sixty-day Gini concentration across all active colleagues, measure cross-team reach, and give People leads a calm list of who has gone unseen.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
