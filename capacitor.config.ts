import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.interest.trapzero',
  appName: 'Trap Zero',
  webDir: 'dist',
  ios: { contentInset: 'never', backgroundColor: '#0b0e2e' },
  plugins: { SystemBars: { hidden: true } },
};
export default config;
