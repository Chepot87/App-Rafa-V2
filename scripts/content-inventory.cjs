const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..'), read=p=>fs.readFileSync(path.join(root,p),'utf8');
const context=vm.createContext({});
for(const p of ['js/data.js','js/locales/en.js','js/locales/pt.js']) vm.runInContext(read(p),context);
vm.runInContext(read('js/actions.js').split(/\r?\nlet actionState;/)[0],context);
const data=vm.runInContext('({categories,enLocale,ptLocale,expressiveProfiles,expressiveComparePairs,actionCatalog})',context);
const {categories,enLocale,ptLocale,expressiveProfiles,expressiveComparePairs,actionCatalog}=data;
const rows=categories.flatMap(c=>c.items.map(i=>[c.id,i.id,i.word,enLocale.items[i.id],ptLocale.items[i.id],i.image||'emoji fallback']));
const escape=x=>String(x).replace(/\|/g,'\\|').replace(/\r?\n/g,' ');
const table=(head,rows)=>['| '+head.join(' | ')+' |','| '+head.map(()=> '---').join(' | ')+' |',...rows.map(r=>'| '+r.map(escape).join(' | ')+' |')].join('\n');
if(rows.length!==88||new Set(rows.map(r=>r[1])).size!==88||rows.some(r=>r.some(x=>!x))) throw new Error('unexpected baseline inventory');
const assets=[];
function scan(dir){for(const e of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){const p=dir+'/'+e.name;if(e.isDirectory())scan(p);else assets.push([p,fs.statSync(path.join(root,p)).size]);}}
scan('img'); assets.sort((a,b)=>a[0].localeCompare(b[0],'en'));
const lines=['# Inherited content inventory','Generated from the source tree inherited from fdbc38f; labels are existing content, not clinical validation. Regenerate: node scripts/content-inventory.cjs.','', '## Summary',
'- Categories: '+categories.length+'; vocabulary: '+rows.length+'; local image references: '+rows.filter(r=>r[5]!=='emoji fallback').length+'; emoji-only items: '+rows.filter(r=>r[5]==='emoji fallback').length+'.',
'- Expressive profiles: '+expressiveProfiles.length+'; comparison pairs: '+expressiveComparePairs.length+'.',
'- Action scenes: '+actionCatalog.es.scenes.length+'; levels: '+actionCatalog.es.levels.length+'; locales: '+Object.keys(actionCatalog).join(', ')+' (pt maps to pt-BR).',
'- Seven screens: Home, Flashcards, Quiz, Match, Directions, Describe/Compare, Actions.',
'- All clinical content requires locale-specific professional review; preserve stable identifiers.','', '## Categories',table(['ID','ES','EN','PT-BR','Items','Expressive profiles'],categories.map(c=>[c.id,c.name,enLocale.categories[c.id],ptLocale.categories[c.id],c.items.length,expressiveProfiles.filter(p=>p.id.startsWith(c.id+'-')).length])),'','## Vocabulary',table(['Category','Stable ID','ES','EN','PT-BR','Asset'],rows),'','## Expressive profiles',expressiveProfiles.map(p=>p.id).join(', '),'','## Comparison pairs',expressiveComparePairs.map(p=>p.ids.join(' / ')).join('; '),'','## Action scenes',table(['ID','ES scene','EN scene','PT-BR scene'],actionCatalog.es.scenes.map((r,i)=>[r[0],r[1],actionCatalog.en.scenes[i][1],actionCatalog.pt.scenes[i][1]])),'','## Asset files (including preserved originals)',table(['Path','Bytes'],assets),'','Asset inventory is not a license audit. Scene descriptions may expose answers via alt text; clinical/accessibility review remains open.',''];
const output=lines.join('\n');
const dest=path.join(root,'docs','product','content-inventory.md');
if(process.argv.includes('--check')){if(read('docs/product/content-inventory.md').replace(/\r\n/g,'\n')!==output)throw new Error('Inventory drift; regenerate and review');}else fs.writeFileSync(dest,output,'utf8');
console.log('Inventory: '+rows.length+' words, '+assets.length+' assets, '+expressiveComparePairs.length+' pairs, '+rows.filter(r=>r[5]!=='emoji fallback').length+' local vocabulary images.');
