import { boolean, date, entity, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create')
@role('authenticated', 'update')
@role('authenticated', 'delete')
export class Colleague {
  @uuid()
  id!: string;

  @text({ min: 1, max: 100 })
  personSub!: string;

  @text({ min: 1, max: 100 })
  displayName!: string;

  @text({ min: 1, max: 40 })
  team!: string;

  @date()
  startedOn!: Date;

  @boolean()
  active!: boolean;
}
