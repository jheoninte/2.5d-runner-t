import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.interest.trapzero',
  appName: 'Trap Zero',
  webDir: 'dist',
  ios: { contentInset: 'never', backgroundColor: '#000000' },
  plugins: { SystemBars: { hidden: true } },
};
export default config;
