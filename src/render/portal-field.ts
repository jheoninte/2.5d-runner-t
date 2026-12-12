import * as T from 'three';
import { COLS, EV, FPS, ROWS, type World } from '../core/sim';
import { ART, type ArtPreferences } from './presentation';
import { fieldFragment, irisFragment, moteFragment, moteVertex, portalVertex, transitFragment } from './portal-shaders';

const P = ART.portals;
const INACTIVE = -Infinity;

type Surface = T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
type Endpoint = {
  root: T.Group;
  iris: Surface;
  field: Surface;
  pulse: Surface;
  motes: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  tick: number;
  direction: number;
};

function lightSurface(fragmentShader: string, uniforms: T.ShaderMaterial['uniforms']): Surface {
  const surface = new T.Mesh(new T.PlaneGeometry(P.fieldWidth, P.fieldHeight), new T.ShaderMaterial({
    uniforms, vertexShader: portalVertex, fragmentShader, transparent: true,
    depthWrite: false, toneMapped: false, blending: T.AdditiveBlending,
  }));
  surface.position.y = P.fieldHeight / 2;
  return surface;
}

function portalMotes(tint: T.Color): Endpoint['motes'] {
  const geometry = new T.BufferGeometry();
  const seeds = new Float32Array(P.motes * 3);
  for (let i = 0; i < P.motes; i++) {
    seeds.set([(i * .61803399) % 1, (i * .41421356 + .13) % 1, (i * .73205081 + .37) % 1], i * 3);
  }
  geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(seeds.length), 3));
  geometry.setAttribute('seed', new T.BufferAttribute(seeds, 3));
  // The sprite vertices stay on a single plane and move in the vertex shader.
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 1.05, 0), 1.44);
  const material = new T.ShaderMaterial({
    uniforms: { tint: { value: tint }, clock: { value: 0 }, age: { value: -1 }, surge: { value: 0 },
      direction: { value: 1 }, ambient: { value: 0 } },
    vertexShader: moteVertex, fragmentShader: moteFragment, toneMapped: false,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  });
  const points = new T.Points(geometry, material);
  points.position.z = .08;
  return points;
}

/** Flat animated sprites placed at the simulator's endpoints and lit by its transit event. */
export class PortalField {
  readonly root = new T.Group();
  readonly endpoints: Endpoint[] = [];
  private lastTick = 0;

  constructor(w: World) {
    this.root.name = 'paired-transit-portals';
    w.lv.portals.forEach(p => {
      const root = new T.Group();
      root.name = `portal-${p.pair}-${p.id}`;
      root.position.set(p.col + .5, ROWS - p.row - 1, .04);
      this.root.add(root);

      const tint = new T.Color(P.colors[p.pair]);
      const shape = {
        tint: { value: tint }, center: { value: P.center },
        aperture: { value: new T.Vector2(P.apertureX, P.apertureY) },
      };
      const fieldSize = { value: new T.Vector2(P.fieldWidth, P.fieldHeight) };
      const clock = { value: 0 }, ready = { value: 1 }, surge = { value: 0 };
      const iris = new T.Mesh(new T.PlaneGeometry(P.apertureX * 2.5, P.apertureY * 2.23), new T.ShaderMaterial({
        uniforms: { ...shape, clock, ready, surge, pair: { value: p.pair }, swirlRate: { value: P.swirlRate } },
        vertexShader: portalVertex, fragmentShader: irisFragment, toneMapped: false,
        transparent: true, depthWrite: false,
      }));
      iris.position.y = P.center;
      const field = lightSurface(fieldFragment, {
        ...shape, fieldSize, clock, ready, surge, beam: { value: P.beamIdle },
      });
      field.position.z = .012;
      field.renderOrder = 1;
      const pulse = lightSurface(transitFragment, {
        ...shape, fieldSize, surge, progress: { value: 0 }, direction: { value: 1 },
      });
      pulse.position.z = .032;
      pulse.renderOrder = 2;
      pulse.visible = false;
      const motes = portalMotes(tint);
      motes.renderOrder = 3;
      root.add(iris, field, pulse, motes);
      this.endpoints.push({ root, iris, field, pulse, motes, tick: INACTIVE, direction: 1 });
    });
  }

  event(code: number, cell: number, w: World): void {
    if (code !== EV.TELEPORT || w.cool <= 0) return;
    const target = w.lv.portals.find(p => p.row * COLS + p.col === cell);
    if (!target) return;
    w.lv.portals.forEach((p, i) => {
      if (p.pair === target.pair) {
        const endpoint = this.endpoints[i];
        endpoint.tick = w.t;
        endpoint.direction = p.id === target.id ? 1 : -1;
      }
    });
  }

  update(w: World, options: ArtPreferences, elapsed: number): void {
    if (w.t < this.lastTick) this.endpoints.forEach(e => e.tick = INACTIVE);
    if (w.t !== this.lastTick) {
      for (let i = 0; i < w.ev.length; i += 2) this.event(w.ev[i], w.ev[i + 1], w);
    }
    this.lastTick = w.t;
    const effects = options.enhancedEffects && !options.reduceMotion;
    const ambient = effects && options.ambientMotion;
    const clock = ambient ? elapsed : 0;
    const ready = w.cool > 0 ? .33 : 1;
    this.endpoints.forEach(e => {
      if (!effects) e.tick = INACTIVE;
      const age = (w.t - e.tick) / FPS;
      const active = age >= 0 && age < P.pulseLife;
      const progress = active ? age / P.pulseLife : 0;
      const energy = active ? (1 - progress) ** 1.15 : 0;
      const surge = energy * (options.flashes ? P.beamSurge : P.beamQuietSurge);
      const iris = e.iris.material.uniforms;
      iris.clock.value = clock;
      iris.ready.value = ready;
      iris.surge.value = surge;
      e.field.visible = effects;
      e.pulse.visible = active;
      e.pulse.material.uniforms.progress.value = progress;
      e.pulse.material.uniforms.direction.value = e.direction;
      e.motes.visible = ambient || active;
      e.motes.geometry.setDrawRange(0, options.quality === 'high' ? P.motes : P.balancedMotes);
      const motes = e.motes.material.uniforms;
      motes.clock.value = clock;
      motes.age.value = active ? progress : -1;
      motes.direction.value = e.direction;
      motes.surge.value = surge;
      motes.ambient.value = Number(ambient);
    });
  }
}
