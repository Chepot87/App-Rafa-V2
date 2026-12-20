// Only pass a single professional session's confirmed rows. Selections, practice,
// profile goals and the editable note are deliberately not inputs to the counts.
import { itemById, categoryById, categories } from '../content/catalog.mjs';
import { translate, dictionaries } from './i18n.mjs';

const correct = row => row.result === 'Correcto';
const matches = rows => rows.filter(correct).length;
const hasModel = row => row.model === true || row.exposed === true;
const validLabels = list => [...new Set((list ?? []).filter(x => typeof x === 'string' && x.trim()))];

export function summarizeSession(rows) {
  const first = rows.filter(r => r.attempt === 1);
  const retries = rows.filter(r => r.attempt > 1);
  const cues = new Map(), modes = new Map();
  let withoutCueData = 0;
  function cue(key) {
    if (!cues.has(key)) cues.set(key, { key, offered: 0, used: 0, correct: 0 });
    return cues.get(key);
  }
  for (const r of rows) {
    for (const key of validLabels(r.offered)) cue(key).offered++;
    const used = validLabels(r.used);
    if (!used.length) withoutCueData++;
    for (const key of used) {
      const bucket = cue(key);
      bucket.used++;
      if (correct(r)) bucket.correct++;
    }
    if (typeof r.mode === 'string' && r.mode.trim()) modes.set(r.mode, (modes.get(r.mode) || 0) + 1);
  }
  return {
    exercises: new Set(rows.map(r => r.exercise)).size,
    attempts: rows.length, correct: matches(rows),
    first: first.length, firstCorrect: matches(first),
    retries: retries.length, retryCorrect: matches(retries),
    none: rows.filter(r => r.result === 'Sin respuesta').length,
    shown: rows.filter(r => r.model === true).length,
    exposed: rows.filter(hasModel).length,
    cues: [...cues.values()], withoutCueData, modes: [...modes]
  };
}

export function sessionLabel(locale, key) {
  return Object.hasOwn(dictionaries[locale], key) ? translate(locale, key) : String(key ?? '');
}

export function sessionContext(locale, row) {
  const category = (categoryById(row.categoryId) ||
    categories.find(c => c.labels.es === row.category))?.labels[locale] || row.category;
  const activity = row.activity === 'exclude' ? 'Pertenencia y exclusión' : 'Reconocimiento de vocabulario';
  return [translate(locale, activity), category].filter(Boolean).join(' · ');
}

export function attemptExample(locale, row) {
  const word = id => itemById(id)?.labels[locale];
  const target = word(row.target);
  if (!target) return '';
  const answer = row.result === 'Sin respuesta' ? translate(locale, 'Sin respuesta') : word(row.answer);
  if (!answer) return '';
  const example = translate(locale, 'reportExample', {
    target, answer, e: row.exercise, a: row.attempt
  });
  const cues = validLabels(row.used).map(key => sessionLabel(locale, key));
  if (hasModel(row)) cues.push(translate(locale, row.model === true ? 'modelShown' : 'previousModel'));
  return cues.length ? example + ' (' + cues.join(', ') + ')' : example;
}

// Generate once at session close. Never regenerate a saved note on view or language switch.
export function draftSession(rows, locale) {
  if (!rows.length) return '';
  const t = (k, v) => translate(locale, k, v);
  const s = summarizeSession(rows);
  const sections = [
    [...new Set(rows.map(r => sessionContext(locale, r)))].join(' / '),
    t('reportCounts', s),
    (s.first ? t('reportFirst', s) + ' ' : '') + (s.retries ? t('reportRetries', s) : t('reportNoRetries'))
  ];
  for (const cue of s.cues) {
    const counts = { ...cue, key: sessionLabel(locale, cue.key) };
    sections.push(t('reportCue', counts) + (cue.used ? ' ' + t('reportCueScore', counts) : ''));
  }
  if (s.withoutCueData) sections.push(t('reportUnrecorded', s));
  sections.push(t('reportModel', s));
  if (s.modes.length) {
    sections.push(t('Modalidad observada') + ' · ' + s.modes.map(([mode,n]) =>
      sessionLabel(locale, mode) + ' (' + n + ')').join(', '));
  }

  // Bound the examples, not the observations. Keep row references for review.
  const samples = new Set();
  for (const select of [r => r.attempt > 1, r => r.result === 'Sin respuesta',
    r => r.result === 'Incorrecto', r => validLabels(r.used).length, correct]) {
    const row = rows.find(r => !samples.has(r) && select(r));
    if (row) samples.add(row);
    if (samples.size === 4) break;
  }
  const examples = [...samples].sort((a,b) => a.exercise-b.exercise || a.attempt-b.attempt)
    .map(r => attemptExample(locale, r)).filter(Boolean);
  if (examples.length) sections.push(t('reportExamples') + '\n' + examples.join('\n'));
  const notes = rows.filter(r => r.note?.trim()).map(r =>
    t('draftItem', {e:r.exercise, a:r.attempt, note:r.note}));
  if (notes.length) sections.push(t('draftObs', {notes:notes.join('\n')}));
  return sections.filter(Boolean).join('\n');
}
