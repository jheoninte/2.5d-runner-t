import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {LEVELS} from '../src/neon/levels';import {World,Level,EV,KIND,COLS,ROWS,PW,PH,TILE,DISAP_PERIOD,DISAP_VISIBLE} from '../src/core/sim';
import {StageView} from '../src/render/stage';import {stageArtProfile} from '../src/render/stage-art-profile';import {ART_STAGE_COUNT,type ArtPreferences} from '../src/render/presentation';import {replayInput} from '../src/core/stages/replay-input';import {replaySolution,type Act} from './solver';
import { applyAct } from './solver';
const options:ArtPreferences={enhancedEffects:true,quality:'high',reduceMotion:false,ambientMotion:true,flashes:false,shakeScale:0,hitStop:false};
const tapes:Record<string,Act[]>=JSON.parse(readFileSync('tools/witnesses-51-150.json','utf8'));
const snapshot=(w:World)=>JSON.stringify([w.t,w.x,w.y,w.vx,w.vy,w.gdir,w.cool,w.keyMask,w.stage.key(w.t),[...w.crumble],[...w.dpass],w.ev]);
for(let first=51;first<=150;first+=10)test(`campaign ${first}-${first+9}: complete clean witnesses, immutable rules and faithful device presentation`,()=>{
 assert.equal(ART_STAGE_COUNT,150);
 for(const m of LEVELS.slice(first-1,first+9)){
  assert.ok(tapes[m.id]?.length,'Missing tape '+m.id);const w=new World(new Level(m.def)),v=new StageView(w,true);let held=false;
  for(const a of tapes[m.id]){for(let f=0;f<5;f++){
   const i=replayInput(a,f,held);held=i.jumpHeld;w.ev.length=0;w.step(i);const before=snapshot(w);v.update(w,w.t/60,false,1/60,true,options);assert.equal(before,snapshot(w));
   assert.equal(v.robot.root.scale.y,w.gdir);assert.equal(v.robot.root.position.y,(ROWS*TILE-(w.gdir===-1?w.y:w.y+PH))/TILE);
   const intern=v as any;for(let n=0;n<w.lv.lasers.length;n++)assert.equal(intern.lasers[n].beam.visible,w.laserActiveAt(n));
   for(const cell of w.lv.disapCells)assert.equal(intern.tiles.get(cell).visible,w.solid(cell%COLS,Math.floor(cell/COLS))&&!w.tomb[cell]);
   for(const cell of w.lv.gateCells)assert.equal(intern.tiles.get(cell).visible,!w.gateOpenAt(cell));
   if(w.dead||w.won)break;
  }if(w.dead||w.won)break;}
  assert.ok(w.won&&!w.dead,'Fresh clear '+m.id);const again=replaySolution(m.def,tapes[m.id]);assert.ok(again.won&&!again.dead);assert.equal(again.t,w.t);
  w.reset();v.update(w,0,true,0,false,{...options,reduceMotion:true,enhancedEffects:false});assert.equal(v.robot.root.scale.y,1);v.dispose();
 }
});
test('all150profiles remain authored, supported and bounded with sparse vistas and full vocabulary coverage',()=>{
 const titles=new Set<string>();let vistas=0;
 for(let n=0;n<150;n++){const lv=new Level(LEVELS[n].def),p=stageArtProfile(n,lv);assert.ok(p.title.length>3);titles.add(p.title);if(n<50)continue;assert.notEqual(p.title,'Crystal threshold');
  if(p.celestial)vistas++;assert.ok(p.arches&&p.arches.length>=2&&p.arches.length<=3);assert.ok(p.sites.length<=10);
  for(const s of p.sites.filter(s=>!s.ceiling&&!s.front)){const c=Math.floor(s.x+.22*s.z),r=Math.round(18-(s.y+.3*s.z+.12));for(const dx of [-1,0,1])assert.equal(lv.kind[r*32+c+dx],KIND.SOLID);for(const h of [...lv.lasers,...lv.hspikes])assert.ok(!(Math.abs(h.col-c)<1.6&&h.row<=r&&r-h.row<=4));}
 }assert.ok(titles.size>140);assert.equal(vistas,20);
});

