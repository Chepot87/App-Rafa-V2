import test from 'node:test';
import assert from 'node:assert/strict';
import {createExercise} from '../core/activity-runtime.mjs';
import {selectionEvent,appendEvent,eventsForAttempt,eventsForRun,confirmedRow} from '../core/event-log.mjs';
const x=createExercise({activityId:'vocab',categoryId:'animals',count:3,seed:42});
const base={runId:'run',attemptId:'attempt',exercise:x,locale:'es',context:'session'};
test('every selection is independent, prior selections preserved, same ID deduplicated',()=>{const wrong=x.options.find(i=>i!==x.target);const first=selectionEvent({...base,response:wrong,id:'one'}),second=selectionEvent({...base,response:x.target,id:'two'});let log=appendEvent([],first);log=appendEvent(log,second);assert.deepEqual(log.map(e=>e.result),['Incorrecto','Correcto']);assert.deepEqual(log.map(e=>e.sequence),[1,2]);assert.equal(appendEvent(log,first),log);assert.equal(eventsForAttempt(log,'run','attempt').length,2);assert.ok(Object.isFrozen(log[0]));assert.ok(Object.isFrozen(log[0].options));});
test('practice contexts never become clinical attempts; model and support metadata preserved',()=>{let log=[];for(const context of ['session','home-practice','free-play'])log=appendEvent(log,selectionEvent({...base,context,runId:context,response:x.target,offered:['Visual'],used:['Visual'],modelExposed:true,locale:'pt-BR'}));assert.equal(eventsForRun(log,'session').length,1);assert.equal(log[0].modelExposed,true);assert.deepEqual(log[0].used,['visual']);assert.equal(log[2].locale,'pt-BR');assert.notEqual(log[0].id,log[1].id);});
test('invalid selections rejected and no response is explicit',()=>{assert.throws(()=>selectionEvent({...base,response:'bad'}));assert.equal(selectionEvent({...base,response:'Sin respuesta'}).kind,'no-response');});

test('divergent event IDs fail closed; exact retries are idempotent and sequence remains monotonic',()=>{
 const first=selectionEvent({...base,response:x.target,id:'same',patient:'P001'});const log=appendEvent([],first);
 assert.equal(appendEvent(log,first),log);assert.throws(()=>appendEvent(log,{...first,patient:'P002'}),/Conflicting event identity/);
 assert.equal(appendEvent([{...log[0],sequence:7}],{...first,id:'new'})[1].sequence,8);
});

const active={runId:'run',patient:'P001',exercise:{...x,category:'Animales',activity:'vocab'},rows:[]};
const attempt={id:'attempt',answer:x.target,offered:['Visual','Gesto'],used:['Gesto'],mode:'',model:false,note:'QA & ñ'};
const picked=selectionEvent({...base,patient:'P001',response:x.target,id:'picked'});

test('one confirmed attempt keeps every selection, the final choice and the professional fields',()=>{
 const wrong=x.options.find(id=>id!==x.target);
 const first=selectionEvent({...base,response:wrong,id:'changed'});
 const row=confirmedRow(active,attempt,[first,picked]);
 assert.deepEqual(row.eventIds,['changed','picked']);
 assert.equal(row.result,'Correcto');
 assert.equal(row.attempt,1);
 assert.deepEqual(row.offered,['Visual','Gesto']);
 assert.deepEqual(row.used,['Gesto']);
 assert.equal(row.note,attempt.note);
 assert.equal(confirmedRow({...active,rows:[row]},attempt,[first,picked]),null);
 assert.equal(active.rows.length,0);
});

test('a shortcut cannot confirm missing, stale, practice or other-profile selections',()=>{
 assert.equal(confirmedRow(active,attempt,[]),null);
 assert.equal(confirmedRow(active,{...attempt,answer:null},[picked]),null);
 for(const changed of [{response:'Sin respuesta'},{patient:'P002'},{attemptId:'different'},
  {context:'free-play'},{runId:'foreign'},{exercise:4},{target:'other'}]){
  assert.equal(confirmedRow(active,attempt,[{...picked,...changed}]),null);
 }
});

test('retry carries exposure only within the exercise, never carries use of a cue',()=>{
 const first=confirmedRow(active,{...attempt,model:true},[picked]);
 const next={...attempt,id:'new',mode:'Espontáneo',offered:[],used:[],note:''};
 const event={...picked,attemptId:next.id,id:'again'};
 const retry=confirmedRow({...active,rows:[first]},next,[picked,event]);
 assert.deepEqual([retry.attempt,retry.model,retry.exposed,retry.mode,retry.note],[2,false,true,'','']);
 assert.deepEqual(retry.eventIds,['again']);
 assert.deepEqual(retry.used,[]);
 const fresh=confirmedRow({...active,exercise:{...active.exercise,n:2},rows:[first]},next,[{...event,exercise:2}]);
 assert.deepEqual([fresh.attempt,fresh.exposed,fresh.mode],[1,false,'Espontáneo']);
});

test('a confirmed nonresponse keeps the observation and has no inferred modality',()=>{
 const event=selectionEvent({...base,response:'Sin respuesta',locale:'pt-BR'});
 const row=confirmedRow(active,{...attempt,answer:'Sin respuesta',mode:'Imitado'},[event]);
 assert.deepEqual([row.result,row.mode,row.note,row.locale],['Sin respuesta','',attempt.note,'pt-BR']);
});
