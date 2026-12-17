import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const apiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const vitestEntry = path.join(path.dirname(require.resolve('vitest/package.json')), 'vitest.mjs');
const zones = ['America/New_York', 'Europe/Berlin'];

for (const zone of zones) {
  const r = spawnSync(process.execPath, [vitestEntry, 'run', 'src/tests/dates.test.ts'], {
    stdio: 'inherit',
    cwd: apiRoot,
    env: { ...process.env, TZ: zone },
  });
  if (r.status !== 0) {
    process.exit(r.status ?? 1);
  }
}

process.exit(0);
