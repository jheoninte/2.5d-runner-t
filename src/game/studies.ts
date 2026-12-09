import type { LevelDef } from '../core/sim';

import type { Chamber } from './chambers';

function room(edit: (g: string[][]) => void): LevelDef {
  const grid: string[][] = Array.from({ length: 18 }, (_, r) => Array.from({ length: 32 }, (_, c) => r >= 15 || c === 0 || c === 31 ? '#' : '.'));
  grid[14][2] = 'P'; grid[14][28] = 'E';
  edit(grid);
  return { rows: grid.map(row => row.join('')), zones: [] };
}

// Archived technology studies: regression fixtures, never campaign stages.
export const STUDY_CHAMBERS: Chamber[] = [
  {
    id: 'wake', name: 'A little spark', subtitle: '01 / THE ASSEMBLY ROOM',
    note: 'Reach the lit doorway. Jump over the broken teeth. Your old shells can become a path.',
    def: room(g => {
      g[14][9] = '^'; g[14][10] = '^';
      g[14][16] = '#'; g[14][17] = '#';
      g[14][22] = '^'; g[14][23] = '^';
    }),
    route: [[6,14],[13,14],[19,14],[28,14]],
  },
  {
    id: 'heart', name: 'A borrowed heart', subtitle: '02 / THE WINDING FLOOR',
    note: 'Find the floating power cell to unlock the brass gate. Nothing here is quite beyond repair.',
    def: room(g => {
      for (const c of [7,8,22,23]) g[14][c] = '^';
      g[14][11] = '#'; g[13][12] = '#';
      for (let c=13;c<=17;c++) g[12][c] = '#';
      g[11][15] = 'K'; g[14][26] = 'G';
    }),
    route: [[10,14],[12,12],[15,11],[20,14],[28,14]],
  },
  {
    id: 'pulse', name: 'Between the heartbeats', subtitle: '03 / THE CURRENT CHAMBER',
    note: 'The current has a rhythm. A thin amber line warns you before the beam returns.',
    def: room(g => {
      g[14][8] = 'L'; g[14][16] = 'L';
      for (let c=11;c<=13;c++) g[15][c] = 'F';
      g[14][22] = '^'; g[14][23] = '^';
    }),
    route: [[6,14],[10,14],[15,14],[19,14],[28,14]],
  },
];
