import test from 'node:test';
import assert from 'node:assert/strict';
import {categories,baseItems as items} from '../content/catalog.mjs';
import {activities,createExercise,maxOptions,evaluate,practiceTargets,createMatchExercise,distinctCategories,distinctItems} from '../core/activity-runtime.mjs';
test('all categories and both activities produce valid unique options across seeds',()=>{for(const a of activities)for(const c of categories)for(let count=2;count<=maxOptions(a.id,c.id);count++)for(let seed=0;seed<20;seed++){const args={activityId:a.id,categoryId:c.id,count,seed,n:seed+1};const x=createExercise(args);assert.deepEqual(x,createExercise(args));assert.equal(x.options.length,count);assert.equal(new Set(x.options).size,count);assert.equal(x.options.filter(id=>id===x.target).length,1);for(const id of x.options){const inCat=items.find(i=>i.id===id).categoryId===c.id;assert.equal(inCat,a.id==='vocab'?id===x.target:id!==x.target);assert.equal(evaluate(x,id),id===x.target?'Correcto':'Incorrecto');}assert.equal(evaluate(x,'Sin respuesta'),'Sin respuesta');}});
test('same seed reproduces session, different seeds vary positions and targets',()=>{const a={activityId:'vocab',categoryId:'animals',count:3,n:1};const variants=Array.from({length:30},(_,seed)=>createExercise({...a,seed}));assert.ok(new Set(variants.map(x=>x.options.join(','))).size>5);assert.equal(new Set(variants.map(x=>x.options.indexOf(x.target))).size,3);});
test('practice targets cover every item exactly once and reuse vocabulary engine',()=>{for(const c of categories){const targets=practiceTargets(c.id,42);assert.deepEqual(targets,practiceTargets(c.id,42));assert.deepEqual([...targets].sort(),items.filter(i=>i.categoryId===c.id).map(i=>i.id).sort());for(const [i,targetId] of targets.entries()){const x=createExercise({activityId:'vocab',categoryId:c.id,count:3,n:i+1,seed:42,targetId});assert.equal(x.target,targetId);assert.equal(evaluate(x,targetId),'Correcto');}}});
test('invalid inputs are rejected rather than silently scored',()=>{const a={activityId:'vocab',categoryId:'animals',count:3,seed:42};const x=createExercise(a);assert.throws(()=>evaluate(x,'unknown'));for(const invalid of [{count:1},{count:99},{seed:-1},{categoryId:'unknown'},{activityId:'unknown'},{targetId:'apple'}])assert.throws(()=>createExercise({...a,...invalid}));});

test('Third Count reproduction: 24,000 seeded exercises have no duplicated multilingual labels or visual assets',()=>{
 const lookup=new Map(items.map(i=>[i.id,i]));let checked=0;
 for(const a of activities)for(const c of categories)for(let seed=0;seed<1000;seed++){
  const x=createExercise({activityId:a.id,categoryId:c.id,count:Math.min(4,maxOptions(a.id,c.id)),seed});
  const options=x.options.map(id=>lookup.get(id));assert.equal(x.version,2);
  for(let i=0;i<options.length;i++)for(let j=i+1;j<options.length;j++)assert.ok(distinctItems(options[i],options[j]),JSON.stringify(x));
  if(a.id==='exclude')assert.ok(distinctCategories(c.id,lookup.get(x.target).categoryId),JSON.stringify(x));checked++;
 }
 assert.equal(checked,24000);
});
test('all forced vocabulary targets and matching stimuli preserve category rules and every word',()=>{
 for(const c of categories)for(const item of items.filter(i=>i.categoryId===c.id)){
  for(let count=2;count<=maxOptions('vocab',c.id);count++){
   const x=createExercise({activityId:'vocab',categoryId:c.id,count,seed:42,targetId:item.id});assert.equal(x.target,item.id);
   const opts=x.options.map(id=>items.find(i=>i.id===id));for(let i=0;i<opts.length;i++)for(let j=i+1;j<opts.length;j++)assert.ok(distinctItems(opts[i],opts[j]));
  }
  for(let seed=0;seed<25;seed++){
   const x=createMatchExercise({categoryId:c.id,targetId:item.id,seed});assert.equal(x.options.length,4);assert.equal(x.stimulus,item.id);assert.equal(x.target,c.id);
   assert.ok(x.options.filter(id=>id!==c.id).every(id=>distinctCategories(id,c.id)));
   for(const locale of ['es','en','pt-BR'])assert.equal(new Set(x.options.map(id=>categories.find(c=>c.id===id).labels[locale])).size,4);
  }
 }
});
test('legacy seeds replay exact original options and new version eliminates the known collision',()=>{
 const args={activityId:'exclude',categoryId:'fruits',count:4,seed:42};
 const old=createExercise({...args,version:1});assert.deepEqual(old.options,['colores-naranja','frutas-uvas','frutas-naranja','frutas-mango']);assert.equal(old.version,1);
 const next=createExercise(args);assert.equal(next.version,2);assert.ok(distinctCategories('fruits',items.find(i=>i.id===next.target).categoryId));
 assert.deepEqual(createExercise({...args,version:1}),old);assert.throws(()=>createExercise({...args,version:99}));assert.throws(()=>createMatchExercise({categoryId:'animals',targetId:'dog',seed:-1}));
});
