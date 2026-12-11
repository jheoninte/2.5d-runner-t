import * as T from 'three';

const CELL = 128;
const FACE_COUNT = 6;

/** One baked face atlas for the stage-five metalwork. */
export class VaultPanels {
  private readonly texture: T.CanvasTexture;
  private readonly material: T.MeshStandardMaterial;
  private readonly faces: T.PlaneGeometry[];

  constructor() {
    const atlas = document.createElement('canvas');
    atlas.width = CELL * FACE_COUNT;
    atlas.height = CELL;
    const ctx = atlas.getContext('2d')!;
    for (let variant = 0; variant < FACE_COUNT; variant++) {
      ctx.save();
      ctx.translate(variant * CELL, 0);
      this.paintFace(ctx, variant);
      ctx.restore();
    }
    this.texture = new T.CanvasTexture(atlas);
    this.texture.colorSpace = T.SRGBColorSpace;
    this.material = new T.MeshStandardMaterial({
      map: this.texture, roughness: .57, metalness: .28,
      emissiveMap: this.texture, emissive: 0xffffff, emissiveIntensity: .5,
      fog: false,
    });
    this.faces = Array.from({ length: FACE_COUNT }, (_, variant) => {
      const face = new T.PlaneGeometry(.966, .98);
      const uv = face.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setX(i, (variant + .012 + uv.getX(i) * .976) / FACE_COUNT);
      return face;
    });
  }

  add(tile: T.Group, column: number, row: number, roof: boolean) {
    const variant = roof ? (column % 7 === 2 ? 4 : 5)
      : column % 7 === 1 ? 3 : (column + row * 3) % 3;
    const face = new T.Mesh(this.faces[variant], this.material);
    face.position.z = .055;
    tile.add(face);
  }

  paintFoundation(ctx: CanvasRenderingContext2D, columns: number, tile: number, supported: (column: number) => boolean) {
    const shade = ctx.createLinearGradient(0, 0, 0, tile);
    shade.addColorStop(0, '#10213a3b');
    shade.addColorStop(1, '#0a183077');
    for (let col = 0; col < columns; col++) {
      if (!supported(col)) continue;
      const face = col % 7 === 2 ? 3 : (col + 1) % 3;
      ctx.drawImage(this.texture.image, face * CELL, 0, CELL, CELL, col * tile, 0, tile, tile);
      ctx.fillStyle = shade;
      ctx.fillRect(col * tile, 0, tile, tile);
    }
  }

  dispose() {
    this.texture.dispose();
    this.faces.forEach(face => face.dispose());
  }

  private paintFace(ctx: CanvasRenderingContext2D, variant: number) {
    const roof = variant >= 4;
    const fill = (color: string, x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
    const panel = (inset: number, color: string | CanvasGradient) => {
      const lo = inset, hi = CELL - inset, bevel = 11;
      ctx.beginPath();
      for (const [x, y] of [[lo+bevel,lo],[hi-bevel,lo],[hi,lo+bevel],[hi,hi-bevel],
        [hi-bevel,hi],[lo+bevel,hi],[lo,hi-bevel],[lo,lo+bevel]]) ctx.lineTo(x,y);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    const metal = ctx.createLinearGradient(0, 0, 0, CELL);
    metal.addColorStop(0, roof ? '#71849f' : '#abb7d0');
    metal.addColorStop(.25, roof ? '#41516e' : '#66738e');
    metal.addColorStop(.83, roof ? '#27364f' : '#455269');
    metal.addColorStop(1, '#252e43');
    fill('#182036', 0, 0, CELL, CELL);
    fill(roof ? '#a9c0d8' : '#d8e7f4', 1, 1, 126, 5);
    panel(6, '#98a9c5');
    panel(9, '#1a253b');
    panel(12, metal);
    fill('#101a2d', 23, 108, 82, 4);
    fill('#77889f', 23, 112, 82, 2);
    if (roof) {
      fill('#18233b', 0, 112, CELL, 16);
      fill('#6987a0', 1, 112, 126, 3);
      fill('#aabed2', 12, 112, 104, 1);
    }
    for (const x of [23, 105]) for (const y of [25, 98]) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#182338';
      ctx.fill();
      fill('#98a9c1', x - 2, y - 2, 4, 1);
    }
    if (variant === 1) {
      for (const y of [51, 61, 71]) {
        fill('#253147', 61, y, 29, 4);
        fill('#7b8aa3', 61, y + 4, 29, 1);
      }
    }
    if (variant === 2) {
      fill('#20374f', 28, 61, 10, 23);
      fill('#9eeeff', 31, 64, 4, 13);
      fill('#438ead', 31, 79, 4, 3);
    }
    if (variant === 3 || variant === 4) {
      const y = variant === 4 ? 92 : 79;
      fill('#2e2830', 38, y - 5, 52, 15);
      fill('#e4a366', 42, y - 2, 44, 9);
      fill('#ffca80', 45, y, 38, 5);
      fill('#fff4d2', 48, y, 32, 2);
    }
  }
}