test('51–60 witnesses exercise the revised collapse, recovery and two-height timing decisions', () => {
  for (const meta of LEVELS.slice(50, 60)) {
    const w = new World(new Level(meta.def));
    const cues: { code: number; arg: number; tick: number }[] = [];
    const landings = new Set<number>();
    const timedLandings = new Set<number>();
    let held = false, lowReturn = false, safeBeamCrossing = false;
    outer: for (const act of tapes[meta.id]) for (let frame = 0; frame < 5; frame++) {
      const input = replayInput(act, frame, held);
      held = input.jumpHeld;
      w.ev.length = 0;
      w.step(input);
      for (let i = 0; i < w.ev.length; i += 2) {
        cues.push({ code: w.ev[i], arg: w.ev[i + 1], tick: w.t });
      }
      const col = Math.floor((w.x + PW / 2) / TILE);
      const row = Math.round((w.y + PH) / TILE);
      if (w.onGround) {
        landings.add(row * COLS + col);
        if (w.lv.disapCells.includes(row * COLS + col)) timedLandings.add(row * COLS + col);
      }
      if (w.keyMask === w.lv.allKeys && w.onGround && row === 17 && col < 17 &&
          w.lv.lasers.length && !w.laserEnabledAt(0)) lowReturn = true;
      if (col === 21 && w.lv.lasers.length && w.laserEnabledAt(0) && !w.laserActiveAt(0)) safeBeamCrossing = true;
      if (w.won || w.dead) break outer;
    }
    assert.ok(w.won && !w.dead, `stage ${meta.id}`);
    const events = (code: number) => cues.filter(cue => cue.code === code);
    switch (meta.id) {
      case 51:
        assert.ok(landings.has(11 * COLS + 12) || landings.has(11 * COLS + 13));
        assert.ok(events(EV.CRUMBLE_GONE).some(e => e.arg % COLS >= 15));
        break;
      case 52: {
        const summit = events(EV.CRUMBLE_START).filter(e => Math.floor(e.arg / COLS) === 12);
        assert.equal(summit.length, 4);
        assert.ok(summit.every(e => e.tick === events(EV.KEY)[0].tick + 12));
        break;
      }
      case 53:
        assert.ok(events(EV.SPRING)[0].tick > events(EV.KEY)[1].tick);
        assert.ok(events(EV.CRUMBLE_START).some(e => Math.floor(e.arg / COLS) === 8));
        break;
      case 54:
        assert.ok(lowReturn, 'far key extinguishes the beam for the lower return');
        break;
      case 55: {
        const wave = events(EV.CRUMBLE_START).filter(e => Math.floor(e.arg / COLS) === 10);
        const times = [...new Set(wave.map(e => e.tick))];
        assert.equal(wave.length, 6);
        assert.deepEqual(times.slice(1).map((tick, i) => tick - times[i]), [9, 9]);
        assert.deepEqual(events(EV.RUN).map(e => e.arg), [1, 2]);
        break;
      }
      case 56:
        assert.ok(timedLandings.size && events(EV.TRIP)[0].tick < events(EV.TELEPORT)[0].tick);
        break;
      case 57:
        assert.equal(w.lv.keys[events(EV.KEY)[0].arg].row, 16);
        assert.ok(events(EV.SPRING)[0].tick < events(EV.KEY)[1].tick);
        break;
      case 58:
        assert.ok([...timedLandings].some(cell => Math.floor(cell / COLS) === 15));
        assert.ok([...timedLandings].some(cell => Math.floor(cell / COLS) === 10));
        assert.equal(events(EV.TELEPORT).length, 1);
        break;
      case 59:
        assert.deepEqual([...new Set([...timedLandings].map(cell => Math.floor(cell / COLS)))].sort(), [11, 13, 15]);
        break;
      case 60:
        assert.ok(safeBeamCrossing && timedLandings.size > 1);
        assert.ok(events(EV.CRUMBLE_GONE).every(e => e.tick < events(EV.TELEPORT)[0].tick));
        break;
    }
  }
});
test('phase hardware uses exact source clock/solidity, retains quiet status and never draws a missing floor',()=>{
 const m=LEVELS.find((m,i)=>i>=50&&m.def.rows.some(r=>r.includes('D')))!;const w=new World(new Level(m.def)),v=new StageView(w,true);assert.ok(v.phasePlatforms.cells.size>0);
 for(const [cell,p]of v.phasePlatforms.cells){for(const phase of [0,DISAP_VISIBLE-25,DISAP_VISIBLE-24,DISAP_VISIBLE-1,DISAP_VISIBLE,DISAP_PERIOD-1,DISAP_PERIOD]){
  w.t=(phase-w.lv.disapPhase[cell]+DISAP_PERIOD)%DISAP_PERIOD;const before=snapshot(w);v.update(w,0,true,0,false,{...options,reduceMotion:true,enhancedEffects:false});assert.equal(before,snapshot(w));const solid=w.solid(cell%COLS,Math.floor(cell/COLS));assert.equal(p.meter.visible,solid);assert.ok(p.meter.scale.x>0&&p.meter.scale.x<=1);assert.equal((v as any).tiles.get(cell).visible,solid);
 }w.dpass[cell]=1;v.update(w,0,true,0);assert.equal(p.meter.visible,false);w.dpass[cell]=0;}
 w.reset();v.update(w,0,true,0);assert.equal(w.t,0);v.dispose();
});

