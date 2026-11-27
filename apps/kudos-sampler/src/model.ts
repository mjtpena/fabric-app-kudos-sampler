import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type KudoValue = 'curiosity' | 'craft' | 'generosity' | 'courage' | 'clarity';
export type NudgeStatus = 'open' | 'done';

export const KUDO_VALUES: KudoValue[] = ['curiosity', 'craft', 'generosity', 'courage', 'clarity'];

export const VALUE_LABELS: Record<KudoValue, string> = {
  curiosity: 'Curiosity',
  craft: 'Craft',
  generosity: 'Generosity',
  courage: 'Courage',
  clarity: 'Clarity',
};

export const limits = {
  displayName: { min: 1, max: 100 },
  team: { min: 1, max: 40 },
  message: { min: 3, max: 280 },
  nudgeNote: { min: 3, max: 200 },
} as const;

export interface Colleague {
  id: string;
  personSub: string;
  displayName: string;
  team: string;
  startedOn: string;
  active: boolean;
}

export interface Kudo {
  id: string;
  giverSub: string;
  giverName: string;
  giverTeam: string;
  receiverSub: string;
  receiverName: string;
  receiverTeam: string;
  value: KudoValue;
  message: string;
  createdAt: string;
}

export interface Nudge {
  id: string;
  personSub: string;
  note: string;
  status: NudgeStatus;
  createdBySub: string;
  createdAt: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  Colleague: Colleague;
  Kudo: Kudo;
  Nudge: Nudge;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  Colleague: {
    name: 'Colleague',
    fields: {
      id: 'uuid',
      personSub: 'text',
      displayName: 'text',
      team: 'text',
      startedOn: 'date',
      active: 'bool',
    },
  },
  Kudo: {
    name: 'Kudo',
    fields: {
      id: 'uuid',
      giverSub: 'text',
      giverName: 'text',
      giverTeam: 'text',
      receiverSub: 'text',
      receiverName: 'text',
      receiverTeam: 'text',
      value: 'text',
      message: 'text',
      createdAt: 'date',
    },
  },
  Nudge: {
    name: 'Nudge',
    fields: {
      id: 'uuid',
      personSub: 'text',
      note: 'text',
      status: 'text',
      createdBySub: 'text',
      createdAt: 'date',
    },
  },
};
