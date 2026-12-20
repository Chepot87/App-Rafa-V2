import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyStore,openRepository,decode,encode,STORE_KEY} from '../core/persistence.mjs';
const locks=()=>{let tail=Promise.resolve();return {request(name,options,fn){const result=tail.then(fn);tail=result.catch(()=>{});return result}}};
const memory=(value=null)=>({value,getItem(){return this.value},setItem(k,v){this.value=v}});
test('legacy migration preserves records and writes versioned checkpoint',async()=>{const old={...emptyStore(),notes:{P001:['note']}};const s=memory(JSON.stringify(old)),r=openRepository(s,locks());assert.deepEqual(r.initial.store.notes,old.notes);await r.write(r.initial.store,null);assert.equal(JSON.parse(s.value).schemaVersion,3);assert.deepEqual(decode(s.value).store.notes,old.notes);});
test('corruption is not overwritten without explicit reset',async()=>{const s=memory('{broken'),r=openRepository(s,locks());assert.equal(r.blocked,true);await assert.rejects(()=>r.write(emptyStore(),null));assert.equal(s.value,'{broken');await r.write(emptyStore(),null,{reset:true});assert.equal(r.blocked,false);});
test('unknown version and malformed checkpoint rejected',()=>{assert.throws(()=>decode('{"schemaVersion":99}'));assert.throws(()=>encode(emptyStore(),{role:'pro',active:{}}));});
test('quota error preserves previous snapshot and stale tab cannot overwrite it',async()=>{const s=memory(),lock=locks(),r=openRepository(s,lock),other=openRepository(s,lock);await r.write(emptyStore(),null);const raw=s.value;await assert.rejects(()=>other.write(emptyStore(),null));s.setItem=()=>{throw Error('quota')};await assert.rejects(()=>r.write({...emptyStore(),notes:{P001:['new']}},null));assert.equal(s.value,raw);});

test('fresh store starts with zero profiles and zero activity summaries',()=>{const r=openRepository(memory());assert.deepEqual(r.initial.store.patients,[]);assert.deepEqual(r.initial.store.practiceRuns,[]);});
test('v2 migration does not seed unused demo patients',()=>{const old={schemaVersion:2,resume:null,sessions:[],assignments:[],goals:{},notes:{},events:[]};const r=decode(JSON.stringify(old));assert.equal(r.store.patients.length,0);assert.equal(r.store.practiceRuns.length,0);});

test('reject malformed patient UUID, nonpositive exercise/attempt/event sequence and dangling patient reference',()=>{
 const p={id:'P001',name:'Test',age:6,goal:''},base={...emptyStore(),patients:[p]};
 assert.throws(()=>encode({...base,patients:[{...p,id:'------------------------------------'}]},null),/Invalid profiles/);
 const r={exercise:1,attempt:1,offered:[],used:[],note:'',activity:'vocab',category:'Animales',target:'dog',answer:'dog',result:'Correcto'};
 const session={id:'s',patient:'P001',category:'Animales',note:'',rows:[r]};
 assert.doesNotThrow(()=>encode({...base,sessions:[session]},null));
 for(const bad of [{...r,exercise:-1},{...r,attempt:0}])assert.throws(()=>encode({...base,sessions:[{...session,rows:[bad]}]},null),/Invalid records/);
 assert.throws(()=>encode({...base,sessions:[{...session,patient:'P002'}]},null),/Invalid patient reference/);
 assert.throws(()=>encode({...base,events:[{id:'e',runId:'r',attemptId:'a',sequence:-1}]},null),/Invalid records/);
});

