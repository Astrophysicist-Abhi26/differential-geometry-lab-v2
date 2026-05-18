import { defineConfig } from "vite";

export default defineConfig({
  /*
    Normal GitHub Pages website:
      /differential-geometry-lab-v2/

    Android APK through Capacitor:
      ./

    The Android app loads local built files from inside the APK,
    so local relative asset paths are required.
  */
  base: process.env.CAPACITOR === "1" ? "./" : "/differential-geometry-lab-v2/",
  build: {
    outDir: "dist",
    emptyOutDir: true
  }
});
