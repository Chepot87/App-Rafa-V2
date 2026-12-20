const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const {SECURITY_HEADERS,portalHeaders}=require('./build-preview.cjs');const http=require('http'),fs=require('fs'),path=require('path');const root=process.cwd(),mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep)||file.includes('_Local Resources')||file.includes('.git')){res.writeHead(403);return res.end()}fs.readFile(file,(e,data)=>{if(e){res.writeHead(404);return res.end()}res.writeHead(200,{...(file===path.join(root,'modular','index.html')?portalHeaders(data):SECURITY_HEADERS),'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(data)})});let browser; (async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch({channel:process.env.QA_BROWSER_CHANNEL||'msedge',headless:true});const base='http://127.0.0.1:'+server.address().port;let errors=[],issues=[],count=0;const context=await browser.newContext({viewport:{width:320,height:740},reducedMotion:'reduce'});await context.exposeFunction('__qaCspViolation',v=>issues.push(['CSP violation',v]));await context.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>globalThis.__qaCspViolation({directive:e.violatedDirective,blocked:e.blockedURI})));const page=await context.newPage();page.setDefaultTimeout(5000);page.on('pageerror',e=>errors.push(e.message));const ax=await page.context().newCDPSession(page);async function check(tag){await page.waitForTimeout(50);const r=await page.evaluate(()=>({w:innerWidth,doc:document.documentElement.scrollWidth,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,focus:document.activeElement?.tagName,overflow:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+2&&e.getBoundingClientRect().width>0&&getComputedStyle(e).visibility!=='hidden').slice(0,5).map(e=>e.tagName+'.'+e.className)}));count++;if(r.doc>r.w)issues.push([tag,r]);console.log(tag,JSON.stringify(r));}
for(const lang of ['es','en','pt-BR']){await page.goto(base+'/modular/index.html');await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await page.goto(base+'/modular/index.html?portal=child');await page.locator('#global-language').selectOption(lang);await check(lang+' child');await page.locator('summary').click();await page.locator('[data-act="chooseGame:vocab"]').click();await page.locator('[data-act="free:Animales"]').click();await page.locator('[data-act="playNow:all"]').click();await check(lang+' vocab');const nodes=(await ax.send('Accessibility.getFullAXTree')).nodes.filter(n=>!n.ignored&&n.role?.value==='button').map(n=>n.name?.value);console.log('AX vocab buttons',JSON.stringify(nodes));const expected={es:'Opcion',en:'Option','pt-BR':'Opcao'}[lang];if(nodes.filter(n=>n?.startsWith(expected+' ')).length<3)issues.push(['AX option names',lang,nodes]);const first=page.locator('[data-act^="practiceAnswer:"]').first();await first.focus();await page.keyboard.press('Enter');await check(lang+' selected');const focused=await page.evaluate(()=>document.activeElement?.dataset?.act);console.log('focus after selection',focused);if(!focused?.startsWith('practiceAnswer:'))issues.push(['focus lost',lang,focused]);for(const activity of ['flashcards','quiz','match','directions','expressive','actions']){await page.goto(base+'/modular/activities.html?activity='+activity+'&lang='+lang);if(activity==='flashcards')await page.locator('button[onclick="openDefaultFlashcards()"]').click();if(activity==='directions')await page.locator('button[onclick="startDirections(3)"]').click();if(activity==='expressive')await page.locator('button[onclick="startExpressive(\'name\')"]').click();if(activity==='actions'){const b=page.locator('#screen-actions .level-btn').first();await b.click()}await check(lang+' '+activity);
const visibleAX=(await ax.send('Accessibility.getFullAXTree')).nodes.filter(n=>!n.ignored);
const namesOf=role=>visibleAX.filter(n=>n.role?.value===role).map(n=>n.name?.value);
const assertAX=(ok,message)=>{if(!ok)issues.push(['accessibility tree',lang,activity,message]);};
const texts=await page.locator(({flashcards:'#fc-word',quiz:'#q-options button',match:'#m-options button',directions:'#d-options button',expressive:'.expressive-visual-card',actions:'.action-scene'})[activity]).allTextContents();
if(activity==='flashcards')assertAX(namesOf('StaticText').includes(texts[0].trim()),'visible teaching word not exposed');
if(activity==='quiz'||activity==='match')assertAX(texts.length>0&&texts.every(t=>namesOf('button').some(n=>n&&t.trim().endsWith(n))),'visible text option missing accessible name');
if(activity==='directions'){const labels={es:'Opcion visual ',en:'Visual option ','pt-BR':'Opcao visual '}[lang];assertAX(texts.length===4&&texts.every((_,i)=>namesOf('button').includes(labels+(i+1))),'neutral directions buttons missing');}
if(activity==='expressive')assertAX(namesOf('image').includes({es:'Imagen para nombrar',en:'Image to name','pt-BR':'Imagem para nomear'}[lang]),'naming stimulus label missing');
if(activity==='actions')assertAX(namesOf('image').includes({es:'Escena visual para describir',en:'Visual scene to describe','pt-BR':'Cena visual para descrever'}[lang]),'scene label missing');
console.log('AX verified',lang,activity);
const selector={flashcards:'#fc-next-btn',quiz:'#q-options button',match:'#m-options button',directions:'#d-options button',expressive:'#e-support-btn',actions:'#action-outcomes button'}[activity];const control=page.locator(selector).first();await control.focus();await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');await control.focus();const focusVisible=await control.evaluate(e=>e.matches(':focus-visible')||getComputedStyle(e).outlineStyle!=='none');await page.keyboard.press('Enter');await check(lang+' '+activity+' keyboard');console.log('keyboard',lang,activity,focusVisible,await page.evaluate(()=>document.activeElement?.tagName));if(!focusVisible)issues.push(['keyboard focus visibility',lang,activity]);let relevant=await page.locator('#q-options button:visible,#m-options button:visible,#d-options button:visible,.expressive-visual-card:visible,.action-scene:visible').evaluateAll(a=>a.map(e=>({tag:e.tagName,aria:e.getAttribute('aria-label'),alt:e.getAttribute('alt'),text:e.innerText?.trim().slice(0,60),imgs:[...e.querySelectorAll('img')].map(i=>i.alt)})));console.log('visual',JSON.stringify(relevant));}}
for(const lang of ['es','en','pt-BR']){await page.goto(base+'/modular/index.html');await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await page.reload();await page.locator('#global-language').selectOption(lang);await check(lang+' landing');await page.locator('[data-act="role:pro"]').click();await check(lang+' pro');await page.locator('nav [data-act="go:patients"]').click();await page.locator('[data-act="go:patientNew"]').click();await page.locator('#newalias').fill('QA fictitious');await page.locator('[data-act="createPatient"]').click();await check(lang+' profile');
for(const id of ['goal','patientnote']){const input=page.locator('#'+id);if(await input.count()!==1||await page.locator('label[for="'+id+'"]').count()!==1)issues.push(['missing profile label',lang,id]);}
await page.locator('[data-act="go:setup"]').click();await page.locator('[data-act="count:3"]').click();if(await page.locator('[data-act="count:3"]').getAttribute('aria-pressed')!=='true')issues.push(['count pressed state',lang]);await check(lang+' setup');await page.locator('#switch').click();await page.locator('[data-act="role:family"]').click();await check(lang+' family profile')}
for(const lang of ['es','en','pt-BR']){
 await page.goto(base+'/modular/index.html');await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await page.reload();await page.locator('#global-language').selectOption(lang);
 await page.locator('[data-act="role:pro"]').click();if(await page.locator('#storage-recovery').isVisible())issues.push(['recovery visible without corruption',lang]);
 await page.evaluate(()=>localStorage.setItem('talk-play-unified-practice-v1','{broken-demo-journal'));await page.reload();await page.locator('[data-act="role:pro"]').click();
 await page.locator('nav [data-act="go:patients"]').waitFor({state:'visible'});if(!await page.locator('#storage-recovery').isVisible())issues.push(['recovery missing on pro portal',lang]);
 else{await page.evaluate(()=>{window.__qaConfirmCount=0;window.confirm=()=>{window.__qaConfirmCount++;return true}});const [d]=await Promise.all([page.waitForEvent('download',{timeout:6000}),page.locator('#storage-recovery').click({timeout:3000})]);if(await page.evaluate(()=>window.__qaConfirmCount)!==1)issues.push(['recovery confirmation missing',lang]);const backup=JSON.parse(fs.readFileSync(await d.path(),'utf8'));if(!backup.sources.some(x=>x.raw==='{broken-demo-journal'))issues.push(['recovery did not contain corrupt source',lang]);}
 await check(lang+' corrupt journal pro');await page.locator('#switch').click();await page.locator('[data-act="role:child"]').click();await page.locator('[data-act="role:child"]').waitFor({state:'detached'});if(await page.locator('#storage-recovery').isVisible())issues.push(['recovery visible in child portal',lang]);
 await page.evaluate(()=>localStorage.setItem('talk-play-modular-preview-v2-full-catalog','{broken-modular'));await page.reload();if(!await page.locator('#storage-reload').isVisible())issues.push(['reload action missing',lang]);await check(lang+' corrupt modular');
}

await page.goto(base+'/modular/index.html');await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await page.reload();await page.locator('[data-act="role:pro"]').click();
const other=await page.context().newPage();await other.goto(base+'/modular/index.html');await other.locator('[data-act="role:pro"]').click();
await Promise.all([page.evaluate(()=>window.TalkPlayJournal.append({answer:'tab-a',activity:'quiz',kind:'answer'})),other.evaluate(()=>window.TalkPlayJournal.append({answer:'tab-b',activity:'quiz',kind:'answer'}))]);
const ids=await page.evaluate(()=>window.TalkPlayJournal.rows().map(r=>r.answer).sort());if(JSON.stringify(ids)!=='["tab-a","tab-b"]')issues.push(['concurrent journal rows',ids]);
await page.evaluate(()=>window.TalkPlayJournal.reset());
await other.locator('#storage-reload').waitFor({state:'visible',timeout:5000});
const rejected=await other.evaluate(()=>window.TalkPlayJournal.append({id:'stale-tab',activity:'quiz',kind:'answer'}));if(rejected!==null)issues.push(['stale tab accepted a journal append']);
if(await page.evaluate(()=>window.TalkPlayJournal.rows().length)!==0)issues.push(['reset resurrected rows']);
await other.reload();await other.locator('[data-act="role:pro"]').click();await other.evaluate(()=>window.TalkPlayJournal.append({answer:'fresh-tab',activity:'quiz',kind:'answer'}));const fresh=await page.evaluate(()=>window.TalkPlayJournal.rows().map(r=>r.answer));if(JSON.stringify(fresh)!=='["fresh-tab"]')issues.push(['reloaded tab unable to save',fresh]);
await other.close();await check('cross-tab append and reset');
await page.evaluate(()=>localStorage.setItem('talk-play-unified-practice-v1-incomplete','1'));await page.reload();await page.locator('[data-act="role:pro"]').click();await page.locator('nav [data-act="go:patients"]').waitFor({state:'visible'});if(!await page.locator('#storage-ack').isVisible())issues.push(['legacy warning acknowledgement unavailable']);else{await page.evaluate(()=>{window.confirm=()=>true});await page.locator('#storage-ack').click();if(await page.evaluate(()=>window.TalkPlayJournal.failed()))issues.push(['acknowledged warning still active'])}await check('legacy warning acknowledgement');

await page.goto(base+'/modular/index.html');await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await page.reload();
const concurrent=await page.context().newPage();await concurrent.goto(base+'/modular/index.html');
const enterPatientForm=async(p,name)=>{await p.locator('[data-act="role:pro"]').click();await p.locator('nav [data-act="go:patients"]').click();await p.locator('[data-act="go:patientNew"]').click();await p.locator('#newalias').fill(name)};
await enterPatientForm(page,'QA Alice');await enterPatientForm(concurrent,'QA Bob');
const storeKey='talk-play-modular-preview-v2-full-catalog';
await page.evaluate(async key=>{await new Promise(resolve=>{navigator.locks.request(key+'-exclusive-write',()=>{resolve();return new Promise(release=>{window.__releaseAuditLock=release})})})},storeKey);
await Promise.all([page.locator('[data-act="createPatient"]').click(),concurrent.locator('[data-act="createPatient"]').click()]);
if(await page.evaluate(key=>localStorage.getItem(key),storeKey)!==null)issues.push(['modular write bypassed held origin lock']);
await page.evaluate(()=>window.__releaseAuditLock());
await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'null')?.patients?.length===1,storeKey);
await Promise.race([page.locator('#storage-reload').waitFor({state:'visible',timeout:5000}),concurrent.locator('#storage-reload').waitFor({state:'visible',timeout:5000})]);
const initialNames=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).patients.map(p=>p.name),storeKey);
if(initialNames.length!==1)issues.push(['concurrent writes did not retain exactly one committed snapshot',initialNames]);
const loser=initialNames[0]==='QA Alice'?concurrent:page,missing=initialNames[0]==='QA Alice'?'QA Bob':'QA Alice';
await loser.locator('#storage-reload').waitFor({state:'visible'});await loser.reload();await enterPatientForm(loser,missing);await loser.locator('[data-act="createPatient"]').click();await loser.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'null')?.patients?.length===2,storeKey);
const finalNames=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).patients.map(p=>p.name).sort(),storeKey);if(JSON.stringify(finalNames)!=='["QA Alice","QA Bob"]')issues.push(['retry after conflict lost profile',finalNames]);
await concurrent.close();await check('modular exclusive lock conflict and retry');

