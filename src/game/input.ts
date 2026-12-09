import type { Input } from '../core/sim';

const LEFT = ['ArrowLeft','KeyA']; const RIGHT = ['ArrowRight','KeyD'];
const JUMP = ['Space','ArrowUp','KeyW'];
export class Controls {
  private keys = new Set<string>();
  private pointers = new Map<number,string>();
  private edge = false;
  constructor(private action: (code: string) => void) {
    window.addEventListener('keydown', e => {
      const target = e.target as HTMLElement;
      if (target.matches('input,select,textarea')) return;
      if (target.closest('button') && ['Space','Enter'].includes(e.code)) return;
      if ([...LEFT,...RIGHT,...JUMP,'Escape','KeyR'].includes(e.code)) e.preventDefault();
      if (JUMP.includes(e.code) && !this.keys.has(e.code)) this.edge = true;
      this.keys.add(e.code);
      if (!e.repeat) this.action(e.code);
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('pointerdown', e => {
      const button = (e.target as HTMLElement).closest<HTMLElement>('[data-control]');
      if (!button) return;
      e.preventDefault(); button.setPointerCapture(e.pointerId);
      const code = button.dataset.control!; this.pointers.set(e.pointerId,code);
      if (code === 'Space') this.edge = true;
    });
    const release = (e: PointerEvent) => this.pointers.delete(e.pointerId);
    document.addEventListener('pointerup', release); document.addEventListener('pointercancel', release);
    document.addEventListener('lostpointercapture', release);
  }
  clear() { this.keys.clear(); this.pointers.clear(); this.edge = false; }
  read(): Input {
    const has = (codes: string[]) => codes.some(c => this.keys.has(c) || [...this.pointers.values()].includes(c));
    const value = { left: has(LEFT), right: has(RIGHT), jumpDown: this.edge, jumpHeld: has(JUMP) };
    this.edge = false; return value;
  }
}