test('61–70 witnesses exercise the new vault routes, timed openings and portal handoff', () => {
  for (const meta of LEVELS.slice(60, 70)) {
    const w = new World(new Level(meta.def));
    const cues: { code: number; arg: number; tick: number }[] = [];
    const phaseRows = new Set<number>();
    const beltDirections = new Set<number>();
    let held = false, usedCurtainGap = false, waitedForReturnBeam = false;
    outer: for (const act of tapes[meta.id]) for (let frame = 0; frame < 5; frame++) {
      const input = replayInput(act, frame, held);
      held = input.jumpHeld;
      w.ev.length = 0;
      w.step(input);
      for (let i = 0; i < w.ev.length; i += 2) cues.push({ code: w.ev[i], arg: w.ev[i + 1], tick: w.t });
      const col = Math.floor((w.x + PW / 2) / TILE);
      const centerRow = Math.floor((w.y + PH / 2) / TILE);
      const footRow = Math.round((w.y + PH) / TILE);
      if (w.onGround && w.lv.disapCells.includes(footRow * COLS + col)) phaseRows.add(footRow);
      for (const direction of w.stage.belts) if (direction) beltDirections.add(direction);
      if (meta.id === 68 && w.keyMask === w.lv.allKeys && w.vy > 0 && centerRow === 13 &&
          (col === 17 || col === 18)) usedCurtainGap = true;
      if (meta.id === 69 && w.runStage === 2 && w.onGround && Math.abs(w.vx) < 1 &&
          w.laserActiveAt(0)) waitedForReturnBeam = true;
      if (w.won || w.dead) break outer;
    }
    assert.ok(w.won && !w.dead, `stage ${meta.id}`);
    const events = (code: number) => cues.filter(cue => cue.code === code);
    const pickups = events(EV.KEY);
    switch (meta.id) {
      case 61:
      case 62: {
        const launch = events(EV.SPRING)[0];
        assert.ok(launch.tick > pickups[0].tick && launch.tick < pickups[1].tick);
        break;
      }
      case 63:
        assert.deepEqual(events(EV.REVERSE).map(e => e.arg), [1, 0, 1, 0]);
        break;
      case 64:
        assert.deepEqual(events(EV.FLIP).map(e => e.arg), [-1, 1]);
        assert.ok(events(EV.TELEPORT)[0].tick > pickups[2].tick);
        break;
      case 65:
        assert.deepEqual([...beltDirections], [-1, 1]);
        assert.ok(phaseRows.has(15));
        break;
      case 66:
        assert.equal(events(EV.SPRING).length, 1);
        assert.ok(phaseRows.has(11) && phaseRows.has(10));
        break;
      case 67:
        assert.ok(events(EV.FALL_LAND)[0].tick < pickups[1].tick);
        assert.equal(events(EV.CRUMBLE_GONE).length, 4);
        break;
      case 68:
        assert.ok(usedCurtainGap, 'return passes down through the space between beam groups');
        assert.deepEqual(w.lv.stage.lasers.map(group => group.phaseOffsetTicks), [0, 90]);
        break;
      case 69:
        assert.deepEqual(events(EV.RUN).map(e => e.arg), [1, 2]);
        assert.ok(waitedForReturnBeam);
        break;
      case 70: {
        const flips = events(EV.FLIP);
        const launches = events(EV.SPRING);
        assert.deepEqual(flips.map(e => e.arg), [-1, 1]);
        assert.ok(flips[0].tick < pickups[1].tick && pickups[1].tick < flips[1].tick);
        assert.ok(launches.at(-1)!.tick > flips[1].tick);
        assert.deepEqual(events(EV.TELEPORT).map(e => w.lv.portals.find(
          p => p.row * COLS + p.col === e.arg,
        )?.pair), [0, 1]);
        break;
      }
    }
  }
});
test('71–80 witnesses exercise the door retreats, timed return floors and gravity detours', () => {
  for (const meta of LEVELS.slice(70, 80)) {
    const w = new World(new Level(meta.def));
    const events = new Set<number>();
    const invertedCrossings = new Set<number>();
    let held = false, retreats = 0, timedReturn = false, safeCeiling = false;
    let reversedGround = false, crackingLanding = false;
    for (const act of tapes[meta.id]) {
      held = applyAct(w, act, held, () => {
        const col = Math.floor((w.x + PW / 2) / TILE);
        const footRow = Math.round((w.y + PH) / TILE);
        for (let i = 0; i < w.ev.length; i += 2) {
          events.add(w.ev[i]);
          if (w.ev[i] === EV.RUN) retreats++;
          if (w.ev[i] === EV.CRUMBLE_START && w.onGround && footRow === 12 &&
              w.gdir === 1 && w.gateOpenAt(12 * COLS + 27)) crackingLanding = true;
        }
        if (w.onGround && w.gdir === 1 && w.keyMask === w.lv.allKeys &&
            w.lv.disapCells.includes(footRow * COLS + col)) timedReturn = true;
        if (w.gdir === -1 && col === 15 && w.y >= 7 * TILE) invertedCrossings.add(w.keyMask);
        if (meta.id === 77 && w.gdir === -1 && col === 16 && w.onGround &&
            !w.laserActiveAt(0)) safeCeiling = true;
        if (meta.id === 78 && w.gdir === 1 && w.onGround && col === 21 &&
            w.stage.belts.includes(-1) && w.gateOpenAt(15 * COLS + 15)) reversedGround = true;
        w.ev.length = 0;
      });
      if (w.dead || w.won) break;
    }
    assert.ok(w.won && !w.dead, `stage ${meta.id}`);
    const exercised: Record<number, boolean> = {
      71: retreats === 2 && timedReturn && events.has(EV.CRUMBLE_GONE) && events.has(EV.SPRING),
      72: retreats === 2 && timedReturn && w.stage.belts.includes(-1),
      73: retreats === 2 && events.has(EV.CRUMBLE_GONE) && Math.floor(w.y / TILE) === 12,
      74: retreats === 3 && events.has(EV.FALL_LAND),
      75: timedReturn && events.has(EV.REVEAL) && events.has(EV.SPRING),
      76: invertedCrossings.size > 0 && w.gdir === 1,
      77: safeCeiling,
      78: reversedGround,
      79: invertedCrossings.has(1) && invertedCrossings.has(w.lv.allKeys),
      80: crackingLanding && events.has(EV.CRUMBLE_GONE),
    };
    assert.ok(exercised[meta.id], `stage ${meta.id} missed its revised decision`);
  }
});