await page.goto(base+'/modular/index.html');await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await page.reload();
await enterPatientForm(page,'QA Identity A');await page.locator('[data-act="createPatient"]').click();
await page.locator('[data-act="go:setup"]').click();await page.locator('[data-act="start"]').click();
await page.locator('[data-act^="answer:"]').first().click();await page.locator('[data-act="go:record"]').click();await page.locator('#obs').fill('Identity QA note');await page.locator('[data-act="record"]').click();await page.locator('[data-act="finish"]').click();
await page.locator('[data-field="approved"]').check();await page.locator('[data-act="assign"]').click();
await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'null')?.assignments?.length===1,storeKey);
const checked=await page.evaluate(key=>{const s=JSON.parse(localStorage.getItem(key)),patient=s.patients[0].id;return {valid:s.events.every(e=>e.patient===patient&&e.runId===s.sessions[0].id),csv:window.TalkPlayJournal.csv('en',patient),warning:window.TalkPlayJournal.failed()}},storeKey);if(!checked.valid||checked.warning||!checked.csv.includes('Identity QA note'))issues.push(['guided session identity validation',checked.valid,checked.warning]);
await page.locator('#switch').click();await page.locator('[data-act="role:family"]').click();await page.locator('[data-act^="toggle:A"]').first().click();await page.locator('[data-act^="practice:A"]').first().click();await page.locator('[data-act^="practiceAnswer:"]').first().click();await page.locator('[data-act="practiceExit"]').click();
await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'null')?.practiceRuns?.length===1,storeKey);
const familyIdentity=await page.evaluate(key=>{const s=JSON.parse(localStorage.getItem(key)),r=s.practiceRuns[0],events=s.events.filter(e=>e.runId===r.id);return events.length>0&&events.every(e=>e.context==='home-practice'&&e.patient===r.patient)&&!window.TalkPlayJournal.failed()},storeKey);
if(!familyIdentity)issues.push(['family practice identity']);
await page.locator('[data-act="practiceDone"]').click();await page.locator('#switch').click();await page.locator('[data-act="role:pro"]').click();await page.locator('nav [data-act="go:patients"]').click();await page.locator('[data-act^="patient:"]').first().click();await page.locator('[data-act="go:setup"]').click();await page.locator('[data-act="start"]').click();await page.locator('[data-act^="answer:"]').first().click();await page.locator('[data-act="go:record"]').click();await page.locator('[data-act="record"]').click();await page.evaluate(()=>{window.confirm=()=>true});await page.locator('[data-act="cancel"]').click();await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'null')?.resume===null,storeKey);
const canceled=await page.evaluate(key=>{const s=JSON.parse(localStorage.getItem(key));return s.events.every(e=>[...s.sessions,...s.practiceRuns].some(r=>r.id===e.runId))&&!window.TalkPlayJournal.failed()},storeKey);if(!canceled)issues.push(['cancelled session orphaned events']);await check('guided session, assigned practice and cancellation');
await page.evaluate(key=>{const s=JSON.parse(localStorage.getItem(key));const second={id:crypto.randomUUID(),name:'QA Identity B',age:null,goal:''};s.patients.push(second);s.sessions.push({...s.sessions[0],patient:second.id});localStorage.setItem(key,JSON.stringify(s))},storeKey);await page.reload();await page.locator('[data-act="role:pro"]').click();await page.locator('#storage-recovery').waitFor({state:'visible'});
const isolated=await page.evaluate(key=>{const s=JSON.parse(localStorage.getItem(key));return window.TalkPlayJournal.failed()&&s.patients.every(p=>!window.TalkPlayJournal.csv('en',p.id).includes('Identity QA note'))&&window.TalkPlayJournal.recoverySnapshot().sources.some(x=>x.source===key)},storeKey);if(!isolated)issues.push(['duplicate run browser export crossed patient']);await check('ambiguous run browser quarantine');

