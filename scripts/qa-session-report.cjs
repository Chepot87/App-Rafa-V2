const assert = require('node:assert/strict');
const {readFileSync}=require('node:fs');

// The parent runner provides an isolated browser context and a loopback HTTP origin.
module.exports = async function reportQA({page, base, storeKey, check}) {
 const url = base + '/modular/index.html';
 const find = selector => page.locator(selector);
 const click = action => find('[data-act="'+action+'"]').first().click();
 const session = () => page.evaluate(key=>JSON.parse(localStorage.getItem(key)).sessions.at(-1),storeKey);
 const {translate} = await import('../modular/core/i18n.mjs');
 const {attemptExample}=await import('../modular/core/session-report.mjs');
 const initial = page.viewportSize();
 for(const [locale,width] of [['es',320],['en',1280],['pt-BR',390]]){
  await page.setViewportSize({width,height:820});
  await page.goto(url);
  await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});
  await page.reload();
  await find('#global-language').selectOption(locale);
  await click('role:pro');
  await find('nav [data-act="go:patients"]').click();
  await click('go:patientNew');
  await find('#newalias').fill('QA Report');
  await find('#newgoal').fill('QA profile goal only');
  await click('createPatient');
  await click('go:setup');
  await find('#activity').selectOption('vocab');
  await click('start');
  await find('[data-act^="answer:"]').first().waitFor();
  const exercise=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).resume.active.exercise,storeKey);
  await click('go:record');
  for(const choice of ['record','record:next','record:repeat']){
   assert.ok(await find('[data-act="'+choice+'"]').isDisabled());
  }
  await click('model');
  await click('answer:'+exercise.options.find(o=>o!==exercise.target));
  await click('go:record');
  // Queue both events in one task to force the cue refresh / input ordering.
  await find('[data-act="used:Visual"]').waitFor();
  await page.evaluate(()=>{
   document.querySelector('[data-act="used:Visual"]').click();
   const obs=document.querySelector('#obs');
   obs.value='Private QA <observation> & ñ';
   obs.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await find('[data-act="used:Visual"][aria-pressed="true"]').waitFor();
  assert.equal(await find('#obs').inputValue(),'Private QA <observation> & ñ');
  const readResume=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).resume,storeKey);
  const repeat=find('[data-act="record:repeat"]');
  await check(locale+' save controls with a model');
  for(const [action,label] of [['record:repeat','saveRepeat'],['record:next','saveNext'],['record','saveReview']]){
   const button=find('[data-act="'+action+'"]');
   assert.ok((await button.innerText()).includes(translate(locale,label)));
   const box=await button.boundingBox();
   assert.ok(box.height>=44&&box.width>=44);
  }
  await repeat.focus();
  await page.keyboard.press('Enter');
  await find('[data-act^="answer:"]').first().waitFor();
  const again=await readResume();
  assert.deepEqual(again.active.exercise,exercise);
  assert.equal(again.active.rows.length,1);
  assert.notEqual(again.attempt.id,again.active.rows[0].attemptId);
  assert.equal(again.attempt.answer,null);
  assert.deepEqual(again.attempt.used,[]);
  await page.reload();
  await find('[data-act^="answer:"]').first().waitFor();
  assert.deepEqual(await readResume(),again);
  await click('answer:'+exercise.target);
  await click('go:record');
  await click('offered:Visual');
  await click('used:Visual');
  await find('[data-act="used:Visual"][aria-pressed=true]').waitFor();
  await find('#obs').fill('Private QA retry\nSegunda línea');
  await find('#mode').selectOption('Imitado');
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).resume.attempt.mode==='Imitado',storeKey);
  // Simulate a full browser store at confirmation in the isolated test context.
  const beforeFailure=await readResume();
  await page.evaluate(k=>{
   const write=Storage.prototype.setItem;
   Storage.prototype.setItem=function(key,value){
    if(key===k){
     Storage.prototype.setItem=write;
     throw new DOMException('QA full','QuotaExceededError');
    }
    return write.call(this,key,value);
   };
  },storeKey);
  await click('record:next');
  await find('#storage-reload').waitFor();
  assert.deepEqual(await readResume(),beforeFailure);
  assert.equal(await find('#obs').inputValue(),'Private QA retry\nSegunda línea');
  assert.equal(await find('#mode').inputValue(),'Imitado');
  assert.equal(await find('[data-act="used:Visual"]').getAttribute('aria-pressed'),'true');
  // Two saves scheduled before the first lock resolves must confirm just one row.
  await page.evaluate(()=>{
   const button=document.querySelector('[data-act="record:next"]');
   button.click();
   button.click();
  });
  await find('[data-act^="answer:"]').first().waitFor();
  const next=await readResume();
  assert.equal(next.active.exercise.n,2);
  assert.equal(next.active.rows.length,2);
  assert.equal(next.active.rows[1].exposed,true);
  assert.equal(next.active.rows[1].mode,'Imitado');
  assert.equal(next.active.rows[1].attempt,2);
  assert.equal(next.attempt.note,'');
  assert.equal(next.attempt.mode,'');
  await click('go:record');
  await click('noanswer');
  await find('[data-act="record"]:enabled').waitFor();
  await find('#obs').fill('Private QA pause');
  await click('record');
  await find('[data-act="finish"]').waitFor();
  await check(locale+' session choices after explicit nonresponse');
  assert.equal(await find('.attempt-review .report-log li:visible').count(),3);
  assert.equal(await find('.attempt-review .report-observation').count(),3);
  assert.equal(await find('.attempt-review .report-log li strong').last().textContent(),translate(locale,'exerciseAttempt',{e:2,a:1}));
  assert.ok(await find('.attempt-review').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await click('finish');
  const field=find('#reportnote');
  await field.waitFor();
  const note=await field.inputValue();
  assert.ok(note.includes(translate(locale,'reportCueScore',{correct:1,used:2})));
  assert.ok(note.includes(translate(locale,'reportModel',{shown:1,exposed:2})));
  assert.ok(note.includes('Private QA <observation> & ñ'));
  assert.equal((await session()).note,note);
  assert.equal((await session()).approved,false);
  assert.deepEqual(await find('.report-metrics dd').allTextContents(),['0 / 2','1 / 1','1 / 3']);
  assert.ok(await find('#copy-note').isDisabled());
  const saved=await session();
  const originals=find('.report-observations');
  assert.equal(await originals.locator('summary').innerText(),translate(locale,'originalNotes',{n:3}));
  assert.equal(await originals.locator('li:visible').count(),0);
  await originals.locator('summary').focus();
  await page.keyboard.press('Enter');
  const contexts=saved.rows.map(r=>attemptExample(locale,r));
  const texts=['Private QA <observation> & ñ','Private QA retry\nSegunda línea','Private QA pause'];
  assert.deepEqual(await originals.locator('strong').allTextContents(),contexts);
  assert.deepEqual(await originals.locator('p').allTextContents(),texts);
  assert.equal(await originals.locator('observation').count(),0);
  for(const [index,text] of texts.entries())assert.ok(note.includes(contexts[index]+' — '+text));
  assert.deepEqual(await session(),saved);
  assert.equal(await find('.report-log[open]').count(),0);
  await check(locale+' three original observations accessible by keyboard');
  const evidence=find('.cue-evidence');
  await evidence.locator('summary').focus();
  await page.keyboard.press('Enter');
  assert.equal(await evidence.locator('li').count(),2);
  assert.deepEqual(await evidence.locator('small').allTextContents(),['Incorrecto','Correcto'].map(k=>translate(locale,k)));
  assert.equal(await field.inputValue(),note);
  await check(locale+' cue evidence in keyboard order');
  await find('.report-log summary').click();
  assert.equal(await find('.report-log li').count(),3);
  assert.equal(await find('.report-log observation').count(),0);
  await check(locale+' session log, model, nonresponse and retry');
  assert.ok(await find('#report-scope').isDisabled());
  await find('#review-note').check();
  await find('#share-summary').check();
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).sessions[0].shared,storeKey);
  assert.ok(await find('#copy-note').isEnabled());
  const scope=find('#report-scope');
  assert.equal(await scope.inputValue(),'session');
  for (const choice of ['session','profile']){
    await scope.selectOption(choice);
    assert.equal(await find('#scope-info').innerText(),translate(locale,choice==='session'?'scopeSessionInfo':'scopeHistoryInfo'));
    for(const format of ['xlsx','csv']){
      const [download]=await Promise.all([page.waitForEvent('download'),click(format)]);
      const data=readFileSync(await download.path());
      assert.ok(download.suggestedFilename().includes(choice==='session'?'-session-':'-history-'));
      assert.ok(download.suggestedFilename().endsWith('.'+format));
      // The offline XLSX writer stores XML without compression. The unit suite also
      // opens the ZIP and parses its sheets with a separate reader.
      if(format==='xlsx')assert.equal(data.readUInt32LE(0),0x04034b50);
      assert.equal(data.includes(Buffer.from('QA profile goal only')),choice==='profile');
      assert.ok(data.includes(Buffer.from('Private QA')));
      assert.ok(data.includes(Buffer.from(translate(locale,'reportCueScore',{correct:1,used:2}))));
    }
  }
  await check(locale+' scoped note downloads');
  // Test copying without touching the computer's actual clipboard.
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>{window.qaCopy=v}}}));
  await find('#copy-note').click();
  assert.equal(await page.evaluate(()=>window.qaCopy),note);
  await find('#switch').click();await click('role:family');
  await find('.panel strong').first().waitFor();
  assert.ok(!(await find('#app').textContent()).includes('Private QA'));
  assert.equal(await originals.count(),0);
  await find('#switch').click();await click('role:pro');
  await find('nav [data-act="go:history"]').click();
  await find('[data-act^="toggle:"]').first().click();
  await find('[data-act^="report:"]').first().click();
  const updated='Private QA edited\nline 2';
  await field.fill(updated);
  await page.waitForFunction(k=>!JSON.parse(localStorage.getItem(k)).sessions[0].approved,storeKey);
  assert.equal((await session()).shared,false);
  for(const selector of ['#copy-note','#report-scope','#share-summary','[data-act=xlsx]','[data-act=csv]','[data-act=assign]'])assert.ok(await find(selector).isDisabled(),selector);
  const nextLocale=locale==='es'?'en':'es';
  await find('#global-language').selectOption(nextLocale);
  assert.equal(await field.inputValue(),updated);
  await originals.locator('summary').click();
  assert.deepEqual(await originals.locator('p').allTextContents(),texts);
  assert.deepEqual(await originals.locator('strong').allTextContents(),saved.rows.map(r=>attemptExample(nextLocale,r)));
  assert.deepEqual((await session()).rows,saved.rows);
  assert.equal((await session()).note,updated);
  assert.ok(!await page.evaluate(k=>window.TalkPlayJournal.csv('en', JSON.parse(localStorage.getItem(k)).patients[0].id).includes('Private QA'),storeKey));
  await check(locale+' note editing cancels sharing and export');
  await find('#switch').click();await click('role:family');
  assert.equal(await find('.panel strong').count(),0);
 }
 await page.setViewportSize(initial);
};
