const {test}=require('node:test');
const assert=require('node:assert/strict');
const {build,ASSETS,sha256,SECURITY_HEADERS}=require('../scripts/build-preview.cjs');
test('preview is commit-pinned, allowlisted and byte-verifiable',async()=>{
  const {worker,manifest}=build();
  assert.match(manifest.commit,/^[0-9a-f]{40}$/);
  assert.equal(Object.keys(manifest.files).length,ASSETS.length);
  const {default:app}=await import('data:text/javascript;base64,'+Buffer.from(worker).toString('base64'));
  const get=(p,method='GET')=>app.fetch(new Request('https://preview.example'+p,{method}));
  const root=await get('/?qa=1');
  assert.equal(root.status,302);
  assert.equal(root.headers.get('location'),'/modular/index.html?qa=1');
  const v=await get('/version.json');
  assert.deepEqual(await v.json(),manifest);
  for(const [p,meta] of Object.entries(manifest.files)){
    const r=await get(p);
    assert.equal(r.status,200,p);
    assert.equal(r.headers.get('x-talk-play-commit'),manifest.commit,p);
    assert.equal(r.headers.get('cache-control'),'no-store',p);
    assert.match(r.headers.get('x-robots-tag'),/noindex/,p);
    for(const [name,value] of Object.entries(SECURITY_HEADERS))assert.equal(r.headers.get(name),value,p);
    const bytes=Buffer.from(await r.arrayBuffer());
    assert.equal(bytes.length,meta.bytes,p);
    assert.equal(sha256(bytes),meta.sha256,p);
  }
  assert.equal((await get('/modular/core/speech.mjs')).headers.get('content-type'),'text/javascript; charset=utf-8');
  assert.equal((await get('/.git/config')).status,404);
  assert.equal((await get('/docs/batch-09-ci.md')).status,404);
  assert.equal((await get('/modular/tests/catalog.test.mjs')).status,404);
  assert.equal((await get('/version.json','POST')).status,405);
  const head=await get('/version.json','HEAD');
  assert.equal(head.status,200);assert.equal((await head.text()).length,0);
});
