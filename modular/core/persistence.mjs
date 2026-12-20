import {ACTIVITY_VERSION,createExercise} from './activity-runtime.mjs';
import {items,categories,animalGroup} from '../content/catalog.mjs';
export const STORE_KEY='talk-play-modular-preview-v2-full-catalog';
export const SCHEMA_VERSION=3;
export const emptyStore=()=>({sessions:[],assignments:[],goals:{},notes:{},events:[],patients:[],practiceRuns:[]});
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const id=v=>typeof v==='string'&&v.length>0;
const strings=v=>Array.isArray(v)&&v.every(x=>typeof x==='string');
const mapOfStrings=v=>object(v)&&Object.values(v).every(strings);
const validPatient=v=>typeof v==='string'&&/^(P00[123]|[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.test(v);
const validCategory=v=>categories.some(c=>c.labels.es===v);
// Existing checkpoints have no group. Never silently broaden a saved group.
const validGroup=x=>x.groupId===undefined||x.category==='Animales'&&!!animalGroup(x.groupId);
function validGroupExercise(resume){
 const owner=resume.active,x=owner.exercise;
 if(x.groupId!==owner.groupId)return false;
 if(x.groupId===undefined)return true;
 if(resume.setupGroup!==owner.groupId||resume.category!==owner.category||resume.activity!==owner.activity)return false;
 if(x.seed!==owner.seed||resume.seed!==owner.seed||x.version!==ACTIVITY_VERSION)return false;
 if(x.category!==owner.category||x.categoryId!=='animals'||x.activity!==x.activityId||x.activity!==owner.activity)return false;
 try{
  const expected=createExercise(x);
  return x.target===expected.target&&JSON.stringify(x.options)===JSON.stringify(expected.options);
 }catch{return false}
}
function validGroupDeck(task){
 if(!validGroup(task))return false;
 if(task.groupId===undefined)return true;
 const group=animalGroup(task.groupId);
 return task.activityVersion===ACTIVITY_VERSION&&task.ids.length===group.ids.length&&group.ids.every(id=>task.ids.includes(id));
}
const validApproval=x=>['approved','shared'].every(k=>x[k]===undefined||typeof x[k]==='boolean')&&(x.shared!==true||x.approved===true);
const validActivity=v=>['exclude','vocab'].includes(v);
const validItem=v=>items.some(i=>i.id===v);
const row=r=>object(r)&&Number.isInteger(r.exercise)&&r.exercise>=1&&Number.isInteger(r.attempt)&&r.attempt>=1&&strings(r.offered)&&strings(r.used)&&typeof r.note==='string'&&validActivity(r.activity)&&validCategory(r.category)&&validItem(r.target)&&(r.answer==='Sin respuesta'||validItem(r.answer))&&['Correcto','Incorrecto','Sin respuesta'].includes(r.result);
const exercise=x=>object(x)&&Number.isInteger(x.n)&&x.n>0&&validItem(x.target)&&strings(x.options)&&x.options.every(validItem)&&x.options.includes(x.target)&&new Set(x.options).size===x.options.length;
const canonical=v=>JSON.stringify(v,(_k,x)=>object(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const exactDistinct=rows=>{const seen=new Set();return rows.filter(x=>{const k=canonical(x);if(seen.has(k))return false;seen.add(k);return true})};
export function validateStore(s){
 if(!object(s)||!Array.isArray(s.sessions)||!Array.isArray(s.assignments)||!Array.isArray(s.events)||!mapOfStrings(s.goals)||!mapOfStrings(s.notes)||!Array.isArray(s.patients)||!Array.isArray(s.practiceRuns))throw Error('Invalid store');
 if(!s.sessions.every(x=>object(x)&&id(x.id)&&validPatient(x.patient)&&validCategory(x.category)&&validGroup(x)&&validApproval(x)&&typeof x.note==='string'&&Array.isArray(x.rows)&&x.rows.every(r=>row(r)&&r.groupId===x.groupId))||!s.assignments.every(x=>object(x)&&id(x.id)&&validPatient(x.patient)&&validCategory(x.category)&&validGroup(x))||!s.events.every(x=>object(x)&&id(x.id)&&id(x.runId)&&id(x.attemptId)&&Number.isInteger(x.sequence)&&x.sequence>=1))throw Error('Invalid records');
 if(!s.patients.every(x=>object(x)&&validPatient(x.id)&&typeof x.name==='string'&&x.name.length>0&&x.name.length<=60&&(x.age===null||Number.isInteger(x.age)&&x.age>=0&&x.age<=120))||new Set(s.patients.map(x=>x.id)).size!==s.patients.length)throw Error('Invalid profiles');
 if(!s.practiceRuns.every(x=>object(x)&&id(x.id)&&['flash','vocab','exclude','match'].includes(x.game)&&validCategory(x.category)&&validGroup(x)&&['completed','partial'].includes(x.status)&&Number.isInteger(x.completed)&&x.completed>=0&&Number.isInteger(x.total)&&x.total>=x.completed&&id(x.date)&&(x.context===undefined||['practice','free-play','home-practice'].includes(x.context))))throw Error('Invalid practice reports');
 const patientIds=new Set(s.patients.map(p=>p.id));if(s.sessions.some(x=>!patientIds.has(x.patient))||s.assignments.some(x=>!patientIds.has(x.patient))||s.practiceRuns.some(x=>x.patient!=null&&!patientIds.has(x.patient)))throw Error('Invalid patient reference');
 return {...s,sessions:exactDistinct(s.sessions),practiceRuns:exactDistinct(s.practiceRuns),events:exactDistinct(s.events)};
}
export function validateResume(r){
 if(r===null)return null;
 if(!object(r)||!['pro','child','family'].includes(r.role)||!(r.patient===''||validPatient(r.patient))||!validCategory(r.category)||!validActivity(r.activity)||!Number.isInteger(r.count))throw Error('Invalid checkpoint');
 if(r.setupGroup!==undefined&&!animalGroup(r.setupGroup))throw Error('Invalid setup group');
 if(r.active){
 const a=r.active,t=r.attempt;if(!validPatient(r.patient)||r.role!=='pro'||!['child','record','review'].includes(r.page)||!object(a)||!id(a.runId)||!exercise(a.exercise)||!validGroup(a)||!validGroupExercise(r)||!Array.isArray(a.rows)||!a.rows.every(x=>row(x)&&x.groupId===a.groupId)||!object(t)||!id(t.id)||!strings(t.offered)||!strings(t.used)||typeof t.note!=='string'||!(t.answer===null||t.answer==='Sin respuesta'||a.exercise.options.includes(t.answer)))throw Error('Invalid session checkpoint');
 }else if(r.homeTask){
 const x=r.homeTask;if(!['child','family'].includes(r.role)||r.page!=='practice'||!object(x)||!id(x.runId)||!id(x.attemptId)||!strings(x.ids)||!x.ids.every(validItem)||!validGroupDeck(x)||!validCategory(x.category)||!Number.isInteger(x.index)||x.index<0||x.index>x.ids.length||!Number.isInteger(x.seed))throw Error('Invalid practice checkpoint');
 }else throw Error('Empty checkpoint');
 return r;
}
// IDs are unique within their namespace; attempts are scoped to a run.
function validateIdentity(store,resume){
 const profiles=new Set(store.patients.map(p=>p.id)),owners=new Map();
 if([...Object.keys(store.goals),...Object.keys(store.notes)].some(p=>!profiles.has(p)))throw Error('Invalid profile context identity');
 const add=(run,patient,context,attempts=null,groupId)=>{if(owners.has(run))throw Error('Duplicate run identity');owners.set(run,{patient:patient??null,context,attempts,groupId})};
 const attemptsFor=rows=>{const ids=rows.map(r=>r.attemptId).filter(v=>v!==undefined);if(ids.some(v=>!id(v))||new Set(ids).size!==ids.length)throw Error('Duplicate or invalid attempt identity');return new Set(ids)};
 for(const s of store.sessions)add(s.id,s.patient,'session',attemptsFor(s.rows),s.groupId);
 for(const r of store.practiceRuns)add(r.id,r.patient,r.context||'practice',null,r.groupId);
 if(resume?.active){const a=resume.active;if(a.patient!==resume.patient||!profiles.has(a.patient))throw Error('Invalid active patient identity');const attempts=attemptsFor(a.rows);if(attempts.has(resume.attempt.id))throw Error('Duplicate active attempt');attempts.add(resume.attempt.id);add(a.runId,a.patient,'session',attempts,a.groupId)}
 if(resume?.homeTask){const t=resume.homeTask,patient=t.patient??null,context=t.assignment?'home-practice':'free-play';if(patient!==null&&!profiles.has(patient))throw Error('Invalid practice patient identity');if(t.assignment&&!store.assignments.some(a=>a.id===t.assignment&&a.patient===patient&&a.groupId===t.groupId))throw Error('Invalid practice assignment identity');const existing=owners.get(t.runId);if(existing){if(existing.context==='session'||existing.groupId!==t.groupId||existing.patient!==patient||!['practice',context].includes(existing.context))throw Error('Duplicate run identity')}else add(t.runId,patient,context,null,t.groupId)}
 const unique=(arr,label)=>{const ids=arr.map(x=>x.id);if(new Set(ids).size!==ids.length)throw Error('Duplicate '+label+' identity')};
 unique(store.assignments,'assignment');unique(store.events,'event');
 const sequences=store.events.map(e=>JSON.stringify([e.runId,e.attemptId,e.sequence]));if(new Set(sequences).size!==sequences.length)throw Error('Duplicate event sequence');
 for(const a of store.assignments){const session=store.sessions.find(s=>s.id===a.session);if(!session||session.patient!==a.patient||session.groupId!==a.groupId)throw Error('Invalid assignment session identity')}
 for(const e of store.events){const owner=owners.get(e.runId);if(!owner)throw Error('Orphan event run');if(e.groupId!==owner.groupId)throw Error('Invalid event group');if(owner.context==='session'?e.context!=='session'||!owner.attempts.has(e.attemptId):!['home-practice','free-play'].includes(e.context)||owner.context!=='practice'&&owner.context!==e.context)throw Error('Invalid event context or attempt');if(Object.hasOwn(e,'patient')&&(e.patient??null)!==owner.patient)throw Error('Invalid event patient identity')}
 return {store,resume};
}
export function decode(raw){
 if(raw===null)return {store:emptyStore(),resume:null};
 const x=JSON.parse(raw);
 if(x?.schemaVersion===SCHEMA_VERSION){const {schemaVersion,resume,...store}=x;return validateIdentity(validateStore(store),validateResume(resume))}
 if(x?.schemaVersion===2||object(x)&&x.schemaVersion===undefined){const {schemaVersion,resume=null,...old}=x;const store={...emptyStore(),...old};const refs=new Set([...store.sessions.map(s=>s.patient),...store.assignments.map(a=>a.patient),...Object.keys(store.goals),...Object.keys(store.notes),...(resume?.active?[resume.patient]:[])]);for(const key of refs)if(validPatient(key)&&!store.patients.some(p=>p.id===key))store.patients.push({id:key,name:'Test '+key,age:null,goal:''});return validateIdentity(validateStore(store),validateResume(resume))}

 throw Error('Unsupported storage version');
}
export function encode(store,resume){const checked=validateIdentity(validateStore(store),validateResume(resume));return JSON.stringify({...checked.store,schemaVersion:SCHEMA_VERSION,resume:checked.resume})}
export const STORE_LOCK=STORE_KEY+'-exclusive-write';
export function openRepository(storage,locks=globalThis.navigator?.locks){
 let raw=null,blocked=false,initial;
 try{raw=storage.getItem(STORE_KEY);initial=decode(raw)}catch{blocked=true;initial={store:emptyStore(),resume:null}}
 function withLock(action){
  // Read-only navigation can still work when Web Locks is unavailable.
  // No modular writes (including reset) are permitted without the origin lock.
  if(typeof locks?.request!=='function')return Promise.resolve().then(()=>action(()=>{throw Error('Exclusive storage lock unavailable')}));
  return locks.request(STORE_LOCK,{mode:'exclusive'},()=>{
   let active=true;
   const write=(store,resume,{reset=false}={})=>{
    if(!active)throw Error('Storage transaction expired');
    if(blocked&&!reset)throw Error('Storage unavailable or invalid');
    if((storage.getItem(STORE_KEY)??null)!==raw)throw Error('Storage changed in another tab');
    const next=encode(store,resume);storage.setItem(STORE_KEY,next);
    if(storage.getItem(STORE_KEY)!==next)throw Error('Storage write verification failed');
    raw=next;blocked=false;
   };
   try{return action(write)}finally{active=false}
  });
 }
 // Read-only freshness check for already rendered reports. Never advance raw
 // here: only a verified write can establish a new local snapshot.
 function isCurrent(){
  try{return !blocked && (storage.getItem(STORE_KEY)??null)===raw}
  catch{return false}
 }
 return {initial,isCurrent,get blocked(){return blocked},get lockAvailable(){return typeof locks?.request==='function'},withLock,write(store,resume,options){return withLock(write=>write(store,resume,options))}};
}
