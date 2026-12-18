import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LANGUAGE_KEY} from '../core/i18n.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const root=read('../../index.html'),activities=read('../activities.html'),portal=read('../index.html');
const main=s=>s.slice(s.indexOf('<main class="main-content">'),s.indexOf('</main>')+7);
test('V2 retains every original activity markup and original engine script',()=>{
 assert.equal(main(activities),main(root));
 for(const file of ['data.js','locales/en.js','locales/pt.js','i18n.js','actions.js','app.js'])assert.ok(activities.includes('src="js/'+file+'?'));
 assert.ok(activities.includes('<base href="../">'));
 assert.ok(activities.includes('modular/activities.css'));
});
test('child portal exposes all six original activities and keeps enhanced practice',()=>{
 for(const id of ['home','quiz','match','directions','expressive','actions'])assert.ok(portal.includes('["'+id+'",'));
 assert.ok(portal.includes('activities.html?activity='));
 assert.ok(portal.includes('chooseGame:'));
 assert.ok(portal.includes("q.get('portal')==='child'"));
 assert.ok(read('../activities-bridge.js').includes(LANGUAGE_KEY));
});
