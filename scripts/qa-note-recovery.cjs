const assert=require('node:assert/strict');

// New, disposable contexts. Never reuse a user's storage, clipboard or downloads.
module.exports=async function noteRecoveryQA({page,base,storeKey}){
 const {translate}=await import('../modular/core/i18n.mjs');
 const url=base+'/modular/index.html';
 const browser=page.context().browser();
 const profile={id:'P001',age:5,name:'QA'};
 const row={exercise:1,attempt:1,activity:'vocab',category:'Animales',target:'dog',answer:'dog',
  result:'Correcto',note:'Private QA original',offered:[],used:[]};
 const fixture={schemaVersion:3,resume:null,patients:[profile],notes:{},goals:{},assignments:[],
  practiceRuns:[],events:[],sessions:[{id:'reviewed',patient:profile.id,category:row.category,activity:row.activity,
   date:'2026-12-20T00:00:00Z',rows:[row],note:'QA reviewed',approved:true,shared:true}]};
 const pauseWrites=p=>p.evaluate(key=>{
  const write=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){
   if(k===key)throw new DOMException('QA full','QuotaExceededError');
   return write.call(this,k,v);
  };
  window.restoreWrites=()=>{Storage.prototype.setItem=write};
 },storeKey);
 const saved=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).sessions[0],storeKey);
 const action=(p,key)=>p.locator('[data-act="'+key+'"]').first().click();
 const open=async (p,lang)=>{
  await p.goto(url+'?lang='+lang);
  await action(p,'role:pro');
  await p.locator('nav [data-act="go:history"]').click();
  await action(p,'toggle:reviewed');
  await action(p,'report:reviewed');
  await p.locator('#reportnote').waitFor();
 };
 for(const [lang,width] of [['es',320],['en',1280],['pt-BR',390]]){
  const ctx=await browser.newContext({viewport:{width,height:800}});
  const errors=[];
  ctx.setDefaultTimeout(6000);
  ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  try{
   const editor=await ctx.newPage();
   await editor.goto(url);
   await editor.evaluate(([key,f])=>localStorage.setItem(key,JSON.stringify(f)),[storeKey,fixture]);
   await open(editor,lang);
   const field=editor.locator('#reportnote');
   const retry=editor.locator('#retry-note');
   const changed='Borrador QA · edição\nSegunda línea';
   // The storage quota can be exhausted even when Web Locks are available.
   await pauseWrites(editor);
   await field.fill(changed);
   await retry.waitFor();
   assert.deepEqual(await saved(editor),fixture.sessions[0]);
   assert.ok(await editor.locator('#copy-note').isDisabled());
   assert.ok(await editor.locator('#review-note').isDisabled());
   assert.equal(await editor.locator('#note-save-status').innerText(),translate(lang,'noteFailed'));
   const guarded=await editor.evaluate(()=>{
    const event=new Event('beforeunload',{cancelable:true});
    return !window.dispatchEvent(event);
   });
   assert.ok(guarded);
   await editor.locator('#switch').click();
   await editor.locator('nav [data-act="go:patients"]').click();
   await editor.locator('#global-language').selectOption(lang==='es'?'en':'es');
   await editor.evaluate(k=>navigator.locks.request(k+'-exclusive-write',()=>{}),storeKey);
   assert.equal(await field.inputValue(),changed);
   assert.equal(await editor.locator('#global-language').inputValue(),lang);
   assert.ok(await editor.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await editor.evaluate(()=>window.restoreWrites());
   await retry.click();
   await editor.waitForFunction(k=>!JSON.parse(localStorage.getItem(k)).sessions[0].approved,storeKey);
   assert.deepEqual(await saved(editor),{...fixture.sessions[0],note:changed,approved:false,shared:false});
   assert.ok(await retry.isHidden());
   assert.ok(await editor.locator('#copy-note').isDisabled());
   await editor.locator('#review-note').check();
   await editor.locator('#share-summary').check();
   await editor.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).sessions[0].shared,storeKey);
   console.log(lang,'failed note save, navigation guard, retry and manual reapproval verified');

   const family=await ctx.newPage(),second=await ctx.newPage();
   await family.goto(url+'?lang='+lang);
   await action(family,'role:family');
   await family.locator('.panel strong').waitFor();
   await open(second,lang);
   assert.ok(await second.locator('#copy-note').isEnabled());
   await second.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{window.copied=true}}}));
   assert.ok(!(await family.locator('#app').innerText()).includes('Borrador QA'));
   await second.locator('.report-observations summary').click();
   assert.equal(await second.locator('.report-observations p').innerText(),row.note);
   assert.equal(await second.locator('#reportnote').inputValue(),changed);
   await field.fill('QA changed again');
   await editor.waitForFunction(k=>!JSON.parse(localStorage.getItem(k)).sessions[0].shared,storeKey);
   await family.locator('.panel strong').waitFor({state:'detached'});
   await second.locator('#storage-reload').waitFor();
   assert.equal(await second.locator('.report-observations').count(),0);
   for(const selector of ['#copy-note','#review-note','#share-summary','#report-scope','[data-act=xlsx]','[data-act=csv]','[data-act=assign]']){
    assert.ok(await second.locator(selector).isDisabled(),selector);
   }
   assert.ok(await second.locator('#reportnote').evaluate(el=>el.readOnly));
   await second.locator('#copy-note').evaluate(b=>b.click());
   assert.ok(!await second.evaluate(()=>window.copied));
   await family.locator('#global-language').selectOption(lang==='es'?'en':'es');
   assert.equal(await family.locator('.panel strong').count(),0);
   await second.locator('#global-language').selectOption(lang==='es'?'en':'es');
   assert.ok(await second.locator('#copy-note').isDisabled());
   await open(second,lang);
   assert.equal(await second.locator('#reportnote').inputValue(),'QA changed again');
   assert.ok(await second.locator('#copy-note').isDisabled());
   console.log(lang,'three-tab revocation and reload verified');

   // Never overwrite a concurrent edit when retrying a failed save.
   await pauseWrites(second);
   await second.locator('#reportnote').fill('Pending in other tab');
   await second.locator('#retry-note').waitFor();
   await field.fill('Latest saved QA');
   await second.waitForFunction(()=>document.querySelector('#reportnote').readOnly);
   await second.evaluate(()=>window.restoreWrites());
   assert.ok(await second.locator('#retry-note').isHidden());
   await second.locator('#switch').click();
   assert.equal(await second.locator('#reportnote').inputValue(),'Pending in other tab');
   assert.equal(await second.locator('#note-save-status').innerText(),translate(lang,'editPending'));
   assert.equal((await saved(editor)).note,'Latest saved QA');
   assert.deepEqual(errors,[]);
   console.log(lang,'pending draft and concurrent saved edit preserved');
  }finally{await ctx.close()}
 }
};
