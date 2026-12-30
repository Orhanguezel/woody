import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';

const script = new URL('./media-access.py', import.meta.url).pathname;
test('media paths stay traversable after a private archive is synced twice', () => {
  const path = mkdtempSync(join(process.env.HOME, 'tmp', 'media-access-'));
  const root = join(path, 'site');
  const src = join(path, 'src');
  const mode = name => statSync(join(root, name)).mode & 0o777;
  try {
    for (const dir of ['backend/uploads/brand', 'frontend/public/media']) {
      mkdirSync(join(root, dir), {recursive:true, mode:0o700});
    }
    for (const dir of ['backend', 'frontend/public']) mkdirSync(join(src, dir), {recursive:true, mode:0o700});
    writeFileSync(join(root,'backend/.env'), 'fixture', {mode:0o644});
    writeFileSync(join(root,'backend/uploads/brand/favicon-512.png'), 'fixture', {mode:0o600});
    writeFileSync(join(root,'backend/uploads/private'), 'fixture', {mode:0o600});
    const apply = () => execFileSync('python3',[script,root,process.env.USER],{stdio:'pipe'});
    for (let i=0;i<2;i++) {
      execFileSync('rsync',['-a','--no-group','--no-owner','--no-perms','--executability',src+'/',root+'/']);
      if(i) assert.equal(mode('backend'),0o710);
      apply();
      for (const dir of ['backend','frontend','frontend/public']) assert.equal(mode(dir),0o710);
      assert.equal(mode('backend/.env'),0o600);
      assert.equal(mode('backend/uploads/private'),0o600);
      assert.equal(mode('backend/uploads/brand/favicon-512.png'),0o640);
    }
    symlinkSync(join(root,'backend/.env'),join(root,'backend/uploads/brand/logo-icon.svg'));
    assert.throws(apply);
    assert.equal(mode('backend/.env'),0o600);
  } finally { rmSync(path,{recursive:true,force:true}); }
});
test('all deployments protect media, including admin-only releases',()=>{
  const text=readFileSync(new URL('./deploy.sh',import.meta.url),'utf8');
  assert.match(text,/rsync -avz --no-group --no-owner --no-perms --executability/);
  assert.match(text,/media-access\.py/);
  assert.ok(text.indexOf('apply_media_access\n',text.indexOf('rsync -avz'))>text.indexOf('rsync -avz'));
});