await page.goto(base+'/modular/index.html');
const legacy=await page.evaluate(async key=>{
 localStorage.clear();sessionStorage.clear();const {createExercise,practiceTargets}=await import('/modular/core/activity-runtime.mjs');const {selectionEvent,appendEvent}=await import('/modular/core/event-log.mjs');
 const seed=42,ids=practiceTargets('animals',seed),x=createExercise({activityId:'vocab',categoryId:'animals',seed,n:1,count:3,targetId:ids[0],version:1});
 const task={runId:crypto.randomUUID(),attemptId:crypto.randomUUID(),category:'Animales',assignment:null,patient:null,game:'vocab',index:0,seed,ids,selected:x.target,visited:[],startedAt:new Date().toISOString()};
 const event=selectionEvent({context:'free-play',runId:task.runId,attemptId:task.attemptId,patient:null,exercise:x,response:x.target,locale:'en'});
 localStorage.setItem('talk-play-modular-language-v1','en');localStorage.setItem(key,JSON.stringify({schemaVersion:3,sessions:[],assignments:[],goals:{},notes:{},events:appendEvent([],event),patients:[],practiceRuns:[],resume:{role:'child',page:'practice',patient:'',category:'Animales',activity:'exclude',count:3,active:null,attempt:null,homeTask:task}}));
 return {options:x.options,target:x.target,eventId:event.id};
},storeKey);
await page.reload();await page.locator('[data-act="practiceNext"]').waitFor({state:'visible'});
const priorOptions=await page.locator('[data-act^="practiceAnswer:"]').evaluateAll(a=>a.map(b=>b.dataset.act.split(':')[1]));
if(JSON.stringify(priorOptions)!==JSON.stringify(legacy.options))issues.push(['legacy resumed options changed',priorOptions,legacy.options]);
if(!await page.getByText('Previous exercise preserved.',{exact:false}).isVisible())issues.push(['legacy notice missing']);
await page.locator('[data-act="practiceNext"]').click();await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.resume?.homeTask?.activityVersion===2,storeKey);
await page.locator('[data-act^="practiceAnswer:"]').first().click();await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.events?.length===2,storeKey);
const versions=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).events.map(e=>({id:e.id,version:e.activityVersion})),storeKey);
if(versions[0].id!==legacy.eventId||versions[0].version!==1||versions[1].version!==2)issues.push(['legacy event history changed',versions]);await check('legacy exercise replay and next-version transition');

