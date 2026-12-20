import test from 'node:test';
import assert from 'node:assert/strict';
import { draftSession, summarizeSession, attemptExample } from '../core/session-report.mjs';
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
      assert.ok(note.includes(attemptExample(locale,rows[3])));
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
