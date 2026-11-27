import { AppMarker } from './AppMarker.js';
import { Colleague } from './Colleague.js';
import { Kudo } from './Kudo.js';
import { Nudge } from './Nudge.js';
import { Person } from './Person.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  Colleague: Colleague;
  Kudo: Kudo;
  Nudge: Nudge;
};

export const schema = [Person, AppMarker, Colleague, Kudo, Nudge];
