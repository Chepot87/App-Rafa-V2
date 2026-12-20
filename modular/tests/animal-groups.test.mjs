import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {animalGroup,animalGroups,art,itemById,itemsForCategory,baseItems} from '../content/catalog.mjs';
import {ACTIVITY_VERSION,practiceTargets,createExercise,createMatchExercise,maxOptions,distinctCategories} from '../core/activity-runtime.mjs';
import {appendEvent,confirmedRow,selectionEvent} from '../core/event-log.mjs';
import {emptyStore,encode,decode} from '../core/persistence.mjs';
import {draftSession,sessionContext} from '../core/session-report.mjs';
import preview from '../../scripts/build-preview.cjs';

const sets=animalGroups.slice(1);
const locales=['es','en','pt-BR'];
const categoryId='animals',category='Animales';
const round={activityId:'vocab',categoryId,count:4,seed:303,groupId:'aquatic'};

test('animal sets reuse stable IDs and the preview includes every pictured word in three languages',()=>{
 assert.deepEqual(sets.map(x=>x.id),['farm','wild','aquatic']);
 assert.equal(new Set(sets.flatMap(g=>g.ids)).size,15);
 assert.equal(itemsForCategory(categoryId).length,19);
 assert.deepEqual(animalGroup('all').ids,itemsForCategory(categoryId).map(i=>i.id));
 for(const g of sets){
  assert.equal(g.ids.length,5);
  for(const lang of locales){
   assert.ok(g.labels[lang]&&g.short[lang]);
   assert.equal(new Set(g.ids.map(id=>itemById(id).labels[lang])).size,5);
  }
  for(const id of g.ids){
   const item=itemById(id);
   assert.equal(item.categoryId,categoryId);
   const path='modular/content/animals/'+id+'.webp';
   assert.ok(art[item.assetId].includes('content/animals/'+id+'.webp'));
   assert.ok(preview.ASSETS.includes(path));
   const bytes=readFileSync(new URL('../../'+path,import.meta.url));
   assert.equal(bytes.toString('ascii',8,12),'WEBP');
   assert.ok(bytes.length<30000);
  }
 }
});

test('vocabulary, cards and matching use the chosen stimuli. All covers 19 including old pets',()=>{
 for(const g of animalGroups)for(let seed=0;seed<24;seed++){
  const ids=practiceTargets(categoryId,seed,g.id);
  assert.deepEqual(new Set(ids),new Set(g.ids));
  assert.deepEqual(ids,practiceTargets(categoryId,seed,g.id));
  const seen=new Set();
  for(const [idx,targetId] of ids.entries()){
   const args={...round,seed,n:idx+1,groupId:g.id};
   const x=createExercise(args);
   seen.add(x.target);
   assert.deepEqual(createExercise(args),x);
   const m=createMatchExercise({...args,targetId});
   assert.equal(m.stimulus,targetId);
   assert.equal(m.groupId,g.id);
   assert.ok(m.options.includes(categoryId));
   for(let count=2;count<=5;count++){
    const card=createExercise({...args,count,targetId});
    assert.equal(card.target,targetId);
    assert.equal(new Set(card.options).size,count);
    assert.ok(card.options.every(id=>g.ids.includes(id)));
   }
  }
  assert.deepEqual(seen,new Set(ids));
 }
});

test('odd one out always has exactly one outsider without mixing wild and aquatic animals',()=>{
 for(const g of animalGroups)for(let seed=0;seed<40;seed++)for(let count=2;count<=5;count++){
  const x=createExercise({...round,activityId:'exclude',groupId:g.id,seed,count});
  assert.deepEqual(x.options.filter(id=>!g.ids.includes(id)),[x.target]);
  if(g.id==='all')assert.ok(distinctCategories(categoryId,itemById(x.target).categoryId));
  else assert.ok(animalGroup(g.id==='farm'?'wild':'farm').ids.includes(x.target));
 }
});

