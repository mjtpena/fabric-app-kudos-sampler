import { date, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type NudgeStatus = 'open' | 'done';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.createdBySub) })
@role('authenticated', 'update', { exclude: ['createdBySub', 'createdAt'] })
@role('authenticated', 'delete')
export class Nudge {
  @uuid()
  id!: string;

  @text({ min: 1, max: 100 })
  personSub!: string;

  @text({ min: 3, max: 200 })
  note!: string;

  @set('open', 'done')
  status!: NudgeStatus;

  @text({ min: 1, max: 100 })
  createdBySub!: string;

  @date()
  createdAt!: Date;
}
