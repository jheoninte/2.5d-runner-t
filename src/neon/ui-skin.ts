import Phaser from 'phaser';

type Finish = 'open' | 'locked' | 'focus' | 'violet' | 'primary' | 'coral';
type State = 'rest' | 'hover' | 'pressed' | 'glow';

const FINISHES = {
  open: ['#23354f', '#101e33', '#75dfff', '#edfdff'],
  locked: ['#3a2d4d', '#1f1b35', '#b17add', '#eed0ff'],
  focus: ['#214762', '#122b43', '#65e9ff', '#f0feff'],
  violet: ['#29354f', '#151e36', '#c693f4', '#f5dfff'],
  primary: ['#afffeb', '#71ddc9', '#6cecd5', '#f1fffc'],
  coral: ['#ff715d', '#a61149', '#ff4e78', '#fff2dd'],
} as const;

const BLEED = 18;
const sceneSkins = new WeakMap<Phaser.Scene, { prefix: string; keys: Set<string> }>();
let nextPrefix = 0;

function skinTexture(scene: Phaser.Scene, w: number, h: number, finish: Finish, state: State, accent?: number,
  split = 0, oval = false): string {
  let cache = sceneSkins.get(scene);
  if (!cache) {
    const entry = { prefix: 'metal-' + nextPrefix++, keys: new Set<string>() };
    cache = entry;
    sceneSkins.set(scene, entry);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const key of entry.keys) scene.textures.remove(key);
      sceneSkins.delete(scene);
    });
  }
  const key = [cache.prefix, w, h, finish, state, accent, split, oval].join(':');
  if (cache.keys.has(key)) return key;
  // Small icons benefit most from extra sampling. Large plates already have enough pixels for the bevel.
  const scale = w * h <= 36_000 ? 2 : 1;
  const texture = scene.textures.createCanvas(key, (w + BLEED * 2) * scale, (h + BLEED * 2) * scale)!;
  const ctx = texture.context;
  ctx.scale(scale, scale);
  ctx.translate(BLEED, BLEED);
  paintMetal(ctx, w, h, finish, state, accent, split, oval);
  texture.refresh();
  cache.keys.add(key);
  return key;
}

