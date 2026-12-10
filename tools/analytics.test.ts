import test from 'node:test';
import assert from 'node:assert/strict';
import { AnalyticsSession, type AnalyticsEvent } from '../src/neon/analytics-session';

test('attempt starts once, closes once and permits a fresh retry', () => {
  const events: AnalyticsEvent[] = [];
  const session = new AnalyticsSession(event => events.push(event));
  session.start(1); session.start(1);
  session.end(false, 2.5, 1, 'spike'); session.end(false, 3, 1, 'exit');
  session.start(1); session.end(true, 10, 1, 'complete');
  assert.deepEqual(events.map(event => [event.name, event.parameters.success]), [
    ['level_start', undefined], ['level_end', 0], ['level_start', undefined], ['level_end', 1],
  ]);
  assert.deepEqual(events[1].parameters, {level_name:'stage_001', level:1, success:0, duration_seconds:2.5, deaths:1, end_reason:'spike'});
});

test('analytics rejects invalid stages, normalizes numbers and prevents free text leaving the game', () => {
  const events: AnalyticsEvent[] = [];
  const session = new AnalyticsSession(event => events.push(event));
  session.start(0); session.start(151); session.start(NaN);
  assert.equal(events.length, 0);
  session.start(150); session.end(false, Infinity, -3, 'private user text');
  assert.deepEqual(events[1].parameters, {level_name:'stage_150',level:150,success:0,duration_seconds:0,deaths:0,end_reason:'other'});
});

test('a failing analytics transport cannot interrupt gameplay', () => {
  const session = new AnalyticsSession(() => {throw new Error('offline');});
  assert.doesNotThrow(() => {session.start(1); session.end(true, 1, 0, 'complete');});
});

test('real saw and deceptive exit death causes remain distinguishable', () => {
  const events: AnalyticsEvent[] = [];
  const session = new AnalyticsSession(event => events.push(event));
  session.start(12); session.end(false, 3, 1, 'saw');
  session.start(12); session.end(false, 4, 2, 'fake');
  assert.deepEqual(events.filter(e=>e.name==='level_end').map(e=>e.parameters.end_reason),['saw','fake']);
});
