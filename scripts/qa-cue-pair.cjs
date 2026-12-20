// Exercise the same fictional starting state twice in isolated browser contexts.
// Only the timing of the visual cue changes. No source or scoring overrides.
const assert=require('node:assert/strict');

module.exports=async function verifyCuePair({page,base,storeKey}){
 const browser=page.context().browser();
 const url=base+'/modular/index.html';
 const viewport={width:1180,height:930};
 const source=await browser.newContext({viewport});
 const action=(p,a)=>p.locator('[data-act="'+a+'"]').first().click();
 let state;
 try {
  const p=await source.newPage();
  p.setDefaultTimeout(6000);
  await p.goto(url);
  await p.locator('#global-language').selectOption('es');
  await action(p,'role:pro');
  await p.locator('nav [data-act="go:patients"]').click();
  await action(p,'go:patientNew');
  await p.locator('#newalias').fill('Perfil de prueba');
  await action(p,'createPatient');
  await action(p,'go:setup');
  await p.locator('#activity').selectOption('vocab');
  await action(p,'start');
  await p.locator('[data-act^="answer:"]').first().waitFor();
  state=await source.storageState();
 } finally {await source.close()}

 const runs=[];
 for(const [cued,hits] of [[[1,3],2],[[2,4],0]]){
  const isolated=await browser.newContext({viewport,storageState:state});
  try{
   const p=await isolated.newPage();
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(6000);
   await p.goto(url);
   const read=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),storeKey);
   for(let i=0;i<6;i++){
    await p.locator('[data-act^="answer:"]').first().waitFor();
    const x=(await read()).resume.active.exercise;
    if(i!==5){
     const chosen=[2,4].includes(i)?x.options.find(option=>option!==x.target):x.target;
     await action(p,'answer:'+chosen);
    }
    await action(p,'go:record');
    if(i===5)await action(p,'noanswer');
    if(cued.includes(i)){
     await action(p,'offered:Visual');
     await action(p,'used:Visual');
     await p.locator('[data-act="used:Visual"][aria-pressed=true]').waitFor();
    }
    await action(p,'record');
    await action(p,i===5?'finish':i===2?'repeat':'next');
   }
   const field=p.locator('#reportnote');
   await field.waitFor();
   const record=(await read()).sessions.at(-1);
   assert.equal(record.rows.length,6);
   assert.equal(await p.locator('.report-observations').count(),0);
   assert.equal(record.approved,false);
   runs.push(record.rows.map(r=>[r.exercise,r.attempt,r.target,r.answer,r.result]));
   assert.deepEqual(await p.locator('.report-metrics dd').allTextContents(),['2 / 5','1 / 1','3 / 6']);
   assert.equal(await p.locator('.cue-line').count(),1);
   assert.ok((await p.locator('.cue-line b').innerText()).endsWith(hits+'/2'));
   assert.match(record.note,/Ejercicios: 5\. Intentos confirmados: 6\. Aciertos: 3\. Sin respuesta: 1\./);
   assert.ok(record.note.includes('Aciertos con esta pista: '+hits+'/2.'));
   assert.equal(await field.inputValue(),record.note);
   await p.locator('.cue-evidence summary').click();
   const evidence=p.locator('.cue-evidence li');
   assert.deepEqual(await evidence.locator('small').allTextContents(),cued.map(i=>record.rows[i].result));
   const {attemptExample}=await import('../modular/core/session-report.mjs');
   for(const [position,index] of cued.entries()){
    assert.ok((await evidence.nth(position).innerText()).includes(attemptExample('es',record.rows[index])));
   }
   assert.deepEqual((await read()).sessions.at(-1),record);
   assert.deepEqual(errors,[]);
   console.log('Cue comparison verified: '+hits+'/2, 5 exercises, 6 attempts, 3 correct, 1 no response');
  }finally{await isolated.close()}
 }
 assert.deepEqual(runs[0],runs[1]);
};
