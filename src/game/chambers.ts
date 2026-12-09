import type { LevelDef } from '../core/sim';
import original from './levels/level01.json';

export interface Chamber {
  id: string; name: string; subtitle: string; note: string;
  def: LevelDef; route: [number, number][]; maxShells?: number;
}

/** Owner's existing campaign; only stage 01 is converted in this preview. */
export const CHAMBERS: Chamber[] = [{
  id: 'original-01', name: 'The first step', subtitle: 'STAGE 01 / THE ASSEMBLY ROOM',
  note: 'Reach the green doorway. A / D or arrows to move; hold jump for a higher leap. Watch the floor.',
  def: { rows: original.rows, zones: original.zones as LevelDef['zones'] },
  route: original.route as [number, number][], maxShells: 3,
}];
