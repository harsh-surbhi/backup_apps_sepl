import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sepl.emp',
  appName: 'SEPL EMP',
  webDir: 'build',
  server: {
    url: 'https://apps.surbhi.net',
    cleartext: false,
    androidScheme: 'https'
  },
  android: {
    allowMixedContent: false
  }
};

export default config;
