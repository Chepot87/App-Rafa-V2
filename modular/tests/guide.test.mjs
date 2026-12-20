import {test} from 'node:test';
import assert from 'node:assert/strict';
import {guideFor} from '../core/guide.mjs';

test('the three portals and activities have concise localized help on every page',()=>{
  for(const page of ['landing','pro','setup','patients','patientNew','patientEdit','detail','review',
    'child','record','report','history','practiceReport','library','childHome','childCategories',
    'practice','family','activities']) {
    const copies=['es','en','pt-BR'].map(lang=>guideFor(page,lang));
    assert.deepEqual(copies.map(c=>c.label),['Guíame','Guide me','Guia rápido']);
    for(const copy of copies){
      assert.ok(copy.title && copy.done);
      assert.equal(copy.steps.length,3);
      assert.ok(copy.steps.every(s=>s.trim().length>0 && s.length<120));
    }
    assert.equal(new Set(copies.map(c=>c.steps.join(" "))).size,3,page);
    if(page!=='landing') assert.notEqual(copies[0].title,guideFor('landing','es').title,page);
  }
  assert.deepEqual(guideFor('other','unknown'),guideFor('landing','es'));
  assert.deepEqual(guideFor('__proto__','constructor'),guideFor('landing','es'));
});

test('guide topics follow the current screen, without retaining the previous role or language',()=>{
  assert.match(guideFor('report','es').steps.join(' '),/resumen familiar/);
  assert.match(guideFor('review','en').steps.join(' '),/same exercise/);
  assert.match(guideFor('record','pt-BR').steps.join(' '),/ajudas oferecidas/);
  assert.match(guideFor('family','es').title,/casa/);
  assert.match(guideFor('childHome','en').title,/Play/);
  assert.match(guideFor('history','es').steps.join(' '),/Excel acumulativo/);
});