await page.goto(base+'/modular/index.html');await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});
const profiles=await page.evaluate(key=>{const a=crypto.randomUUID(),b=crypto.randomUUID();localStorage.setItem(key,JSON.stringify({schemaVersion:3,resume:null,sessions:[],assignments:[],goals:{},notes:{},events:[],practiceRuns:[],patients:[{id:a,name:'QA Notes A',age:null,goal:''},{id:b,name:'QA Notes B',age:null,goal:''}]}));return [a,b]},storeKey);
for(const [index,activity] of ['flashcards','quiz','match','directions','expressive','actions'].entries()){
 const lang=['es','en','pt-BR'][index%3],token='QA comment '+activity;
 await page.goto(base+'/modular/activities.html?activity='+activity+'&lang='+lang+'&patient='+profiles[0]);
 if(activity==='flashcards')await page.locator('button[onclick="openDefaultFlashcards()"]').click();
 else if(activity==='quiz')await page.locator('#q-options button').first().click();
 else if(activity==='match')await page.locator('#m-options button').first().click();
 else if(activity==='directions'){await page.locator('button[onclick="startDirections(1)"]').click();await page.locator('#d-options button').first().click();}
 else if(activity==='expressive'){await page.locator("button[onclick=\"startExpressive('name')\"]").click();await page.locator('#e-independent').click();}
 else{await page.locator('#screen-actions .level-btn').first().click();await page.locator('#action-outcomes button').first().click();}
 const input=page.locator('#response-note-input');await input.waitFor({state:'visible'});if(await page.locator('label[for="response-note-input"]').count()!==1)issues.push(['missing observation label',activity]);
 await input.fill(token);
 if(activity==='flashcards'){await page.locator('#fc-next-btn').click();if(await page.locator('#response-note-input').inputValue()!=='')issues.push(['draft carried to next card']);}
 else await page.locator('#response-note-save').click();
 const result=await page.evaluate(({patient,activity,token})=>{const j=window.TalkPlayJournal,rows=j.rows(),hit=rows.filter(r=>r.observation?.includes(token));return {matches:hit.map(r=>({patient:r.patient,activity:r.activity,kind:r.kind})),csv:j.csv('en',patient).includes(token),warning:j.failed()}},{patient:profiles[0],activity,token});
 if(result.warning||!result.csv||result.matches.length!==1||result.matches[0].patient!==profiles[0]||result.matches[0].activity!==activity)issues.push(['wrong comment linkage',activity,result]);
 await check('response comment '+activity+' '+lang);
}
await page.goto(base+'/modular/index.html');const cumulative=await page.evaluate(({a,b})=>{const j=window.TalkPlayJournal;return {a:j.csv('en',a),b:j.csv('en',b),notes:j.rows().filter(r=>r.observation?.startsWith('QA comment ')).length}}, {a:profiles[0],b:profiles[1]});
if(cumulative.notes!==6||['flashcards','quiz','match','directions','expressive','actions'].some(k=>!cumulative.a.includes('QA comment '+k))||cumulative.b.includes('QA comment'))issues.push(['cumulative observations missing or cross-patient',cumulative.notes]);await check('cumulative comments after reload');

