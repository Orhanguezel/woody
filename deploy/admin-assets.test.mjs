import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const deploy = readFileSync(new URL('./deploy.sh', import.meta.url), 'utf8');
test('admin build forwards only the explicit asset setting and verifies before sync', () => {
  const admin = deploy.split('\n').find(line => line.includes('build admin_panel/.next'));
  assert.match(admin, /--env ADMIN_ASSET_PREFIX\b/);
  const verify = deploy.indexOf('verify-admin-assets.cjs');
  assert.ok(verify > deploy.indexOf(admin) && verify < deploy.indexOf('rsync -avz'));
});

test('reject a stale or missing build prefix, allow root and trailing slash', () => {
  const source = readFileSync(new URL('./verify-admin-assets.cjs', import.meta.url), 'utf8');
  for (const [expected, actual, status] of [
    ['/panel-files', '', 1], ['/panel-files', '/old', 1], ['', '/old', 1],
    ['/panel-files/', '/panel-files', 0], ['', '', 0],
  ]) {
    const run = () => runInNewContext(source, {
      process: { cwd: () => '.', env: { ADMIN_ASSET_PREFIX:expected } },
      require: Object.assign(name => {
        if (name === 'node:module') return { createRequire: () => () => ({ loadEnvConfig() {} }) };
        assert.equal(name, './.next.yeni/required-server-files.json');
        return { config: { assetPrefix:actual } };
      }, { resolve: () => '' }),
    });
    if (status) assert.throws(run, /ADMIN_ASSET_PREFIX/);
    else assert.doesNotThrow(run);
  }
});
