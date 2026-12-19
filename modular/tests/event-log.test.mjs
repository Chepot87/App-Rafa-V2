import test from 'node:test';
import assert from 'node:assert/strict';
import {createExercise} from '../core/activity-runtime.mjs';
import {selectionEvent,appendEvent,eventsForAttempt,eventsForRun} from '../core/event-log.mjs';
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
