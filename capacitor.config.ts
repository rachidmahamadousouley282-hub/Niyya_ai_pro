import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.charitai.app",
  appName: "CHARIT.AI",
  webDir: "public",
  server: {
    url: "https://charit-ai.onrender.com",
    cleartext: false,
    allowNavigation: ["charit-ai.onrender.com"]
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1800,
      launchAutoHide: true,
      backgroundColor: "#080808",
      androidScaleType: "CENTER_INSIDE",
      showSpinner: false
    }
  }
};

export default config;
