import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyStore,openRepository,decode,encode,STORE_KEY} from '../core/persistence.mjs';
const memory=(value=null)=>({value,getItem(){return this.value},setItem(k,v){this.value=v}});
test('legacy migration preserves records and writes versioned checkpoint',()=>{const old={...emptyStore(),notes:{P001:['note']}};const s=memory(JSON.stringify(old)),r=openRepository(s);assert.deepEqual(r.initial.store.notes,old.notes);r.write(r.initial.store,null);assert.equal(JSON.parse(s.value).schemaVersion,3);assert.deepEqual(decode(s.value).store.notes,old.notes);});
test('corruption is not overwritten without explicit reset',()=>{const s=memory('{broken'),r=openRepository(s);assert.equal(r.blocked,true);assert.throws(()=>r.write(emptyStore(),null));assert.equal(s.value,'{broken');r.write(emptyStore(),null,{reset:true});assert.equal(r.blocked,false);});
test('unknown version and malformed checkpoint rejected',()=>{assert.throws(()=>decode('{"schemaVersion":99}'));assert.throws(()=>encode(emptyStore(),{role:'pro',active:{}}));});
test('quota error preserves previous snapshot and stale tab cannot overwrite it',()=>{const s=memory(),r=openRepository(s),other=openRepository(s);r.write(emptyStore(),null);const raw=s.value;assert.throws(()=>other.write(emptyStore(),null));s.setItem=()=>{throw Error('quota')};assert.throws(()=>r.write({...emptyStore(),notes:{P001:['new']}},null));assert.equal(s.value,raw);});

test('fresh store starts with zero profiles and zero activity summaries',()=>{const r=openRepository(memory());assert.deepEqual(r.initial.store.patients,[]);assert.deepEqual(r.initial.store.practiceRuns,[]);});
test('v2 migration does not seed unused demo patients',()=>{const old={schemaVersion:2,resume:null,sessions:[],assignments:[],goals:{},notes:{},events:[]};const r=decode(JSON.stringify(old));assert.equal(r.store.patients.length,0);assert.equal(r.store.practiceRuns.length,0);});
