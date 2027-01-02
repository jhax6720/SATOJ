import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {projectURL} from '../lib/project.js';
import {fixture} from './fixture.js';

test('EOJ URL, CSP, Edge 함수와 빈 DB 설치 및 재실행 확인', async()=>{
  const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
  const csp=JSON.parse(read('vercel.json')).headers[0].headers.find(h=>h.key==='Content-Security-Policy').value;
  assert.ok(csp.includes(projectURL+'/storage/v1/object/sign/satoj-reports/'));
  assert.ok(csp.includes(projectURL.replace('https:', 'wss:')));
  assert.ok(read('supabase/functions/satoj/index.js').includes(projectURL));
  const db=new PGlite();
  try{
    await db.exec(fixture.split('create schema satoj_private;')[0]);
    await db.exec('create publication supabase_realtime;');
    const sql=read('SATOJ-EOJ-init-v1.3.1.sql');
    for(let i=0;i<2;i++){
      const result=(await db.exec(sql)).at(-1).rows[0];
      assert.equal(result.result,'SATOJ OK',JSON.stringify(result));
      assert.equal(result.admin_count,2);
      assert.equal(result.private_tables,11);
      assert.equal(result.grade_count,7);
    }
  }finally{await db.close()}
});