test('77 can also clear the active laser with an inverted jump', () => {
  const w = new World(new Level(LEVELS[76].def));
  // Shift the approach into the active phase and use a held jump under the beam.
  const wait: Act = {l: false, r: false, mode: 'n'};
  const approach = tapes[77].map((action, index): Act => {
    if (index === 17) return {...action, mode: 'f'};
    if (index === 18) return {...action, mode: 'h'};
    return action;
  });
  let held = false, crossedActive = false;
  for (const act of [...Array<Act>(17).fill(wait), ...approach]) {
    held = applyAct(w, act, held, () => {
      if (w.gdir === -1 && Math.floor((w.x + PW / 2) / TILE) === 16 &&
          w.y >= 9 * TILE && w.laserActiveAt(0)) crossedActive = true;
      w.ev.length = 0;
    });
    if (w.dead || w.won) break;
  }
  assert.ok(crossedActive && w.won && !w.dead);
});

test('81–90 revised witnesses exercise the false floors, return traps and laser openings', () => {
  for (const meta of LEVELS.slice(80, 90)) {
    const w = new World(new Level(meta.def));
    const events = new Set<number>();
    let held = false, jumpedMirrorSeam = false, crossedBrokenMiddle = false;
    let waitedAtBeam = false, crossedSafeBeam = false, crossedAboveBeam = false;
    let usedLowPassage = false;
    let jumpedFromRecovery = false;
    for (const action of tapes[meta.id]) {
      held = applyAct(w, action, held, () => {
        const col = Math.floor((w.x + PW / 2) / TILE);
        const footRow = Math.round((w.y + PH) / TILE);
        for (let i = 0; i < w.ev.length; i += 2) {
          events.add(w.ev[i]);
          if (w.ev[i] === EV.JUMP && w.rev && col === 10) jumpedMirrorSeam = true;
          if (w.ev[i] === EV.JUMP && footRow === 17 && col >= 3 && col <= 4) {
            jumpedFromRecovery = true;
          }
        }
        if (w.rev && col === 17 && !w.onGround && !w.solid(17, 15)) crossedBrokenMiddle = true;
        if (w.lv.lasers.length && w.laserEnabledAt(0) && w.keyMask === w.lv.allKeys) {
          if (w.onGround && Math.abs(w.vx) < 1 && w.laserActiveAt(0)) waitedAtBeam = true;
          if (col === w.lv.lasers[0].col && !w.laserActiveAt(0)) crossedSafeBeam = true;
          if (col === w.lv.lasers[0].col && w.laserActiveAt(0) &&
              w.y + PH <= w.lv.lasers[0].row * TILE) crossedAboveBeam = true;
        }
        if (col === 23 && footRow === 16 && w.onGround) usedLowPassage = true;
        w.ev.length = 0;
      });
      if (w.dead || w.won) break;
    }
    assert.ok(w.won && !w.dead, `stage ${meta.id}`);
    const exercised: Record<number, boolean> = {
      81: jumpedMirrorSeam && events.has(EV.TRAP) && events.has(EV.POP) && w.stage.belts.includes(-1),
      82: events.has(EV.TRIP) && crossedBrokenMiddle,
      83: events.has(EV.REVEAL) && events.has(EV.CRUMBLE_GONE) && events.has(EV.REVERSE),
      84: waitedAtBeam && crossedSafeBeam && events.has(EV.TELEPORT) && events.has(EV.POP),
      85: events.has(EV.FALL_LAND) && events.has(EV.POP) && events.has(EV.REVERSE),
      86: events.has(EV.REVEAL) && events.has(EV.FALL_LAND) && crossedAboveBeam,
      87: events.has(EV.REVEAL) && events.has(EV.CRUMBLE_GONE) && events.has(EV.POP),
      88: usedLowPassage && crossedSafeBeam && events.has(EV.CRUMBLE_GONE) && events.has(EV.TRAP),
      89: events.has(EV.FALL_LAND) && events.has(EV.REVEAL) && events.has(EV.CRUMBLE_GONE),
      90: events.has(EV.SPRING) && events.has(EV.TELEPORT) && events.has(EV.CRUMBLE_GONE) &&
          jumpedFromRecovery && waitedAtBeam && crossedSafeBeam,
    };
    assert.ok(exercised[meta.id], `stage ${meta.id} missed its revised decision`);
  }
});

