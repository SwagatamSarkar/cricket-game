import { defineConfig } from 'vite';

// v8.7: relative asset paths, so the built game works from any folder, including a GitHub Pages
// project site (https://<user>.github.io/cricket-game/). Dev and preview are unaffected.
export default defineConfig({ base: './' });
