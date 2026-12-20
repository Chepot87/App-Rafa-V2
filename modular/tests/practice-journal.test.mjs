import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {randomUUID} from 'node:crypto';
import {items,categories,animalGroups} from '../content/catalog.mjs';
const source=readFileSync(new URL('../practice-journal.js',import.meta.url),'utf8');
const storage=()=>{const m=new Map();return {get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
function load(localStorage=storage(),sessionStorage=storage(),listeners={}){const window={addEventListener:(type,fn)=>listeners[type]=fn};vm.runInNewContext(source,{window,localStorage,sessionStorage,crypto:{randomUUID}});window.TalkPlayJournal.setCatalog(items,categories,animalGroups);return window.TalkPlayJournal}
const mod='talk-play-modular-preview-v2-full-catalog';
function column(header,name){const i=header.indexOf(name);assert.notEqual(i,-1,'Missing column '+name);assert.equal(header.lastIndexOf(name),i,'Duplicate column '+name);return i}
function rowsByHeader(sheet){const [header,...rows]=sheet;return rows.map(row=>Object.fromEntries(header.map((name,i)=>[name,row[i]])))}
function meta(summary,name){const row=summary.find(r=>r[0]===name);assert.ok(row,'Missing metadata '+name);return row[1]}
function totals(summary,name){const idx=summary.findIndex(r=>r.includes(name)&&r.includes('Context'));assert.ok(idx>=0,'Missing metric header '+name);const col=column(summary[idx],name);return summary.slice(idx+1).reduce((sum,r)=>sum+Number(r[col]||0),0)}

test('journal accumulates across pages, three sheets, controls excluded from metrics',()=>{const local=storage(),session=storage();let j=load(local,session);j.append({activity:'quiz',kind:'answer',result:'incorrect',run:'q',answer:'dog',expected:'cat'});j.append({activity:'quiz',kind:'control',control:'next'});let k=load(local,session);k.append({activity:'expressive',kind:'adult-outcome',result:'cue',run:'e'});assert.equal(k.session,j.session);assert.equal(k.rows().length,3);for(const lang of ['es','en','pt-BR']){const s=Object.values(k.workbook(lang));assert.equal(s.length,3);assert.equal(s[1].length,3);assert.equal(s[0].slice(7).reduce((n,r)=>n+r[2],0),1);assert.ok(s[1].every(r=>r.length===38));}});
test('legacy rows preserved and no duplicate event from extra practice',()=>{const local=storage();local.setItem('talk-play-original-practice-v1',JSON.stringify([{run:'r',activity:'quiz',correct:false,date:'2026-12-18'}]));local.setItem(mod,JSON.stringify({practiceRuns:[{id:'legacy-practice',patient:null}],events:[{id:'e',runId:'legacy-practice',context:'free-play',activityId:'vocab',result:'Correcto',response:'dog',target:'dog'}]}));const j=load(local);assert.equal(j.rows().length,2);assert.equal(j.rows().filter(r=>r.kind==='answer').length,2);});
test('storage failure keeps current events available for export and reports failure',()=>{const j=load({getItem:()=>null,setItem:()=>{throw Error('quota')}});j.append({activity:'actions',kind:'adult-outcome',result:'model'});assert.equal(j.rows().length,1);assert.equal(j.failed(),true);assert.equal(Object.values(j.workbook())[0][3][1],'YES')});
test('category grouping excludes quiz from main category, separates scenes, no detail duplication',()=>{const j=load();j.append({activity:'quiz',kind:'answer',category:'Animales',result:'correct',expectedId:'frutas-manzana'});j.append({activity:'match',kind:'answer',category:'Animals',result:'incorrect'});j.append({activity:'expressive',kind:'adult-outcome',category:'Animais',result:'cue'});j.append({activity:'actions',kind:'adult-outcome',category:'Kitchen',result:'model'});j.append({activity:'flashcards',kind:'view',category:'frutas'});const w=j.workbook('es');assert.equal(w['Resumen por categoria'].slice(1).reduce((n,r)=>n+r[3],0),2);assert.ok(w['Resumen por categoria'].some(r=>r[1]==='Intruso (exclusion)'));assert.ok(w['Resumen por categoria'].some(r=>r[1]==='Kitchen'));assert.equal(w['Todos los registros'].length,5);});
test('patient isolation, approval, clinical and practice totals separate, CSV safe',()=>{const local=storage();local.setItem(mod,JSON.stringify({patients:[{id:'P001',name:'A'},{id:'P002',name:'B'}],sessions:[{id:'s1',patient:'P001',approved:true,rows:[{attemptId:'r1',activity:'vocab',categoryId:'animals',result:'Correcto',note:'=1+1'}]},{id:'s2',patient:'P002',approved:true,rows:[{attemptId:'r2',activity:'vocab',result:'Correcto'}]},{id:'s3',patient:'P001',approved:false,rows:[{attemptId:'r3',activity:'vocab',result:'Correcto',note:'SECRET'}]}],practiceRuns:[{id:'p1',patient:'P001'}],events:[{id:'e1',runId:'p1',context:'home-practice',activityId:'vocab',result:'Incorrecto'}]}));const j=load(local);j.append({patient:'P001',activity:'match',kind:'answer',result:'correct'});j.append({activity:'match',kind:'answer',result:'correct'});const w=Object.values(j.workbook('es','P001'));assert.equal(w[1].length,4);assert.equal(w[0][4][1],1);assert.equal(w[0].slice(7).reduce((n,r)=>n+r[2],0),3);assert.equal(new Set(w[0].slice(7).map(r=>r[0])).size,2);assert.ok(!JSON.stringify(w).includes('SECRET'));assert.ok(j.csv('es','P001').includes("'=1+1"));assert.equal(Object.values(j.workbook('es','P002'))[1].length,2);assert.equal(Object.values(j.workbook())[1].length,2);assert.throws(()=>j.workbook('es','unknown'));});
test('reset clears journal and legacy and corrupted store warns',()=>{const local=storage();local.setItem('talk-play-unified-practice-v1','broken');const j=load(local);j.rows();assert.equal(j.failed(),true);j.reset();assert.equal(j.failed(),false);assert.equal(j.rows().length,0)});
test('same ID across trusted sources and patients is preserved, unknown patient is quarantined',()=>{const local=storage();local.setItem(mod,JSON.stringify({patients:[{id:'P001',name:'A'},{id:'P002',name:'B'}],sessions:[{id:'s1',patient:'P001',approved:true,rows:[{attemptId:'collision',activity:'vocab',result:'Correcto'}]},{id:'s2',patient:'P002',approved:true,rows:[{attemptId:'collision',activity:'vocab',result:'Incorrecto'}]}]}));local.setItem('talk-play-unified-practice-v1',JSON.stringify([{id:'collision',patient:'P001',activity:'match',kind:'answer',result:'correct'},{id:'collision',patient:'P003',activity:'match',kind:'answer',answer:'orphan'}]));const j=load(local);assert.equal(j.rows().length,3);assert.equal(Object.values(j.workbook('es','P001'))[1].length,3);assert.equal(Object.values(j.workbook('es','P002'))[1].length,2);assert.ok(!j.exportProfiles().find(p=>p.id==='P003'));assert.throws(()=>j.workbook('es','P003'));assert.ok(j.failed());assert.ok(JSON.stringify(j.recoverySnapshot()).includes('orphan'))});
test('session export excludes other sessions and practice; unknown is not no-response',()=>{const local=storage();local.setItem(mod,JSON.stringify({patients:[{id:'P001',name:'A'}],sessions:[{id:'s1',patient:'P001',approved:true,rows:[{attemptId:'r1',activity:'vocab',result:'unexpected'}]},{id:'s2',patient:'P001',approved:true,rows:[{attemptId:'r2',activity:'vocab',result:'Correcto'}]}]}));const j=load(local);j.append({patient:'P001',activity:'match',kind:'answer',result:'correct'});const w=j.workbook('en','P001','s1'),detail=rowsByHeader(w['All records']),summary=w.Summary;assert.equal(detail.length,1);assert.equal(detail[0].Result,'Unknown');assert.equal(totals(summary,'No response'),0);const head=summary.find(r=>r.includes('% pending validation'));assert.equal(summary[summary.indexOf(head)+1][column(head,'% pending validation')],'');assert.equal(totals(summary,'Unknown result'),1)});
test('quota recovery survives reload in same tab and clears own warning on retry',()=>{
 const local=storage(),session=storage(),set=local.setItem;let blocked=true;local.setItem=(k,v)=>{if(blocked&&k.startsWith('talk-play-unified-practice-v1-batch-'))throw Error('quota');set(k,v)};
 const first=load(local,session);first.append({activity:'match',kind:'answer',answer:'pending'});assert.equal(first.failed(),true);assert.equal(first.rows().length,1);
 const next=load(local,session);assert.equal(next.rows().length,1);assert.equal(next.failed(),true);
 blocked=false;assert.equal(next.flush(),true);assert.equal(next.failed(),false);assert.equal(load(local,session).rows().length,1);assert.equal(load(local,session).failed(),false);
});
test('ordinary storage notification is not a failure; corrupt source warning clears after valid repair',()=>{
 const local=storage(),events={},j=load(local,storage(),events),key='talk-play-unified-practice-v1';local.setItem(key,'[]');events.storage({key});assert.equal(j.failed(),false);
 local.setItem(key,'broken');events.storage({key});assert.equal(j.failed(),true);local.setItem(key,'[]');events.storage({key});assert.equal(j.failed(),false);
});
test('both storage writes fail: pending remains exportable and navigation guard is requested',()=>{
 const local={getItem:()=>null,setItem(){throw Error('quota')}},session={getItem:()=>null,setItem(){throw Error('quota')}},events={},j=load(local,session,events);j.append({kind:'answer',activity:'quiz',answer:'unsaved'});assert.equal(j.rows().length,1);assert.equal(j.failed(),true);assert.ok(j.csv('en').includes('unsaved'));
 let prevented=false;events.beforeunload({preventDefault(){prevented=true}});assert.equal(prevented,true);
});
test('reset failure is surfaced and retains warning',()=>{
 const local=storage(),j=load(local);j.append({kind:'answer',activity:'match'});local.removeItem=()=>{throw Error('blocked')};assert.throws(()=>j.reset(),/Journal reset failed/);assert.equal(j.failed(),true);
});
test('CSV includes export metadata even with no approved rows; summary truncation is explicit',()=>{
 const local=storage();local.setItem(mod,JSON.stringify({patients:[{id:'P001',name:'z'.repeat(33000)}],sessions:[{id:'s1',patient:'P001',approved:false,rows:[{attemptId:'r1',activity:'vocab',result:'Correcto'}]}]}));
 const j=load(local),book=Object.values(j.workbook('en','P001'));assert.equal(book[0][1][1].length,32767);assert.equal(book[0][5][1],'YES');
 const csv=j.csv('en','P001');assert.ok(csv.includes('"Incomplete storage"'));assert.ok(csv.includes('"Truncated cells"'));assert.ok(csv.includes('"Unapproved session attempts excluded"'));assert.ok(csv.includes('"export-metadata"'));assert.ok(csv.includes('"NO","1","YES","history","P001"'));
});
test('patient history includes goals notes family feedback and full selection evidence without inflating attempts',()=>{
 const local=storage(),item=items[0],other=items[1],category=item.categoryId;
 const base={context:'session',runId:'s1',attemptId:'a1',timestamp:'2026-12-18T00:00:00Z',locale:'es',exercise:1,activityId:'vocab',categoryId:category,options:[item.id,other.id],target:item.id,offered:['visual','auditory'],used:['visual'],modelExposed:true};
 local.setItem(mod,JSON.stringify({patients:[{id:'P001',name:'A',goal:'Profile goal A'},{id:'P002',name:'B',goal:'Secret goal B'}],goals:{P001:['Goal A'],P002:['Secret goal B2']},notes:{P001:['Note A'],P002:['Secret note B']},sessions:[{id:'s1',patient:'P001',approved:true,rows:[{attemptId:'a1',activity:'vocab',categoryId:category,answer:item.id,target:item.id,result:'Correcto',offered:['Visual','Auditiva'],used:['Visual'],model:true,exposed:true,options:[item.id,other.id],note:'Attempt note A'}],note:'Approved note A'},{id:'s2',patient:'P001',approved:false,rows:[{attemptId:'a2',activity:'vocab',result:'Incorrecto',note:'SECRET UNAPPROVED'}]},{id:'s3',patient:'P002',approved:true,rows:[{attemptId:'a3',activity:'vocab',note:'Secret B'}]}],assignments:[{id:'f1',patient:'P001',session:'s1',feedback:'Family A'},{id:'f2',patient:'P002',session:'s3',feedback:'Secret family B'},{id:'f3',patient:'P001',session:'s2',feedback:'Secret pending family'}],events:[{...base,id:'e1',sequence:1,response:other.id,result:'Incorrecto'},{...base,id:'e2',sequence:2,response:item.id,result:'Correcto'},{...base,id:'e3',runId:'s2',attemptId:'a2',response:'SECRET UNAPPROVED EVENT'},{...base,id:'e4',runId:'s3',attemptId:'a3',response:'Secret event B'}]}));
 const j=load(local);
 for(const locale of ['es','en','pt-BR']){
  const [summary,detail]=Object.values(j.workbook(locale,'P001'));const body=detail.slice(1),head=detail[0];const labels={es:['Codigo tipo','Respuesta','ID respuesta','Ayudas ofrecidas','Modelo mostrado','Exposicion al modelo','ID intento','Opciones','IDs opciones','Secuencia evento','ID asignacion'],en:['Type code','Answer','Answer ID','Offered aids','Model shown','Model exposure','Attempt ID','Options','Option IDs','Event sequence','Assignment ID'],'pt-BR':['Codigo tipo','Resposta','ID resposta','Ajudas oferecidas','Modelo mostrado','Exposicao ao modelo','ID tentativa','Opcoes','IDs opcoes','Sequencia evento','ID atribuicao']}[locale];const [kind,answer,answerId,offered,model,exposure,attemptId,options,optionIds,sequence,assignment]=labels.map(n=>column(head,n));
  const attempt=body.find(r=>r[kind]==='answer');assert.equal(attempt[answer],item.labels[locale]);assert.equal(attempt[answerId],item.id);assert.equal(attempt[offered],locale==='en'?'Visual, Auditory':'Visual, Auditiva');assert.equal(attempt[model],'YES');assert.equal(attempt[exposure],'YES');assert.equal(attempt[attemptId],'a1');assert.ok(attempt[options].includes(other.labels[locale]));assert.ok(attempt[optionIds].includes(other.id));
  const selections=body.filter(r=>r[kind]==='selection-event');assert.equal(selections.length,2);const bySequence=Object.fromEntries(selections.map(r=>[r[sequence],r]));assert.deepEqual(Object.keys(bySequence).sort(),['1','2']);assert.equal(bySequence[1][answer],other.labels[locale]);assert.equal(bySequence[2][answer],item.labels[locale]);
  assert.equal(summary.slice(7).reduce((n,r)=>n+r[2],0),1);assert.equal(summary[4][1],1);
  for(const value of ['Profile goal A','Goal A','Note A','Family A','Approved note A','Attempt note A'])assert.ok(JSON.stringify(body).includes(value),value);
  assert.doesNotMatch(JSON.stringify(body),/secret/i);assert.ok(body.every(r=>r.length===head.length));assert.equal(body.find(r=>r[kind]==='family-feedback')[assignment],'f1');
  const [,session]=Object.values(j.workbook(locale,'P001','s1'));assert.equal(session.length,5);assert.doesNotMatch(JSON.stringify(session),/Profile goal A|Family A|Note A/);assert.ok(j.csv(locale,'P001').includes('Family A'));
 }
});
test('unknown model status remains blank, known false is explicit',()=>{const local=storage();local.setItem(mod,JSON.stringify({patients:[{id:'P001',name:'A'}],sessions:[{id:'s1',patient:'P001',approved:true,rows:[{attemptId:'a1',activity:'vocab',result:'Correcto'},{attemptId:'a2',activity:'vocab',result:'Correcto',model:false,exposed:false}]}]}));const j=load(local);const detail=rowsByHeader(j.workbook('en','P001')['All records']);const byId=Object.fromEntries(detail.map(r=>[r['Attempt ID'],r]));assert.equal(byId.a1['Model shown'],'');assert.equal(byId.a1['Model exposure'],'');assert.equal(byId.a2['Model shown'],'NO');assert.equal(byId.a2['Model exposure'],'NO')});

test('malformed records are quarantined while unaffected patients and rows remain exportable',()=>{
 const local=storage(),key='talk-play-unified-practice-v1';const raw=JSON.stringify({patients:[null,{id:'P001',name:'A'}],sessions:[null,{id:'bad',patient:'P001',rows:'broken'},{id:'ok',patient:'P001',approved:true,rows:[null,{attemptId:'bad',used:'invalid'},{attemptId:'valid',activity:'vocab',result:'Correcto',note:'valid observation'}]}],events:[null,{id:'bad-event',used:42}],goals:{P001:['goal',null]}});
 local.setItem(mod,raw);local.setItem(key,JSON.stringify([null,{id:'valid-original',patient:'P001',activity:'quiz',kind:'answer',result:'correct'}]));const j=load(local);
 assert.equal(j.failed(),true);assert.ok(j.exportProfiles().some(p=>p.id==='P001'));assert.ok(j.csv('en','P001').includes('valid observation'));assert.ok(j.csv('en','P001').includes('valid-original'));assert.ok(j.csv('en','P001').includes('goal'));assert.equal(Object.values(j.workbook('en','P001'))[0][3][1],'YES');
 const q=j.recoverySnapshot();assert.equal(q.sources.length,2);assert.equal(q.sources.find(x=>x.source===mod).raw,raw);assert.equal(local.getItem(mod),raw);
 const pendingSafe=j.append({patient:'P001',activity:'quiz',kind:'answer'});assert.ok(j.rows().some(r=>r.id===pendingSafe.id));assert.equal(j.recoverySnapshot().pending.length,0);assert.ok(load(local).rows().some(r=>r.id===pendingSafe.id));assert.ok(JSON.parse(local.getItem(key)).includes(null));
});
test('invalid JSON is preserved separately and partial export never includes raw corrupt data',()=>{
 const local=storage(),key='talk-play-unified-practice-v1';local.setItem(mod,'{broken-private-fixture');local.setItem(key,JSON.stringify([{id:'safe',activity:'quiz',kind:'answer'}]));const j=load(local);
 assert.equal(j.failed(),true);assert.equal(j.rows().length,1);assert.ok(j.csv('en').includes('safe'));assert.ok(!j.csv('en').includes('broken-private-fixture'));assert.equal(j.recoverySnapshot().sources[0].raw,'{broken-private-fixture');
 local.setItem(mod,'{}');assert.equal(j.failed(),false);assert.equal(j.recoverySnapshot().sources.length,0);
});

test('journal reset verifies that storage actually removed the requested keys',()=>{
 const local=storage(),j=load(local),key='talk-play-unified-practice-v1';local.setItem(key,JSON.stringify([{id:'legacy-existing',kind:'answer',activity:'match'}]));const remove=local.removeItem;local.removeItem=k=>{if(k!==key)remove(k)};
 assert.throws(()=>j.reset(),/Journal reset failed/);assert.equal(j.failed(),true);assert.ok(local.getItem(key));local.removeItem=remove;j.reset();assert.equal(local.getItem(key),null);assert.equal(j.failed(),false);
});

test('interleaved tab appends use independent batches instead of overwriting a shared array',()=>{
 const local=storage(),a=load(local),b=load(local),write=local.setItem;let interleave=true;
 local.setItem=(k,v)=>{if(interleave&&k.includes('-batch-')){interleave=false;b.append({answer:'B',kind:'answer',activity:'quiz'})}write(k,v)};
 a.append({answer:'A',kind:'answer',activity:'quiz'});assert.deepEqual(Array.from(a.rows(),r=>r.answer).sort(),['A','B']);assert.equal(new Set(a.rows().map(r=>r.id)).size,2);assert.equal(a.failed(),false);assert.equal(b.failed(),false);
});
test('reset generation rejects stale tab writes and stale same-tab pending recovery',()=>{
 const local=storage(),session=storage(),other=storage(),a=load(local,session),b=load(local,other),write=local.setItem;
 a.append({id:'old',activity:'quiz',kind:'answer'});local.setItem=(k,v)=>{if(k.includes('-batch-'))throw Error('quota');write(k,v)};const oldPending=b.append({activity:'quiz',kind:'answer'});assert.ok(b.rows().some(r=>r.id===oldPending.id));
 local.setItem=write;a.reset();assert.equal(a.rows().length,0);assert.equal(b.append({id:'stale',activity:'quiz',kind:'answer'}),null);assert.equal(b.stale,true);assert.equal(b.rows().length,0);
 const c=load(local,other);assert.equal(c.rows().length,0);const fresh=c.append({activity:'quiz',kind:'answer'});assert.deepEqual(Array.from(a.rows(),r=>r.id),[fresh.id]);
});
test('reset during append cannot resurrect an old generation batch',()=>{
 const local=storage(),a=load(local),b=load(local),write=local.setItem;let interleave=true;
 local.setItem=(k,v)=>{if(interleave&&k.includes('-batch-')){interleave=false;b.reset()}write(k,v)};
 a.append({id:'late',activity:'quiz',kind:'answer'});assert.equal(a.stale,true);assert.equal(b.rows().length,0);assert.equal(load(local).rows().length,0);
});
test('acknowledgement clears legacy warning only if no active or corrupted records remain',()=>{
 const local=storage(),warn='talk-play-unified-practice-v1-incomplete';local.setItem(warn,'1');const j=load(local);assert.equal(j.failed(),true);assert.equal(j.acknowledgeWarning(),true);assert.equal(j.failed(),false);
 local.setItem('talk-play-unified-practice-v1','{corrupt');local.setItem(warn,'1');assert.equal(j.acknowledgeWarning(),false);assert.equal(local.getItem(warn),'1');
});

test('failed reset preserves pending records in separate recovery backup without restoring them to the journal',()=>{
 const l=storage(),ss=storage(),j=load(l,ss),set=l.setItem,remove=l.removeItem;let fail=true;
 l.setItem=(k,v)=>{if(fail&&k.includes('-batch-'))throw Error('quota');set(k,v)};
 const pendingReset=j.append({kind:'answer',activity:'quiz'});fail=false;
 l.removeItem=k=>{if(k==='talk-play-unified-practice-v1')throw Error('remove failed');remove(k)};
 assert.throws(()=>j.reset(),/Journal reset failed/);assert.equal(j.failed(),true);assert.equal(j.rows().length,0);assert.equal(j.recoverySnapshot().resetPending[0].id,pendingReset.id);
 const next=load(l,ss);assert.equal(next.rows().length,0);assert.equal(next.recoverySnapshot().resetPending[0].id,pendingReset.id);assert.equal(next.canAcknowledgeWarning(),false);
 l.removeItem=remove;next.reset();assert.equal(next.failed(),false);assert.equal(next.recoverySnapshot().resetPending.length,0);
});

test('duplicate run ownership, including a malformed duplicate, never attributes an event to another profile',()=>{
 const local=storage(),patients=[{id:'P001',name:'A'},{id:'P002',name:'B'}],good={id:'safe',patient:'P001',approved:true,rows:[{attemptId:'safe-attempt',activity:'vocab',result:'Correcto',note:'SAFE'}]};
 const raw={patients,sessions:[good,{id:'dup',patient:'P001',approved:true,rows:[{attemptId:'a',note:'WRONG A'}]},{id:'dup',patient:'P002',approved:true,rows:[{attemptId:'a',note:'PRIVATE B'}]}],events:[{id:'secret',context:'session',runId:'dup',attemptId:'a',response:'PRIVATE B',result:'Correcto'}]};
 local.setItem(mod,JSON.stringify(raw));const j=load(local);assert.equal(j.failed(),true);assert.ok(j.csv('en','P001').includes('SAFE'));
 for(const patient of ['P001','P002',null])assert.doesNotMatch(j.csv('en',patient),/PRIVATE B|WRONG A|secret/);
 assert.ok(j.recoverySnapshot().sources.some(s=>s.source===mod&&s.raw.includes('PRIVATE B')));
 raw.sessions[2].patient=null;local.setItem(mod,JSON.stringify(raw));assert.doesNotMatch(j.csv('en','P001'),/PRIVATE B|WRONG A|secret/);assert.equal(j.failed(),true);
});
test('cross-context and explicitly mismatched or orphan events are excluded from every normal export',()=>{
 const local=storage(),base={patients:[{id:'P001',name:'A'},{id:'P002',name:'B'}],sessions:[{id:'s',patient:'P001',approved:true,rows:[{attemptId:'a',activity:'vocab',note:'safe'}]}],practiceRuns:[{id:'p',patient:'P002',context:'home-practice'}],events:[
 {id:'wrong-patient',runId:'s',attemptId:'a',context:'session',patient:'P002',response:'PRIVATE'},
 {id:'orphan-event',runId:'missing',context:'free-play',response:'PRIVATE'},
 {id:'wrong-context',runId:'s',context:'free-play',response:'PRIVATE'},
 {id:'wrong-attempt',runId:'s',context:'session',attemptId:'missing',response:'PRIVATE'},
 {id:'valid',runId:'p',context:'home-practice',patient:'P002',response:'dog',result:'Correcto'},
 ]};local.setItem(mod,JSON.stringify(base));const j=load(local);
 assert.equal(j.failed(),true);for(const p of ['P001','P002',null])assert.doesNotMatch(j.csv('en',p),/PRIVATE|wrong-patient|orphan-event|wrong-context|wrong-attempt/);
 assert.ok(j.csv('en','P002').includes('valid'));assert.ok(j.csv('en','P001').includes('safe'));
});
test('same journal identity with divergent content quarantines both copies; exact retries collapse',()=>{
 const local=storage(),key='talk-play-unified-practice-v1',row={id:'same',patient:'P001',session:'s',run:'r',date:'2026-12-19T00:00:00Z',activity:'quiz',kind:'answer',answer:'first'};local.setItem(mod,JSON.stringify({patients:[{id:'P001',name:'A'}]}));const j=load(local);
 local.setItem(key,JSON.stringify([row,{...row}]));assert.equal(j.rows().length,1);assert.equal(j.failed(),false);
 local.setItem(key,JSON.stringify([row,{...row,answer:'second'}]));assert.equal(j.rows().length,0);assert.equal(j.failed(),true);assert.equal(j.canAcknowledgeWarning(),false);assert.equal(j.recoverySnapshot().identityConflicts[0].records.length,2);
 assert.equal(j.workbook('en').Summary[3][1],'YES');
});

test('original response observations join only the exact response, preserve all attempts, and survive reload',()=>{
 const local=storage(),session=storage();local.setItem(mod,JSON.stringify({patients:[{id:'P001',name:'A'},{id:'P002',name:'B'}]}));const j=load(local,session);
 const a=j.append({patient:'P001',activity:'quiz',run:'r',exercise:1,kind:'answer',result:'incorrect',answer:'dog'});
 const b=j.append({patient:'P001',activity:'quiz',run:'r',exercise:2,kind:'answer',result:'correct',answer:'cat'});
 const c=j.append({patient:'P002',activity:'flashcards',run:'s',exercise:1,kind:'view',stimulus:'bird'});
 j.observe(a.id,'first note');j.observe(a.id,'second note');j.observe(c.id,'card note');
 const next=load(local,session),rows=next.rows();assert.equal(rows.length,3);assert.equal(rows.find(r=>r.id===a.id).observation.split('\n').sort().join('|'),'first note|second note');assert.equal(rows.find(r=>r.id===b.id).observation,undefined);
 for(const lang of ['es','en','pt-BR']){assert.ok(next.csv(lang,'P001').includes('first note'));assert.ok(!next.csv(lang,'P001').includes('card note'));assert.ok(next.csv(lang,'P002').includes('card note'));assert.equal(Object.values(next.workbook(lang,'P001'))[0].slice(7).reduce((n,r)=>n+r[2],0),2)}
 assert.equal(next.failed(),false);assert.throws(()=>next.observe('missing','invalid'));assert.throws(()=>next.observe(a.id,' '));assert.throws(()=>next.observe(a.id,'x'.repeat(2001)));
});
test('forged observation for another patient or nonexistent response is quarantined and never exported',()=>{
 const local=storage();local.setItem(mod,JSON.stringify({patients:[{id:'P001',name:'A'},{id:'P002',name:'B'}]}));const j=load(local),a=j.append({patient:'P001',activity:'match',run:'r',kind:'answer',exercise:1});
 j.append({patient:'P002',activity:'match',run:'r',session:a.session,kind:'response-observation',exercise:1,observationFor:a.id,observation:'SECRET'});
 assert.equal(j.failed(),true);assert.doesNotMatch(j.csv('en','P001'),/SECRET/);assert.ok(j.recoverySnapshot().identityConflicts.some(c=>c.reason==='invalid-observation-reference'));
});

test('export localizes known category, mode, support, type, result and source values while preserving codes and notes',()=>{
 const local=storage(),patient='P001';local.setItem(mod,JSON.stringify({patients:[{id:patient,name:'QA'}],sessions:[{id:'s',patient,approved:true,activity:'vocab',rows:[{attemptId:'a',activity:'vocab',category:'Animales',result:'Correcto',used:['T\u00e1ctil','Gesto'],offered:['Auditiva','Visual'],mode:'Espont\u00e1neo',note:'Original nota n\u00e3o traduzida',answer:'dog',target:'dog',options:['dog','cat']}]}]}));
 const j=load(local);const original=j.append({patient,activity:'quiz',category:'Frutas',kind:'answer',result:'incorrect',answer:'Perro',answerId:'animales-perro',support:'retry'});const unrecognized=j.append({patient,activity:'match',kind:'control',category:'Unmapped label',result:'custom-status',mode:'custom-mode'});
 const cases={es:['Animales','Respuesta','Correcto','T\u00e1ctil, Gesto','Espont\u00e1neo','Intento profesional','Auditiva, Visual','Frutas','Perro','Reintento'],en:['Animals','Answer','Correct','Tactile, Gesture','Spontaneous','Professional attempt','Auditory, Visual','Fruits','Dog','Retry'],'pt-BR':['Animais','Resposta','Correto','T\u00e1til, Gesto','Espont\u00e2neo','Tentativa profissional','Auditiva, Visual','Frutas','Cachorro','Nova tentativa']};
 for(const [lang,expected] of Object.entries(cases)){
 const [summary,detail]=Object.values(j.workbook(lang,patient)),r=detail.find(r=>r[22]==='a'),orig=detail.find(r=>r[22]===original.id),unknown=detail.find(r=>r[22]===unrecognized.id);
 assert.deepEqual([r[11],r[12],r[16],r[17],r[24],r[27],r[28],orig[11],orig[14],orig[17]],expected);assert.deepEqual(Array.from(r.slice(35)),['answer','correct','session-attempt']);assert.equal(r[25],'Original nota n\u00e3o traduzida');assert.equal(r[20],'dog');assert.equal(unknown[11],'Unmapped label');assert.equal(unknown[16],'custom-status');assert.equal(unknown[24],'custom-mode');assert.equal(summary.slice(7).reduce((n,x)=>n+x[2],0),2);
 }
});

test('cumulative export retains meaningful data and annotated verbal cards without navigation or passive views',()=>{const j=load();j.append({activity:'navigation',kind:'control',control:'go:library'});j.append({activity:'flashcards',kind:'view',stimulus:'dog'});const card=j.append({activity:'flashcards',kind:'view',stimulus:'cat'});j.observe(card.id,'Adult note');j.append({activity:'quiz',kind:'answer',result:'correct',answer:'bird'});j.append({activity:'actions',kind:'support',support:'cue'});j.append({activity:'directions',kind:'control',control:'next'});assert.equal(j.rows().length,6);for(const lang of ['es','en','pt-BR']){const detail=Object.values(j.workbook(lang))[1];assert.equal(detail.length,4);assert.ok(detail.some(r=>r[25]==='Adult note'));assert.ok(!detail.some(r=>r[13]==='go:library'||r[18]==='dog'||r[13]==='next'));assert.equal(Object.values(j.workbook(lang))[0].slice(7).reduce((n,r)=>n+r[2],0),1)}});

test('malformed approval is quarantined without exporting its notes, selections, assignments or feedback',()=>{
 for(const flags of [{approved:'false'},{approved:1},{approved:null},{approved:true,shared:'false'},{approved:false,shared:true}]){
 const local=storage(),raw={patients:[{id:'P001',name:'A'}],sessions:[{id:'bad',patient:'P001',note:'SECRET_SESSION',rows:[{attemptId:'a',activity:'vocab',result:'Correcto',note:'SECRET_ROW'}],...flags},{id:'good',patient:'P001',approved:true,note:'SAFE_NOTE',rows:[]}],events:[{id:'e',runId:'bad',attemptId:'a',context:'session',response:'SECRET_EVENT'}],assignments:[{id:'x',session:'bad',patient:'P001',feedback:'SECRET_FEEDBACK'}]};local.setItem(mod,JSON.stringify(raw));const j=load(local);
 assert.equal(j.failed(),true);for(const lang of ['es','en','pt-BR']){assert.doesNotMatch(j.csv(lang,'P001'),/SECRET_/);assert.doesNotMatch(JSON.stringify(j.workbook(lang,'P001')),/SECRET_/);assert.match(j.csv(lang,'P001'),/SAFE_NOTE/)}
 assert.ok(j.recoverySnapshot().sources.some(s=>s.raw.includes('SECRET_ROW')));assert.equal(local.getItem(mod),JSON.stringify(raw));
 }
});

test('18A original source cannot create professional records or unknown-patient exports',()=>{
 const l=storage();l.setItem(mod,JSON.stringify({patients:[{id:'P001',name:'A'}]}));const j=load(l),row=j.append({id:'forged',source:'session-attempt',patient:'P001',context:'session',approved:true,kind:'answer',activity:'quiz',answer:'VALID PRACTICE'});
 assert.notEqual(row.id,'forged');assert.equal(row.context,'practice');assert.equal(row.approved,false);assert.equal(j.append({patient:'missing',kind:'answer',answer:'UNKNOWN'}),null);
 l.setItem('talk-play-unified-practice-v1',JSON.stringify([{id:'forged-raw',patient:'P001',context:'session',approved:true,kind:'answer',answer:'FORGED PROFESSIONAL'},{id:'orphan',patient:'missing',kind:'answer',answer:'UNKNOWN RAW'}]));
 assert.equal(j.failed(),true);assert.doesNotMatch(j.csv('en','P001'),/FORGED PROFESSIONAL|UNKNOWN RAW/);assert.doesNotMatch(j.csv('en',null),/UNKNOWN RAW/);assert.throws(()=>j.workbook('en','missing'));assert.ok(JSON.stringify(j.recoverySnapshot()).includes('UNKNOWN RAW'));
 assert.ok(j.rows().some(r=>r.id===row.id&&r.source==='original'&&r.context==='practice'&&r.approved===false));
});
test('18A practice A-B-A preserves every selection but only one unadjudicated attempt',()=>{
 const l=storage(),base={id:'r',patient:'P001',context:'free-play'},event={runId:'r',attemptId:'a',context:'free-play',patient:'P001',activityId:'vocab',categoryId:'animals',target:'dog',timestamp:'2026-12-19T12:00:00Z'};
 l.setItem(mod,JSON.stringify({schemaVersion:3,patients:[{id:'P001',name:'A'}],practiceRuns:[base],events:[{...event,id:'e1',sequence:1,response:'cat',result:'Incorrecto'},{...event,id:'e2',sequence:2,response:'dog',result:'Correcto'},{...event,id:'e3',sequence:3,response:'cat',result:'Incorrecto'}]}));const j=load(l),w=j.workbook('en','P001');
 assert.equal(j.failed(),false);assert.equal(totals(w.Summary,'Attempts'),1);assert.equal(totals(w.Summary,'Correct'),0);assert.equal(totals(w.Summary,'Incorrect'),0);assert.equal(totals(w.Summary,'Unknown result'),1);const d=rowsByHeader(w['All records']);assert.equal(d.filter(r=>r['Type code']==='selection-event').length,3);assert.equal(d.filter(r=>r['Type code']==='answer').length,1);assert.ok(d.some(r=>r['Event ID']==='e3'));
});
test('18A exact duplicate runs and events collapse; malformed practice context does not erase valid sessions',()=>{
 const l=storage(),s={id:'s',patient:'P001',approved:true,rows:[{attemptId:'a',activity:'vocab',result:'Correcto',note:'SAFE SESSION'}]},e={id:'e',runId:'s',attemptId:'a',context:'session',response:'dog',result:'Correcto'},p={id:'p',patient:'P001',context:'session'},bad={id:'bad',runId:'p',attemptId:'x',context:'session',response:'BAD RUN'};
 l.setItem(mod,JSON.stringify({patients:[{id:'P001',name:'A'}],sessions:[s,{...s}],practiceRuns:[p],events:[e,{...e},bad]}));const j=load(l),w=j.workbook('en','P001');assert.equal(j.failed(),true);assert.match(j.csv('en','P001'),/SAFE SESSION/);assert.doesNotMatch(j.csv('en','P001'),/BAD RUN/);assert.equal(totals(w.Summary,'Attempts'),1);assert.equal(j.rows().filter(r=>r.id==='e').length,1);
});

test('18A duplicate sequence and missing modern attempt identity quarantine only conflicting events',()=>{
 const l=storage(),e={runId:'r',attemptId:'a',context:'free-play',activityId:'vocab',categoryId:'animals',result:'Correcto',response:'dog'};
 l.setItem(mod,JSON.stringify({schemaVersion:3,practiceRuns:[{id:'r',patient:null,context:'free-play'}],events:[{...e,id:'e1',sequence:1},{...e,id:'e2',sequence:1},{...e,id:'missing'},{...e,id:'valid',attemptId:'b',sequence:2}]}));
 const j=load(l);assert.equal(j.failed(),true);assert.deepEqual(Array.from(j.rows(),r=>r.id),['valid']);assert.ok(j.recoverySnapshot().sources.some(s=>s.raw.includes('e2')));
});

test('18B reset during flush refuses success and retains interrupted row for recovery',()=>{
 const l=storage(),a=load(l),b=load(l),write=l.setItem;let interleave=true;
 l.setItem=(k,v)=>{if(interleave&&k.includes('-batch-')){interleave=false;b.reset()}write(k,v)};
 assert.equal(a.append({kind:'answer',activity:'quiz',answer:'INTERRUPTED'}),null);
 assert.equal(a.stale,true);assert.equal(b.rows().length,0);assert.ok(JSON.stringify(load(l).recoverySnapshot()).includes('INTERRUPTED'));
});
test('18B corrupt base is quarantined without preventing new durable journal writes',()=>{
 const l=storage(),key='talk-play-unified-practice-v1';l.setItem(key,'{corrupt legacy');const j=load(l),e=j.append({kind:'answer',activity:'quiz',answer:'NEW DURABLE'});
 assert.ok(e);assert.equal(j.failed(),true);assert.equal(j.recoverySnapshot().pending.length,0);assert.ok(load(l).rows().some(r=>r.id===e.id));assert.equal(l.getItem(key),'{corrupt legacy');
});
test('18B bounded writer batches avoid one key and full storage scan per append',()=>{
 const l=storage(),j=load(l),key=l.key;let enumerations=0;l.key=i=>{enumerations++;return key(i)};
 for(let i=0;i<2000;i++)assert.ok(j.append({kind:'answer',activity:'quiz',answer:String(i)}));
 assert.ok(l.length<=40,'too many storage keys: '+l.length);assert.ok(enumerations<4000,'too many key enumerations: '+enumerations);
 assert.equal(load(l).rows().length,2000);assert.equal(j.failed(),false);
});
test('18B expired pending can be acknowledged without deleting its recovery evidence',()=>{
 const l=storage(),j=load(l),key='talk-play-unified-practice-v1-pending-orphan';
 l.setItem(key,JSON.stringify({epoch:'initial',expiresAt:Date.now()-1,rows:[{id:'orphan-row',context:'practice',approved:false,activity:'quiz',kind:'answer',answer:'ORPHAN RECOVERY'}]}));
 assert.equal(j.failed(),true);assert.equal(j.canAcknowledgeWarning(),true);assert.equal(j.acknowledgeWarning(),true);assert.equal(j.failed(),false);assert.equal(l.getItem(key),null);assert.ok(JSON.stringify(load(l).recoverySnapshot()).includes('ORPHAN RECOVERY'));assert.equal(j.rows().length,0);
});
test('18B active and malformed approvals are counted without exposing draft text or another patient',()=>{
 const l=storage(),raw={patients:[{id:'P001',name:'A'},{id:'P002',name:'B'}],sessions:[{id:'bad',patient:'P001',approved:'false',rows:[{attemptId:'a',note:'BAD DRAFT'}]},{id:'draft',patient:'P001',approved:false,rows:[{attemptId:'b',note:'DRAFT'}]},{id:'other',patient:'P002',approved:false,rows:[{attemptId:'c',note:'PRIVATE'}]}],resume:{patient:'P001',active:{runId:'active',patient:'P001',rows:[{attemptId:'d',note:'ACTIVE DRAFT'}]},attempt:{id:'e'}}};
 l.setItem(mod,JSON.stringify(raw));const j=load(l),w=j.workbook('en','P001'),csv=j.csv('en','P001');
 assert.equal(w.Summary[4][1],3);assert.ok(w.Summary[4].includes('Active sessions excluded'));assert.ok(csv.includes('Malformed approval attempts excluded'));assert.ok(csv.includes('Active sessions excluded'));assert.doesNotMatch(csv,/BAD DRAFT|ACTIVE DRAFT|PRIVATE/);assert.equal(j.workbook('en','P002').Summary[4][1],1);assert.equal(j.workbook('en','P001','draft').Summary[4][1],1);
});

test('18B reset after readback but before append returns preserves the interrupted batch',()=>{
 const l=storage(),a=load(l),b=load(l),read=l.getItem;let armed=false;
 l.setItem=((write)=> (k,v)=>{write(k,v);if(k.includes('-batch-'))armed=true})(l.setItem);
 l.getItem=k=>{const v=read(k);if(armed&&k.includes('-batch-')){armed=false;b.reset()}return v};
 assert.equal(a.append({kind:'answer',activity:'quiz',answer:'POSTWRITE RECOVERY'}),null);
 assert.equal(b.rows().length,0);assert.ok(JSON.stringify(load(l).recoverySnapshot()).includes('POSTWRITE RECOVERY'));
});
test('18B fresh foreign pending marker blocks acknowledgement; expired marker preserves evidence',()=>{
 const l=storage(),j=load(l),key='talk-play-unified-practice-v1-pending-live',row={id:'pending',context:'practice',approved:false,activity:'quiz',kind:'answer',answer:'LIVE'};
 const marker={epoch:'initial',expiresAt:Date.now()+300000,rows:[row]};l.setItem(key,JSON.stringify(marker));
 assert.equal(j.failed(),true);assert.equal(j.canAcknowledgeWarning(),false);assert.equal(j.acknowledgeWarning(),false);assert.ok(l.getItem(key));
 l.setItem(key,JSON.stringify({...marker,expiresAt:Date.now()-1}));assert.equal(j.canAcknowledgeWarning(),true);assert.equal(j.acknowledgeWarning(),true);assert.equal(j.failed(),false);assert.equal(j.hasRecovery(),true);assert.ok(JSON.stringify(j.recoverySnapshot()).includes('LIVE'));
});
test('18B duplicated browser session storage never shares a writer chunk',()=>{
 const l=storage(),sa=storage(),a=load(l,sa),sb=storage();for(let i=0;i<sa.length;i++){const k=sa.key(i);sb.setItem(k,sa.getItem(k))}
 const b=load(l,sb);assert.equal(a.session,b.session);
 for(let i=0;i<70;i++){assert.ok(a.append({kind:'answer',activity:'quiz',answer:'A'+i}));assert.ok(b.append({kind:'answer',activity:'quiz',answer:'B'+i}))}
 assert.equal(load(l).rows().length,140);assert.equal(new Set(a.rows().map(r=>r.id)).size,140);assert.equal(l.length,4);assert.equal(a.failed(),false);assert.equal(b.failed(),false);
});

test('support totals ignore case variants of none and empty values, retain actual cues',()=>{
  const j=load();
  for(const support of ['None','none',' NONE ','',undefined,'visual','none, visual']){
    j.append({activity:'match',kind:'answer',result:'correct',support});
  }
  j.append({activity:'match',kind:'control',support:'None'});
  const [summary,detail]=Object.values(j.workbook('en'));
  assert.equal(totals(summary,'Recorded support'),2);
  assert.equal(totals(summary,'Attempts'),7);
  assert.equal(detail.length,8);
});

test('animal sets stay separate in the cumulative workbook even for exclusion and repeated taps',()=>{
 const local=storage(),patient='P001';
 local.setItem(mod,JSON.stringify({patients:[{id:patient,name:'Demo'}],
  sessions:[{id:'s',patient,category:'Animales',groupId:'farm',approved:true,
   rows:[{activity:'exclude',attemptId:'a',categoryId:'animals',groupId:'farm',result:'Correcto',target:'lion',answer:'lion'}]}],
  practiceRuns:[{id:'p',patient,category:'Animales',groupId:'aquatic'}],
  events:['fish','crab'].map((response,index)=>({id:'e'+index,patient,runId:'p',context:'home-practice',
    attemptId:'t',groupId:'aquatic',categoryId:'animals',response,target:'crab',activityId:'vocab',result:index?'Correcto':'Incorrecto'}))}));
 const j=load(local);
 for(const lang of ['es','en','pt-BR']){
  const [,detail,summary]=Object.values(j.workbook(lang,patient));
  const names=animalGroups.filter(g=>['farm','aquatic'].includes(g.id)).map(g=>g.labels[lang]);
  assert.deepEqual(new Set(summary.slice(1).map(r=>r[1])),new Set(names));
  assert.ok(summary.slice(1).every(r=>Number(r[3])===1));
  assert.ok(detail.slice(1).every(r=>names.includes(r[11])&&r[11]===r[26]));
  assert.equal(Object.values(j.workbook(lang,patient,'s'))[2].length,2);
 }
});
