// Expanded preview. Original alpha inventory and illustrations remain intact.
import {categories as alphaCategories,items as alphaItems,art as alphaArt} from './catalog-alpha.mjs';
import {v1Categories,v1Items} from './v1-catalog.mjs';
export const CONTENT_VERSION=2;
export const categories=[...v1Categories,...alphaCategories.filter(c=>c.id==='home')];
export const items=[...v1Items,...alphaItems.filter(i=>i.categoryId==='home')];
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const art={...alphaArt};
for(const i of v1Items){
 if(i.image) art[i.assetId]='<image href="../'+escape(i.image)+'" x="5" y="5" width="100" height="100" preserveAspectRatio="xMidYMid meet"/>';
 else if(!art[i.assetId]||i.id==='shoe') art[i.assetId]='<text x="55" y="57" text-anchor="middle" dominant-baseline="central" font-size="69">'+escape(i.emoji)+'</text>';
}
export const categoryById=id=>categories.find(c=>c.id===id);
export const itemById=id=>items.find(i=>i.id===id);
export const itemsForCategory=id=>items.filter(i=>i.categoryId===id);
