/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'lead-1', name: 'Nadia Okafor', email: 'nadia@example.com', isAdmin: true, role: 'People lead' },
  { sub: 'col-1', name: 'Elena Vance', email: 'elena@example.com', isAdmin: false, role: 'Giver' },
  { sub: 'col-3', name: 'Hana Sato', email: 'hana@example.com', isAdmin: false, role: 'Giver' },
  { sub: 'col-19', name: 'Priya Nair', email: 'priya@example.com', isAdmin: false, role: 'Viewer' },
];

export const config: AppConfig<Schema> = {
  appId: 'kudos-sampler',
  title: 'Kudos Sampler',
  tagline: 'Peer recognition & who goes unseen',
  accent: 'indigo',
  logoPaths: [
    // Embroidery hoop circle + top brass clasp + stitched chord lines
    'M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Z',
    'M10 2.5h4v2h-4z',
    'M6.8 9.2L17.2 14.8',
    'M7.5 15.2L16.5 8.8',
    'M9.5 6.2L14.5 17.8',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Hoop', end: true },
    { to: '/shuttle', label: 'Shuttle' },
    { to: '/selvedge', label: 'Selvedge' },
    { to: '/tension', label: 'Tension' },
    { to: '/nudges', label: 'Nudges' },
    { to: '/pattern', label: 'Pattern card' },
    { to: '/about', label: 'About' },
  ],
};
