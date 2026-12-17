import {items,categories} from '../content/catalog.mjs';
// Demo mechanics only. No clinical scoring or difficulty claims.
export const ACTIVITY_VERSION=1;
export const activities=Object.freeze([{id:'exclude',name:'Pertenencia y exclusión'},{id:'vocab',name:'Reconocimiento de vocabulario'}].map(Object.freeze));
const registry=new Map([
 ['exclude',{target:(same,other)=>other,foils:(same,other)=>same}],
 ['vocab',{target:(same,other)=>same,foils:(same,other)=>other}]
]);
function pools(categoryId){if(!categories.some(c=>c.id===categoryId))throw Error('Unknown category');return [items.filter(i=>i.categoryId===categoryId),items.filter(i=>i.categoryId!==categoryId)]}
function rules(activityId){const r=registry.get(activityId);if(!r)throw Error('Unknown activity');return r}
export function maxOptions(activityId,categoryId){const [same,other]=pools(categoryId),r=rules(activityId);return r.target(same,other).length?Math.min(5,r.foils(same,other).length+1):0}
export function makeSeed(){return globalThis.crypto.getRandomValues(new Uint32Array(1))[0]}
function random(seed,key){let n=seed>>>0;for(const c of key)n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return ()=>{n=(n+0x6D2B79F5)>>>0;let t=Math.imul(n^(n>>>15),n|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function shuffle(list,rng){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function practiceTargets(categoryId,seed){return shuffle(pools(categoryId)[0].map(i=>i.id),random(seed,'practice:'+categoryId))}
export function createExercise({activityId,categoryId,count,n=1,seed,targetId}){
 if(!Number.isInteger(n)||n<1||!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Invalid exercise identity');
 if(!Number.isInteger(count)||count<2||count>maxOptions(activityId,categoryId))throw Error('Invalid option count');
 const [same,other]=pools(categoryId),r=rules(activityId),rng=random(seed,activityId+':'+categoryId+':'+n);
 const targets=r.target(same,other).map(i=>i.id);
 const target=targetId??shuffle(targets,rng)[0];if(!targets.includes(target))throw Error('Invalid target');
 const foils=shuffle(r.foils(same,other).map(i=>i.id).filter(id=>id!==target),rng).slice(0,count-1);
 return Object.freeze({n,activityId,categoryId,count,seed,version:ACTIVITY_VERSION,target,options:Object.freeze(shuffle([target,...foils],rng))});
}
export function evaluate(exercise,response){if(response==='Sin respuesta')return 'Sin respuesta';if(!exercise.options.includes(response))throw Error('Response is not an offered option');return response===exercise.target?'Correcto':'Incorrecto'}

// Category matching is a distinct activity using the same selection evaluator.
export function createMatchExercise({categoryId,n=1,seed,targetId}){const same=pools(categoryId)[0];if(!same.some(i=>i.id===targetId))throw Error('Invalid matching stimulus');const rng=random(seed,'match:'+categoryId+':'+n);const foils=shuffle(categories.filter(c=>c.id!==categoryId).map(c=>c.id),rng).slice(0,3);return Object.freeze({n,activityId:'match',categoryId,count:foils.length+1,seed,version:ACTIVITY_VERSION,stimulus:targetId,target:categoryId,options:Object.freeze(shuffle([categoryId,...foils],rng))})}
