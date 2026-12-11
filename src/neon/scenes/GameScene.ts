import { fiveStagePreview } from '../preview';
import { fullBleed, type ScreenInsets } from '../fullBleed';
import { NeonStageArt } from '../../render/neon-stage-art';
import { artPreferences, ART_STAGE_COUNT } from '../../render/presentation';
import Phaser from 'phaser';
import { LEVELS, UPCOMING_LEVELS, CONTENT_VERSION, LevelMeta } from '../levels';
import {
  World, Level, TILE, W, H, PW, PH, COLS, EV, KIND, DT, moverX, DISAP_PERIOD, DISAP_VISIBLE, Input, Zone, HS_ARM, RUN_FRAMES, Z_WARN, zX, qDelay, laserPhase, laserActive, LASER_SAFE, LASER_WARN,
} from '../sim';
import { COL } from '../art';
import { ensureScenery } from '../scenery';
import { sceneryRandom } from '../atmospheres';
import { PlaceDressing } from '../place-dressing';
import { sceneryMotionEnabled } from '../scenery-motion';
import { VISUAL } from '../visuals';
import { Radiance } from '../radiance';
import {RunEffects} from '../run-effects';
import {NeonAccents, NEON_POLISH} from '../neon-accents';
import {StudioEffects} from '../studio-effects';
import {JuiceRenderer} from '../juice-renderer';
import { paintUiPanel } from '../ui-skin';
import {writePlayerPose,type PlayerPose} from '../player-pose';
import {goalPose} from '../../render/goal-pose';
import { audio } from '../audio';
import {SFX_TUNING} from '../sfx-kit';
import { clip } from '../clip';
import { haptics } from '../haptics';
import { platform } from '../platform';
import { logAnalyticsEvent, trackScreen } from '../analytics';
import { AnalyticsSession } from '../analytics-session';
import { gameCenter } from '../mobile/gameCenter';
import { save, persist } from '../save';
import { t, lang, TEXT_KEYS } from '../i18n';
import type { Lang } from '../langs';
import { fontStack, type TextRole } from '../typography';
import { text, button, iconButton, drawPauseIcon, drawSoundIcon, drawMenuIcon, drawSettingsIcon, addVideoIcon } from '../ui';
import { showSettings } from '../settings';

type State = 'ready' | 'play' | 'dead' | 'paused' | 'win' | 'break' | 'panel';

/** The [Skip level (ad)] button appears in the pre-run screen after this many deaths on a level. */
/** `?thumb=1` hides every HUD element: used only to record clean store thumbnails. */
const THUMB_MODE = import.meta.env.DEV && new URLSearchParams(window.location.search).has('thumb');
/** A fuller "tough one?" panel (retry / peek / skip / save clip) interrupts the auto-respawn this often. */
const TROUBLE_PANEL_EVERY = 6;
const TOUCH_HEIGHT = 132;
const VIEW_HEIGHT = H + TOUCH_HEIGHT;
const MOBILE_VIEW = '(orientation: landscape) and (pointer: coarse) and (max-height: 600px)';
type MobileFrame = { x: number; y: number; width: number; height: number; fit: number; insets: ScreenInsets };
const CLEAR = { reveal: 410, settle: 330, hold: 1450, rise: 24, size: 66, sparks: 20 } as const;

export class GameScene extends Phaser.Scene {
  private readonly measurement = new AnalyticsSession(logAnalyticsEvent);
  private achievementAttempt = { spring: false, key: false, gravity: false, portal: false };
  private idx = 0;
  private previewContent=false;
  private meta!: LevelMeta;
  private lv!: Level;
  private world!: World;
  private reveal!: Uint8Array;
  private state: State = 'ready';
  private alive = true;
  private acc = 0;
  private deaths = 0;
  private frames = 0;
  private resumeMode = false;

  private cellSprites = new Map<number, Phaser.GameObjects.Image>();
  private hsSprites: Phaser.GameObjects.Image[] = [];
  private exitImg!: Phaser.GameObjects.Image;
  private exitGlow!: Phaser.GameObjects.Image;
  private fakeSprites: Phaser.GameObjects.Image[] = [];
  private kSprites: Phaser.GameObjects.Image[] = [];
  private zSprites: { spike: Phaser.GameObjects.Image; warn: Phaser.GameObjects.Text; lane: Phaser.GameObjects.Graphics }[] = [];
  private moverSprites: Phaser.GameObjects.Image[] = [];
  private fallerSprites: Phaser.GameObjects.Image[] = [];
  private zoneIcons: { img: Phaser.GameObjects.Image; zone: Zone; baseY: number; baseX: number }[] = [];
  private mechanismArt: { art: Phaser.GameObjects.Graphics; cell: number; kind: number }[] = [];
  private keyArt: Phaser.GameObjects.Graphics[] = [];
  private laserArt: Phaser.GameObjects.Graphics[] = [];
  private laserDrawStates = new Int8Array(0);
  private exitDrawKeys = -1;
  private exitLock?: Phaser.GameObjects.Text;
  private exitKeyIcon?: Phaser.GameObjects.Graphics;
  private grid!: Phaser.GameObjects.TileSprite;

  private player!: Phaser.GameObjects.Container;
  private eyes: Phaser.GameObjects.Image[] = [];
  private mouth!: Phaser.GameObjects.Image;
  private contact!: Phaser.GameObjects.Image;
  private activeFx = { bursts: 0, puffs: 0, rings: 0 };
  private runEffects?:RunEffects;
  private neonAccents?: NeonAccents;
  private studioEffects?: StudioEffects;
  private juiceRenderer?:JuiceRenderer;
  private antenna!:Phaser.GameObjects.Image;
  private exitWasUnlocked = false;
  private playerPose:PlayerPose={x:0,y:0,scaleX:1,scaleY:1,angle:0};
  private cameraTarget={x:0,y:0};
  private mobileFrame?: MobileFrame;
  private aura!: Phaser.GameObjects.Image;
  private radiance?: Radiance;
  private footLight!: Phaser.GameObjects.Image;
  private wake!: Phaser.GameObjects.Particles.ParticleEmitter;
  private lastWake = 0;
  private trail!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sx = 1;
  private sy = 1;
  private lastRev = false;

  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private touch = { left: false, right: false, jump: false };
  private touchPointers = { left: new Set<number>(), right: new Set<number>(), jump: new Set<number>() };
  private jumpPrev = false;
  private jumpQueued = false;

  private deathText!: Phaser.GameObjects.Text;
  private rescueHintShown=false;
  private hintText!: Phaser.GameObjects.Text;
  private hintPlate!: Phaser.GameObjects.Image;
  private hint!: Phaser.GameObjects.Container;
  private panel?: Phaser.GameObjects.Container;
  private muteIcon!: Phaser.GameObjects.Graphics;
  private revText!: Phaser.GameObjects.Text;
  private offersDismissed = false;
  // tombstones: every non-fall death leaves a solid block on the spot (max meta.tombs per level)
  private tomb = new Uint8Array(COLS * 18);
  private tombOrder: number[] = [];
  private tombSprites = new Map<number, Phaser.GameObjects.Image>();
  private tombsMade = 0;
  private peeked = false;
  private reducedMotion = false;
  private has3DWorld = false;
  private ceremony?: Phaser.GameObjects.Container;
  private controlGuide?: Phaser.GameObjects.Container;
  private entering = false;
  private effectEpoch=0;
  private runTimers=new Set<Phaser.Time.TimerEvent>();
  private runFx=new Set<Phaser.GameObjects.GameObject>();
  private peekGraphics?:Phaser.GameObjects.Graphics;
  private enterTransition = false;
  private dressing?: PlaceDressing;
  private sceneryDustTweens: Phaser.Tweens.Tween[] = [];
  private refreshSceneryMotion = () => {
    const enabled = sceneryMotionEnabled(this.reducedMotion);
    for (const tween of this.sceneryDustTweens) { if (enabled) tween.resume(); else tween.pause(); }
    this.dressing?.refreshMotion();
  };

  constructor() { super('Game'); }

  init(data: { index: number; transition?: boolean }): void {
    const index=Number.isInteger(data.index)?data.index:0;
    this.previewContent=import.meta.env.DEV&&index>=LEVELS.length&&index<LEVELS.length+UPCOMING_LEVELS.length;
    this.idx=this.previewContent?index:Phaser.Math.Clamp(index,0,LEVELS.length-1);
    this.enterTransition = !!data.transition;
  }

  create(): void {
    trackScreen('gameplay');
    this.rescueHintShown=false;
    this.mobileFrame = undefined;
    this.scale.setGameSize(W, VIEW_HEIGHT);
    this.cameras.main.setViewport(0, 0, W, VIEW_HEIGHT);
    this.alive = true;
    this.entering = false;
    this.reducedMotion = artPreferences().reduceMotion;
    this.ceremony = undefined;
    this.controlGuide = undefined;
    audio.playGameplay(this.idx);
    this.time.timeScale = 1; this.tweens.timeScale = 1;
    this.state = 'ready';
    this.acc = 0; this.deaths = 0; this.frames = 0; this.tombsMade = 0;
    this.jumpPrev = false; this.jumpQueued = false;
    this.resetTouch();
    this.cellSprites.clear(); this.hsSprites = []; this.fakeSprites = []; this.kSprites = []; this.zSprites = []; this.moverSprites = []; this.fallerSprites = []; this.zoneIcons = [];
    this.mechanismArt = []; this.keyArt = []; this.laserArt = []; this.exitLock = undefined; this.exitKeyIcon = undefined;
    this.laserDrawStates = new Int8Array(0);this.exitDrawKeys=-1;
    this.panel = undefined;
    this.peeked = false;
    this.peekGraphics=undefined;
    this.offersDismissed = false;
    this.tomb = new Uint8Array(COLS * 18); this.tombOrder = []; this.tombSprites = new Map();
    this.sx = 1; this.sy = 1; this.lastRev = false;
    this.activeFx = { bursts: 0, puffs: 0, rings: 0 };
    this.cameras.main.resetFX();

    this.meta = this.previewContent?UPCOMING_LEVELS[this.idx-LEVELS.length]:LEVELS[this.idx];
    this.lv = new Level(this.meta.def);
    this.reveal = new Uint8Array(COLS * 18);
    this.world = new World(this.lv, this.reveal, this.tomb);
    this.lastWake = 0;

    this.has3DWorld = this.idx < ART_STAGE_COUNT
      && !(import.meta.env.DEV && new URLSearchParams(location.search).get('art') === '2d');
    this.radiance = this.has3DWorld ? undefined : new Radiance(this);
    this.buildBackdrop();
    if (!this.has3DWorld) {
      this.buildZones();
      this.buildTiles();
    }
    this.buildHazards();
    this.buildMechanisms();
    this.runEffects = new RunEffects(this, this.activeFx, !this.has3DWorld);
    if (!this.has3DWorld) {
      this.buildActors();
      this.neonAccents = new NeonAccents(this);
      this.studioEffects = new StudioEffects(this,this.exitImg,this.lv.portals.map(p=>({x:(p.col+.5)*TILE,y:(p.row+.5)*TILE,
        tint:p.pair===0?(p.id===0?COL.cyan:COL.magenta):(p.id===0?COL.yellow:COL.green),reverse:!!p.id})),this.reducedMotion);
      this.juiceRenderer = new JuiceRenderer(this,this.world,this.exitImg,this.player,this.antenna,this.reducedMotion);
    } else this.syncPlayer(0);
    this.exitWasUnlocked = this.lv.keys.length === 0;
    this.buildHud();
    this.buildInput();
    this.showControlGuide();
    let art: NeonStageArt | undefined;
    if (this.has3DWorld) {
      const stageArt = new NeonStageArt(this,this.world,this.reducedMotion,this.idx);
      art = stageArt;
      this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>stageArt.destroy());
    }
    this.configureWorldCamera(art);
    this.events.on('scenery-motion-changed', this.refreshSceneryMotion);
    if (this.enterTransition) {
      this.entering = true;
      this.dressing?.arrive();
      const veil = this.add.rectangle(W / 2, VIEW_HEIGHT / 2, W, VIEW_HEIGHT, 0x0b0e2e).setDepth(100).setName('stage-transition');
      this.tweens.add({ targets: veil, alpha: 0, delay: this.reducedMotion ? 0 : 100, duration: this.reducedMotion ? 100 : 620, ease: 'Sine.easeInOut',
        onComplete: () => { veil.destroy(); this.entering = false; } });
    }

    this.add.image(W / 2, H / 2, 'vignette').setDepth(20);
    this.setHint(t('startHint'), true);

