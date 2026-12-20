// Expanded preview. Original alpha inventory and illustrations remain intact.
import {categories as alphaCategories,items as alphaItems,art as alphaArt} from './catalog-alpha.mjs';
import {v1Categories,v1Items} from './v1-catalog.mjs';
export const CONTENT_VERSION=3;
export const categories=[...v1Categories,...alphaCategories.filter(c=>c.id==='home')];
export const baseItems=[...v1Items,...alphaItems.filter(i=>i.categoryId==='home')];
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const art={...alphaArt};
for(const i of v1Items){
 if(i.image) art[i.assetId]='<image href="../'+escape(i.image)+'" x="5" y="5" width="100" height="100" preserveAspectRatio="xMidYMid meet"/>';
 else if(!art[i.assetId]||i.id==='shoe') art[i.assetId]='<text x="55" y="57" text-anchor="middle" dominant-baseline="central" font-size="69">'+escape(i.emoji)+'</text>';
}

// These are practice sets, not a general classification of wildlife.
// Preserve the base deck and its order so saved seeds still replay exactly.
const labels=(es,en,pt)=>({es,en,'pt-BR':pt});
const additions=[
 ['sheep','Oveja','Sheep','Ovelha'],['hen','Gallina','Hen','Galinha'],
 ['lion','León','Lion','Leão'],['elephant','Elefante','Elephant','Elefante'],
 ['zebra','Cebra','Zebra','Zebra'],['giraffe','Jirafa','Giraffe','Girafa'],['tiger','Tigre','Tiger','Tigre'],
 ['dolphin','Delfín','Dolphin','Golfinho'],['octopus','Pulpo','Octopus','Polvo'],
 ['sea-turtle','Tortuga marina','Sea turtle','Tartaruga-marinha'],['crab','Cangrejo','Crab','Caranguejo']
];
export const animalImage=id=>'./content/animals/'+id+'.webp';
export const items=[...baseItems,...additions.map(([id,...names])=>({
 id,categoryId:'animals',labels:labels(...names),assetId:id,image:animalImage(id),status:'draft'
}))];
export const animalGroups=[
 {id:'all',short:labels('Todos','All','Todos'),labels:categories.find(c=>c.id==='animals').labels,
  ids:items.filter(i=>i.categoryId==='animals').map(i=>i.id)},
 {id:'farm',short:labels('De la granja','Farm','Da fazenda'),labels:labels('Animales de la granja','Farm animals','Animais da fazenda'),
  ids:['animales-vaca','horse','animales-cerdo','sheep','hen']},
 {id:'wild',short:labels('Salvajes','Wild','Selvagens'),labels:labels('Animales salvajes','Wild animals','Animais selvagens'),
  ids:['lion','elephant','zebra','giraffe','tiger']},
 {id:'aquatic',short:labels('Acuáticos','Aquatic','Aquáticos'),labels:labels('Animales acuáticos','Aquatic animals','Animais aquáticos'),
  ids:['fish','dolphin','octopus','sea-turtle','crab']}
];
export const animalGroup=id=>animalGroups.find(g=>g.id===id);
for(const group of animalGroups.slice(1))for(const id of group.ids){
 art[id]='<image href="'+animalImage(id)+'" x="2" y="2" width="106" height="106" preserveAspectRatio="xMidYMid meet"/>';
}
export const categoryById=id=>categories.find(c=>c.id===id);
export const itemById=id=>items.find(i=>i.id===id);
export const itemsForCategory=id=>items.filter(i=>i.categoryId===id);
