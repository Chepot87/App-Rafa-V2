import {evaluate} from './activity-runtime.mjs';
export const EVENT_VERSION=1;
export const newId=()=>globalThis.crypto.randomUUID();
const contexts=['session','home-practice','free-play'];
const aidCodes={'Auditiva':'auditory','Visual':'visual','Táctil':'tactile','Gesto':'gesture'};
export function selectionEvent({context,runId,attemptId,exercise,response,locale,patient,offered=[],used=[],modelExposed=false,id=newId(),timestamp=new Date().toISOString()}){
 if(!contexts.includes(context)||!runId||!attemptId||!['es','en','pt-BR'].includes(locale)||!id||!Number.isFinite(Date.parse(timestamp)))throw Error('Invalid event identity');
 const result=evaluate(exercise,response);
 return Object.freeze({id,version:EVENT_VERSION,kind:response==='Sin respuesta'?'no-response':'selection',context,runId,attemptId,...(patient===undefined?{}:{patient}),timestamp,locale,exercise:exercise.n,activityId:exercise.activityId,activityVersion:exercise.version,categoryId:exercise.categoryId,...(exercise.groupId?{groupId:exercise.groupId}:{}),seed:exercise.seed,options:Object.freeze([...exercise.options]),target:exercise.target,stimulus:exercise.stimulus??null,response,result,offered:Object.freeze(offered.map(v=>aidCodes[v]).filter(Boolean)),used:Object.freeze(used.map(v=>aidCodes[v]).filter(Boolean)),modelExposed:Boolean(modelExposed)});
}
export function appendEvent(events,event){
 const previous=events.find(e=>e.id===event.id);if(previous){const {sequence,...original}=previous;const canonical=v=>JSON.stringify(v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);if(canonical(original)!==canonical(event))throw Error('Conflicting event identity');return events}
 return [...events,Object.freeze({...event,sequence:events.reduce((max,e)=>Math.max(max,e.sequence||0),0)+1})];
}
export function eventsForAttempt(events,runId,attemptId){return events.filter(e=>e.runId===runId&&e.attemptId===attemptId)}
export function eventsForRun(events,runId){return events.filter(e=>e.runId===runId)}

// The professional confirms exactly one row, regardless of the next screen.
// A repeated exercise starts a fresh attempt and retains prior model exposure.
export function confirmedRow(active, attempt, events) {
 const {exercise:x, rows, runId, patient}=active;
 if(!attempt?.answer || rows.some(row=>row.attemptId===attempt.id))return null;
 const selections=eventsForAttempt(events,runId,attempt.id);
 const last=selections.at(-1);
 if(!last || last.response!==attempt.answer || selections.some(e=>
  e.context!=='session' || e.groupId!==x.groupId || e.exercise!==x.n || e.target!==x.target ||
  (e.patient!==undefined && e.patient!==patient)))return null;
 const previous=rows.filter(row=>row.exercise===x.n);
 const exposed=attempt.model===true||previous.some(row=>row.exposed===true);
 const mode=attempt.answer==='Sin respuesta'||(exposed&&attempt.mode==='Espontáneo')?'':attempt.mode;
 return {
  exercise:x.n,attempt:previous.length+1,count:x.count,category:x.category,activity:x.activity,
  answer:attempt.answer,target:x.target,result:evaluate(x,attempt.answer),categoryId:x.categoryId,...(x.groupId?{groupId:x.groupId}:{}),
  activityVersion:x.version,seed:x.seed,options:[...x.options],
  offered:[...attempt.offered],used:[...attempt.used],mode,model:attempt.model,exposed,
  note:attempt.note,attemptId:attempt.id,eventIds:selections.map(e=>e.id),locale:last.locale
 };
}
