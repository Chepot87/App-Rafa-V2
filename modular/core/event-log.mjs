import {evaluate} from './activity-runtime.mjs';
export const EVENT_VERSION=1;
export const newId=()=>globalThis.crypto.randomUUID();
const contexts=['session','home-practice','free-play'];
const aidCodes={'Auditiva':'auditory','Visual':'visual','Táctil':'tactile','Gesto':'gesture'};
export function selectionEvent({context,runId,attemptId,exercise,response,locale,offered=[],used=[],modelExposed=false,id=newId(),timestamp=new Date().toISOString()}){
 if(!contexts.includes(context)||!runId||!attemptId||!['es','en','pt-BR'].includes(locale)||!id||!Number.isFinite(Date.parse(timestamp)))throw Error('Invalid event identity');
 const result=evaluate(exercise,response);
 return Object.freeze({id,version:EVENT_VERSION,kind:response==='Sin respuesta'?'no-response':'selection',context,runId,attemptId,timestamp,locale,exercise:exercise.n,activityId:exercise.activityId,activityVersion:exercise.version,categoryId:exercise.categoryId,seed:exercise.seed,options:Object.freeze([...exercise.options]),target:exercise.target,stimulus:exercise.stimulus??null,response,result,offered:Object.freeze(offered.map(v=>aidCodes[v]).filter(Boolean)),used:Object.freeze(used.map(v=>aidCodes[v]).filter(Boolean)),modelExposed:Boolean(modelExposed)});
}
export function appendEvent(events,event){
 if(events.some(e=>e.id===event.id))return events;
 return [...events,Object.freeze({...event,sequence:events.length+1})];
}
export function eventsForAttempt(events,runId,attemptId){return events.filter(e=>e.runId===runId&&e.attemptId===attemptId)}
export function eventsForRun(events,runId){return events.filter(e=>e.runId===runId)}
