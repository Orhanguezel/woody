// Run from the server's admin_panel directory before activating the staged build.
const fromNext = require('node:module').createRequire(require.resolve('next/package.json'));
fromNext('@next/env').loadEnvConfig(process.cwd(), false);
const expected = (process.env.ADMIN_ASSET_PREFIX || '').replace(/\/+$/, '');
const { config } = require('./.next.yeni/required-server-files.json');
if (config.assetPrefix !== expected) {
  throw new Error('ADMIN_ASSET_PREFIX does not match the staged admin build');
}