test('exclusive origin lock rejects stale concurrent modular writer without silently losing the first profile',async()=>{
 const s=memory(),lock=locks(),a=openRepository(s,lock),b=openRepository(s,lock),profile=id=>({id,name:id,age:null,goal:''});
 const [one,two]=await Promise.allSettled([a.write({...emptyStore(),patients:[profile('P001')]},null),b.write({...emptyStore(),patients:[profile('P002')]},null)]);
 assert.equal(one.status,'fulfilled');assert.equal(two.status,'rejected');assert.match(two.reason.message,/another tab/);
 assert.deepEqual(decode(s.value).store.patients.map(p=>p.id),['P001']);
 const reloaded=openRepository(s,lock);await reloaded.write({...reloaded.initial.store,patients:[...reloaded.initial.store.patients,profile('P002')]},null);
 assert.deepEqual(decode(s.value).store.patients.map(p=>p.id),['P001','P002']);
});
test('missing origin lock fails closed, and write capability expires outside transaction',async()=>{
 const s=memory(),r=openRepository(s,{});await assert.rejects(()=>r.write(emptyStore(),null),/lock unavailable/);assert.equal(s.value,null);
 const a=openRepository(s,locks());let escaped;await a.withLock(write=>{escaped=write});assert.throws(()=>escaped(emptyStore(),null),/expired/);
});
test('modular write verifies stored bytes before reporting success',async()=>{
 const s=memory(),r=openRepository(s,locks());s.setItem=()=>{};await assert.rejects(()=>r.write(emptyStore(),null),/verification failed/);assert.equal(s.value,null);
});

test('ambiguous run ownership, duplicate attempts, invalid assignments and orphan events are rejected',()=>{
 const p=id=>({id,name:id,age:null,goal:''}),r={exercise:1,attempt:1,offered:[],used:[],note:'',activity:'vocab',category:'Animales',target:'dog',answer:'dog',result:'Correcto',attemptId:'a'};
 const s={id:'run',patient:'P001',category:'Animales',note:'',rows:[r]},base={...emptyStore(),patients:[p('P001'),p('P002')],sessions:[s]};
 const event={id:'event',runId:'run',attemptId:'a',sequence:1,context:'session',patient:'P001'};
 assert.doesNotThrow(()=>encode({...base,events:[event]},null));
 for(const invalid of [
 {...base,sessions:[s,{...s,patient:'P002'}]},
 {...base,sessions:[{...s,rows:[r,{...r,attempt:2}]}]},
 {...base,practiceRuns:[{id:'run',patient:'P002',game:'vocab',category:'Animales',status:'completed',completed:1,total:1,date:'2026-12-19'}]},
 {...base,events:[event,{...event,sequence:2}]},
 {...base,events:[{...event,patient:'P002'}]},
 {...base,events:[{...event,runId:'missing'}]},
 {...base,events:[{...event,attemptId:'missing'}]},
 {...base,events:[{...event,context:'free-play'}]},
 {...base,assignments:[{id:'assignment',session:'run',patient:'P002',category:'Animales'}]},
 ]){assert.throws(()=>encode(invalid,null));assert.throws(()=>decode(JSON.stringify({...invalid,schemaVersion:3,resume:null})))}
});

test('approval and sharing require actual booleans; malformed snapshots fail closed',()=>{
 const base={...emptyStore(),patients:[{id:'P001',name:'QA',age:null,goal:''}]},s={id:'s',patient:'P001',category:'Animales',note:'Draft',rows:[]};
 for(const flags of [{approved:'false'},{approved:1},{approved:null},{approved:true,shared:'false'},{approved:false,shared:true},{shared:true}]){
 const store={...base,sessions:[{...s,...flags}]};const raw=JSON.stringify({...store,schemaVersion:3,resume:null});
 assert.throws(()=>decode(raw));assert.throws(()=>encode(store,null));const memoryStore=memory(raw);assert.equal(openRepository(memoryStore,locks()).blocked,true);assert.equal(memoryStore.value,raw);
 }
 for(const flags of [{},{approved:false,shared:false},{approved:true,shared:true}])assert.doesNotThrow(()=>encode({...base,sessions:[{...s,...flags}]},null));
});

