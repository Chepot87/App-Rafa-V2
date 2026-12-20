const assert=require('node:assert/strict');

module.exports=async function guideQA({page,base,check}) {
  const {guideFor}=await import('../modular/core/guide.mjs');
  const initial=page.viewportSize();
  const go=action=>page.locator('[data-act="'+action+'"]').first().click();
  const history=()=>page.evaluate(()=>JSON.stringify(window.TalkPlayJournal.rows()));
  const button=page.locator('#guide-open'), dialog=page.locator('dialog.tp-guide');
  async function exercise(topic,lang,escape=false){
    const {label,title,steps,done}=guideFor(topic,lang);
    await button.waitFor();
    assert.equal(await dialog.isVisible(),false);
    assert.equal(await button.getAttribute('aria-label'),label);
    const bounds=await button.boundingBox();
    assert.ok(bounds.width>=44 && bounds.height>=44,topic+' target');
    const before=await history();
    await button.focus();
    await page.keyboard.press('Enter');
    await dialog.waitFor();
    assert.equal(await dialog.locator('h2').textContent(),title);
    assert.deepEqual(await dialog.locator('li').allTextContents(),steps);
    assert.equal(await dialog.locator('button').textContent(),done);
    assert.ok(await dialog.evaluate(d=>d.contains(document.activeElement)&&d.scrollWidth<=d.clientWidth+1));
    await check(lang+' guide '+topic);
    if(escape) await page.keyboard.press('Escape');
    else await page.locator('#guide-done').click();
    await page.waitForFunction(()=>document.activeElement.id==='guide-open');
    assert.equal(await dialog.isVisible(),false);
    assert.equal(await history(),before,'Guide must not create a journal row');
  }
  for(const [lang,width] of [['es',320],['en',1280],['pt-BR',390]]){
    await page.setViewportSize({width,height:650});
    await page.goto(base+'/modular/index.html');
    await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});
    await page.reload();
    await page.locator('#global-language').selectOption(lang);
    await exercise('landing',lang,true);
    await go('role:pro');
    await page.locator('nav [data-act="go:patients"]').click();
    await go('go:patientNew');
    await page.locator('#newalias').fill('QA In progress');
    await exercise('patientNew',lang);
    assert.equal(await page.locator('#newalias').inputValue(),'QA In progress');
    await page.locator('#switch').click();
    await go('role:family');
    await page.locator('html[data-portal=family]').waitFor();
    await exercise('family',lang,true);
    await page.goto(base+'/modular/index.html?portal=child');
    await page.locator('[data-act="chooseGame:vocab"]').waitFor({state:'attached'});
    await exercise('childHome',lang);
    await page.goto(base+'/modular/activities.html?activity=quiz&lang='+lang);
    await exercise('activities',lang,true);
    await page.locator('#language-select').selectOption(lang==='es'?'en':'es');
    await exercise('activities',lang==='es'?'en':'es');
  }
  await page.setViewportSize(initial);
};
