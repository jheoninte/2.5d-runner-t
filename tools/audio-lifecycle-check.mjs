import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.GAME_URL ?? 'http://127.0.0.1:5186';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.addInitScript(() => localStorage.setItem('trapzero.save.v1', JSON.stringify({
    unlocked: 0, bestDeaths: {}, bestTime: {}, muted: false, lang: 'en', controlsIntroduced: true,
  })));
  await page.goto(url + '/?stage=1');
  await page.waitForFunction(() => window.__game?.scene.keys.Game?.children.getByName('hud-pause'), {}, { timeout: 60000 });
  const modules = await page.evaluate(() => Object.fromEntries(['audio', 'platform'].map(name => {
    const path = '/src/neon/' + name + '.ts';
    const entry = performance.getEntriesByType('resource').find(item => new URL(item.name).pathname === path);
    return [name, entry?.name ?? path];
  })));
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(async url => {
    const { audio } = await import(url);
    return audio.ctx?.state === 'running' && !!audio.current;
  }, modules.audio, { timeout: 60000 });

  const transition = await page.evaluate(async modules => {
    const { audio } = await import(modules.audio);
    const { platform } = await import(modules.platform);
    const track = audio.current;
    const gain = audio.master.gain;
    const ramps = [];
    const ramp = gain.linearRampToValueAtTime.bind(gain);
    gain.linearRampToValueAtTime = (value, time) => {
      ramps.push([value, time - audio.ctx.currentTime]);
      return ramp(value, time);
    };
    let hidden = false;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
    const visibility = value => { hidden = value; document.dispatchEvent(new Event('visibilitychange')); };
    const native = active => {
      platform.appActive = active;
      platform.syncAudioActivity();
      window.dispatchEvent(new CustomEvent('neon:app-state', { detail: { isActive: active } }));
    };
    const wait = async condition => {
      const until = performance.now() + 5000;
      while (!condition()) {
        if (performance.now() > until) throw new Error('Audio transition timed out');
        await new Promise(resolve => setTimeout(resolve, 10));
      }
    };

    audio.sfx('win');
    native(false);
    const immediate = { state: audio.ctx.state, activeEffects: audio.kit.activeGroups, pendingFade: audio.fadeOutTimer !== undefined };
    visibility(true);
    visibility(false); // The document reports visible before iOS marks the app active.
    await wait(() => audio.ctx.state === 'suspended');
    const blocked = { background: audio.background, activeEffects: audio.kit.activeGroups, scene: window.__game.scene.keys.Game.state };
    visibility(true);
    native(true); // iOS reports active before the document becomes visible.
    const stillSuspended = audio.ctx.state;
    visibility(false);
    await wait(() => audio.ctx.state === 'running' && gain.value > .99);
    const resumed = { sameTrack: track === audio.current, renderedGain: gain.value };

    audio.sfx('win');
    visibility(true);
    visibility(false);
    await wait(() => audio.fadeOutTimer === undefined && gain.value > .99);
    const rapid = { sameTrack: track === audio.current, activeEffects: audio.kit.activeGroups, state: audio.ctx.state };

    audio.setMuted(true);
    native(false);
    await wait(() => audio.ctx.state === 'suspended');
    native(true);
    await wait(() => audio.ctx.state === 'running');
    return { immediate, blocked, stillSuspended, resumed, rapid, ramps, mutedGain: gain.value };
  }, modules);

  assert.equal(transition.immediate.state, 'running');
  assert.ok(transition.immediate.pendingFade && transition.immediate.activeEffects > 0, JSON.stringify(transition));
  assert.deepEqual(transition.blocked, { background: true, activeEffects: 0, scene: 'paused' });
  assert.equal(transition.stillSuspended, 'suspended');
  assert.ok(transition.resumed.sameTrack && transition.resumed.renderedGain > .99);
  assert.deepEqual(transition.rapid, { sameTrack: true, activeEffects: 0, state: 'running' });
  assert.ok(transition.ramps.some(([value, time]) => value === 0 && time >= .035));
  assert.ok(transition.ramps.some(([value, time]) => value === 1 && time >= .1));
  assert.equal(transition.mutedGain, 0);
  assert.deepEqual(errors, []);
  console.log('PASS audio fade, overlapping lifecycle events, silent effects cleanup and same-track resume');
} finally {
  await browser.close();
}