test('18A exact duplicate records normalize without changing owners; contradictory event sequences fail closed',()=>{
 const p={id:'P001',name:'QA',age:null,goal:''},r={exercise:1,attempt:1,offered:[],used:[],note:'',activity:'vocab',category:'Animales',target:'dog',answer:'dog',result:'Correcto',attemptId:'a'};
 const s={id:'s',patient:p.id,category:'Animales',note:'',approved:true,rows:[r]},e={id:'e',runId:'s',attemptId:'a',sequence:1,context:'session',patient:p.id};
 const run={id:'p',patient:p.id,game:'vocab',category:'Animales',status:'completed',completed:1,total:1,date:'2026-12-19',context:'free-play'};
 const base={...emptyStore(),patients:[p],sessions:[s,{...s}],events:[e,{...e}],practiceRuns:[run,{...run}]};
 const raw=JSON.stringify({...base,schemaVersion:3,resume:null});for(const decoded of [decode(raw),decode(encode(base,null))]){assert.equal(decoded.store.sessions.length,1);assert.equal(decoded.store.events.length,1);assert.equal(decoded.store.practiceRuns.length,1);}
 assert.throws(()=>encode({...base,events:[e,{...e,id:'other'}]},null),/Duplicate event sequence/);
 assert.throws(()=>encode({...base,practiceRuns:[{...run,context:'session'}]},null),/Invalid practice reports/);
 assert.throws(()=>encode({...base,sessions:[s,{...s,note:'different'}]},null),/Duplicate run identity/);
});

test('18C editing a demo profile preserves patient ID, sessions, goals, notes and assignment ownership',async()=>{
 const patient={id:'P001',name:'Before',age:0,goal:'Initial'},other={id:'P002',name:'Other',age:null,goal:''};
 const initial={...emptyStore(),patients:[patient,other],sessions:[{id:'s',patient:'P001',category:'Animales',note:'Reviewed sample',rows:[],approved:true,shared:true}],assignments:[{id:'a',session:'s',patient:'P001',category:'Animales'}],goals:{P001:['Existing goal'],P002:['Other goal']},notes:{P001:['Existing note']}};
 const l=memory(encode(initial,null)),repo=openRepository(l,locks());
 await repo.withLock(write=>{const next=structuredClone(repo.initial.store);Object.assign(next.patients[0],{name:'After',age:7,goal:'Updated'});write(next,null)});
 const saved=decode(l.value).store;assert.deepEqual(saved.patients[0],{id:'P001',name:'After',age:7,goal:'Updated'});assert.deepEqual(saved.patients[1],other);for(const field of ['sessions','assignments','goals','notes'])assert.deepEqual(saved[field],initial[field]);
});

test('only verified local writes advance a tab’s report snapshot',async()=>{
 const storage=memory(),lock=locks(),editor=openRepository(storage,lock),reader=openRepository(storage,lock);
 assert.equal(reader.isCurrent(),true);
 await editor.write(emptyStore(),null);
 assert.equal(editor.isCurrent(),true);
 assert.equal(reader.isCurrent(),false);
 await assert.rejects(reader.write(emptyStore(),null),/another tab/);
 assert.equal(reader.isCurrent(),false);
 storage.value=null;
 assert.equal(editor.isCurrent(),false);
});
test('denied writes leave the last verified snapshot available for retry',async()=>{
 const storage=memory(),repo=openRepository(storage,locks()),setItem=storage.setItem;
 storage.setItem=()=>{throw Error('quota')};
 await assert.rejects(repo.write(emptyStore(),null),/quota/);
 assert.equal(repo.isCurrent(),true);
 storage.setItem=setItem;
 await repo.write(emptyStore(),null);
 assert.equal(repo.isCurrent(),true);
});
test('unreadable and invalid storage cannot authorize a cached report',()=>{
 assert.equal(openRepository(memory('{')).isCurrent(),false);
 const storage=memory(),repo=openRepository(storage);
 storage.getItem=()=>{throw Error('unavailable')};
 assert.equal(repo.isCurrent(),false);
});
