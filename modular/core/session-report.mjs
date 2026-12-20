// Only pass a single professional session's confirmed rows. Selections, practice,
// profile goals and the editable note are deliberately not inputs to the counts.
import { itemById, categoryById, categories, animalGroup } from '../content/catalog.mjs';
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
  const category = (animalGroup(row.groupId) || categoryById(row.categoryId) ||
    categories.find(c => c.labels.es === row.category))?.labels[locale] || row.category;
  const activity = row.activity === 'exclude' ? 'Pertenencia y exclusión' : 'Reconocimiento de vocabulario';
  return [translate(locale, activity), category].filter(Boolean).join(' · ');
}

function answerLabel(locale, row) {
  return row.result === 'Sin respuesta'
    ? translate(locale, 'Sin respuesta') : itemById(row.answer)?.labels[locale];
}

function withContext(locale, row, line) {
  const cues = validLabels(row.used).map(key => sessionLabel(locale, key));
  if (hasModel(row)) cues.push(translate(locale, row.model === true ? 'modelShown' : 'previousModel'));
  return cues.length ? line + ' (' + cues.join(', ') + ')' : line;
}

export function attemptExample(locale, row) {
  const target = itemById(row.target)?.labels[locale], answer = answerLabel(locale, row);
  if (!target || !answer) return '';
  return withContext(locale, row, translate(locale, 'reportExample', {
    target, answer, e: row.exercise, a: row.attempt
  }));
}

const hasObservation = row => typeof row.note === 'string' && row.note.trim().length > 0;

// Keep the exact text on its own confirmed attempt. Never match by word or
// by the observation text, which can repeat within a session.
export function sessionObservations(rows, locale) {
  return rows.filter(hasObservation).map(row => ({
    context: attemptExample(locale, row) ||
      translate(locale, 'exerciseAttempt', {e: row.exercise, a: row.attempt}),
    text: row.note
  }));
}

// Link retries only to their own exercise and stimulus. Preserve ordinal gaps and
// bound the examples, never the underlying counts, per-attempt log or notes.
function examples(rows, locale) {
  const grouped = new Map();
  for (const row of rows) {
    if (!itemById(row.target) || !answerLabel(locale, row)) continue;
    const key = JSON.stringify([row.exercise, row.activity, row.target]);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(row);
  }
  // Single annotated attempts appear in full below. Keep retry sequences
  // together even when one or more of their attempts have an observation.
  const groups = [...grouped.values()].filter(g => g.length > 1 || !hasObservation(g[0]));
  const chosen = new Set();
  const priorities = [
    r => r.attempt > 1, r => r.result === 'Sin respuesta',
    r => validLabels(r.used).length > 0, r => r.result === 'Incorrecto', hasModel
  ];
  for (const include of priorities) {
    const match = groups.find(group => !chosen.has(group) && group.some(include));
    if (match) chosen.add(match);
    if (chosen.size === 4) break;
  }
  return [...chosen].sort((a,b) => a[0].exercise - b[0].exercise).map(group => {
    if (group.length === 1) return attemptExample(locale,group[0]);
    group.sort((a,b) => a.attempt - b.attempt);
    const first = group[0];
    const sample = group.length <= 4 ? group : [first, group[1], null, ...group.slice(-2)];
    const attempts = sample.map(r => r ? withContext(locale,r,translate(locale,'seriesItem',{
      a:r.attempt, answer:answerLabel(locale,r)
    })) : '…').join(' → ');
    return translate(locale,'reportSeries',{
      e:first.exercise, target:itemById(first.target).labels[locale], attempts
    });
  });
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
  const firstWords = [...new Set(rows.filter(r => r.attempt === 1 && correct(r))
    .map(r => itemById(r.answer)?.labels[locale]).filter(Boolean))];
  if (firstWords.length) {
    const words = firstWords.join(', ');
    sections.push(t('firstWords', {words}));
  }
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

  const lines = examples(rows,locale);
  if (lines.length) sections.push(t('reportExamples') + '\n' + lines.join('\n'));
  const notes = sessionObservations(rows, locale);
  if (notes.length) {
    sections.push(t('draftObs', {legend:t('observationLegend')}));
    for (const {context, text} of notes) sections.push(t('draftItem', {context, note:text}));
  }
  return sections.filter(Boolean).join('\n');
}
