// v8.24: runs tools/balance.cjs on seeds 3 and 11 (Medium, 30 matches) and compares with tools/balance-reference.json.
// A pure refactor must match exactly. Needs `npx vite preview --port 5199` on a fresh build. Exits 1 on any difference.
const { spawnSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'balance-reference.json'), 'utf8'));
let bad = 0;
for (const seed of [3, 11]) {
  const out = path.join(os.tmpdir(), `balcheck-${seed}.json`);
  const r = spawnSync('node', [path.join(__dirname, 'balance.cjs'), '30'], { env: { ...process.env, DIFFS: 'medium', SEED: String(seed), JSON: out }, encoding: 'utf8', timeout: 500000 });
  if (r.status !== 0 && !fs.existsSync(out)) { console.log('seed', seed, 'FAILED to run', r.stderr.slice(0, 300)); bad++; continue; }
  const same = JSON.stringify(JSON.parse(fs.readFileSync(out, 'utf8'))) === JSON.stringify(ref['seed' + seed]);
  console.log('seed', seed, same ? 'identical' : 'DIFFERENT'); if (!same) bad++;
}
console.log(bad ? 'FAIL' : 'PASS');
process.exit(bad ? 1 : 0);
