import {items,categories} from '../content/catalog.mjs';
export const STORE_KEY='talk-play-modular-preview-v1';
export const SCHEMA_VERSION=2;
export const emptyStore=()=>({sessions:[],assignments:[],goals:{},notes:{},events:[]});
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const id=v=>typeof v==='string'&&v.length>0;
const strings=v=>Array.isArray(v)&&v.every(x=>typeof x==='string');
const mapOfStrings=v=>object(v)&&Object.values(v).every(strings);
const validPatient=v=>['P001','P002','P003'].includes(v);
const validCategory=v=>categories.some(c=>c.labels.es===v);
const validActivity=v=>['exclude','vocab'].includes(v);
const validItem=v=>items.some(i=>i.id===v);
const row=r=>object(r)&&Number.isInteger(r.exercise)&&Number.isInteger(r.attempt)&&strings(r.offered)&&strings(r.used)&&typeof r.note==='string'&&validActivity(r.activity)&&validCategory(r.category)&&validItem(r.target)&&(r.answer==='Sin respuesta'||validItem(r.answer))&&['Correcto','Incorrecto','Sin respuesta'].includes(r.result);
const exercise=x=>object(x)&&Number.isInteger(x.n)&&x.n>0&&validItem(x.target)&&strings(x.options)&&x.options.every(validItem)&&x.options.includes(x.target)&&new Set(x.options).size===x.options.length;
export function validateStore(s){
 if(!object(s)||!Array.isArray(s.sessions)||!Array.isArray(s.assignments)||!Array.isArray(s.events)||!mapOfStrings(s.goals)||!mapOfStrings(s.notes))throw Error('Invalid store');
 if(!s.sessions.every(x=>object(x)&&id(x.id)&&validPatient(x.patient)&&validCategory(x.category)&&typeof x.note==='string'&&Array.isArray(x.rows)&&x.rows.every(row))||!s.assignments.every(x=>object(x)&&id(x.id)&&validPatient(x.patient)&&validCategory(x.category))||!s.events.every(x=>object(x)&&id(x.id)&&id(x.runId)&&id(x.attemptId)&&Number.isInteger(x.sequence)))throw Error('Invalid records');
 return s;
}
export function validateResume(r){
 if(r===null)return null;
 if(!object(r)||!['pro','child','family'].includes(r.role)||!validPatient(r.patient)||!validCategory(r.category)||!validActivity(r.activity)||!Number.isInteger(r.count))throw Error('Invalid checkpoint');
 if(r.active){
 const a=r.active,t=r.attempt;if(r.role!=='pro'||!['child','record','review'].includes(r.page)||!object(a)||!id(a.runId)||!exercise(a.exercise)||!Array.isArray(a.rows)||!a.rows.every(row)||!object(t)||!id(t.id)||!strings(t.offered)||!strings(t.used)||typeof t.note!=='string'||!(t.answer===null||t.answer==='Sin respuesta'||a.exercise.options.includes(t.answer)))throw Error('Invalid session checkpoint');
 }else if(r.homeTask){
 const x=r.homeTask;if(!['child','family'].includes(r.role)||r.page!=='practice'||!object(x)||!id(x.runId)||!id(x.attemptId)||!strings(x.ids)||!x.ids.every(validItem)||!validCategory(x.category)||!Number.isInteger(x.index)||x.index<0||x.index>x.ids.length||!Number.isInteger(x.seed))throw Error('Invalid practice checkpoint');
 }else throw Error('Empty checkpoint');
 return r;
}
export function decode(raw){
 if(raw===null)return {store:emptyStore(),resume:null};
 const x=JSON.parse(raw);
 if(x?.schemaVersion===SCHEMA_VERSION){const {schemaVersion,resume,...store}=x;return {store:validateStore(store),resume:validateResume(resume)}}
 if(object(x)&&x.schemaVersion===undefined)return {store:validateStore({...emptyStore(),...x}),resume:null};
 throw Error('Unsupported storage version');
}
export function encode(store,resume){return JSON.stringify({...validateStore(store),schemaVersion:SCHEMA_VERSION,resume:validateResume(resume)})}
export function openRepository(storage){
 let raw=null,blocked=false,initial;
 try{raw=storage.getItem(STORE_KEY);initial=decode(raw)}catch{blocked=true;initial={store:emptyStore(),resume:null}}
 return {initial,get blocked(){return blocked},write(store,resume,{reset=false}={}){
 if(blocked&&!reset)throw Error('Storage unavailable or invalid');
 if(storage.getItem(STORE_KEY)!==raw)throw Error('Storage changed in another tab');
 const next=encode(store,resume);storage.setItem(STORE_KEY,next);raw=next;blocked=false;
 }};
}
