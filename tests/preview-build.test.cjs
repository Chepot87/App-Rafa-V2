const {test}=require('node:test');
const assert=require('node:assert/strict');
const {build,ASSETS,sha256,SECURITY_HEADERS,portalHeaders}=require('../scripts/build-preview.cjs');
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
    const bytes=Buffer.from(await r.arrayBuffer());
    const policy=p==='/modular/index.html'?portalHeaders(bytes):SECURITY_HEADERS;
    for(const [name,value] of Object.entries(policy))assert.equal(r.headers.get(name),value,p);
    assert.equal(bytes.length,meta.bytes,p);
    assert.equal(sha256(bytes),meta.sha256,p);
  }
  assert.equal((await get('/modular/core/speech.mjs')).headers.get('content-type'),'text/javascript; charset=utf-8');
  assert.equal((await get('/img/categories/lugares/cine.webp')).status,404);
  assert.equal((await get('/img/categories/lugares/cine-fixed.webp')).status,200);
  const portal=await get('/modular/index.html?portal=child');
  assert.match(portal.headers.get('content-security-policy'),/script-src 'self' 'sha256-[A-Za-z0-9+/]{43}='; script-src-attr 'none'/);
  assert.equal((await get('/.git/config')).status,404);
  assert.equal((await get('/docs/batch-09-ci.md')).status,404);
  assert.equal((await get('/modular/tests/catalog.test.mjs')).status,404);
  assert.equal((await get('/version.json','POST')).status,405);
  const head=await get('/version.json','HEAD');
  assert.equal(head.status,200);assert.equal((await head.text()).length,0);
});

test('portal script policy follows module changes and normalizes HTML line endings',()=>{
  const page=code=>'<script type="module">'+code+'</script>';
  assert.deepEqual(portalHeaders(page('a\r\nb')),portalHeaders(page('a\nb')));
  assert.notDeepEqual(portalHeaders(page('a')),portalHeaders(page('b')));
  assert.throws(()=>portalHeaders(''));
  assert.throws(()=>portalHeaders(page('a')+page('b')));
});

test('loopback preview serves the same pinned build and never exposes the checkout',async t=>{
  const {startPreview}=require('../scripts/serve-preview.cjs');
  const {server,manifest}=await startPreview(0);
  t.after(()=>server.close());
  const {address,port}=server.address();
  assert.equal(address,'127.0.0.1');
  const base='http://'+address+':'+port;
  assert.deepEqual(await (await fetch(base+'/version.json')).json(),manifest);
  const portal=await fetch(base+'/?portal=family');
  assert.equal(portal.status,200);
  assert.equal(portal.url,base+'/modular/index.html?portal=family');
  assert.equal(portal.headers.get('x-talk-play-commit'),manifest.commit);
  await portal.arrayBuffer();
  for(const p of ['/.git/config','/AGENTS.md','/scripts/serve-preview.cjs','/img/categories/lugares/cine.webp']){
    assert.equal((await fetch(base+p)).status,404);
  }
  assert.equal((await fetch(base+'/',{method:'POST'})).status,405);
});
