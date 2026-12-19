import {items,categories,art} from '../content/catalog.mjs';
// Demo mechanics only. No clinical scoring or difficulty claims.
export const ACTIVITY_VERSION=2;
export const LEGACY_ACTIVITY_VERSION=1;
export const activities=Object.freeze([{id:'exclude',name:'Pertenencia y exclusión'},{id:'vocab',name:'Reconocimiento de vocabulario'}].map(Object.freeze));
const registry=new Map([
 ['exclude',{target:(same,other)=>other,foils:(same,other)=>same}],
 ['vocab',{target:(same,other)=>same,foils:(same,other)=>other}]
]);
function pools(categoryId){if(!categories.some(c=>c.id===categoryId))throw Error('Unknown category');return [items.filter(i=>i.categoryId===categoryId),items.filter(i=>i.categoryId!==categoryId)]}
function rules(activityId){const r=registry.get(activityId);if(!r)throw Error('Unknown activity');return r}
function legacyMaxOptions(activityId,categoryId){const [same,other]=pools(categoryId),r=rules(activityId);return r.target(same,other).length?Math.min(5,r.foils(same,other).length+1):0}
export function makeSeed(){return globalThis.crypto.getRandomValues(new Uint32Array(1))[0]}
function random(seed,key){let n=seed>>>0;for(const c of key)n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return ()=>{n=(n+0x6D2B79F5)>>>0;let t=Math.imul(n^(n>>>15),n|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function shuffle(list,rng){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function practiceTargets(categoryId,seed){return shuffle(pools(categoryId)[0].map(i=>i.id),random(seed,'practice:'+categoryId))}
function legacyExercise({activityId,categoryId,count,n=1,seed,targetId}){
 if(!Number.isInteger(n)||n<1||!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Invalid exercise identity');
 if(!Number.isInteger(count)||count<2||count>legacyMaxOptions(activityId,categoryId))throw Error('Invalid option count');
 const [same,other]=pools(categoryId),r=rules(activityId),rng=random(seed,activityId+':'+categoryId+':'+n);
 const targets=r.target(same,other).map(i=>i.id);
 const target=targetId??shuffle(targets,rng)[0];if(!targets.includes(target))throw Error('Invalid target');
 const foils=shuffle(r.foils(same,other).map(i=>i.id).filter(id=>id!==target),rng).slice(0,count-1);
 return Object.freeze({n,activityId,categoryId,count,seed,version:LEGACY_ACTIVITY_VERSION,target,options:Object.freeze(shuffle([target,...foils],rng))});
}
export function evaluate(exercise,response){if(response==='Sin respuesta')return 'Sin respuesta';if(!exercise.options.includes(response))throw Error('Response is not an offered option');return response===exercise.target?'Correcto':'Incorrecto'}

// Category matching is a distinct activity using the same selection evaluator.
function legacyMatchExercise({categoryId,n=1,seed,targetId}){const same=pools(categoryId)[0];if(!same.some(i=>i.id===targetId))throw Error('Invalid matching stimulus');const rng=random(seed,'match:'+categoryId+':'+n);const foils=shuffle(categories.filter(c=>c.id!==categoryId).map(c=>c.id),rng).slice(0,3);return Object.freeze({n,activityId:'match',categoryId,count:foils.length+1,seed,version:LEGACY_ACTIVITY_VERSION,stimulus:targetId,target:categoryId,options:Object.freeze(shuffle([categoryId,...foils],rng))})}

// Preserve the conservative V1 category exclusions; no new clinical taxonomy.
const overlapPairs=[['fruits','food'],['animals','food'],['animals','nature'],['fruits','nature'],['transport','toys'],['animals','toys'],['school','toys'],['fruits','colors'],['places','nature'],['places','school']];
export function distinctCategories(a,b){return a!==b&&!overlapPairs.some(p=>p.includes(a)&&p.includes(b))}
const locales=['es','en','pt-BR'];
const normal=x=>String(x??'').normalize('NFC').trim().toLocaleLowerCase('en').replace(/s+/g,' ');
const nonemptyEqual=(a,b)=>!!a&&!!b&&a===b;
export function distinctItems(a,b){
 if(a.id===b.id)return false;
 if(locales.some(l=>nonemptyEqual(normal(a.labels?.[l]),normal(b.labels?.[l]))))return false;
 return !nonemptyEqual(a.emoji,b.emoji)&&!nonemptyEqual(a.assetId,b.assetId)&&!nonemptyEqual(a.image,b.image)&&!nonemptyEqual(art[a.id],art[b.id]);
}
const compatible=new Map(items.map(a=>[a.id,new Set(items.filter(b=>distinctItems(a,b)).map(b=>b.id))]));
const itemDistinct=(a,b)=>compatible.get(a)?.has(b)===true;
function choose(list,count,chosen=[],distinct=itemDistinct){
 if(!count)return chosen;
 for(let i=0;i<=list.length-count;i++){
  const v=list[i];if(!chosen.every(c=>distinct(c,v)))continue;
  const result=choose(list.slice(i+1),count-1,[...chosen,v],distinct);if(result)return result;
 }
 return null;
}
const poolCache=new Map();
function safePools(activityId,categoryId){
 const key=activityId+':'+categoryId;if(poolCache.has(key))return poolCache.get(key);
 const [same,other]=pools(categoryId),r=rules(activityId);
 // Exclusion has a category-membership judgment, so preserve all original overlap guards.
 const targets=r.target(same,other).filter(i=>activityId!=='exclude'||distinctCategories(categoryId,i.categoryId)).map(i=>i.id);
 const foils=r.foils(same,other).map(i=>i.id);
 let max=0;
 for(let count=2;count<=5;count++)if(targets.length&&targets.every(t=>choose(foils.filter(f=>itemDistinct(t,f)),count-1)))max=count;
 const result={targets,foils,max};poolCache.set(key,result);return result;
}
function checkVersion(version){if(version!==1&&version!==ACTIVITY_VERSION)throw Error('Unknown activity version')}
function checkIdentity(n,seed){if(!Number.isInteger(n)||n<1||!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Invalid exercise identity')}
export function maxOptions(activityId,categoryId,version=ACTIVITY_VERSION){checkVersion(version);return version===1?legacyMaxOptions(activityId,categoryId):safePools(activityId,categoryId).max}
export function createExercise({activityId,categoryId,count,n=1,seed,targetId,version=ACTIVITY_VERSION}){
 checkVersion(version);
 if(version===1)return legacyExercise({activityId,categoryId,count,n,seed,targetId});
 checkIdentity(n,seed);
 const {targets,foils,max}=safePools(activityId,categoryId);
 if(!Number.isInteger(count)||count<2||count>max)throw Error('Invalid option count');
 const rng=random(seed,activityId+':'+categoryId+':'+n);
 const target=targetId??shuffle(targets,rng)[0];if(!targets.includes(target))throw Error('Invalid target');
 const selected=choose(shuffle(foils.filter(f=>itemDistinct(target,f)),rng),count-1);
 if(!selected)throw Error('No unambiguous options');
 return Object.freeze({n,activityId,categoryId,count,seed,version,target,options:Object.freeze(shuffle([target,...selected],rng))});
}
export function createMatchExercise({categoryId,n=1,seed,targetId,version=ACTIVITY_VERSION}){
 checkVersion(version);checkIdentity(n,seed);
 if(version===1)return legacyMatchExercise({categoryId,n,seed,targetId});
 const same=pools(categoryId)[0];if(!same.some(i=>i.id===targetId))throw Error('Invalid matching stimulus');
 const distinctCategoryLabels=(a,b)=>{const x=categories.find(c=>c.id===a),y=categories.find(c=>c.id===b);return a!==b&&locales.every(l=>!nonemptyEqual(normal(x.labels[l]),normal(y.labels[l])))};
 const rng=random(seed,'match:'+categoryId+':'+n);
 const eligible=shuffle(categories.filter(c=>distinctCategories(c.id,categoryId)&&distinctCategoryLabels(c.id,categoryId)).map(c=>c.id),rng);
 const foils=choose(eligible,3,[],distinctCategoryLabels);if(!foils)throw Error('No unambiguous matching options');
 return Object.freeze({n,activityId:'match',categoryId,count:4,seed,version,stimulus:targetId,target:categoryId,options:Object.freeze(shuffle([categoryId,...foils],rng))});
}
