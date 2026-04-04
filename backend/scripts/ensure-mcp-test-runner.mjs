import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const backend_root = dirname(dirname(fileURLToPath(import.meta.url)));
const runner_root = join(backend_root, 'node_modules', '@mseep', 'server-test-runner');
const build_entry = join(runner_root, 'build', 'index.js');

if (!existsSync(runner_root)) {
  process.exit(0);
}
if (existsSync(build_entry)) {
  process.exit(0);
}

execSync('npm install && npm run build', {
  cwd: runner_root,
  stdio: 'inherit',
});