await page.locator('[data-act="role:pro"]').click();await page.locator('nav [data-act="go:history"]').click();await page.locator('nav [data-act="go:history"][aria-current="page"]').waitFor();
for(const lang of ['es','en','pt-BR']){
 await page.locator('#global-language').selectOption(lang);
 const selector=page.locator('select[aria-label]').last();await selector.waitFor({state:'visible'});await selector.selectOption(profiles[0]);
 const label=lang==='en'?'Cumulative Excel (.xlsx)':'Excel acumulado (.xlsx)';
 const [xlsx]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:label,exact:true}).click()]);
 const bytes=fs.readFileSync(await xlsx.path());if(bytes.readUInt32LE(0)!==0x04034b50||!xlsx.suggestedFilename().includes(profiles[0]))issues.push(['invalid cumulative XLSX download',lang]);
 const [csv]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'CSV',exact:true}).click()]);
 const content=fs.readFileSync(await csv.path(),'utf8'),expected={es:'Codigo tipo',en:'Type code','pt-BR':'Codigo tipo'}[lang];
 if(!content.includes(expected)||!content.includes('QA comment flashcards')||!content.includes('QA comment actions')||content.includes(profiles[1]))issues.push(['localized cumulative CSV download',lang]);
 await check('unified history download '+lang);
}

for(const width of [390,768,1440]){
 await page.setViewportSize({width,height:width===1440?900:844});
 for(const lang of ['es','en','pt-BR']){
  for(const role of ['pro','child','family']){
   await page.goto(base+'/modular/index.html');await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});
   await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({schemaVersion:3,resume:null,sessions:[],assignments:[],goals:{},notes:{},events:[],practiceRuns:[],patients:[{id:'P001',name:'QA visual',age:null,goal:''}]})),storeKey);
   await page.reload();await page.locator('#global-language').selectOption(lang);await page.locator('[data-act="role:'+role+'"]').click();await page.locator('html[data-portal="'+role+'"]').waitFor();
   const info=await page.evaluate(()=>({portal:document.documentElement.dataset.portal,background:getComputedStyle(document.body).backgroundColor,art:!!document.querySelector('.world-art,.pro-art,.family-art'),icons:[...document.querySelectorAll('.game-icon')].every(e=>e.querySelector('svg[aria-hidden="true"]'))}));
   const expected={pro:'rgb(246, 248, 244)',child:'rgb(239, 247, 255)',family:'rgb(255, 247, 239)'}[role];if(info.background!==expected||!info.art||!info.icons)issues.push(['portal identity',width,lang,role,info]);
   if(role==='child'&&await page.locator('.child-home a.game-card').count()!==6)issues.push(['lost original activity',width,lang]);
   await check('visual '+width+' '+lang+' '+role);
  }
 }
 await page.goto(base+'/modular/activities.html?lang=en');await page.locator('#screen-home.active').waitFor();if(!await page.locator('.legacy-world-welcome').isVisible())issues.push(['legacy welcome not visible',width]);
 await check('original activities visual '+width);await page.locator('button[onclick="openDefaultFlashcards()"]').click();if(await page.locator('.legacy-world-welcome').isVisible())issues.push(['decorative art visible during exercise',width]);await check('original exercise visual '+width);
}