    const onHide = () => { if (document.hidden) this.pause(); };
    // Native app state/visibility are authoritative. WKWebView focus may flicker during multi-touch.
    const onBlur = () => { if (!platform.native) this.pause(); };
    const onResize = () => { if (window.innerHeight > window.innerWidth * 1.1) this.pause(); };
    const clearInput = () => {
      this.resetTouch();
      this.jumpQueued = false; this.jumpPrev = false;
      this.input.keyboard?.resetKeys();
    };
    const onAppState = (event: Event) => {
      const active = (event as CustomEvent<{ isActive: boolean }>).detail.isActive;
      clearInput();
      if (!active) this.pause();
    };
    window.addEventListener('neon:app-state', onAppState);
    this.input.on('gameout', clearInput);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.measurement.end(false, this.frames / 60, this.deaths, 'exit');
      this.events.off('scenery-motion-changed', this.refreshSceneryMotion);
      this.dressing?.destroy(); this.dressing=undefined; this.sceneryDustTweens=[];
      this.resetRunEffects();
      this.runEffects=undefined;
      this.neonAccents=undefined;
      this.studioEffects=undefined;
      this.juiceRenderer?.destroy();this.juiceRenderer=undefined;
      void clip.stop();
      this.alive = false;
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('neon:app-state', onAppState);
      platform.gameplayStop();
      // A stage restart keeps the same canvas size; resizing twice causes a visible layout flash.
    });
  }

  /** Magnify the whole world together so visible surfaces still match collision geometry. */
  private configureWorldCamera(art?: NeonStageArt): void {
    const worldCamera = this.cameras.main;
    const uiCamera = this.cameras.add(0, 0, W, VIEW_HEIGHT).setName('hud-camera');
    const surround = this.add.image(W / 2, H / 2, this.has3DWorld ? 'home-cavern' : 'bg-visit').setDepth(28).setName('cavern-surround');
    const surroundCamera = this.cameras.add().setName('surround-camera');
    const mobile = window.matchMedia(MOBILE_VIEW);
    const useMobile = () => !!art && mobile.matches && !THUMB_MODE;
    let top = 0;
    const followMobile = (snap = false) => {
      const frame = this.mobileFrame;
      if (!frame) return;
      const zoom = frame.width / W;
      const visible = frame.height / zoom;
      const limit = H + TILE - visible;
      const target = limit < 0 ? limit / 2 : Phaser.Math.Clamp(this.cameraTarget.y - visible * 0.37, 0, limit);
      // The lower resting view shows all three floor courses. Keep upper hazards visible as the player climbs.
      top = snap || this.reducedMotion ? target : Phaser.Math.Linear(top, target, 0.16);
      top = Phaser.Math.Clamp(top, Math.min(0, limit), Math.max(0, limit));
      worldCamera.setScroll((W - frame.width) / 2, top + (visible - frame.height) / 2);
    };
    // Render the rear scenery first, before the fixed board and safe-area HUD.
    Phaser.Utils.Array.BringToTop(this.cameras.cameras, worldCamera);
    Phaser.Utils.Array.BringToTop(this.cameras.cameras, uiCamera);
    const cover = fullBleed(this, (x, y, width, height, fit, insets) => {
      surroundCamera.setViewport(0, 0, width, height).setScroll(x, y);
      uiCamera.setViewport(0, 0, width, height).setScroll(x, y);
      const active = useMobile();
      this.mobileFrame = active ? { x, y, width, height, fit, insets } : undefined;
      if (active) {
        worldCamera.stopFollow().removeBounds().setRoundPixels(false).setViewport(0, 0, width, height).setZoom(width / W);
        followMobile(true);
      } else {
        worldCamera.setViewport(-x, -y, W, H).setBounds(0, 0, W, H);
        worldCamera.setZoom(!THUMB_MODE && W * fit < 1100 ? 1.22 : 1);
        worldCamera.startFollow(this.cameraTarget, true, this.reducedMotion ? 1 : 0.12, this.reducedMotion ? 1 : 0.12);
      }
      art?.showFoundation(active);
      this.resetTouch();
      this.events.emit('game-layout');
    }, VIEW_HEIGHT, useMobile);
    cover(surround);
    const goalLabel=()=>this.layoutGoalLabel();
    worldCamera.on(Phaser.Cameras.Scene2D.Events.FOLLOW_UPDATE,goalLabel);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>worldCamera.off(Phaser.Cameras.Scene2D.Events.FOLLOW_UPDATE,goalLabel));
    const pending = new Set<Phaser.GameObjects.GameObject>(this.children.list);
    const queue = (child: Phaser.GameObjects.GameObject) => { pending.add(child); };
    const filter = () => {
      followMobile();
      if (this.mobileFrame) goalLabel();
      for (const child of pending) {
        if (child.displayList !== this.children) continue;
        const art = child as Phaser.GameObjects.Image;
        if (child === surround) child.cameraFilter = worldCamera.id | uiCamera.id;
        else if (this.has3DWorld && art.depth < 20 && child.name !== 'neon-2.5d-world') {
          if (child instanceof Phaser.GameObjects.Text) {
            child.setDepth(19.5);
            child.cameraFilter = uiCamera.id | surroundCamera.id;
          } else child.cameraFilter = worldCamera.id | uiCamera.id | surroundCamera.id;
        } else child.cameraFilter = (art.depth >= 29 ? worldCamera.id : uiCamera.id) | surroundCamera.id;
      }
      pending.clear();
    };
    this.events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, queue);
    this.events.on(Phaser.Scenes.Events.PRE_RENDER, filter);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.ADDED_TO_SCENE, queue);
      this.events.off(Phaser.Scenes.Events.PRE_RENDER, filter);
    });
  }

  private transitionToStage(index: number): void {
    this.state = 'break'; this.resetTouch(); this.jumpQueued = false;
    this.input.keyboard?.resetKeys();
    const veil = this.add.rectangle(W / 2, VIEW_HEIGHT / 2, W, VIEW_HEIGHT, 0x0b0e2e)
      .setDepth(100).setAlpha(0).setName('stage-transition');
    this.tweens.add({ targets: veil, alpha: 1, duration: this.reducedMotion ? 100 : 420, ease: 'Sine.easeInOut',
      onComplete: () => { if (this.alive) this.scene.restart({ index, transition: true }); } });
  }

  // ------------------------------------------------------------------ building
  private buildBackdrop(): void {
    this.dressing = new PlaceDressing(this, this.idx, this.reducedMotion);
    this.sceneryDustTweens = [];
    const profile = ensureScenery(this, 'bg-visit', this.idx);
    const random = sceneryRandom(profile.seed);
    this.add.image(W / 2, H / 2, 'bg-visit').setDepth(0).setName('map-backdrop')
      .setData('seed', profile.seed).setData('atmosphere', profile);
    this.grid = this.add.tileSprite(W / 2, H / 2, W, H, 'grid').setDepth(1).setAlpha(profile.gridAlpha);
    // Sparse peripheral dust adopts the place's muted color, never the hazard palette.
    const count = this.reducedMotion || this.has3DWorld ? 0 : Math.min(VISUAL.budget.ambient, profile.ambientCount);
    for (let i = 0; i < count; i++) {
      const x = i % 2 ? W - 30 - random() * 140 : 30 + random() * 140;
      const s = this.add.image(x, 110 + random() * (H - 190), 'square')
        .setTint(profile.theme.dust).setAlpha(profile.quiet ? 0.10 : 0.17).setScale(0.16).setDepth(1).setName('scenery-dust');
      this.sceneryDustTweens.push(this.tweens.add({ targets: s, y: s.y - 24, alpha: 0.04, duration: 6200 + i * 170,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut', paused: !sceneryMotionEnabled(this.reducedMotion) }));
    }
  }

  private buildZones(): void {
    for (const z of this.lv.zones) {
      const x = z.c0 * TILE, y = z.r0 * TILE, w = (z.c1 - z.c0 + 1) * TILE, h = (z.r1 - z.r0 + 1) * TILE;
      const color = z.type === 'g' ? COL.purple : COL.orange;
      const g = this.add.graphics().setDepth(2);
      g.fillStyle(color, 0.13).fillRect(x, y, w, h);
      g.lineStyle(2, color, 0.7);
      for (let yy = y; yy < y + h; yy += 16) g.lineBetween(x, yy, x, Math.min(yy + 8, y + h));
      for (let yy = y; yy < y + h; yy += 16) g.lineBetween(x + w, yy, x + w, Math.min(yy + 8, y + h));
      for (let xx = x; xx < x + w; xx += 16) g.lineBetween(xx, y, Math.min(xx + 8, x + w), y);
      const key = z.type === 'g' ? 'chev' : 'swap';
      const stepX = z.type === 'g' ? 60 : 110, stepY = z.type === 'g' ? 70 : 110;
      for (let xx = x + stepX / 2; xx < x + w; xx += stepX) {
        for (let yy = y + stepY / 2; yy < y + h; yy += stepY) {
          const img = this.add.image(xx, yy, key).setTint(color).setAlpha(0.35).setDepth(2);
          this.zoneIcons.push({ img, zone: z, baseX: xx, baseY: yy });
        }
      }
    }
  }

  private buildTiles(): void {
    const lv = this.lv;
    for (let i = 0; i < lv.kind.length; i++) {
      const k = lv.kind[i];
      if (k === KIND.NONE) continue;
      const x = (i % COLS) * TILE + TILE / 2, y = Math.floor(i / COLS) * TILE + TILE / 2;
      if (k === KIND.SPRING || k === KIND.BELT || k === KIND.GATE) {
        const img = this.add.image(x, y, this.dressing?.tile('tile') ?? 'tile').setDepth(5);
        this.cellSprites.set(i, img);
        continue;
      }
      if (k === KIND.SOLID) {
        const exposed = i < COLS || lv.kind[i - COLS] === KIND.NONE;
        const base = exposed ? 'tile' : 'tile_core';
        this.add.image(x, y, this.dressing?.tile(base) ?? base).setDepth(5);
        // Leave jumping headroom in low corridors so fixtures do not merge with the player.
        const row = Math.floor(i / COLS), col = i % COLS;
        const clearBelow = row < 13 && [1,2,3,4].every(offset => lv.kind[i + COLS * offset] === KIND.NONE);
        const ceilingPath=lv.zones.some(z=>z.type==='g'&&col>=z.c0&&col<=z.c1&&row+1>=z.r0&&row+1<=z.r1);
        if (!this.has3DWorld && clearBelow && !ceilingPath && col % 8 === 3 && !this.dressing?.ceiling(x, y, col)) {
          const lamp = this.add.image(x, y + 49, 'lantern').setDepth(3);
          const light = this.add.image(x, y + 68, 'light_halo').setTint(0xffb53f)
            .setScale(0.62).setAlpha(0.25).setBlendMode(Phaser.BlendModes.ADD).setDepth(3);
          this.sceneryDustTweens.push(this.tweens.add({ targets: light, alpha: 0.18, duration: 1700 + col * 31,
            yoyo: true, repeat: -1, paused: !sceneryMotionEnabled(this.reducedMotion) }));
          lamp.setAlpha(0.95);
        }
        // Small mineral clusters frame the outer walls, away from the jump path.
        if (exposed && row > 4 && (col === 0 || col === COLS - 1) && !this.dressing?.wall(x, y, col)) {
          this.add.image(x, y - 33, 'crystal').setScale(0.65).setDepth(4);
        }
        continue;
      }
      const key = k === KIND.CRUMBLE ? 'tile_crumble' : k === KIND.HIDDEN ? 'tile_hidden' : k === KIND.DISAP ? 'tile_disap'
        : k === KIND.GHOST ? 'tile_ghost' : (k === KIND.TRAP || k === KIND.QDROP) ? 'tile_trap' : 'tile_faller';
      const img = this.add.image(x, y, this.dressing?.tile(key) ?? key).setDepth(k === KIND.FALLER ? 8 : 5);
      if (k === KIND.HIDDEN) img.setAlpha(0.05);
      this.cellSprites.set(i, img);
    }
    lv.fallers.forEach((f) => {
      const img = this.cellSprites.get(f.row * COLS + f.col);
      if (img) this.fallerSprites.push(img);
    });
  }

  private buildHazards(): void {
    const lv = this.lv;
    lv.spikes.forEach((s, i) => {
      const col = Math.floor(s.x / TILE), row = Math.floor(s.y / TILE);
      const spike = this.add.image(col * TILE + TILE / 2, row * TILE + TILE / 2, lv.spikeFlip[i] ? 'spike_flip' : 'spike').setDepth(6);
      this.radiance?.attach(spike, VISUAL.danger);
    });
    lv.hspikes.forEach((hs) => {
      const img = this.add.image(hs.col * TILE + TILE / 2, hs.row * TILE + TILE / 2, hs.flip ? 'spike_flip' : 'spike').setDepth(6).setAlpha(0);
      this.hsSprites.push(img);
      this.radiance?.attach(img, VISUAL.danger);
    });
    lv.movers.forEach((m) => {
      const img = this.add.image(0, m.row * TILE + 26, 'saw').setDepth(6);
      const glow = this.add.image(0, img.y, 'glow').setTint(COL.red).setAlpha(0.45).setBlendMode(Phaser.BlendModes.ADD).setScale(0.8).setDepth(6);
      if (!this.has3DWorld) this.tweens.add({ targets: img, angle: 360, duration: 500, repeat: -1 });
      img.setData('glow', glow);
      this.radiance?.attach(img, VISUAL.danger);
      this.moverSprites.push(img);
    });
    // exit
    const e = lv.exit;
    const eg = this.add.image(e.x + TILE / 2, e.y + TILE / 2, 'glow').setTint(VISUAL.goal).setBlendMode(Phaser.BlendModes.ADD).setScale(1.4).setDepth(6);
    if (!this.has3DWorld) this.tweens.add({ targets: eg, alpha: 0.4, scale: 1.7, duration: 900, yoyo: true, repeat: -1 });
    this.exitGlow = eg;
    this.exitImg = this.add.image(e.x + TILE / 2, e.y + TILE / 2, 'door').setDepth(7);
    this.radiance?.attach(this.exitImg, VISUAL.goal, true);
    lv.fakes.forEach((f) => {
      const door = this.add.image(f.x + TILE / 2, f.y + TILE / 2, 'door_fake').setDepth(7);
      this.fakeSprites.push(door);
      this.radiance?.attach(door, VISUAL.goal, true);
      this.add.image(f.x + TILE / 2, f.y + TILE / 2, 'glow').setTint(VISUAL.goal).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD).setScale(1.3).setDepth(6);
    });
    // 'k' doors: indistinguishable from the real exit on purpose (touching one springs the trap)
    lv.kdoors.forEach((d) => {
      const door = this.add.image(d.x + TILE / 2, d.y + TILE / 2, 'door').setDepth(7);
      this.kSprites.push(door);
      this.radiance?.attach(door, VISUAL.goal, true);
      this.add.image(d.x + TILE / 2, d.y + TILE / 2, 'glow').setTint(VISUAL.goal).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD).setScale(1.4).setDepth(6);
    });
    // 'd' doors: look exactly like the exit
    lv.backDoors.forEach((d) => {
      const door = this.add.image(d.x + TILE / 2, d.y + TILE / 2, 'door').setDepth(7);
      this.radiance?.attach(door, VISUAL.goal, true);
      this.add.image(d.x + TILE / 2, d.y + TILE / 2, 'glow').setTint(VISUAL.goal).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD).setScale(1.4).setDepth(6);
    });
    // flying spikes
    lv.zspikes.forEach((z) => {
      const spike = this.add.image(0, 0, 'spike').setAngle(z.dir < 0 ? -90 : 90).setDepth(6).setVisible(false);
      this.radiance?.attach(spike, VISUAL.danger);
      const warn = text(this, 0, 0, '!', 40, '#ffcf91', '#ff4d5e').setDepth(8).setVisible(false);
      const lane = this.add.graphics().setDepth(4).setVisible(false);
      lane.fillStyle(VISUAL.danger, 0.07).fillRect(TILE, z.row * TILE + 4, W - TILE * 2, TILE - 4);
      lane.lineStyle(1, VISUAL.danger, 0.4);
      for (let x = TILE; x < W - TILE; x += 24) lane.lineBetween(x, z.row * TILE + 38, x + 12, z.row * TILE + 38);
      if (NEON_POLISH.progressiveWarnings) {
        lane.lineStyle(2, VISUAL.danger, 0.65);
        for (let x = TILE * 2; x < W - TILE; x += TILE * 4) {
          const y = z.row * TILE + 21;
          lane.beginPath().moveTo(x-z.dir*7,y-6).lineTo(x+z.dir*3,y).lineTo(x-z.dir*7,y+6).strokePath();
        }
      }
      this.zSprites.push({ spike, warn, lane });
    });
    // portals
    lv.portals.forEach((p) => {
      const key = p.pair === 0 ? (p.id === 0 ? 'portal_a' : 'portal_b') : (p.id === 0 ? 'portal_c' : 'portal_d');
      const col = p.pair === 0 ? (p.id === 0 ? COL.cyan : COL.magenta) : (p.id === 0 ? COL.yellow : COL.green);
      const cx = p.col * TILE + TILE / 2, cy = p.row * TILE + TILE / 2;
      this.add.image(cx, cy, 'glow').setTint(col).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD).setScale(0.9).setDepth(6);
      const img = this.add.image(cx, cy, key).setDepth(7);
      this.radiance?.attach(img, col);
      if(!this.reducedMotion)this.tweens.add({ targets: img, angle: p.id ? -360 : 360, duration: 2200, repeat: -1 });
    });
  }

  /** Clear silhouettes reuse the existing tiles; every collision mechanic has visible world feedback. */
  private buildMechanisms(): void {
    this.lv.kind.forEach((kind, cell) => {
      if (kind !== KIND.SPRING && kind !== KIND.BELT && kind !== KIND.GATE) return;
      const x = (cell % COLS) * TILE, y = Math.floor(cell / COLS) * TILE;
      const art = this.add.graphics().setPosition(x, y).setDepth(6).setName(`mechanism-${cell}`);
      if (kind === KIND.SPRING) {
        art.fillStyle(0x63ffbd).fillRect(2, 1, 36, 7);
        art.lineStyle(3, 0x9effd5);
        for(const y of [21,32])art.beginPath().moveTo(12,y).lineTo(20,y-7).lineTo(28,y).strokePath();
        const inGravity=(row:number)=>this.lv.zones.some(z=>z.type==='g'&&x/TILE+0.5>=z.c0&&x/TILE+0.5<z.c1+1&&row>=z.r0&&row<z.r1+1);
        const above=inGravity(y/TILE-0.5),below=inGravity(y/TILE+1.5);
        if(above&&below)art.setScale(1,-1).setY(y+TILE);
        else if(!above&&below){art.fillStyle(0x63ffbd).fillRect(2,33,36,7);art.lineStyle(2,0x9effd5).beginPath().moveTo(4,19).lineTo(8,25).lineTo(12,19).strokePath();}
      } else if (kind === KIND.BELT) {
        art.fillStyle(0xffca7b).fillRect(2, 1, 36, 5);
        const dir = this.lv.belt[cell];
        art.lineStyle(3, 0xffca7b);
        for (const cx of [12, 26]) art.beginPath().moveTo(cx - dir * 4, 14).lineTo(cx + dir * 4, 21).lineTo(cx - dir * 4, 28).strokePath();
      } else {
        art.fillStyle(0xffd75e, 0.3).fillRect(0, 0, TILE, TILE);
        art.lineStyle(3, 0xffd75e).strokeRect(4, 3, 32, 34);
        for (const xx of [12, 20, 28]) art.lineBetween(xx, 4, xx, 37);
      }
      this.mechanismArt.push({ art, cell, kind });
    });
    this.lv.keys.forEach((key, index) => {
      const art = this.add.graphics().setPosition((key.col + 0.5) * TILE, (key.row + 0.5) * TILE).setDepth(7).setName(`key-${index}`);
      art.lineStyle(4, 0xffdf66).strokeCircle(-5, -5, 7).lineBetween(0, 0, 11, 11).lineBetween(7, 7, 12, 2).lineBetween(11, 11, 16, 6);
      this.keyArt.push(art);
    });
    this.lv.lasers.forEach((laser, index) => {
      const art = this.add.graphics().setPosition(laser.col * TILE, laser.row * TILE).setDepth(7).setName(`laser-${index}`);
      this.laserArt.push(art);
    });
    this.laserDrawStates=new Int8Array(this.laserArt.length).fill(-1);
    if (this.lv.keys.length) {
      const e = this.lv.exit;
      const key=this.add.graphics().setPosition(e.x+TILE/2-26,e.y-18).setScale(0.65).setDepth(8);
      this.exitKeyIcon=key;
      key.lineStyle(4,0xffdf66).strokeCircle(-5,-5,7).lineBetween(0,0,11,11).lineBetween(7,7,12,2).lineBetween(11,11,16,6);
      this.exitLock = text(this, e.x + TILE / 2, e.y + TILE + 20, `0/${this.lv.keys.length}`, 24, '#ffdf66', '#0a1424', true, 'emphasis')
        .setStroke('#091222', 2).setDepth(20).setName('exit-key-count');
    }
  }

  private buildActors(): void {
    this.contact = this.add.image(0, 0, 'contact').setDepth(8);
    this.aura = this.add.image(0, 0, 'light_halo').setTint(COL.mint).setAlpha(0.42).setBlendMode(Phaser.BlendModes.ADD).setDepth(9);
    this.footLight = this.add.image(0, 0, 'light_flare').setTint(COL.mint).setBlendMode(Phaser.BlendModes.ADD).setDepth(9);
    const body = this.add.image(0, 0, 'player-shell').setOrigin(0.5, 27 / 48);
    this.antenna=this.add.image(0,-13,'player-antenna').setOrigin(.5,1);
    const eyeL = this.add.image(-6, -1, 'eye');
    const eyeR = this.add.image(6, -1, 'eye');
    this.eyes = [eyeL, eyeR];
    this.mouth = this.add.image(0, 8, 'mouth');
    this.player = this.add.container(0, 0, [body,this.antenna,eyeL,eyeR,this.mouth]).setDepth(10);
    this.trail = this.add.particles(0, 0, 'spark', {
      lifespan: 320, speed: 0, scale: { start: 0.7, end: 0 }, alpha: { start: 0.5, end: 0 },
      tint: COL.mint, blendMode: 'ADD', emitting: false,
      maxAliveParticles: 24,
    }).setDepth(9);
    this.wake = this.add.particles(0, 0, 'glint', {
      lifespan: 240, speed: 12, scale: { start: 0.24, end: 0 }, alpha: { start: 0.65, end: 0 },
      tint: COL.mint, blendMode: 'ADD', emitting: false, maxAliveParticles: 18,
    }).setDepth(9);
    this.trail.reserve(24);this.wake.reserve(18);
    this.syncPlayer(0);
  }

  private buildHud(): void {
    const name = `${this.idx + 1}  ${this.meta.name[lang]}`;
    const hud = VISUAL.hud;
    const title = text(this, hud.title.x, hud.title.y, name, 32, '#edf7ff').setOrigin(0, 0.5).setDepth(30).setName('hud-level-title');
    const plate = this.add.image(0, 0, '__DEFAULT').setDepth(29).setVisible(!THUMB_MODE);
    this.deathText = text(this, hud.deaths.x, hud.deaths.y, `${t('deaths')}: 0`, 30, '#ffb0bb', undefined, false).setOrigin(0, 0.5).setDepth(30);
    this.revText = text(this, W / 2, 56, '', 28, '#ffa347', '#ffa347').setDepth(30).setAlpha(0);


    const pause = iconButton(this, W - 50, 44, drawPauseIcon, () => this.togglePause()).setDepth(30).setName('hud-pause');
    const menu = iconButton(this, W - 202, 44, drawMenuIcon, () => { if (this.state !== 'break') this.toMenu(); }).setDepth(30).setName('hud-menu');
    const snd = iconButton(this, W - 126, 44, (g) => { this.muteIcon = g; drawSoundIcon(g, audio.muted); }, () => {
      audio.setMuted(!audio.muted);
      drawSoundIcon(this.muteIcon, audio.muted);
    });
    snd.setDepth(30).setName('hud-sound');
    const layout = () => {
      const mobile = this.mobileFrame;
      if (mobile) {
        const { x, y, width, fit, insets } = mobile;
        const top = y + (insets.top + 8) / fit;
        const left = x + (insets.left + 8) / fit;
        const right = x + width - (insets.right + 8) / fit;
        [pause, snd, menu].forEach((b, i) => b.setPosition(right - (22 + 50 * i) / fit, top + 22 / fit).setScale(44 / (64 * fit)));
        const titleWidth = Math.min(right - left - 152 / fit, Math.max(144 / fit, title.width * 15 / (32 * fit) + 22 / fit));
        title.setPosition(left + 10 / fit, top + 13 / fit).setScale(Math.min(15 / (32 * fit), (titleWidth - 20 / fit) / Math.max(1, title.width)));
        this.deathText.setPosition(left + 10 / fit, top + 31 / fit).setScale(Math.min(13 / (30 * fit), (titleWidth - 20 / fit) / Math.max(1, this.deathText.width)));
        paintUiPanel(plate.setPosition(left + titleWidth / 2, top + 22 / fit), titleWidth, 44 / fit);
        return;
      }
      const css = Math.max(0.1, this.game.canvas.getBoundingClientRect().width / this.scale.gameSize.width);
      const size = Math.max(76, 52 / css), gap = Math.max(12, 8 / css), margin = Math.max(14, 12 / css);
      [pause, snd, menu].forEach((b, i) => b.setPosition(W - margin - size / 2 - i * (size + gap), margin + size / 2).setScale(size / 64));
      const maxTitleWidth = Math.max(120, W - 3 * size - 2 * gap - 3 * margin - 30);
      title.setPosition(hud.title.x, hud.title.y).setScale(Math.min(1, maxTitleWidth / Math.max(1, title.width)));
      this.deathText.setPosition(hud.deaths.x, hud.deaths.y).setScale(1);
      const plateWidth = Math.max(274, title.displayWidth + 36);
      paintUiPanel(plate.setPosition(14 + plateWidth / 2, 51), plateWidth, 82);
    };
    layout();
    this.events.on('language-changed', layout);
    this.events.on('game-layout', layout);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off('language-changed', layout);
      this.events.off('game-layout', layout);
    });
    this.scale.on(Phaser.Scale.Events.RESIZE, layout);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, layout));

    this.hintPlate = this.add.image(0, 0, '__DEFAULT');
    this.hintText = text(this, 0, 0, '', 24, '#ffffff', undefined, false)
      .setWordWrapWidth(W * 0.68, true);
    this.hint = this.add.container(hud.hint.x, hud.hint.y, [this.hintPlate, this.hintText]).setDepth(30);
    const placeHint = () => {
      const frame = this.mobileFrame;
      this.hint.setPosition(frame ? frame.x + (frame.width + (frame.insets.left - frame.insets.right) / frame.fit) / 2 : hud.hint.x,
        frame ? frame.y + frame.height - (frame.insets.bottom + 80) / frame.fit : hud.hint.y);
    };
    this.events.on('game-layout', placeHint);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off('game-layout', placeHint));
  }

  private buildInput(): void {
    const kb = this.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = kb.addKeys({
      left: K.LEFT, right: K.RIGHT, up: K.UP, a: K.A, d: K.D, w: K.W, space: K.SPACE, esc: K.ESC, p: K.P,
    }) as Record<string, Phaser.Input.Keyboard.Key>;
    kb.addCapture('LEFT,RIGHT,UP,DOWN,SPACE');
    kb.on('keydown-R', () => this.quickRestart());
    kb.on('keydown-ESC', () => this.togglePause());
    kb.on('keydown-P', () => this.togglePause());
    kb.on('keydown', () => { audio.unlock(); if (this.state === 'ready' && !this.entering) this.beginPlay(); });

    this.input.addPointer(2);
    this.input.on('pointerdown', (_pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      audio.unlock();
      if (over.length) return;
      if (this.state === 'ready' && !this.entering && !this.offersShown()) this.beginPlay();
    });

    {
      const mk = (x0: number, y0: number, w: number, h: number, gx: number, gscale: number, flag: 'left' | 'right' | 'jump') => {
        const pad = this.add.image(x0 + w / 2, y0 + h / 2, '__DEFAULT').setDepth(31).setName(`touch-pad-${flag}`);
        const glyph = this.add.graphics().setPosition(gx, H + TOUCH_HEIGHT / 2).setDepth(32).setAlpha(0.92).setScale(gscale).setName(`touch-glyph-${flag}`);
        glyph.fillStyle(0xc4f9ff);
        if (flag === 'jump') glyph.fillTriangle(-24, 4, 0, -22, 24, 4).fillRect(-9, 4, 18, 22);
        else if (flag === 'left') glyph.fillTriangle(-20, 0, 12, -22, 12, 22);
        else glyph.fillTriangle(20, 0, -12, -22, -12, 22);
        // A generous oval follows the visible pad, with extra room for the thumb at its rim.
        const hitArea = new Phaser.Geom.Ellipse(w / 2, h / 2, w, h);
        const zone = this.add.zone(x0, y0, w, h).setOrigin(0, 0).setDepth(32).setName(`touch-${flag}`)
          .setInteractive(hitArea, Phaser.Geom.Ellipse.Contains);
        const held = this.touchPointers[flag];
        let glyphScale = gscale;
        let faceWidth = w - 24, faceHeight = h - 24;
        const paintPad = (pressed: boolean) => {
          paintUiPanel(pad, w - 24, h - 24, 'open', pressed ? 'pressed' : 'rest', pressed ? 0x95ffe5 : undefined, 0, true);
          pad.setDisplaySize(pad.displayWidth * faceWidth / (w - 24), pad.displayHeight * faceHeight / (h - 24));
          glyph.setAlpha(pressed ? 0.95 : 0.92).setScale(glyphScale * (pressed ? 0.9 : 1));
          pad.setData('face', { width: faceWidth, height: faceHeight });
        };
        const layoutPad = () => {
          const frame = this.mobileFrame;
          if (frame) {
            const { x, y, width, height, fit, insets } = frame;
            const safeWidth = width * fit - insets.left - insets.right;
            const moveWidth = Math.min(102, safeWidth * 0.21);
            const jumpWidth = Math.min(147, safeWidth * 0.27);
            const controlWidth = flag === 'jump' ? jumpWidth : moveWidth;
            const horizontal = flag === 'jump' ? width * fit - insets.right - 10 - jumpWidth / 2
              : insets.left + 10 + moveWidth / 2 + (flag === 'right' ? moveWidth + 10 : 0);
            const cx = x + horizontal / fit, cy = y + height - (insets.bottom + 35) / fit;
            faceWidth = controlWidth / fit; faceHeight = 54 / fit;
            glyphScale = 0.63 / fit;
            pad.setPosition(cx, cy).setAlpha(0.96); glyph.setPosition(cx, cy);
            const hitWidth = faceWidth + 8 / fit, hitHeight = 60 / fit;
            zone.setPosition(cx - hitWidth / 2, cy - hitHeight / 2).setSize(hitWidth, hitHeight);
            hitArea.setTo(hitWidth / 2, hitHeight / 2, hitWidth, hitHeight);
          } else {
            faceWidth = w - 24; faceHeight = h - 24; glyphScale = gscale;
            pad.setPosition(x0 + w / 2, y0 + h / 2).setAlpha(1); glyph.setPosition(gx, H + TOUCH_HEIGHT / 2);
            zone.setPosition(x0, y0).setSize(w, h);
            hitArea.setTo(w / 2, h / 2, w, h);
          }
          paintPad(held.size > 0);
        };
        paintPad(false);
        pad.setData('paint', paintPad);
        this.events.on('game-layout', layoutPad);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off('game-layout', layoutPad));
        const press = (pointer: Phaser.Input.Pointer) => {
          if (this.state !== 'ready' && this.state !== 'play') return;
          if (this.entering) return;
          // Dismiss the offers before readInput/beginPlay check their modal guard.
          if (this.state === 'ready') this.offersDismissed = true;
          this.dismissControlGuide();
          held.add(pointer.id); this.touch[flag] = true;
          paintPad(true);
        };
        const release = (pointer: Phaser.Input.Pointer) => {
          held.delete(pointer.id); this.touch[flag] = held.size > 0;
          paintPad(held.size > 0);
        };
        zone.on('pointerdown', press);
        zone.on('pointerover', (p: Phaser.Input.Pointer) => { if (p.isDown) press(p); });
        zone.on('pointerup', release); zone.on('pointerout', release); zone.on('pointerupoutside', release);
      };
      mk(0, H, 256, TOUCH_HEIGHT, 128, 0.9, 'left');
      mk(256, H, 256, TOUCH_HEIGHT, 384, 0.9, 'right');
      mk(896, H, 384, TOUCH_HEIGHT, 1088, 1, 'jump');
    }
  }

  private resetTouch(): void {
    this.touch = { left: false, right: false, jump: false };
    for (const flag of ['left', 'right', 'jump'] as const) {
      this.touchPointers[flag].clear();
      this.children.getByName(`touch-pad-${flag}`)?.getData('paint')?.(false);
    }
  }

  private showControlGuide(): void {
    if (save.controlsIntroduced || save.unlocked > 0 || this.idx !== 0 || THUMB_MODE) return;
    const guide = this.add.container(0, 0).setDepth(33).setName('control-guide');
    this.controlGuide = guide;
    for (const [i, flag] of (['left', 'right', 'jump'] as const).entries()) {
      const pad = this.children.getByName(`touch-pad-${flag}`) as Phaser.GameObjects.Image;
      const rim = this.add.graphics().setAlpha(0.45);
      const layout = () => {
        const { width, height } = pad.getData('face') as { width: number; height: number };
        rim.clear().lineStyle(3, VISUAL.surface, 0.9).strokeEllipse(pad.x, pad.y, width, height, 64);
      };
      layout();
      this.events.on('game-layout', layout);
      rim.once(Phaser.GameObjects.Events.DESTROY, () => this.events.off('game-layout', layout));
      guide.add(rim);
      if (!this.reducedMotion) this.tweens.add({ targets: rim, alpha: 0.12, duration: 850,
        delay: i * 110, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  private dismissControlGuide(): void {
    if (!this.controlGuide) return;
    this.tweens.killTweensOf(this.controlGuide.list);
    this.controlGuide.destroy(); this.controlGuide = undefined;
    save.controlsIntroduced = true; persist();
  }

  private setHint(msg: string, flash = false): void {
    this.hintText.setText(msg);
    const width = this.hintText.width + 38, height = this.hintText.height + 18;
    paintUiPanel(this.hintPlate, width, height);
    this.hint.setAlpha(1);
    this.tweens.killTweensOf(this.hint);
    if (flash && !this.reducedMotion) this.tweens.add({ targets: this.hint, alpha: 0.75, duration: 900, yoyo: true, repeat: -1 });
  }

  // ------------------------------------------------------------------ flow
  private readInput(): { inp: Input; any: boolean } {
    if (this.offersShown()) {
      this.jumpQueued = false; this.jumpPrev = false;
      return { inp: { left: false, right: false, jumpDown: false, jumpHeld: false }, any: false };
    }
    const k = this.keys;
    const left = k.left.isDown || k.a.isDown || this.touch.left;
    const right = k.right.isDown || k.d.isDown || this.touch.right;
    const jump = k.up.isDown || k.w.isDown || k.space.isDown || this.touch.jump;
    if ((left || right || jump) && (this.state === 'ready' || this.state === 'play')) this.dismissControlGuide();
    if (jump && !this.jumpPrev) this.jumpQueued = true;
    this.jumpPrev = jump;
    return { inp: { left, right, jumpDown: this.jumpQueued, jumpHeld: jump }, any: left || right || jump };
  }

  /** True while at least one ad-offer button is on screen. */
  private offersShown(): boolean {
    return false;
  }

  /** R: instantly restart the attempt (no ad, no death counted) and start running right away. */
  private quickRestart(): void {
    if (this.entering || this.offersShown()) return;
    if (this.state !== 'play' && this.state !== 'ready') return;
    this.measurement.end(false, this.frames / 60, this.deaths, 'retry');
    if (this.state === 'play') platform.gameplayStop();
    void clip.stop();
    this.resetRunEffects();
    this.world.reset();
    this.acc = 0; this.frames = 0; this.jumpQueued = false; this.resumeMode = false;
    this.syncWorld(16);
    this.state = 'ready';
    this.beginPlay();
  }

  private beginPlay(): void {
    if (this.state !== 'ready' || this.entering || this.offersShown()) return;
    this.measurement.start(this.idx + 1);
    if (!this.resumeMode) this.achievementAttempt = { spring: false, key: false, gravity: false, portal: false };
    this.state = 'play';
    if (this.resumeMode) clip.resume();
    else clip.start(this.game.canvas, platform.native, callback => {
      this.game.events.on(Phaser.Core.Events.POST_RENDER, callback);
      return () => this.game.events.off(Phaser.Core.Events.POST_RENDER, callback);
    });
    this.resumeMode = false;
    this.tweens.killTweensOf(this.hint);
    this.tweens.add({ targets: this.hint, alpha: 0, duration: 400 });
    platform.gameplayStart();
  }

  update(_time: number, delta: number): void {
    this.runEffects?.update(delta);
    if (!this.has3DWorld && sceneryMotionEnabled(this.reducedMotion)) {
      this.grid.tilePositionX += delta * 0.003;
      this.grid.tilePositionY += delta * 0.0015;
    }
    const { inp, any } = this.entering ? { inp: { left: false, right: false, jumpDown: false, jumpHeld: false }, any: false } : this.readInput();

    if (this.state === 'ready' && any) this.beginPlay();
    this.controlGuide?.setVisible(this.state === 'ready');

    if (this.state === 'play') {
      this.acc += Math.min(delta, 50) / 1000;
      let first = true;
      while (this.acc >= DT) {
        this.acc -= DT;
        this.world.step({ ...inp, jumpDown: first ? inp.jumpDown : false });
        if (first) { this.jumpQueued = false; first = false; }
        this.frames++;
        this.processEvents();
        if (this.world.dead || this.world.won) break;
      }
      if (this.world.dead) this.onDeath();
      else if (this.world.won) this.onWin();
    } else if (this.state !== 'paused') {
      this.jumpQueued = false;
    }

    this.syncWorld(delta);
    if (THUMB_MODE) for (const o of this.children.list) { const d = (o as Phaser.GameObjects.Image).depth; if (d >= 30 && d <= 45) (o as Phaser.GameObjects.Image).setVisible(false); }
  }

  private processEvents(): void {
    const w = this.world;
    const ev = w.ev;
    for (let i = 0; i < ev.length; i += 2) {
      const code = ev[i], d = ev[i + 1];
      if (code === EV.SPRING) this.achievementAttempt.spring = true;
      if (code === EV.KEY) this.achievementAttempt.key = true;
      if (code === EV.FLIP && d === -1) this.achievementAttempt.gravity = true;
      if (code === EV.TELEPORT && w.cool > 0 && this.lv.portals.some(p => p.row * COLS + p.col === d)) this.achievementAttempt.portal = true;
      const cellX = (c: number) => (c % COLS) * TILE + TILE / 2;
      const cellY = (c: number) => Math.floor(c / COLS) * TILE + TILE / 2;
      this.events.emit('sim-feedback',code,d,w);
      switch (code) {
        case EV.SPRING: {
          haptics.tap(); audio.sfx('spring');this.express(.65,1.45);
          this.juiceRenderer?.kickAntenna(-w.face*3);this.juiceRenderer?.impact();
          {const spring=this.mechanismArt.find(m=>m.cell===d&&m.kind===KIND.SPRING);if(spring)this.studioEffects?.spring(spring.art,w.gdir);}
          const y=Math.floor(d/COLS)*TILE+(w.gdir===1?-2:TILE+2);
          this.ripple(cellX(d),y,COL.mint,1.1,true);this.burst(cellX(d),y,COL.mint,this.juiceRenderer?.hasPhysicalSparks?4:12,150);
          this.juiceRenderer?.emit(cellX(d),y,COL.mint,8,'spring');
          break;
        }
        case EV.KEY: {
          haptics.tap(); audio.sfx('key');
          this.juiceRenderer?.impact();
          const key = this.lv.keys[d];
          this.burst((key.col + 0.5) * TILE, (key.row + 0.5) * TILE, COL.yellow, 14, 160);
          if (NEON_POLISH.keyConfirmation) this.ripple((key.col + 0.5) * TILE, (key.row + 0.5) * TILE, 0xffdf66, 0.65);
          if (this.exitImg.visible) this.neonAccents?.collect((key.col + 0.5) * TILE, (key.row + 0.5) * TILE, this.reducedMotion);
          break;
        }
        case EV.JUMP:
          haptics.tap();
          audio.sfx('jump');this.express(.72,1.32);this.juiceRenderer?.kickAntenna(-w.face*2);
          this.puff(w.x + PW / 2, w.gdir === 1 ? w.y + PH : w.y, this.juiceRenderer?.hasPhysicalSparks?5:7, 0x9fb4ff);
          this.ripple(w.x + PW / 2, w.gdir === 1 ? w.y + PH : w.y, VISUAL.player, 0.6, true);
          this.radiance?.flash(w.x + PW / 2, w.gdir === 1 ? w.y + PH : w.y, VISUAL.player, 0.65);
          break;
        case EV.LAND:
          haptics.land(d);
          audio.sfx('land',d);this.express(1.1+.35*d,.95-.3*d);this.juiceRenderer?.kickAntenna(w.face*(1+d)*2);
          this.puff(w.x + PW / 2, w.gdir === 1 ? w.y + PH : w.y, 5, 0x9fb4ff);
          this.juiceRenderer?.emit(w.x+PW/2,(w.gdir===1?w.y+PH:w.y)-w.gdir*2,VISUAL.surface,2,'land');
          if (d > 0.15) this.ripple(w.x + PW / 2, w.gdir === 1 ? w.y + PH : w.y, VISUAL.player, 0.6 + Math.min(0.6, d), true);
          if (d > 0.3) this.radiance?.flash(w.x + PW / 2, w.gdir === 1 ? w.y + PH : w.y, VISUAL.player, 0.6 + d * 0.5);
          break;
        case EV.CRUMBLE_START:
          audio.sfx('crumble'); this.ripple(cellX(d), cellY(d), COL.orange, 0.65, true); break;
        case EV.CRUMBLE_GONE:
          audio.sfx('crumbleBreak');
          this.burst(cellX(d), cellY(d), COL.orange, 14, 160);
          break;
        case EV.POP: haptics.warn(); audio.sfx('pop');this.juiceRenderer?.attend(this.hsSprites[d]);this.shake(90,0.004);break;
        case EV.REVEAL: audio.sfx('reveal'); this.burst(cellX(d), cellY(d), COL.purple, 12, 120); break;
        case EV.TELEPORT:
          audio.sfx('teleport');
          if(!this.reducedMotion)this.runEffects?.pulse(VISUAL.state,.14);
          this.burst(cellX(d), cellY(d), COL.cyan, 22, 220);
          this.ripple(cellX(d), cellY(d), VISUAL.state, 1.4);
          this.radiance?.flash(cellX(d), cellY(d), VISUAL.state, 1.2);
          this.express(.4,1.6);
          break;
        case EV.FLIP:
          this.juiceRenderer?.kickAntenna(w.face*3);
          audio.sfx('flip');if(!this.reducedMotion)this.runEffects?.pulse(COL.purple,.16);
          this.radiance?.flash(w.x+PW/2,w.y+PH/2,COL.purple,.8);
          this.burst(w.x + PW / 2, w.y + PH / 2, COL.purple, 16, 200);
          break;
        case EV.REVERSE:
          audio.sfx('flip');
          if(!this.reducedMotion)this.runEffects?.pulse(COL.orange,.14);
          this.ripple(w.x+PW/2,w.y+PH/2,COL.orange,.85);
          break;
        case EV.RUN:
          haptics.bump(); audio.sfx('pop'); this.shake(120, 0.006);
          this.burst(this.lv.exit.x + TILE / 2, this.lv.exit.y + TILE / 2, VISUAL.goal, 18, 220);
          break;
        case EV.TRAP:
          haptics.warn(); audio.sfx('crumble'); this.ripple(cellX(d), cellY(d), COL.orange, 0.55, true); break;
        case EV.ZFIRE: haptics.warn(); audio.sfx('pop'); break;
        case EV.TRIP: {
          haptics.bump();
          // the fake finish: announce it, then the floor goes
          if (this.lv.kdoors.length) {
            audio.sfx('win');
            const msg = text(this, W / 2, 230, t('theEnd'), 64, '#ffffff', '#ffd23f').setDepth(35).setScale(0.6);
            this.tweens.add({ targets: msg, scale: 1, duration: 240, ease: 'Back.easeOut' });
            this.tweens.add({ targets: msg, alpha: 0, delay: 1100, duration: 400, onComplete: () => msg.destroy() });
          } else {
            this.shake(220, 0.006);
            audio.sfx('thud');
          }
          break;
        }
        case EV.FALL_START: audio.sfx('fall');this.juiceRenderer?.attend(this.fallerSprites[d]);break;
        case EV.FALL_LAND:
          audio.sfx('thud'); this.shake(160, 0.008);
          this.burst(this.lv.fallers[d].col * TILE + TILE / 2, (this.lv.fallers[d].row + 1) * TILE + this.world.fy[d], COL.cyan, 16, 200);
          break;
        default: break;
      }
    }
    ev.length = 0;
  }

  private trackFx<T extends Phaser.GameObjects.GameObject>(object:T):T {
    this.runFx.add(object);object.once('destroy',()=>this.runFx.delete(object));return object;
  }
  private runLater(delay:number,callback:(isCurrent:()=>boolean)=>unknown):Phaser.Time.TimerEvent {
    const epoch=this.effectEpoch;
    const isCurrent=()=>this.alive&&epoch===this.effectEpoch;
    const timer=this.time.delayedCall(delay,()=>{this.runTimers.delete(timer);if(isCurrent())void callback(isCurrent);});
    this.runTimers.add(timer);return timer;
  }
  private resetRunEffects():void {
    this.dressing?.reset();
    this.effectEpoch++;this.runTimers.forEach(timer=>timer.remove(false));this.runTimers.clear();
    for(const fx of this.runFx){this.tweens.killTweensOf(fx);fx.destroy();}this.runFx.clear();
    this.runEffects?.reset();this.radiance?.reset();
    this.neonAccents?.reset();
    this.studioEffects?.reset();
    this.juiceRenderer?.reset();
    const required=this.lv.stage.exitMask<0?this.lv.allKeys:this.lv.stage.exitMask;
    this.exitWasUnlocked = required===0;
    if(this.wake?.scene)this.wake.killAll();if(this.trail?.scene)this.trail.killAll();
    this.activeFx.bursts=0;this.activeFx.puffs=0;this.activeFx.rings=0;this.cameras.main?.resetFX();audio.stopEffects();
    this.sx=1;this.sy=1;
  }

  private puff(x: number, y: number, n: number, tint: number): void {
    this.runEffects?.puff(x,y,n,tint,this.world.gdir);
  }

  private express(sx:number,sy:number):void {
    this.sx=sx;this.sy=sy;this.juiceRenderer?.kickPose();
  }

  private shake(duration: number, intensity: number): void {
    if (artPreferences().shakeScale>0) this.cameras.main.shake(duration, intensity*artPreferences().shakeScale);
  }

  private burst(x: number, y: number, tint: number, n: number, speed: number): void {
    this.runEffects?.burst(x,y,tint,n,speed);
  }

  private ripple(x: number, y: number, tint: number, size: number, flat = false): void {
    this.runEffects?.ripple(x,y,tint,size,flat);
  }

  // ------------------------------------------------------------------ rendering
  private syncWorld(delta: number): void {
    this.juiceRenderer?.beginFrame(delta);
    const w = this.world, lv = this.lv;
    const pcx = w.x + PW / 2, pcy = w.y + PH / 2;
    const rescueHint=!THUMB_MODE&&w.rescueReady()&&!w.dead&&!w.won&&pcx>=lv.challenge.rescueFloor!.minCol*TILE;
    if(this.hint&&rescueHint!==this.rescueHintShown){
      this.rescueHintShown=rescueHint;
      if(rescueHint)this.setHint(this.meta.hint[lang]);
      else {this.tweens.killTweensOf(this.hint);this.hint.setAlpha(0);}
    }

    const required=lv.stage.exitMask<0?lv.allKeys:lv.stage.exitMask;
    const unlocked = (w.keyMask&required)===required;
    // Key completion gets a distinct local confirmation. Reset never masquerades as a pickup.
    if (NEON_POLISH.keyConfirmation && unlocked && !this.exitWasUnlocked && w.keyMask !== 0 && this.exitImg.visible) {
      this.studioEffects?.pulseGoal();
      this.ripple(this.exitImg.x, this.exitImg.y, VISUAL.goal, 1.15);
      if (!this.reducedMotion) this.radiance?.flash(this.exitImg.x, this.exitImg.y, VISUAL.goal, 0.85);
    }
    this.exitWasUnlocked = unlocked;
    if (!this.has3DWorld) this.mechanismArt.forEach(({ art, cell, kind }) => {
      if (kind === KIND.GATE) { const open=w.gateOpenAt(cell);art.setVisible(!open); this.cellSprites.get(cell)?.setVisible(!open); }
      if(kind===KIND.BELT){const binding=lv.stage.bindingAt[cell];const dir=binding>=0&&w.stage.belts[binding]?w.stage.belts[binding]:lv.belt[cell];art.setScale(dir/lv.belt[cell],1).setX((cell%COLS)*TILE+(dir===lv.belt[cell]?0:TILE));}
    });
    if (!this.has3DWorld) this.keyArt.forEach((art, index) => {
      art.setVisible(!(w.keyMask & (1 << index)));
      art.setY((lv.keys[index].row + 0.5) * TILE + Math.sin(w.t / 14 + index) * 3);
    });
    // Text.setColor re-rasterizes Phaser text even when the color is unchanged.
    // Keys only change on collection/reset, so keep the canvas/texture untouched otherwise.
    if (this.exitLock && this.exitDrawKeys!==w.keyMask) {
      this.exitDrawKeys=w.keyMask;
      const count = lv.keys.reduce((n, _, i) => n + +!!((w.keyMask&required)&(1<<i)), 0);
      const total=lv.keys.reduce((n,_,i)=>n+ +!!(required&(1<<i)),0);
      this.exitLock.setText(`${count}/${total}`).setColor(unlocked ? '#63ffbd' : '#ffdf66');
      this.exitImg.setTint(unlocked ? 0xffffff : 0xaba58a);
    }
    this.laserArt.forEach((art, index) => {
      const phase = w.laserPhaseAt(index);
      const active = w.laserActiveAt(index), enabled=w.laserEnabledAt(index);
      const warning = enabled && !active && phase >= w.laserSafeAt(index) - w.laserWarningAt(index);
      // Preserve exact warning ticks while reusing unchanged Graphics commands.
      const progress=warning?Phaser.Math.Clamp((phase-(w.laserSafeAt(index)-w.laserWarningAt(index)))/Math.max(1,w.laserWarningAt(index)),0,1):0;
      const step=NEON_POLISH.progressiveWarnings?Math.floor(progress*NEON_POLISH.warningSteps):0;
      const state=active?10:warning?NEON_POLISH.progressiveWarnings?1+step:1+Math.floor(w.t/5)%2:0;
      const previous=this.laserDrawStates[index];
      const audible=Math.abs(art.x+TILE/2-pcx)<=SFX_TUNING.laserRangeX&&Math.abs(art.y+TILE/2-pcy)<=SFX_TUNING.laserRangeY;
      if(this.state==='play'&&previous>=0&&audible){
        if(warning&&previous===0)audio.sfx('laserWarn');
        else if(active&&previous!==10)audio.sfx('laserFire');
      }
      if(this.laserDrawStates[index]===state)return;
      this.laserDrawStates[index]=state;
      if (this.has3DWorld) return;
      art.clear().fillStyle(0x6b87a0).fillRect(9, 0, 22, 5).fillRect(9, 35, 22, 5);
      if (active && NEON_POLISH.progressiveWarnings) art.lineStyle(15, 0xff526e, 0.14).lineBetween(20, 5, 20, 35);
      art.lineStyle(active ? 8 : 3, active ? 0xff526e : warning ? 0xffca7b : 0x91aecb, active ? 1 : warning ? NEON_POLISH.progressiveWarnings?0.55+step*0.07:0.9 : 0.75);
      if(active||warning)art.lineBetween(20, 5, 20, 35);
      else for(let y=6;y<34;y+=8)art.lineBetween(20,y,20,y+4);
      if (active) art.lineStyle(2, 0xffffff).lineBetween(20, 5, 20, 35);
      if (warning && NEON_POLISH.progressiveWarnings) {
        art.fillStyle(0xffca7b).fillCircle(20,3,3+step*0.2);
        // Closing brackets reinforce phase without a blinking or expanding lethal beam.
        const gap=9-step;
        art.lineStyle(1,0xffdfab,0.55+step*0.07).lineBetween(20-gap,10,20-gap,30).lineBetween(20+gap,10,20+gap,30);
      }
      else if (warning) art.fillStyle(0xffca7b,Math.floor(w.t/5)%2?1:0.25).fillCircle(20,3,4);
    });

    if (!this.has3DWorld) this.syncLegacyWorld(delta, pcx, pcy);

    // flying spikes: warning flash at the edge they come from, then the spike itself
    lv.zspikes.forEach((z, k) => {
      const zi = this.zSprites[k];
      const t0 = w.zt[k];
      const warn = t0 >= 0 && t0 < Z_WARN;
      const edgeX = z.dir < 0 ? W - 36 : 36;
      const progress=Phaser.Math.Clamp(t0/Z_WARN,0,1);
      const view=this.cameras.main.worldView;
      const markerX=Phaser.Math.Clamp(edgeX,view.left+28,view.right-28);
      zi.warn.setPosition(markerX, z.row * TILE + 26).setVisible(warn).setAlpha(NEON_POLISH.progressiveWarnings?0.7+0.3*progress:Math.floor(t0/4)%2?1:0.4);
      if (this.has3DWorld) return;
      zi.lane.setVisible(warn).setAlpha(NEON_POLISH.progressiveWarnings?0.45+0.55*progress:0.65+0.35*Math.sin(t0*0.5)**2);
      zi.spike.setVisible(t0 >= Z_WARN).setPosition(zX(z.dir, Math.max(t0, 0)) + 18, z.row * TILE + 26);
      if (t0 < Z_WARN) zi.spike.setVisible(false);
    });

    // reverse-controls banner
    if (w.rev !== this.lastRev) {
      this.lastRev = w.rev;
      this.revText.setText(w.rev ? `⇄  ${t('controlsReversed')}` : '');
      this.tweens.killTweensOf(this.revText);
      this.revText.setAlpha(w.rev ? 1 : 0);
    }

    this.syncPlayer(delta);
    this.studioEffects?.update(delta);
    this.neonAccents?.update(delta,this.exitImg.x,this.exitImg.y);
    if (this.state === 'play' && !w.dead && !w.won) {
      this.neonAccents?.sample(this.player,this.exitImg,!w.onGround&&Math.abs(w.vy)>NEON_POLISH.launchSpeed,
        w.runStage>0&&w.runT<RUN_FRAMES,this.reducedMotion);
    }
    this.radiance?.update(delta);
    this.juiceRenderer?.render();
    this.layoutGoalLabel();
  }

  private syncLegacyWorld(delta: number, pcx: number, pcy: number): void {
    const w = this.world, lv = this.lv;
    // dynamic cells
    this.cellSprites.forEach((img, i) => {
      const k = lv.kind[i];
      const bx = (i % COLS) * TILE + TILE / 2, by = Math.floor(i / COLS) * TILE + TILE / 2;
      if (k === KIND.CRUMBLE) {
        const c = w.crumble[i];
        if (c >= 9999) img.setVisible(false);
        else {
          img.setVisible(true);
          if (c >= 0) img.setPosition(bx + Math.sin(c * 2.2) * 2.5, by + (c / 20) * 3).setAlpha(1 - (c / 20) * 0.5);
          else img.setPosition(bx, by).setAlpha(1);
        }
      } else if (k === KIND.GHOST) {
        // shimmer always; flicker + jitter harder as the player approaches
        const near = Math.abs(bx - pcx) < 150 && Math.abs(by - pcy) < 150;
        const ph = this.time.now / 1000 + i;
        let a = 0.88 + Math.sin(ph * 3) * 0.07;
        if (near && Math.floor(this.time.now / 70 + i) % 5 === 0) a = 0.45;
        img.setAlpha(a).setPosition(bx + (near ? Math.sin(this.time.now / 25 + i) * 1.2 : 0), by);
      } else if (k === KIND.HIDDEN) {
        const target = this.reveal[i] ? 1 : 0.05 + 0.03 * Math.sin(this.time.now / 400 + i);
        img.setAlpha(img.alpha + (target - img.alpha) * Math.min(1, delta / 90));
      } else if (k === KIND.DISAP) {
        const phase = (w.t + lv.disapPhase[i]) % DISAP_PERIOD;
        const vis = phase < DISAP_VISIBLE;
        let a = vis ? 1 : 0.08;
        if (vis && phase > DISAP_VISIBLE - 28) a = Math.floor(phase / 4) % 2 ? 0.35 : 1;
        if (!vis && phase > DISAP_PERIOD - 14) a = 0.3;
        img.setAlpha(a);
      }
    });

    // falling blocks
    lv.fallers.forEach((f, k) => {
      const img = this.fallerSprites[k];
      if (!img) return;
      const st = w.fstate[k];
      img.setVisible(st !== 2);
      img.setY(f.row * TILE + TILE / 2 + w.fy[k]);
      // tremble when the player walks near, before it actually drops
      const fx = f.col * TILE + TILE / 2;
      const near = st === 0 && Math.abs(pcx - fx) < 150 && pcy > (f.row + 1) * TILE;
      img.setX(fx + (near ? Math.sin(this.time.now / 22) * 1.6 : 0));
      if (st === 1) img.setTint(0xff9aa5); else img.clearTint();
    });

    // fleeing exit: hops from its start cell to the destination, arcing over the player's head
    if (lv.runDest.length) {
      const st = w.runStage;
      const from = st <= 1 ? lv.exit : lv.runDest[st - 2];
      const to = st === 0 ? lv.exit : lv.runDest[st - 1];
      const moving = st > 0 && w.runT < RUN_FRAMES;
      const p = st === 0 ? 0 : Math.min(1, w.runT / RUN_FRAMES);
      const ease = 1 - (1 - p) * (1 - p);
      const x = from.x + TILE / 2 + (to.x - from.x) * ease;
      const y = from.y + TILE / 2 + (to.y - from.y) * ease - Math.sin(p * Math.PI) * 90;
      const restX = to.x + TILE / 2;
      const wobble = !moving && st < lv.runDest.length && Math.abs(pcx - restX) < 220 ? Math.sin(this.time.now / 30) * 1.2 : 0;
      this.exitImg.setPosition(x + wobble, y).setAngle(moving ? p * 360 : 0);
      this.exitGlow.setPosition(x, y);
    }

    // trapdoors / tripwire floor: shake just before they go, then vanish
    lv.trapCells.forEach((i) => {
      const img = this.cellSprites.get(i);
      if (!img) return;
      const tt = w.trapT[i], d = lv.trapDelay[i];
      const bx = (i % COLS) * TILE + TILE / 2, by = Math.floor(i / COLS) * TILE + TILE / 2;
      img.setVisible(tt < d).setPosition(bx + (tt > 0 ? Math.sin(tt * 3.1) * 2.4 : 0), by + (tt > 0 ? tt * 0.6 : 0));
    });
    lv.qCells.forEach((i) => {
      const img = this.cellSprites.get(i);
      if (!img) return;
      const d = qDelay(lv.qMode[i], i % COLS);
      const bx = (i % COLS) * TILE + TILE / 2, by = Math.floor(i / COLS) * TILE + TILE / 2;
      const elapsed=w.tripElapsedAt(i);
      const shaking = i!==w.rescueCell && elapsed >= 0 && elapsed < d && elapsed > d - 12;
      img.setVisible(w.solid(i%COLS,Math.floor(i/COLS))).setTint(i===w.rescueCell?0x71ffff:0xffffff).setPosition(bx + (shaking ? Math.sin(w.t * 2.7) * 2.2 : 0), by);
    });

    // a level with a fake finish hides its real door until the floor goes (it appears as you fall)
    if (lv.kdoors.length) {
      const shown = w.tripped >= 0;
      this.exitImg.setVisible(shown); this.exitGlow.setVisible(shown);
    }

    // tripwire doors fade once tripped
    this.kSprites.forEach((s) => s.setAlpha(w.tripped >= 0 ? Math.max(0, 1 - w.tripped / 20) : 1));

    // fake exits: a nervous twitch when the player is near
    lv.fakes.forEach((f, k) => {
      const near = Math.abs(pcx - (f.x + TILE / 2)) < 130;
      this.fakeSprites[k].setX(f.x + TILE / 2 + (near ? Math.sin(this.time.now / 40) * 1.4 : 0))
        .setAlpha(near && Math.floor(this.time.now / 90) % 4 === 0 ? 0.6 : 1);
    });

    // popping spikes
    lv.hspikes.forEach((hs, k) => {
      const s = w.hspike[k];
      const img = this.hsSprites[k];
      if (s < 0) {
        // faint hairline tip + flicker as a tell when the player is close
        const near = Math.abs(pcx - (hs.col * TILE + TILE / 2)) < 170;
        img.setAlpha(near ? 0.1 + 0.1 * Math.abs(Math.sin(this.time.now / 90)) : 0.05).setScale(1, 0.12);
        img.setY(hs.row * TILE + TILE / 2 + (hs.flip ? -1 : 1) * 17);
        return;
      }
      const p = Math.min(1, s / HS_ARM);
      img.setAlpha(1).setScale(1, 0.2 + 0.8 * p);
      img.setY(hs.row * TILE + TILE / 2 + (hs.flip ? -1 : 1) * (1 - p) * 14);
    });

    // saws
    lv.movers.forEach((m, k) => {
      const x = moverX(m.col, w.t) + 14;
      const img = this.moverSprites[k];
      img.setX(x);
      (img.getData('glow') as Phaser.GameObjects.Image).setX(x);
    });

    // zone icons
    const tt = this.time.now / 1000;
    for (const zi of this.zoneIcons) {
      if (zi.zone.type === 'g') {
        const span = 70, off = (tt * 36) % span;
        const y = zi.baseY - off;
        const top = zi.zone.r0 * TILE;
        zi.img.setY(y < top + 4 ? y + (zi.zone.r1 - zi.zone.r0 + 1) * TILE : y);
        zi.img.setAlpha(0.18 + 0.2 * Math.abs(Math.sin(tt * 2 + zi.baseX)));
      } else {
        zi.img.setAlpha(0.15 + 0.2 * Math.abs(Math.sin(tt * 2.4 + zi.baseX * 0.02)));
      }
      // Keep animated field symbols out of the goal and its attached key count.
      // Follow the displayed door so this also works during a fleeing goal hop.
      zi.img.setVisible(!(Math.abs(zi.img.x-this.exitImg.x)<80&&zi.img.y>this.exitImg.y-90&&zi.img.y<this.exitImg.y+35));
    }
  }

  private layoutGoalLabel():void {
    if(!this.exitLock)return;
    // Stay on the floor face below the doorway. No HUD avoidance, camera clamp,
    // bounding-box rotation or idle door wobble may switch the label's anchor.
    const goal=goalPose(this.world),x=goal.x*TILE,y=H-goal.y*TILE+20;
    this.exitLock.setPosition(x,y);
    this.exitKeyIcon?.setPosition(x-31,y+2);
  }

  private syncPlayer(delta: number): void {
    const w = this.world;
    const cx = w.x + PW / 2, cy = w.y + PH / 2;
    this.cameraTarget.x=cx;this.cameraTarget.y=cy;
    if (this.has3DWorld) return;
    if(this.juiceRenderer){
      this.juiceRenderer.pose(this.sx,this.sy);this.sx=this.juiceRenderer.stretchX.value;this.sy=this.juiceRenderer.stretchY.value;
      this.juiceRenderer.robot();
    }else{
      this.sx+=(1-this.sx)*Math.min(1,delta/90);this.sy+=(1-this.sy)*Math.min(1,delta/90);
    }
    const pose=writePlayerPose(this.playerPose,w,this.sx,this.sy);
    this.player.setPosition(pose.x,pose.y).setScale(pose.scaleX,pose.scaleY).setAngle(pose.angle);
    this.player.setVisible(!w.dead);
    this.contact.setPosition(cx, w.gdir === 1 ? w.y + PH : w.y).setVisible(!w.dead && w.onGround);
    const energy = 0.9 + 0.1 * Math.sin(this.time.now / 240);
    this.aura.setPosition(cx, cy).setVisible(!w.dead).setScale(0.3 * energy).setAlpha(0.2);
    this.footLight.setPosition(cx, w.gdir === 1 ? w.y + PH : w.y).setVisible(!w.dead && w.onGround)
      .setScale(0.2 * energy, 0.22).setAlpha(0.35);
    if (this.state === 'play' && !w.dead && (Math.abs(w.vx) > 180 || Math.abs(w.vy) > 200) && this.time.now - this.lastWake > 42) {
      this.wake.emitParticleAt(cx - w.face * 10, cy + 3, 1);
      this.lastWake = this.time.now;
    }
    const look = this.juiceRenderer?.lookX??w.face*1.6;
    this.eyes[0].setX(-6 + look); this.eyes[1].setX(6 + look);
    this.eyes[0].setY(-1+(this.juiceRenderer?.lookY??(w.vy*w.gdir<-50?-1.5:w.vy*w.gdir>200?1.5:0)));
    this.eyes[1].setY(this.eyes[0].y);
    const falling = w.vy * w.gdir > 200;
    // Render-only expressions use scene time, so pausing and gravity reversal stay coherent.
    const surprise=this.juiceRenderer?.surprised;
    const blink = !surprise&&!falling && this.time.now % 3400 < 120;
    for (const eye of this.eyes) eye.setScale(surprise?1.1:1,blink?.18:surprise?1.25:falling?1.15:1);
    this.mouth.setTexture(falling ? 'mouth_fall' : 'mouth').setX(look * 0.5);
    if (this.state === 'play' && Math.abs(w.vx) > 150 && w.onGround && this.frames % 3 === 0) {
      this.trail.emitParticleAt(cx - w.face * 8, w.gdir === 1 ? w.y + PH - 4 : w.y + 4, 1);
    }
  }

  // ------------------------------------------------------------------ death / win
  private onDeath(): void {
    if (this.state !== 'play') return;
    this.state = 'dead';
    platform.gameplayStop();
    this.deaths++;
    this.measurement.end(false, this.frames / 60, this.deaths, this.world.deathCause);
    this.deathText.setText(`${t('deaths')}: ${this.deaths}`);
    audio.sfx('die');
    haptics.death();
    const w = this.world;
    this.shake(180, 0.006);
    // A void fall has no collision; reserve the sharp red impact for actual hazards.
    const impact = w.deathCause !== 'fall' && w.deathCause !== 'void';
    this.endCeremony(false, impact);
    this.ripple(w.x + PW / 2, w.y + PH / 2, impact ? VISUAL.danger : VISUAL.state, impact ? 1.4 : 0.85);
    this.radiance?.flash(w.x + PW / 2, w.y + PH / 2, impact ? VISUAL.danger : VISUAL.state, 1.15);
    this.burst(w.x + PW / 2, w.y + PH / 2, COL.mint,this.juiceRenderer?.hasPhysicalSparks&&impact?12:24,340);
    if(impact)this.juiceRenderer?.impact();
    if(impact)this.juiceRenderer?.emit(w.x+PW/2,w.y+PH/2,COL.mint,12,'impact');
    this.burst(w.x + PW / 2, w.y + PH / 2, impact ? COL.red : COL.purple, 12, 200);
    this.syncWorld(0);

    // short-form moment: slow-mo + a taunt that names what just killed you (this is what ends up in the clip)
    const taunt = this.trackFx(text(this, W / 2, 190, this.tauntFor(w.deathCause), 52, '#ffb3dc', '#ff3da6').setDepth(35));
    if (!this.reducedMotion) {
      taunt.setScale(0.8);
      this.tweens.add({ targets: taunt, scale: 1, duration: 120, ease: 'Back.easeOut' });
    }
    this.time.timeScale = 0.35; this.tweens.timeScale = 0.35;
    this.runLater(190, (isCurrent) => {          // ~0.55s of real time at 0.35x: quick respawn, still a readable beat
      void (async () => {
        this.time.timeScale = 1; this.tweens.timeScale = 1;
        taunt.destroy();
        this.ceremony?.destroy(); this.ceremony = undefined;
        const stopped = clip.stop();  // end the clip here, before any ad break or restart screen
        if (!isCurrent()) return;
        this.leaveTombstone();
        const trouble = this.deaths >= TROUBLE_PANEL_EVERY && this.deaths % TROUBLE_PANEL_EVERY === 0;
        if (trouble) {
          await stopped;              // the clip must be ready before the panel offers it
          if (!isCurrent()) return;
          this.showTroublePanel();
        } else {
          void this.restart(true);
        }
      })();
    });
  }

  /** A death on solid ground leaves a tombstone you can stand on next time (cap: meta.tombs per level). */
  private leaveTombstone(): void {
    const w = this.world, lv = this.lv;
    if (w.deathCause === 'void' || this.meta.tombs <= 0) return;
    const candidate=w.tombCell();if(candidate<0)return;
    const c=candidate%COLS,r=Math.floor(candidate/COLS);
    if (r < 1 || r > 16 || c < 1 || c > COLS - 2) return;
    const i = r * COLS + c;
    if (this.tomb[i] || lv.kind[i] !== KIND.NONE) return;
    const hasSpike = lv.spikes.some((s) => Math.floor(s.x / TILE) === c && Math.floor(s.y / TILE) === r)
      || lv.hspikes.some((h) => h.col === c && h.row === r);
    if (!w.solid(c, r + 1) && !hasSpike) return;                  // no bridges out of thin air
    const cellRect = { x: c * TILE, y: r * TILE, w: TILE, h: TILE };
    const hit = (b: { x: number; y: number; w: number; h: number }) =>
      cellRect.x < b.x + b.w && cellRect.x + cellRect.w > b.x && cellRect.y < b.y + b.h && cellRect.y + cellRect.h > b.y;
    if (hit(lv.exit) || lv.runDest.some(hit) || lv.kdoors.some(hit) || lv.backDoors.some(hit)) return;
    const sx = Math.floor(lv.start.x / TILE), sy = Math.floor((lv.start.y + PH - 1) / TILE);
    if (Math.abs(c - sx) <= 1 && r === sy) return;                // never entomb the spawn point
    this.tomb[i] = 1;
    this.tombOrder.push(i);
    const img = this.add.image(c * TILE + TILE / 2, r * TILE + TILE / 2 - 24, 'tomb').setDepth(6).setAlpha(0);
    this.tweens.add({ targets: img, y: r * TILE + TILE / 2, alpha: 1, duration: 260, ease: 'Bounce.easeOut' });
    this.tombSprites.set(i, img);
    haptics.thud();
    this.burst(c * TILE + TILE / 2, r * TILE + TILE / 2, 0xaab4ff, 10, 140);
    this.tombsMade++;
    if (this.tombOrder.length > this.meta.tombs) {
      const old = this.tombOrder.shift()!;
      this.tomb[old] = 0;
      const o = this.tombSprites.get(old);
      if (o) { this.tweens.add({ targets: o, alpha: 0, duration: 300, onComplete: () => o.destroy() }); this.tombSprites.delete(old); }
    }
    const msg = text(this, W / 2, 300, t('tombLeft'), 24, '#cfd8ff', '#8f99d6').setDepth(35);
    this.tweens.add({ targets: msg, alpha: 0, delay: 900, duration: 300, onComplete: () => msg.destroy() });
  }

  private tauntFor(cause: string): string {
    switch (cause) {
      case 'spike': return t('tauntSpike');
      case 'saw': return t('tauntSaw');
      case 'crush': return t('tauntCrush');
      case 'fake': return t('tauntFake');
      default: return t('tauntVoid');
    }
  }

  private async saveClip(): Promise<void> {
    const msg = t(this.tombsMade > 0 ? 'shareTextTomb' : 'shareText')
      .replace('{n}', String(this.deaths)).replace('{k}', String(this.tombsMade)).replace('{lv}', this.meta.name[lang]);
    const r = await clip.save(`neon-trickster-level${this.idx + 1}`, msg);
    if (!this.alive) return;
    const toast = text(this, W / 2, H - 90, r === 'fail' ? t('clipFail') : t('clipDone'), 26, '#ffffff', r === 'fail' ? '#ff4d5e' : '#38ff9c').setDepth(50);
    this.tweens.add({ targets: toast, alpha: 0, delay: 1400, duration: 500, onComplete: () => toast.destroy() });
  }

  private clipButton(): { label: string; color: number; fn: () => void; video?: boolean }[] {
    return clip.supported && clip.has ? [{ label: t('clipSave'), color: COL.mint, video: true, fn: () => void this.saveClip() }] : [];
  }

  private async restart(afterDeath = false, noAd = false): Promise<void> {
    if (!this.alive) return;
    this.measurement.end(false, this.frames / 60, this.deaths, 'retry');
    const epoch=this.effectEpoch;
    this.hidePanel();
    this.state = 'break';
    await Promise.resolve();
    if (!this.alive||epoch!==this.effectEpoch) return;
    this.resetRunEffects();
    this.world.reset();
    this.acc = 0; this.frames = 0; this.jumpQueued = false;
    this.syncWorld(16);
    this.state = 'ready';
    this.setHint(this.resumeMode ? t('resumeHint') : t('startHint'), true);
  }

  private onWin(): void {
    if (this.state !== 'play') return;
    this.measurement.end(true, this.frames / 60, this.deaths, 'complete');
    trackScreen('complete');
    this.state = 'win';
    this.dressing?.celebrate(this.world.won);
    haptics.win();
    platform.gameplayStop();
    audio.sfx('win');
    const w = this.world;
    this.ripple(w.x + PW / 2, w.y + PH / 2, VISUAL.goal, 2.5);
    this.radiance?.flash(w.x + PW / 2, w.y + PH / 2, VISUAL.goal, 2.1, true);
    this.endCeremony(true);
    for (let i = 0; !this.has3DWorld && i < 4; i++) {
      this.runLater(i * 140, () => {
        if (!this.alive) return;
        this.burst(w.x + PW / 2 + Phaser.Math.Between(-60, 60), w.y + Phaser.Math.Between(-70, 0), [VISUAL.goal, VISUAL.player, VISUAL.goal, 0xfff1ce][i], 18, 240);
        if (i === 2) this.radiance?.flash(w.x + PW / 2, w.y + PH / 2 - 45, VISUAL.goal, 1.3, true);
      });
    }
    const secs = this.frames / 60;
    if(!this.previewContent){
    const best = save.bestDeaths[this.idx];
    if (best === undefined || this.deaths < best) save.bestDeaths[this.idx] = this.deaths;
    const bt = save.bestTime[this.idx];
    if (bt === undefined || secs < bt) save.bestTime[this.idx] = secs;
    save.unlocked = Math.max(save.unlocked, Math.min(this.idx + 1, LEVELS.length - 1));
    gameCenter.record({
      ...this.achievementAttempt,
      fleeingExit: this.lv.runDest.length > 0,
      fakeExit: this.lv.fakes.length > 0 && this.deaths === 0,
    });
    void gameCenter.sync();
    persist();
    }

    const last = this.idx >= LEVELS.length + (this.previewContent?UPCOMING_LEVELS.length:0) - 1;
    this.runLater(CLEAR.hold, async (isCurrent) => {
      await clip.stop();
      if (!isCurrent()) return;
      this.ceremony?.destroy(); this.ceremony = undefined;
      this.showPanel(t('complete'), [`${t('time')}: ${secs.toFixed(1)}s     ${t('deaths')}: ${this.deaths}`, this.tombsMade > 0 ? `${t('tombs')}: ${this.tombsMade}` : '', last && !fiveStagePreview ? t('more') : ''], [
        last
          ? { label: t('menu'), color: COL.cyan, fn: () => this.toMenu() }
          : { label: t('next'), color: 0x39ffa2, primary: true, fn: () => void this.goNext(this.idx + 1) },
        { label: t('replay'), color: COL.yellow, fn: () => void this.replay() },
        ...this.clipButton(),
        ...(last ? [] : [{ label: t('menu'), color: COL.cyan, fn: () => this.toMenu() }]),
      ]);
    });
  }

  /** Screen-space ceremony is disposable and never writes World state or the camera transform. */
  private endCeremony(won: boolean, impact = true): void {
    this.ceremony?.destroy();
    const tint = won ? VISUAL.goal : impact ? VISUAL.danger : VISUAL.state;
    const c = this.add.container(0, 0).setDepth(34).setName('end-ceremony');
    this.ceremony = c;
    if (won) {
      this.animateClear(c, tint);
      return;
    }
    const label = text(this, W / 2, 122, t('retry'), 44, '#ffd7f6');
    if (label.width > W - 100) label.setScale((W - 100) / label.width);
    c.add(label);
    if (this.reducedMotion) return;
    // Failure fragments break apart behind the retry label.
    const cx = Phaser.Math.Clamp(this.world.x + PW / 2, 60, W - 60);
    const cy = Phaser.Math.Clamp(this.world.y + PH / 2, 100, H - 75);
    const count = 12;
    for (let i = 0; i < count; i++) {
      const angle = i / count * Math.PI * 2;
      const bit = this.add.rectangle(cx, cy, 12, 4, i % 3 ? tint : 0xe6faff)
        .setRotation(angle).setAlpha(0.9);
      c.add(bit);
      const distance = 75 + (i % 3) * 35;
      this.tweens.add({ targets: bit, x: cx + Math.cos(angle) * distance,
        y: cy + Math.sin(angle) * distance + 25, rotation: angle - 1,
        alpha: 0, duration: 180, ease: 'Cubic.easeOut' });
    }
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 45 });
  }

  private animateClear(c: Phaser.GameObjects.Container, tint: number): void {
    const x = W / 2, y = VIEW_HEIGHT / 2;
    const label = text(this, x, y, t('complete'), CLEAR.size, '#ecfff8', '#79eac7')
      .setName('clear-title').setShadow(0, 4, '#082b26', 12, true, true);
    const fit = Math.min(1, (W - 120) / label.width);
    c.add(label.setScale(fit));
    if (this.reducedMotion || !artPreferences().enhancedEffects) return;

    label.setAlpha(0).setScale(fit * 0.86).setY(y + CLEAR.rise);
    this.tweens.add({ targets: label, y, alpha: 1, scale: fit, duration: CLEAR.reveal, ease: 'Cubic.easeOut' });
    for (let i = 0; i < CLEAR.sparks; i++) {
      const angle = i / CLEAR.sparks * Math.PI * 2;
      const radius = 112 + (i % 4) * 32;
      const spark = this.add.rectangle(x + Math.cos(angle) * 54, y + Math.sin(angle) * 24,
        i % 3 ? 4 : 7, i % 3 ? 4 : 7, i % 3 ? tint : 0xffebbc)
        .setRotation(angle).setAlpha(0.68);
      c.addAt(spark, 0);
      this.tweens.add({ targets: spark, x: x + Math.cos(angle) * radius * 1.6,
        y: y + Math.sin(angle) * radius * 0.58 - CLEAR.rise, rotation: angle + 1,
        alpha: 0, duration: CLEAR.reveal + CLEAR.settle, delay: i % 4 * 24, ease: 'Cubic.easeOut' });
    }
  }

  private showTroublePanel(): void {
    this.state = 'panel';
    this.showPanel(t('tough'), [`${t('deaths')}: ${this.deaths}`], [
      { label: t('retry'), color: COL.green, primary:true, fn: () => void this.restart(true) },
      ...this.clipButton(),
      { label: t('menu'), color: COL.cyan, fn: () => this.toMenu() },
    ]);
  }

  private async goNext(i: number): Promise<void> {
    if (this.state === 'break') return;
    const epoch=this.effectEpoch;
    this.hidePanel();
    this.state = 'break';
    await Promise.resolve();
    if (!this.alive||epoch!==this.effectEpoch) return;
    this.transitionToStage(i);
  }

  private async replay(): Promise<void> {
    this.measurement.end(false, this.frames / 60, this.deaths, 'retry');
    this.deaths = 0; this.tombsMade = 0;
    this.tomb.fill(0); this.tombOrder = [];
    this.tombSprites.forEach((s) => s.destroy()); this.tombSprites.clear();
    this.reveal.fill(0);this.peeked=false;this.peekGraphics?.destroy();this.peekGraphics=undefined;this.offersDismissed=false;
    this.deathText.setText(`${t('deaths')}: 0`);
    this.world.won = false;
    await this.restart();
  }

  private toMenu(): void {
    this.hidePanel();
    this.state = 'break';
    this.scene.start('Menu');
  }

  // ------------------------------------------------------------------ pause + panels
  private pause(): void {
    if (this.state !== 'play') return;
    trackScreen('pause');
    this.state = 'paused';
    this.resetTouch();
    this.jumpQueued = false; this.jumpPrev = false;
    this.input.keyboard?.resetKeys();
    clip.pause();
    platform.gameplayStop();
    this.showPanel(t('paused'), [], [
      { label: t('resume'), color: COL.green, primary:true, fn: () => void this.resume() },
      { label: t('restart'), color: COL.yellow, fn: () => { this.resumeMode = false; void this.replay(); } },
      { label: t('menu'), color: COL.cyan, fn: () => this.toMenu() },
    ]);
  }

  /** Refresh UI while leaving the simulation, deaths, tombstones and timer intact. */
  private refreshLanguage(previous: Lang): void {
    const replacements = new Map(TEXT_KEYS.map(key => [t(key, previous), t(key)]));
    const visit = (objects: Phaser.GameObjects.GameObject[]) => {
      for (const object of objects) {
        if (object === this.panel) continue;
        if (object instanceof Phaser.GameObjects.Text) {
          object.setFontFamily(fontStack(lang, (object.getData('text-role') || 'info') as TextRole));
          object.setText(replacements.get(object.text) ?? object.text);
        } else if (object instanceof Phaser.GameObjects.Container) visit(object.list);
      }
    };
    visit(this.children.list);
    (this.children.getByName('hud-level-title') as Phaser.GameObjects.Text).setText(`${this.idx + 1}  ${this.meta.name[lang]}`);
    this.deathText.setText(`${t('deaths')}: ${this.deaths}`);
    this.events.emit('language-changed');
    this.state = 'play'; this.pause();
  }

  private togglePause(): void {
    if (this.state === 'play') this.pause();
    else if (this.state === 'paused') void this.resume();
  }

  private async resume(): Promise<void> {
    if (this.state !== 'paused') return;
    trackScreen('gameplay');
    this.hidePanel();
    this.state = 'break';
    await Promise.resolve();
    if (!this.alive) return;
    this.state = 'ready';
    this.resumeMode = true;
    this.acc = 0;
    this.setHint(t('resumeHint'), true);
  }

  private showPanel(title: string, lines: string[], buttons: { label: string; color: number; fn: () => void; ad?: boolean; video?: boolean; primary?: boolean }[]): void {
    this.hidePanel();
    const c = this.add.container(0, 0).setDepth(40);
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x050720, this.state === 'win' || this.state === 'panel' ? 0 : 0.62).setInteractive();
    const frame = this.mobileFrame;
    const cssScale = frame?.fit ?? Math.max(0.25, this.game.canvas.getBoundingClientRect().height / this.scale.gameSize.height);
    const compact = cssScale < 0.8;
    const unit = compact ? 1 / cssScale : 1;
    const safeWidth = frame ? frame.width - (frame.insets.left + frame.insets.right) / frame.fit : W;
    const width = compact ? Math.min(safeWidth - 24 * unit, 440 * unit) : 600;
    const padding = (compact ? 6 : 28) * unit;
    const gap = (compact ? 3 : 12) * unit;
    const buttonHeight = (compact ? 44 : 62) * unit;
    const buttonWidth = width - (compact ? 28 * unit : 120);
    const heading = text(this, W / 2, 0, title, (compact ? 26 : 54) * unit, '#ffffff', '#36e6ff');
    if (heading.width > width - 32 * unit) heading.setScale((width - 32 * unit) / heading.width);
    const lineItems = lines.filter(Boolean).map(line => text(this, W / 2, 0, line, (compact ? 14 : 22) * unit, '#cfd8ff', undefined, false)
      .setWordWrapWidth(width - 32 * unit, true));
    const bodyHeight = lineItems.reduce((sum, line) => sum + line.height + (compact ? 4 : 10) * unit, 0);
    const headingGap = (compact ? 4 : 22) * unit;
    const buttonMargin = (compact ? 5 : 26) * unit;
    const h = padding * 2 + heading.displayHeight + headingGap + bodyHeight
      + buttonMargin + buttons.length * buttonHeight + Math.max(0, buttons.length - 1) * gap;
    const bg = this.add.image(W / 2, H / 2, '__DEFAULT');
    paintUiPanel(bg, width, h);
    if (frame) {
      const { x, y, width: vw, height: vh, fit, insets } = frame;
      const top = y + (insets.top + 8) / fit;
      const bottom = y + vh - (insets.bottom + 8) / fit;
      const preferredBottom = bottom - 57 / fit;
      const centerY = top + (Math.max(top + h, Math.min(bottom, preferredBottom)) - top) / 2;
      c.setPosition(x + vw / 2 + (insets.left - insets.right) / (2 * fit) - W / 2,
        Math.min(centerY, (top + bottom) / 2) - H / 2);
      dim.setPosition(x + vw / 2 - c.x, y + vh / 2 - c.y).setSize(vw, vh);
    }
    c.add([dim, bg]);
    let y = H / 2 - h / 2 + padding;
    heading.y = y + heading.displayHeight / 2;
    c.add(heading);
    if (title === t('paused')) {
      const settings = iconButton(this, W / 2 + width / 2 - 38 * unit, heading.y, drawSettingsIcon,
        () => {
          const previous = lang;
          showSettings(this, () => drawSoundIcon(this.muteIcon, audio.muted), () => this.refreshLanguage(previous));
        });
      settings.setScale(0.75 * unit).setName('pause-settings');
      c.add(settings);
    }
    y += heading.displayHeight + headingGap;
    for (const line of lineItems) { line.y = y + line.height / 2; c.add(line); y += line.height + (compact ? 4 : 10) * unit; }
    y += buttonMargin;
    for (const b of buttons) {
      const btn = button(this, W / 2, y + buttonHeight / 2, buttonWidth, buttonHeight, b.label, b.fn, b.color, (compact ? 17 : 29) * unit, b.primary);
      if (b.video) addVideoIcon(this, btn, buttonWidth);
      c.add(btn);
      y += buttonHeight + gap;
    }
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 160 });
    this.panel = c;
    const resizePanel = () => this.showPanel(title, lines, buttons);
    this.events.on('game-layout', resizePanel);
    c.once(Phaser.GameObjects.Events.DESTROY, () => this.events.off('game-layout', resizePanel));
  }

  private hidePanel(): void {
    this.panel?.destroy();
    this.panel = undefined;
  }
}
