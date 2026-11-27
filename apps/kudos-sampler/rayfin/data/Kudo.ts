import { date, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type KudoValue = 'curiosity' | 'craft' | 'generosity' | 'courage' | 'clarity';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.giverSub) })
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.giverSub) })
export class Kudo {
  @uuid()
  id!: string;

  @text({ min: 1, max: 100 })
  giverSub!: string;

  @text({ min: 1, max: 100 })
  giverName!: string;

  @text({ min: 1, max: 40 })
  giverTeam!: string;

  @text({ min: 1, max: 100 })
  receiverSub!: string;

  @text({ min: 1, max: 100 })
  receiverName!: string;

  @text({ min: 1, max: 40 })
  receiverTeam!: string;

  @set('curiosity', 'craft', 'generosity', 'courage', 'clarity')
  value!: KudoValue;

  @text({ min: 3, max: 280 })
  message!: string;

  @date()
  createdAt!: Date;
}