const contrast=(a,b)=>{const lum=x=>x.match(/[0-9.]+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);const l=[lum(a),lum(b)].sort((x,y)=>y-x);return (l[0]+.05)/(l[1]+.05)};
const colors=async(p,selector)=>p.locator(selector).first().evaluate(e=>{const c=getComputedStyle(e);let bg=c.backgroundColor,x=e;while((bg==='rgba(0, 0, 0, 0)'||bg==='transparent')&&x.parentElement){x=x.parentElement;bg=getComputedStyle(x).backgroundColor}return {fg:c.color,bg,border:c.borderTopColor}});
for(const lang of ['es','en','pt-BR']){
 for(const role of ['pro','child','family']){
  await page.setViewportSize({width:320,height:740});await page.goto(base+'/modular/index.html');await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({schemaVersion:3,resume:null,sessions:[],assignments:[],goals:{},notes:{},events:[],practiceRuns:[],patients:[{id:'P001',name:'QA keyboard',age:null,goal:''}]})),storeKey);await page.reload();
  await page.locator('#global-language').selectOption(lang);await page.locator('[data-act="role:'+role+'"]').click();await page.locator('html[data-portal="'+role+'"]').waitFor();
  await page.evaluate(()=>{document.body.tabIndex=-1;document.body.focus()});await page.keyboard.press('Tab');
  if(await page.evaluate(()=>document.activeElement.id)!=='skip-link')issues.push(['skip link not first',role,lang]);await page.keyboard.press('Enter');if(await page.evaluate(()=>document.activeElement.id)!=='app')issues.push(['skip target not focused',role,lang]);
  const expected={es:'Saltar al contenido',en:'Skip to content','pt-BR':'Ir para o conte\u00fado'}[lang];if(await page.locator('#skip-link').textContent()!==expected)issues.push(['skip localization',role,lang]);
  const logo=await colors(page,'.brand span');if(contrast(logo.fg,logo.bg)<4.5)issues.push(['brand contrast',role,lang,logo]);
  const body=await colors(page,'body');if(contrast(body.fg,body.bg)<4.5)issues.push(['body contrast',role,lang,body]);
  const selectors=role==='child'?['.world-copy h1','.game-card']:role==='pro'?['.pro-hero h2','.pro-hero .btn']:['.family-hero h2','.family-hero p'];
  for(const selector of selectors){const c=await colors(page,selector);if(contrast(c.fg,c.bg)<4.5)issues.push(['portal contrast',role,lang,selector,c]);}
  const visited=new Set();let loop=false;for(let i=0;i<35;i++){await page.keyboard.press('Tab');const f=await page.evaluate(()=>{const e=document.activeElement;return {key:e.id||e.dataset?.act||e.getAttribute('href')||e.tagName,tag:e.tagName,outline:getComputedStyle(e).outlineStyle,visible:e.matches(':focus-visible')}});if(f.tag==='BODY'||f.key==='skip-link'){loop=true;break}visited.add(f.key);if(!f.visible&&f.outline==='none')issues.push(['keyboard focus not visible',role,lang,f]);}if(!loop||visited.size<(role==='family'?1:3))issues.push(['keyboard traversal',role,lang,[...visited]]);
  await check('keyboard skip contrast '+role+' '+lang);
 }
 await page.goto(base+'/modular/activities.html?lang='+lang);await page.evaluate(()=>{document.body.tabIndex=-1;document.body.focus()});await page.keyboard.press('Tab');if(await page.evaluate(()=>document.activeElement.id)!=='skip-link')issues.push(['original skip not first',lang]);await page.keyboard.press('Enter');if(await page.evaluate(()=>document.activeElement.id)!=='activity-content')issues.push(['original skip target',lang]);const brand=await colors(page,'.tp-brand b');if(contrast(brand.fg,brand.bg)<4.5)issues.push(['original brand contrast',lang,brand]);await check('original keyboard skip contrast '+lang);
}

await page.goto(base+'/modular/index.html');await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await page.reload();await page.locator('[data-act="role:pro"]').click();await page.locator('nav [data-act="go:library"]').click();await page.locator('#libcat').waitFor();if(await page.locator('#cumulative-export,[data-act^="libraryView:"]').count())issues.push(['redundant library data or export']);await page.locator('nav [data-act="go:history"]').click();await page.locator('#cumulative-export').waitFor();if(await page.locator('#cumulative-export').count()!==1)issues.push(['cumulative export duplicate']);await check('central export without library redundancy');