function paintMetal(ctx: CanvasRenderingContext2D, w: number, h: number, finish: Finish,
  state: State, accent: number | undefined, split: number, oval: boolean): void {
  const [faceTop, faceBottom, edge, white] = FINISHES[finish];
  const light = accent === undefined ? edge : '#' + accent.toString(16).padStart(6, '0');
  const cut = Math.min(21, h * .22, w * .2);
  const frame = (inset: number) => {
    ctx.beginPath();
    if (oval) {
      ctx.ellipse(w / 2, h / 2, w / 2 - inset, h / 2 - inset, 0, 0, Math.PI * 2);
    } else {
      const right = w - inset, bottom = h - inset, corner = cut - inset * .55;
      ctx.moveTo(inset + corner, inset); ctx.lineTo(right - corner, inset);
      ctx.lineTo(right, inset + corner); ctx.lineTo(right, bottom - corner);
      ctx.lineTo(right - corner, bottom); ctx.lineTo(inset + corner, bottom);
      ctx.lineTo(inset, bottom - corner); ctx.lineTo(inset, inset + corner);
      ctx.closePath();
    }
  };
  const vertical = (stops: readonly (readonly [number, string])[]) => {
    const color = ctx.createLinearGradient(0, 0, 0, h);
    for (const [position, value] of stops) color.addColorStop(position, value);
    return color;
  };
  const layer = (inset: number, fill: string | CanvasGradient) => {
    frame(inset); ctx.fillStyle = fill; ctx.fill();
  };
  const rim = (inset: number, color: string | CanvasGradient, width: number) => {
    frame(inset); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  };
  const highlight = (x: number, y: number, rx: number, ry: number, color: string) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry);
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    halo.addColorStop(0, color); halo.addColorStop(1, color.slice(0, 7) + '00');
    ctx.fillStyle = halo; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
  };

  if (state === 'glow') {
    ctx.shadowColor = edge;
    ctx.shadowBlur = 24;
    rim(1.5, edge + '80', 10);
    ctx.shadowColor = faceTop;
    ctx.shadowBlur = 11;
    rim(1.5, faceTop + 'c0', 4);
    return;
  }

  if (finish === 'coral') {
    layer(0, '#410c29');
    layer(3.5, vertical([[0, faceTop], [.22, '#db2756'], [.53, faceBottom],
      [.78, '#b81654'], [1, '#ff447d']]));
    if (state === 'hover') layer(3.5, '#ffb09b28');
    if (state === 'pressed') layer(3.5, '#5d062c55');
    rim(1.7, vertical([[0, white], [.27, '#ff9c85'], [.65, edge], [1, '#ffb0ad']]), 2.5);
    rim(5.5, vertical([[0, '#fff3dfac'], [.45, '#ffa09a24'], [1, '#ffb4bca0']]), 1);
    return;
  }

  ctx.save();
  ctx.shadowColor = '#010716d9'; ctx.shadowOffsetY = oval ? 4 : 6; ctx.shadowBlur = 12;
  layer(0, '#070d1b');
  ctx.restore();
  layer(.6, vertical([[0, '#899db8'], [.09, '#466184'], [.44, '#263953'], [.83, '#385672'], [1, '#607ba3']]));
  layer(3.2, '#091321');
  layer(5, vertical([[0, '#658aaf'], [.24, '#304965'], [.74, '#2a405d'], [1, '#719dbb']]));
  const face = vertical([[0, faceTop], [.38, faceBottom], [.83, faceBottom], [1, faceTop]]);
  layer(6.6, face);

  ctx.save(); frame(6.6); ctx.clip();
  highlight(w * .16, 4, w * .82, Math.max(20, h * .65), light + (finish === 'primary' ? '44' : '19'));
  highlight(w * .86, h + 4, w * .7, Math.max(16, h * .46), light + '20');
  if (state !== 'rest') {
    ctx.fillStyle = state === 'pressed' ? '#060f2850' : '#9ceaff23';
    ctx.fillRect(0, 0, w, h);
  }
  if (split > 0) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(split - 7, 0);
    ctx.lineTo(split, 9); ctx.lineTo(split, h - 10); ctx.lineTo(split - 8, h);
    ctx.lineTo(0, h); ctx.closePath();
    ctx.fillStyle = vertical([[0, light + '48'], [.55, light + '13'], [1, light + '3a']]);
    ctx.fill();
    ctx.strokeStyle = light + '55'; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.restore();

  rim(1.1, vertical([[0, '#def3ff'], [.16, '#91bdde'], [.43, '#396387'], [.75, '#5e93b7'], [1, '#a0cbec']]), 1.25);
  rim(6.4, vertical([[0, white + 'cc'], [.3, light + '59'], [.65, '#5e7da55c'], [1, light + 'a3']]), 1);
  if (oval) {
    ctx.save(); ctx.shadowColor = light; ctx.shadowBlur = 9;
    rim(2.5, vertical([[0, white], [.23, light + 'd9'], [.55, light + '3f'], [1, light]]), 1.8);
    ctx.restore();
    return;
  }
  const strip = (bottom: boolean) => {
    const inset = 2.4;
    const end = Math.min(w * .44, cut + Math.min(65, 16 + w * .095));
    ctx.save();
    if (bottom) { ctx.translate(w, h); ctx.rotate(Math.PI); }
    const shine = ctx.createLinearGradient(0, 0, end, 0);
    shine.addColorStop(0, light); shine.addColorStop(.48, white); shine.addColorStop(1, light + '00');
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(inset, Math.min(h * .48, cut + 13)); ctx.lineTo(inset, cut);
    ctx.lineTo(cut, inset); ctx.lineTo(end, inset);
    ctx.shadowColor = light; ctx.shadowBlur = state === 'hover' || finish === 'focus' ? 13 : 9;
    ctx.strokeStyle = light + '82'; ctx.lineWidth = 4; ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = shine; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();
  };
  strip(false);
  strip(true);
}

export function paintUiPanel(image: Phaser.GameObjects.Image, width: number, height: number,
  finish: Finish = 'open', state: State = 'rest', accent?: number, split = 0, oval = false): void {
  const w = Math.ceil(width), h = Math.ceil(height);
  image.setTexture(skinTexture(image.scene, w, h, finish, state, accent, split, oval));
  image.setDisplaySize(width + BLEED * 2, height + BLEED * 2);
}