test('84 and 90 laser crossings fail when the waiting inputs are removed', () => {
  for (const [id, start, end] of [[84, 32, 50], [90, 44, 60]]) {
    const tape = tapes[id];
    assert.ok(tape.slice(start, end).every(a => !a.l && !a.r && a.mode === 'n'));
    const w = replaySolution(LEVELS[id - 1].def, [...tape.slice(0, start), ...tape.slice(end)]);
    assert.ok(w.dead && !w.won && w.laserActiveAt(0), `stage ${id} must respect the active beam`);
    assert.equal(w.deathCause, 'spike');
    assert.ok(Math.abs(w.x + PW / 2 - (w.lv.lasers[0].col + 0.5) * TILE) < PW);
  }
});

test('91–100 witnesses exercise the revised descent, portal and summit decisions', () => {
  for (const meta of LEVELS.slice(90, 100)) {
    const w = new World(new Level(meta.def));
    const events = new Map<number, number[]>();
    let held = false;
    let crossedCrownGap = false, steeredDownShaft = false, usedFarPhaseStep = false;
    let wentUnderLip = false, landedOnCatchShelf = false, waitedOnHomeBank = false;
    for (const action of tapes[meta.id]) {
      held = applyAct(w, action, held, () => {
        for (let i = 0; i < w.ev.length; i += 2) {
          const code = w.ev[i];
          const args = events.get(code) ?? [];
          args.push(w.ev[i + 1]);
          events.set(code, args);
        }
        const col = Math.floor((w.x + PW / 2) / TILE);
        const footRow = Math.round((w.y + PH) / TILE);
        if (col === 19 && w.y < 3 * TILE && !w.onGround && !w.solid(19, 4)) crossedCrownGap = true;
        if (col === 27 && footRow >= 12 && footRow <= 15 &&
            w.vy > 0 && !w.solid(26, 8)) steeredDownShaft = true;
        if (w.onGround && col === 27 && footRow === 10 &&
            w.lv.disapCells.includes(footRow * COLS + col)) usedFarPhaseStep = true;
        if (w.gdir === -1 && !w.onGround && ((meta.id === 95 && col === 12 && w.y >= 6 * TILE) ||
            (meta.id === 97 && col === 24 && w.y >= 5.5 * TILE && w.keyMask === w.lv.allKeys))) {
          wentUnderLip = true;
        }
        if (w.onGround && col === 27 && footRow === 11) landedOnCatchShelf = true;
        if (meta.id === 100 && w.onGround && col === 12 && Math.abs(w.vx) < 1 &&
            w.keyMask === w.lv.allKeys && w.laserActiveAt(0)) waitedOnHomeBank = true;
        w.ev.length = 0;
      });
      if (w.dead || w.won) break;
    }
    assert.ok(w.won && !w.dead, `stage ${meta.id}`);
    const springCount = events.get(EV.SPRING)?.length;
    const portals = events.get(EV.TELEPORT)?.length;
    const gone = events.get(EV.CRUMBLE_GONE)?.length;
    const exercised: Record<number, boolean> = {
      91: springCount === 3 && gone === 3 && crossedCrownGap,
      92: events.has(EV.TRAP) && events.has(EV.FALL_LAND) && gone === 1 && w.stage.belts.includes(-1),
      93: springCount === 2 && gone === 2 && steeredDownShaft,
      94: usedFarPhaseStep && portals === 2 && springCount === 1,
      95: wentUnderLip && portals === 1 && gone === 1 && events.get(EV.FLIP)?.length === 2,
      96: events.get(EV.RUN)?.length === 2 && springCount === 1 && w.stage.belts.includes(-1),
      97: wentUnderLip && events.get(EV.POP)?.length === 2,
      98: landedOnCatchShelf && portals === 2 && gone === 2 && w.laserEnabledAt(0),
      99: portals === 2 && gone === 4 && events.has(EV.TRAP) && events.has(EV.POP),
      100: portals === 2 && springCount === 2 && gone === 2 && waitedOnHomeBank,
    };
    assert.ok(exercised[meta.id], `stage ${meta.id} missed its revised decision`);
  }
});