await page.goto(base+'/modular/index.html?portal=child');await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await page.goto(base+'/modular/index.html?portal=child');await page.locator('summary').click();await page.locator('[data-act="chooseGame:vocab"]').click();await page.locator('[data-act="free:Animales"]').click();await page.locator('[data-act="playNow:all"]').click();
await page.waitForFunction(key=>!!JSON.parse(localStorage.getItem(key))?.resume?.homeTask,storeKey);
const choices=await page.evaluate(async key=>{const task=JSON.parse(localStorage.getItem(key)).resume.homeTask;const {createExercise,maxOptions}=await import('/modular/core/activity-runtime.mjs');const {items}=await import('/modular/content/catalog.mjs');const cat=items.find(i=>i.id===task.ids[0]).categoryId;const x=createExercise({activityId:'vocab',categoryId:cat,count:Math.min(3,maxOptions('vocab',cat,task.activityVersion,task.groupId)),groupId:task.groupId,n:1,seed:task.seed,targetId:task.ids[0]});return {wrong:x.options.find(o=>o!==x.target),right:x.target}},storeKey);
const answer=id=>page.locator('[data-act="practiceAnswer:'+id+'"]');
await answer(choices.wrong).click();await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.events?.length===1,storeKey);
await answer(choices.wrong).click();await page.waitForTimeout(150);
if(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).events.length,storeKey)!==1)issues.push(['repeat same selection']);
await page.reload();await answer(choices.wrong).click();await page.waitForTimeout(150);
if(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).events.length,storeKey)!==1)issues.push(['repeat after reload']);
await answer(choices.right).click();await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.events?.length===2,storeKey);
const results=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).events.map(e=>e.result),storeKey);
if(JSON.stringify(results)!==JSON.stringify(['Incorrecto','Correcto']))issues.push(['legitimate retry lost',results]);
await check('practice repeat suppression and legitimate retry');

await answer(choices.wrong).click();await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.events?.length===3,storeKey);
const exported=await page.evaluate(()=>{const j=window.TalkPlayJournal,book=j.workbook('en',null),detail=book['All records'].slice(1),summary=book.Summary.slice(7);return {selections:detail.filter(r=>r[35]==='selection-event').length,attempts:summary.reduce((a,r)=>a+r[2],0),correct:summary.reduce((a,r)=>a+r[3],0),wrong:summary.reduce((a,r)=>a+r[4],0),unknown:summary.reduce((a,r)=>a+r[9],0),failed:j.failed()}});
if(JSON.stringify(exported)!==JSON.stringify({selections:3,attempts:1,correct:0,wrong:0,unknown:1,failed:false}))issues.push(['practice A-B-A export counts',exported]);
await check('practice A-B-A journal retains all selections without inflating attempts');
const guard=await page.evaluate(()=>{const j=window.TalkPlayJournal,r=j.append({id:'fake',context:'session',approved:true,source:'session-attempt',kind:'answer',activity:'quiz',answer:'QA forged flags'}),unknown=j.append({patient:'P003',activity:'quiz',kind:'answer',answer:'QA unknown patient'});return {id:r?.id!=='fake',context:r?.context,approved:r?.approved,source:j.rows().find(e=>e.id===r?.id)?.source,unknown:unknown===null,sessionLeak:j.rows().some(e=>e.answer==='QA forged flags'&&e.context==='session')}});
if(JSON.stringify(guard)!==JSON.stringify({id:true,context:'practice',approved:false,source:'original',unknown:true,sessionLeak:false}))issues.push(['original source boundary',guard]);
await check('original source approval and patient boundary');

