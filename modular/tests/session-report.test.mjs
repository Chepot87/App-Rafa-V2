import test from 'node:test';
import assert from 'node:assert/strict';
import { draftSession, summarizeSession, attemptExample, sessionObservations } from '../core/session-report.mjs';
import {itemById} from '../content/catalog.mjs';
import { LOCALES, translate } from '../core/i18n.mjs';
import { createExercise, evaluate } from '../core/activity-runtime.mjs';

// Same exercise sequence, choices and total cue count. Only the timing of the cue differs.
function fixture(visual) {
  return [1,2,3,3,4,5].map((n,i) => {
    const x = createExercise({activityId:'vocab',categoryId:'animals',count:3,n,seed:294});
    const answer = i===5 ? 'Sin respuesta' : [2,4].includes(i) ? x.options.find(v=>v!==x.target) : x.target;
    const used = visual.includes(i) ? ['Visual'] : [];
    return {exercise:n,attempt:i===3?2:1,attemptId:'trial-'+i,categoryId:x.categoryId,
      activity:x.activityId,target:x.target,answer,result:evaluate(x,answer),
      used,offered:[...used],model:false,exposed:false,note:'',mode:''};
  });
}

test('same totals distinguish 2/2 and 0/2 with a visual cue, including one retry and one nonresponse',()=>{
  for (const [visual, hits] of [[[1,3],2],[[2,4],0]]) {
    const rows=fixture(visual), s=summarizeSession(rows);
    assert.deepEqual([s.exercises,s.attempts,s.correct,s.first,s.firstCorrect,s.retries,s.retryCorrect,s.none],
      [5,6,3,5,2,1,1,1]);
    assert.deepEqual(s.cues,[{key:'Visual',offered:2,used:2,correct:hits}]);
    assert.equal(s.withoutCueData,4);
    for(const locale of LOCALES) {
      const note=draftSession(rows,locale);
      assert.ok(note.includes(translate(locale,'reportCueScore',s.cues[0])));
      assert.ok(note.includes(translate(locale,'reportUnrecorded',s)));
      const word=id=>itemById(id).labels[locale];
      const firstWords=translate(locale,'firstWords',{words:[word('cat'),word('dog')].join(', ')});
      assert.ok(note.includes(firstWords));
      const retry=translate(locale,'seriesItem',{a:2,answer:word('rabbit')});
      const missed=translate(locale,'seriesItem',{a:1,answer:word(rows[2].answer)});
      const pair=hits===2 ? missed+' → '+retry+' (Visual)' : missed+' (Visual) → '+retry;
      assert.ok(note.includes(translate(locale,'reportSeries',{e:3,target:word('rabbit'),attempts:pair})),note);
      assert.ok(note.includes(attemptExample(locale,rows[5])));
      assert.match(note,/Conejo|Rabbit|Coelho/);
      assert.doesNotMatch(note,/undefined|NaN|diagn[oó]|sin ayuda|independen|sem ajuda|without help/i);
    }
  }
});

test('64 visual cue patterns per locale reconcile with the individual rows and never divide by zero',()=>{
  for(let mask=0; mask<64; mask++){
    const indices=[0,1,2,3,4,5].filter(i=>mask&(1<<i));
    const rows=fixture(indices),hits=indices.filter(i=>[0,1,3].includes(i)).length;
    const before=structuredClone(rows);
    for(const locale of LOCALES){
      const note=draftSession(rows,locale);
      if(indices.length)assert.ok(note.includes(translate(locale,'reportCueScore',{correct:hits,used:indices.length})));
      assert.doesNotMatch(note,/\/0\b/);
    }
    assert.deepEqual(rows,before);
  }
});

test('multiple cues overlap without multiplying attempts; model shown differs from previous exposure',()=>{
  const rows=fixture([]).slice(2,4);
  rows[0].offered=['Visual','Auditiva'];rows[0].model=true;rows[0].exposed=true;
  rows[1].offered=['Gesto','Auditiva'];rows[1].used=['Gesto','Auditiva','Gesto'];rows[1].exposed=true;
  rows[1].mode='Imitado';rows[1].note='QA <literal> & ñ\nDeuxième ligne';
  const s=summarizeSession(rows);
  assert.equal(s.shown,1);assert.equal(s.exposed,2);assert.equal(s.attempts,2);
  assert.deepEqual(s.cues,[
    {key:'Visual',offered:1,used:0,correct:0},
    {key:'Auditiva',offered:2,used:1,correct:1},
    {key:'Gesto',offered:1,used:1,correct:1}
  ]);
  for(const locale of LOCALES){
    const note=draftSession(rows,locale);
    assert.ok(note.includes(translate(locale,'previousModel')));
    assert.ok(note.includes(translate(locale,'reportModel',s)));
    assert.ok(note.includes(translate(locale,'Imitado')));
    assert.ok(note.includes(rows[1].note));
    assert.doesNotMatch(note,/\/0\b/);
  }
});

