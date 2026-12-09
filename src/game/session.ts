import { Level, World, type Input } from '../core/sim';
import { CHAMBERS } from './chambers';

export type Phase = 'title' | 'play' | 'paused' | 'dead' | 'clear' | 'complete';
export const RULES = Object.freeze({ maxShells: 5, retryDelay: 0.8, fixedStep: 1 / 60, maxCatchUp: 5 });

export class Session {
  index = 0;
  phase: Phase = 'title';
  world: World;
  attempts = 1;
  elapsedTicks = 0;
  shells: number[] = [];
  deathWait = 0;
  lastShellAdded = false;
  revision = 0;
  constructor(private chambers = CHAMBERS) { this.world = new World(new Level(chambers[0].def)); }
  get chamber() { return this.chambers[this.index]; }
  get maxShells() { return this.chamber.maxShells ?? RULES.maxShells; }

  start(index = 0) {
    if (!Number.isInteger(index) || index < 0 || index >= this.chambers.length) throw Error('Unknown chamber');
    this.index = index; this.attempts = 1; this.elapsedTicks = 0; this.shells = [];
    this.world = new World(new Level(this.chamber.def));
    this.phase = 'play'; this.deathWait = 0; this.lastShellAdded = false; this.revision++;
  }
  tick(input: Input) {
    if (this.phase !== 'play') return;
    this.world.ev.length = 0;
    this.world.step(input); this.elapsedTicks++;
    if (this.world.dead) {
      const cell = this.world.tombCell();
      this.lastShellAdded = cell >= 0 && this.maxShells > 0;
      if (this.lastShellAdded) {
        if (this.shells.length === this.maxShells) this.world.tomb[this.shells.shift()!] = 0;
        this.shells.push(cell); this.world.tomb[cell] = 1;
      }
      this.phase = 'dead'; this.deathWait = 0; this.revision++;
    } else if (this.world.won) { this.phase = 'clear'; this.revision++; }
  }
  retry() {
    if (!['play','dead','paused'].includes(this.phase)) return;
    this.world.reset(); this.attempts++; this.deathWait = 0; this.phase = 'play'; this.revision++;
  }
  restart() { this.start(this.index); }
  next() {
    if (this.phase !== 'clear') return;
    if (this.index + 1 < this.chambers.length) this.start(this.index + 1);
    else { this.phase = 'complete'; this.revision++; }
  }
  pause() { if (this.phase === 'play') { this.phase = 'paused'; this.revision++; } }
  resume() { if (this.phase === 'paused') { this.phase = 'play'; this.revision++; } }
  title() { this.phase = 'title'; this.revision++; }
}
