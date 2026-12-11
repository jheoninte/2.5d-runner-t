import { Capacitor, registerPlugin } from '@capacitor/core';
import { earnedAchievements, type AchievementAttempt } from '../achievements';
import { fiveStagePreview } from '../preview';
import { persist, save } from '../save';

const native = registerPlugin<{
  report(options: { ids: string[] }): Promise<void>;
  open(): Promise<{ opened: boolean }>;
}>('TrapZeroGameCenter');

const supported = !fiveStagePreview && Capacitor.getPlatform() === 'ios'
  && Capacitor.isPluginAvailable('TrapZeroGameCenter');
let reports = Promise.resolve();

export const gameCenter = {
  supported,
  record(attempt?: AchievementAttempt) {
    if (fiveStagePreview) return;
    const previous = save.achievements ?? [];
    const earned = earnedAchievements(save.bestDeaths, previous, attempt);
    if (earned.length !== previous.length) {
      save.achievements = earned;
      persist();
    }
  },
  sync() {
    this.record();
    if (!supported || !save.achievements?.length) return reports;
    const ids = save.achievements;
    reports = reports.then(() => native.report({ ids })).catch(() => {
      // Local unlocks are retried on the next menu visit, clear or dashboard opening.
    });
    return reports;
  },
  async open() {
    if (!supported) return false;
    try {
      await this.sync();
      const { opened } = await native.open();
      if (opened) void this.sync();
      return opened;
    } catch {
      return false;
    }
  },
};