test('unknown, out-of-group and legacy overrides cannot broaden a scoped round',()=>{
 for(const id of ['','not-a-group',null,42,'constructor']){
  assert.throws(()=>practiceTargets(categoryId,1,id));
  assert.throws(()=>createExercise({...round,groupId:id}));
 }
 assert.throws(()=>createExercise({...round,categoryId:'fruits'}));
 assert.throws(()=>createExercise({...round,targetId:'horse'}));
 assert.throws(()=>createExercise({...round,version:1}));
 assert.throws(()=>createMatchExercise({...round,targetId:'horse'}));
 assert.throws(()=>maxOptions('vocab','fruits',ACTIVITY_VERSION,'farm'));
 assert.deepEqual(new Set(practiceTargets(categoryId,303)),new Set(baseItems.filter(i=>i.categoryId===categoryId).map(i=>i.id)));
});

test('resume keeps the card set, rejects mismatched practice or assignments and still reads older decks',()=>{
 const store=emptyStore();
 const ids=practiceTargets(categoryId,1,'farm');
 const task={runId:'r',attemptId:'t',ids,category,groupId:'farm',seed:1,game:'flash',index:2,activityVersion:ACTIVITY_VERSION};
 const resume={role:'child',page:'practice',patient:'',activity:'vocab',count:3,category,homeTask:task};
 assert.deepEqual(decode(encode(store,resume)).resume.homeTask,task);
 for(const override of [{groupId:'wild'},{category:'Frutas'},{ids:[...ids,'fish']},{ids:ids.slice(1)},{activityVersion:1}]){
  assert.throws(()=>encode(store,{...resume,homeTask:{...task,...override}}));
 }
 const legacy={...task,ids:practiceTargets(categoryId,2),groupId:undefined};
 assert.equal(decode(encode(store,{...resume,homeTask:legacy})).resume.homeTask.ids.length,8);
 const patient='P001';
 store.patients.push({id:patient,name:'Demo',age:null});
 store.sessions.push({id:'s',patient,category,groupId:'farm',rows:[],note:''});
 store.assignments.push({id:'a',session:'s',patient,category,groupId:'aquatic'});
 assert.throws(()=>encode(store,null),/assignment/);
});

test('one confirmed selection keeps the group through reload, history and descriptive drafts',()=>{
 const store=emptyStore(),patient='P001',runId='demo',groupId='aquatic',activity='vocab';
 store.patients.push({id:patient,name:'Demo',age:null});
 const x={...createExercise(round),activity,category};
 const attempt={id:'test',answer:x.target,offered:[],used:[],note:'',model:false,mode:''};
 const active={runId,patient,category,groupId,activity,seed:x.seed,exercise:x,rows:[]};
 const resume={role:'pro',page:'record',patient,category,setupGroup:groupId,activity,count:x.count,seed:x.seed,active,attempt};
 const event=selectionEvent({context:'session',patient,runId,attemptId:attempt.id,exercise:x,response:x.target,locale:'es'});
 store.events=appendEvent([],event);
 assert.equal(decode(encode(store,resume)).resume.active.groupId,groupId);
 assert.throws(()=>encode(store,{...resume,active:{...active,exercise:{...x,options:[x.target,'horse']}}}));
 const row=confirmedRow(active,attempt,store.events);
 assert.equal(row.groupId,groupId);
 assert.equal(confirmedRow(active,attempt,[{...event,groupId:'farm'}]),null);
 store.sessions.push({id:runId,patient,activity,category,groupId,rows:[row],note:'',approved:false,shared:false});
 const saved=decode(encode(store,null)).store.sessions[0];
 for(const lang of locales){
  const label=animalGroup(groupId).labels[lang];
  assert.ok(sessionContext(lang,saved.rows[0]).includes(label));
  assert.ok(draftSession(saved.rows,lang).includes(label));
 }
});