test('93 punishes a straight drop and 100 punishes rushing the arrival beam', () => {
  const idle: Act = {l: false, r: false, mode: 'n'};
  const straightDrop = replaySolution(LEVELS[92].def, [...tapes[93].slice(0, 43), ...Array<Act>(15).fill(idle)]);
  assert.equal(straightDrop.deathCause, 'spike');
  assert.equal(Math.floor((straightDrop.x + PW / 2) / TILE), 26);
  assert.ok(straightDrop.y > 14 * TILE && !straightDrop.won);

  const finale = tapes[100];
  assert.ok(finale.slice(43, 52).every(a => !a.r && !a.l && a.mode === 'n'));
  const rushed = replaySolution(LEVELS[99].def, [...finale.slice(0, 43), ...finale.slice(52)]);
  assert.equal(rushed.deathCause, 'spike');
  assert.ok(rushed.dead && !rushed.won && rushed.laserActiveAt(0));
  assert.ok(Math.abs(rushed.x + PW / 2 - (8.5 * TILE)) < PW);
});

test('genuine gravity transitions keep ceiling feet, finite pinned cape and quiet zone markers',()=>{
 const m=LEVELS[75],w=new World(new Level(m.def)),v=new StageView(w,true);let held=false,inverted=0,normal=0;
 for(const a of tapes[m.id])for(let f=0;f<5;f++){
  const i=replayInput(a,f,held);held=i.jumpHeld;w.step(i);const before=snapshot(w);v.update(w,w.t/60,false,1/60,true,options);assert.equal(before,snapshot(w));if(w.gdir===-1){inverted++;assert.equal(v.robot.root.scale.y,-1);assert.ok(Math.abs(v.robot.root.position.y-(ROWS-w.y/TILE))<1e-10);}else normal++;
  v.robot.root.updateMatrixWorld(true);assert.ok(v.robot.root.matrixWorld.elements.every(Number.isFinite));const cloth=v.robot.cape.root;cloth.traverse((o:any)=>{const a=o.geometry?.getAttribute('position');if(a)assert.ok([...a.array].every(Number.isFinite));});
  if(w.dead||w.won)break;
 }
 assert.ok(inverted>10&&normal>10);assert.ok(w.won&&!w.dead);v.update(w,w.t/60,true,0,false,{...options,reduceMotion:true,enhancedEffects:false});for(const field of (v as any).controlFields){assert.equal(field.root.name,'gravity-field');assert.equal(field.root.visible,true);}
 w.reset();v.update(w,0,true,0,false);assert.equal(v.robot.root.scale.y,1);v.dispose();
});

test('ceiling conveyors show their tread on the authoritative underside, keeping source direction',()=>{
 const m=LEVELS[78],w=new World(new Level(m.def)),v=new StageView(w,true);let held=false,walked=false;
 for(const b of v.devices.belts.values()){assert.equal(b.root.scale.y,-1);b.root.updateMatrixWorld(true);const e=b.tread.matrixWorld.elements;assert.ok(Math.abs(e[13]-(b.root.position.y-.003))<1e-10);}
 for(const a of tapes[m.id]){for(let f=0;f<5;f++){const i=replayInput(a,f,held);held=i.jumpHeld;w.step(i);const before=snapshot(w);v.update(w,w.t/60,false,1/60,true,options);assert.equal(before,snapshot(w));if(w.gdir===-1&&w.onGround&&w.x/40>13&&w.x/40<18)walked=true;if(w.dead||w.won)break;}if(w.dead||w.won)break;}
 assert.ok(walked&&w.won&&!w.dead);v.dispose();
});
