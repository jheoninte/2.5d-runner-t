import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { earnedAchievements } from '../src/neon/achievements';

test('legacy records count unique valid campaign stages at each threshold', () => {
  const clears = (count: number) => Object.fromEntries(Array.from({ length: count }, (_, index) => [index, 0]));
  assert.deepEqual(earnedAchievements({ ...clears(4), 150: 0, 151: 0, 4: -1 }, []), []);
  assert.deepEqual(earnedAchievements(clears(5), []), ['clear_5']);
  assert.deepEqual(earnedAchievements(clears(25), []), ['clean_25', 'clear_5']);
  assert.deepEqual(earnedAchievements(clears(50), []), ['clean_25', 'clear_5', 'clear_50']);
  assert.deepEqual(earnedAchievements(clears(100), []), ['clean_25', 'clear_100', 'clear_5', 'clear_50']);
  assert.deepEqual(earnedAchievements({ ...clears(150), 149: 1 }, []), [
    'clean_25', 'clear_100', 'clear_150', 'clear_5', 'clear_50',
  ]);
});

test('earned mechanics persist and the native bridge and store catalog match the game', () => {
  const existing = ['spring_escape'];
  const attempt = { spring: true, key: true, gravity: true, portal: true, fleeingExit: true, fakeExit: true };
  const mechanics = earnedAchievements({}, existing, attempt);
  assert.equal(mechanics.length, 6);
  assert.deepEqual(earnedAchievements({}, mechanics), mechanics);
  const records = Object.fromEntries(Array.from({ length: 150 }, (_, index) => [index, 0]));
  const ids = earnedAchievements(records, mechanics);
  const source = readFileSync('ios/App/App/CapacitorView.swift', 'utf8');
  const allowList = source.match(/let allowed: Set<String> = \[([^\]]+)\]/)?.[1] ?? '';
  const nativeIds = [...allowList.matchAll(/"([a-z0-9_]+)"/g)].map(match => match[1]).sort();
  const catalog = readFileSync('docs/GAME_CENTER_ACHIEVEMENTS.md', 'utf8');
  const entries = [...catalog.matchAll(/^\| ([a-z0-9_]+) \|.*\| (\d+) \| (예|아니요) \|$/gm)];
  assert.equal(ids.length, 12);
  assert.deepEqual(nativeIds, ids);
  assert.deepEqual(entries.map(match => match[1]).sort(), ids);
  assert.equal(entries.reduce((total, match) => total + Number(match[2]), 0), 350);
  assert.equal(entries.filter(match => match[3] === '예').length, 4);
});