test('no confirmed attempt produces no note; missing support, older categories and original text remain distinct',()=>{
  assert.equal(draftSession([], 'es'),'');
  const row={...fixture([])[0],categoryId:undefined,category:'Animales',note:'No traducir',activity:'exclude',mode:'Older label'};
  const note=draftSession([row],'en');
  assert.match(note,/Animals/);assert.match(note,/Older label/);assert.match(note,/No traducir/);
  assert.doesNotMatch(note,/without help|spontaneous|independent/i);
  assert.equal(summarizeSession([row]).cues.length,0);
});

test('a repeated word in a different exercise never supplies a missing prior choice',()=>{
 const [miss,retry]=fixture([3]).slice(2,4);
 const next={...miss,exercise:4,attempt:1,answer:'Sin respuesta',result:'Sin respuesta'};
 const rows=[retry,next],note=draftSession(rows,'es');
 assert.ok(note.includes(attemptExample('es',retry)));
 assert.ok(note.includes(attemptExample('es',next)));
 assert.doesNotMatch(note,/Selecciones correctas al primer intento|Imagen esperada:/);
 assert.match(note,/Aciertos en reintentos: 1\/1/);
});

test('long series shorten only the preview while preserving all observations and counts',()=>{
 const row=fixture([])[2];
 const rows=Array.from({length:8},(_,i)=>({...row,attempt:i+1,attemptId:'t'+i,note:'observation '+i}));
 const note=draftSession(rows,'es');
 assert.match(note,/Intento 2: Árbol → … → Intento 7: Árbol → Intento 8: Árbol/);
 assert.match(note,/Aciertos en reintentos: 0\/7/);
 for(const r of rows)assert.ok(note.includes(r.note));
});

test('legacy labels, model exposure and unrecorded use do not turn an offer into a used cue',()=>{
 const [miss,retry]=fixture([]).slice(2,4);
 miss.offered=['Visual'];miss.model=true;retry.exposed=true;
 for (const locale of LOCALES) {
   const note=draftSession([miss,retry],locale);
   assert.ok(note.includes(translate(locale,'modelShown')));
   assert.ok(note.includes(translate(locale,'previousModel')));
   assert.ok(note.includes(translate(locale,'reportUnrecorded',{withoutCueData:2})));
   assert.ok(!note.includes(translate(locale,'reportCueScore',{correct:0,used:0})));
   assert.ok(!note.includes('(Visual)'));
 }
});

test('every written observation stays with its confirmed choice, retry or nonresponse in all three languages',()=>{
 const rows=fixture([3]);
 rows[2].note='Pidió ver las opciones otra vez.';
 rows[3].note='Señaló la imagen.';
 rows[5].note='Pausa para beber agua.';
 const before=structuredClone(rows);
 for(const locale of LOCALES){
  const draft=draftSession(rows,locale);
  const labels=id=>itemById(id).labels[locale];
  for(const r of rows.filter(r=>r.note)){
   const answer=r.result==='Sin respuesta'?translate(locale,'Sin respuesta'):labels(r.answer);
   const context=translate(locale,'reportExample',{e:r.exercise,a:r.attempt,target:labels(r.target),answer});
   const line=draft.split('\n').find(l=>l.includes(r.note));
   assert.ok(line?.includes(context),line);
   assert.equal(draft.split(r.note).length,2);
   assert.equal(line.includes('(Visual)'),r===rows[3]);
  }
  assert.ok(draft.includes(translate(locale,'reportCounts',summarizeSession(rows))));
 }
 assert.deepEqual(rows,before);
});

test('single attempts with notes do not repeat examples, even beyond the four-example limit',()=>{
 const base=fixture([])[2];
 const rows=Array.from({length:7},(_,i)=>({...base,exercise:i+1,attemptId:'id'+i,note:'text-'+i}));
 const draft=draftSession(rows,'es');
 for(const r of rows){
  const context=attemptExample('es',r);
  assert.equal(draft.split(context).length,2);
  assert.ok(draft.split('\n').some(line=>line.includes(context)&&line.includes(r.note)));
 }
 assert.ok(!draft.includes(translate('es','reportExamples')));
});

test('original observations preserve exact text and avoid invented labels when a legacy word is unavailable',()=>{
 const rows=fixture([]);
 rows[0].note='  \n  ';
 rows[1].note='Literal <q> & acción\n{target} $&';
 rows[1].target='unavailable';
 rows[2].note='Otra línea';
 rows[4].note='Otra línea';
 for(const locale of LOCALES){
  const original=sessionObservations(rows,locale);
  assert.deepEqual(original.map(x=>x.text),[rows[1].note,rows[2].note,rows[4].note]);
  assert.equal(original[0].context,translate(locale,'exerciseAttempt',{e:2,a:1}));
  assert.notEqual(original[1].context,original[2].context);
  const draft=draftSession(rows,locale);
  assert.ok(draft.includes(rows[1].note));
  assert.doesNotMatch(draft,/undefined|unavailable/);
  assert.equal(draft.split('Otra línea').length,3);
 }
 assert.deepEqual(sessionObservations([], 'es'),[]);
});
