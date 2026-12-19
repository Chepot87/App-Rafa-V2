// Dependency-free logic tests. These do not replace real browser/device checks.
import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';const require=createRequire(import.meta.url);const __dirname=fileURLToPath(new URL('.',import.meta.url));
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '../..');

function setup() {
  class Element {
    constructor() {
      this.children = []; this.style = {}; this.dataset = {}; this.attributes = {};
      this.listeners = {}; this.className = ''; this._text = ''; this.disabled = false;
      this.classList = {
        add: name => { this.className += ` ${name}`; },
        remove: name => { this.className = this.className.split(' ').filter(c => c !== name).join(' '); }
      };
    }
    set innerHTML(value) { this.replaceChildren(); this.html = value; }
    set textContent(value) { this.replaceChildren(); this._text = String(value); }
    get textContent() { return this._text; }
    appendChild(child) { child.parentNode = this; this.children.push(child); }
    append(...children) { children.forEach(child => this.appendChild(child)); }
    replaceChildren() { this.children.forEach(child => { child.parentNode = null; }); this.children = []; }
    setAttribute(key, value) { this.attributes[key] = value; }
    getAttribute(key) { return this.attributes[key] ?? null; }
    removeAttribute(key) { delete this.attributes[key]; }
    addEventListener(key, fn) { this.listeners[key] = fn; }
    focus() { this.focused = true; }
    querySelector() { return new Element(); }
    querySelectorAll() { return []; }
    after() {}
  }
  const html = fs.readFileSync(path.join(root, 'modular/activities.html'), 'utf8');
  const ids = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m => [m[1], new Element()]));
  ids['e-outcomes'].appendChild(ids['e-independent']);
  for (let i = 1; i < 4; i++) ids['e-outcomes'].appendChild(new Element());
  const nav = Array.from({ length: 7 }, () => new Element());
  const listeners = {};
  const document = {
    hidden: false,
    querySelector: () => new Element(),
    getElementById: id => {
      const find = el => el.id === id ? el : el.children.map(find).find(Boolean);
      return ids[id] || Object.values(ids).map(find).find(Boolean) || null;
    },
    documentElement: {lang:'es'},
    createElement: () => new Element(),
    addEventListener: (name, fn) => { listeners[name] = fn; },
    querySelectorAll: selector => {
      if (selector === '[data-i18n]') return [];
      if (selector === '.nav-btn') return nav;
      if (selector === '.screen') return Object.entries(ids).filter(([id]) => id.startsWith('screen-')).map(([, el]) => el);
      if (selector === '.quiz-opt') return ids['q-options'].children;
      if (selector === '.match-opt') return ids['m-options'].children;
      if (selector === '#d-options button') return ids['d-options'].children;
      if (selector === '.expressive-visual-card' || selector === '.action-scene') return [];
      throw new Error(`Unexpected selector ${selector}`);
    }
  };
  let timerId = 0;
  const timers = new Map();
  const window = { addEventListener() {} };
  const data=new Map();const storage={get length(){return data.size},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const context = vm.createContext({ document, window, localStorage:storage, sessionStorage:storage, crypto:require('node:crypto'), URLSearchParams, location:{search:''}, queueMicrotask,
    setTimeout: fn => { timers.set(++timerId, fn); return timerId; }, clearTimeout: id => timers.delete(id) });
  const run = source => vm.runInContext(source, context);
  run(fs.readFileSync(path.join(root, 'js/data.js'), 'utf8'));
  run(fs.readFileSync(path.join(root, 'js/locales/en.js'), 'utf8'));
  run(fs.readFileSync(path.join(root, 'js/locales/pt.js'), 'utf8'));
  run(fs.readFileSync(path.join(root, 'js/i18n.js'), 'utf8'));
  run(fs.readFileSync(path.join(root, 'js/actions.js'), 'utf8'));
  run(fs.readFileSync(path.join(root, 'js/app.js'), 'utf8'));
  run(fs.readFileSync(path.join(root,'modular/practice-journal.js'),'utf8'));
  run(fs.readFileSync(path.join(root,'modular/activities-bridge.js'),'utf8'));
  return { ids, run, timers, listeners, document, journal:window.TalkPlayJournal };
}


test('actual bridge records quiz and match results once with expected IDs',()=>{const {run,journal}=setup();run("showTab('quiz'); selectAnswer(quizQuestions[0].correctIndex); selectAnswer(quizQuestions[0].correctIndex)");const q=journal.rows().filter(e=>e.activity==='quiz'&&e.kind==='answer');assert.equal(q.length,1);assert.equal(q[0].result,'correct');assert.equal(q[0].answerId,q[0].expectedId);assert.ok(q[0].run);run("showTab('match'); selectMatchAnswer(matchQuestions[0].correctId); selectMatchAnswer(matchQuestions[0].correctId)");const m=journal.rows().filter(e=>e.activity==='match'&&e.kind==='answer');assert.equal(m.length,1);assert.equal(m[0].result,'correct');assert.equal(m[0].answerId,m[0].expectedId);});
test('actual bridge records expressive support and action outcomes without double counting',()=>{const {run,journal}=setup();run("showTab('expressive'); startExpressive('name'); showExpressiveSupport(); recordExpressiveOutcome('independent'); recordExpressiveOutcome('independent')");const e=journal.rows().filter(r=>r.activity==='expressive'&&r.kind==='adult-outcome');assert.equal(e.length,1);assert.equal(e[0].result,'cue');assert.ok(e[0].expectedId);run("showTab('actions'); startActions(1); actionState.support=2; recordActionOutcome(0); recordActionOutcome(0)");const a=journal.rows().filter(r=>r.activity==='actions'&&r.kind==='adult-outcome');assert.equal(a.length,1);assert.equal(a[0].result,'model');assert.equal(a[0].support,'model');assert.ok(a[0].expectedId);});
test('direction visual buttons do not announce the answer word',()=>{const {run,ids}=setup();run("showTab('directions');startDirections(1)");const buttons=ids['d-options'].children;assert.ok(buttons.length>0);buttons.forEach((b,i)=>assert.equal(b.getAttribute('aria-label'),'Opcion visual '+(i+1)));});
