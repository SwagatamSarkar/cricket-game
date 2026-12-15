import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';

// The commit a build came from, for bug reports: a replay is only trustworthy on the same code. "+" means uncommitted changes.
function buildId() {
  const git = (args) => execSync(`git ${args}`, { cwd: import.meta.dirname, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  try { return git('rev-parse --short HEAD') + (git('status --porcelain --untracked-files=no') ? '+' : ''); } catch { return 'unknown'; }
}

// v8.7: relative asset paths, so the built game works from any folder, including a GitHub Pages
// project site (https://<user>.github.io/prime-time-cricket/). Dev and preview are unaffected.
// build.license writes the notices of the bundled libraries next to the game (Three.js is MIT: its notice must ship with it).
// Three.js gets its own file: it changes far less often than the game, so after a release a browser only fetches the game again.
export default defineConfig({
  base: './',
  define: { __BUILD_ID__: JSON.stringify(buildId()) },
  build: {
    license: { fileName: 'third-party-notices.md' },
    chunkSizeWarningLimit: 800, // Three.js alone is about 770 kB
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] } } },
  },
});