for(const lang of ['es','en','pt-BR']){
 await page.goto(base+'/modular/index.html');await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await page.reload();await page.locator('#global-language').selectOption(lang);
 await page.locator('[data-act="role:pro"]').click();await page.locator('nav [data-act="go:patients"]').click();await page.locator('[data-act="go:patientNew"]').click();
 await page.locator('[data-act="createPatient"]').click();if(await page.locator('#newalias').getAttribute('aria-invalid')!=='true')issues.push(['patient required validation',lang]);
 await page.locator('#newalias').fill('QA Alpha');await page.locator('#newage').fill('121');await page.locator('[data-act="createPatient"]').click();if(await page.locator('#newage').getAttribute('aria-invalid')!=='true')issues.push(['patient age validation',lang]);
 await page.locator('#newage').fill('0');await page.locator('#newgoal').fill('QA sample goal & <draft>');await page.locator('#newalias').focus();await page.keyboard.press('Enter');
 await page.locator('.patient-heading h1').waitFor();const firstId=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).patients[0].id,storeKey);
 if(await page.locator('.patient-heading h1').textContent()!=='QA Alpha'||!await page.locator('.patient-status').isVisible()||!await page.locator('#cumulative-export').getByText('QA Alpha',{exact:true}).isVisible()||await page.locator('#export-patient').count()||!await page.getByText('QA sample goal & <draft>',{exact:true}).isVisible())issues.push(['new patient profile/export scope',lang]);
 const [firstCsv]=await Promise.all([page.waitForEvent('download'),page.locator('#cumulative-export').getByRole('button',{name:'CSV',exact:true}).click()]);if(!firstCsv.suggestedFilename().includes(firstId)||!fs.readFileSync(await firstCsv.path(),'utf8').includes('QA sample goal & <draft>'))issues.push(['new patient export before navigation',lang]);
 await check('patient create and immediate scoped export '+lang);
 await page.locator('[data-act="go:patientEdit"]').click();if(await page.locator('#newalias').inputValue()!=='QA Alpha'||await page.locator('#newage').inputValue()!=='0')issues.push(['edit prefill',lang]);
 await page.locator('#newalias').fill('QA Renamed');await page.locator('#newage').fill('7');await page.locator('#newgoal').fill('QA edited goal');await page.locator('[data-act="createPatient"]').click();await page.locator('.patient-heading h1').waitFor();
 const edited=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).patients,storeKey);if(edited.length!==1||edited[0].id!==firstId||edited[0].name!=='QA Renamed'||edited[0].age!==7||edited[0].goal!=='QA edited goal')issues.push(['edit identity/persistence',lang,edited]);
 await page.locator('#goal').fill('QA extra goal');await page.locator('#patientnote').fill('QA preserved note draft');await page.locator('[data-act="goal"]').click();await page.getByText('QA extra goal',{exact:true}).waitFor();if(await page.locator('#patientnote').inputValue()!=='QA preserved note draft')issues.push(['other profile draft lost',lang]);
 await page.locator('[data-act="patientnote"]').click();await page.getByText('QA preserved note draft',{exact:true}).waitFor();
 await page.locator('#goal').fill('QA extra goal');await page.locator('[data-act="goal"]').click();await page.locator('#goal-error').waitFor({state:'visible'});
 await page.evaluate(id=>window.TalkPlayJournal.append({patient:id,activity:'directions',kind:'answer',answer:'QA original directions',observation:'QA own practice note'}),firstId);
 await page.locator('nav [data-act="go:patients"]').click();await page.locator('[data-act="go:patientNew"]').click();await page.locator('#newalias').fill('QA Other');await page.locator('[data-act="createPatient"]').click();await page.locator('.patient-heading h1').waitFor();
 if(await page.getByText('QA own practice note',{exact:true}).count()||await page.getByText('QA extra goal',{exact:true}).count())issues.push(['patient cross-profile leak',lang]);
 await page.locator('nav [data-act="go:patients"]').click();await page.locator('#patient-search').fill('no match 123');if(!await page.locator('#patient-no-matches').isVisible())issues.push(['patient search empty state',lang]);
 await page.locator('#patient-search').fill('renamed');if(await page.locator('.patient-entry:visible').count()!==1)issues.push(['patient search filter',lang]);await page.locator('.patient-entry:visible button').click();
 await page.locator('.patient-heading h1').waitFor();await page.locator('.patient-section details summary').click();if(!await page.getByText('QA own practice note',{exact:true}).isVisible())issues.push(['original history display',lang]);
 await check('patient edit, notes, isolated history and search '+lang);
 await page.locator('[data-act="go:setup"]').click();if(await page.locator('#patient').inputValue()!==firstId)issues.push(['profile to session selection',lang]);
 await page.reload();await page.locator('[data-act="role:pro"]').click();await page.locator('nav [data-act="go:patients"]').click();await page.locator('[data-act="patient:'+firstId+'"]').click();await page.locator('.patient-heading h1').waitFor();
 if(await page.locator('.patient-heading h1').textContent()!=='QA Renamed'||!await page.getByText('QA preserved note draft',{exact:true}).isVisible())issues.push(['profile reload persistence',lang]);
 await check('patient profile persists after reload '+lang);
}
await page.goto(base+'/modular/index.html');await page.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await page.reload();await page.locator('[data-act="role:pro"]').click();await page.locator('nav [data-act="go:patients"]').click();await page.locator('[data-act="go:patientNew"]').click();await page.locator('#newalias').fill('QA conflict draft');await page.locator('#newage').fill('6');await page.locator('#newgoal').fill('QA retained objective');await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({schemaVersion:3,resume:null,sessions:[],assignments:[],goals:{},notes:{},events:[],patients:[],practiceRuns:[]})),storeKey);await page.locator('[data-act="createPatient"]').click();await page.locator('#storage-reload').waitFor({state:'visible'});if(await page.locator('#newalias').inputValue()!=='QA conflict draft'||await page.locator('#newage').inputValue()!=='6'||await page.locator('#newgoal').inputValue()!=='QA retained objective'||!await page.locator('#patient-error').isVisible()||await page.locator('.patient-status').count())issues.push(['failed profile save lost draft or false success']);await check('patient save conflict preserves form');
await require('./qa-session-report.cjs')({page,base,storeKey,check});
await require('./qa-guide.cjs')({page,base,check});
await require('./qa-cue-pair.cjs')({page,base,storeKey});
await require('./qa-note-recovery.cjs')({page,base,storeKey});
await require('./qa-animal-groups.cjs')({page,base,storeKey,check});
console.log('RESULT',JSON.stringify({count,issues,errors}));if(issues.length||errors.length)process.exitCode=1})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server.close()});
