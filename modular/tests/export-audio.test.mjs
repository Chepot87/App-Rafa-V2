import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import vm from 'node:vm';
import {items} from '../content/catalog.mjs';
import {speakCatalogWord} from '../core/speech.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
function setup(){const m=new Map(),storage={get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)},window={};const c=vm.createContext({window,localStorage:storage,sessionStorage:storage,crypto:{randomUUID},TextEncoder});vm.runInContext(read('../practice-journal.js'),c);vm.runInContext(read('../original-xlsx.js'),c);return {journal:window.TalkPlayJournal,xlsx:window.makeOriginalXlsx,storage};}
function parseZip(bytes){
 const dir=mkdtempSync(join(tmpdir(),'talk-play-xlsx-')),file=join(dir,'report.xlsx');writeFileSync(file,bytes);
 try{
  if(process.platform==='win32'){
   const command="Add-Type -AssemblyName System.IO.Compression.FileSystem; $z=[IO.Compression.ZipFile]::OpenRead($env:TP_TEST_XLSX); try { $out=@{}; foreach($e in $z.Entries){$r=[IO.StreamReader]::new($e.Open());try{$s=$r.ReadToEnd();$null=[xml]$s;$out[$e.FullName]=$s}finally{$r.Dispose()}}; [Console]::Out.Write([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($out | ConvertTo-Json -Compress)))) } finally {$z.Dispose()}";
   // Transport Unicode XML as ASCII on Windows, independent of the active console code page.
   const encoded=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',env:{...process.env,TP_TEST_XLSX:file}});
   return JSON.parse(Buffer.from(encoded,'base64').toString('utf8'));
  }
  const code="import sys,zipfile,json,xml.etree.ElementTree as ET\nwith zipfile.ZipFile(sys.argv[1]) as z:\n assert z.testzip() is None\n parts={n:z.read(n).decode('utf-8') for n in z.namelist()}\n for value in parts.values(): ET.fromstring(value)\n print(json.dumps(parts))";
  return JSON.parse(execFileSync('python3',['-c',code,file],{encoding:'utf8'}));
 }finally{rmSync(dir,{recursive:true,force:true});}
}
test('XLSX archive opens, XML parses, sheet names and detail controls are valid in three locales',()=>{
 const {journal,xlsx}=setup();journal.append({activity:'match',kind:'answer',result:'correct',answer:'Dog'});
 for(const locale of ['es','en','pt-BR']){
  const book=journal.workbook(locale),parts=parseZip(xlsx(book));assert.equal(Object.keys(parts).length,7);
  const names=Array.from(parts['xl/workbook.xml'].matchAll(/<sheet name="([^"]+)"/g),m=>m[1]);
  assert.deepEqual(names,Object.keys(book));assert.ok(names.every(n=>n.length<=31&&!/[\\/:?*\[\]]/.test(n)));
  const detail=parts['xl/worksheets/sheet2.xml'];assert.match(detail,/state="frozen"/);assert.match(detail,/autoFilter ref="A1:AL2"/);
  assert.equal((detail.match(/<row r=/g)||[]).length,2);
 }
});
test('formula-like text stays text in XLSX and is escaped in CSV',()=>{
 const {journal,xlsx}=setup(),payloads=['=1+1','+1+1','-1+1','@SUM(1,2)','  =1+1','\t=1+1'];
 for(const answer of payloads)journal.append({activity:'match',kind:'answer',result:'correct',answer});
 const csv=journal.csv('en',null);for(const p of payloads)assert.ok(csv.includes('"\''+p+'"'),p);
 const parts=parseZip(xlsx(journal.workbook('en'))),detail=parts['xl/worksheets/sheet2.xml'];assert.doesNotMatch(detail,/<f(?:\s|>)/);for(const p of payloads)assert.ok(detail.includes('<t xml:space="preserve">'+p+'</t>'),p);
 assert.match(detail,/t="inlineStr"/);
});
test('oversized observations are truncated with explicit workbook warning',()=>{
 const {journal}=setup();journal.append({activity:'match',kind:'answer',observation:'x'.repeat(33000)});const book=Object.values(journal.workbook());assert.equal(book[0][5][1],'YES');assert.equal(book[1][1][25].length,32767);
});
test('speech adapter uses real catalog, correct locale, and cancels prior speech',()=>{
 const item=items[0],calls=[],api={speechSynthesis:{cancel:()=>calls.push('cancel'),speak:u=>calls.push(u)},SpeechSynthesisUtterance:class{constructor(text){this.text=text}}};
 for(const [locale,lang] of [['es','es-US'],['en','en-US'],['pt-BR','pt-BR']]){assert.equal(speakCatalogWord(item.id,locale,items,api),true);assert.equal(calls.at(-2),'cancel');assert.equal(calls.at(-1).text,item.labels[locale]);assert.equal(calls.at(-1).lang,lang);assert.equal(calls.at(-1).rate,0.85)}
 assert.equal(speakCatalogWord('unknown','es',items,api),false);
 assert.equal(speakCatalogWord(item.id,'xx',items,api),false);
 assert.equal(speakCatalogWord(item.id,'es',items,{}),false);
});
test('speech adapter reports synthesis exceptions without crashing',()=>{
 const item=items[0],api={speechSynthesis:{cancel(){throw Error('unavailable')},speak(){}},SpeechSynthesisUtterance:class{}};
 assert.equal(speakCatalogWord(item.id,'es',items,api),false);
});

test('annotated response and card observations are emitted in actual cumulative XLSX cells without extra rows or formulas',()=>{
 const {journal,xlsx,storage}=setup();storage.setItem('talk-play-modular-preview-v2-full-catalog',JSON.stringify({patients:[{id:'P001',name:'A'},{id:'P002',name:'B'}]}));const a=journal.append({activity:'quiz',kind:'answer',result:'correct',patient:'P001',answer:'dog'}),b=journal.append({activity:'flashcards',kind:'view',patient:'P001',stimulus:'cat'}),c=journal.append({activity:'quiz',kind:'answer',patient:'P002',answer:'bird'});
 journal.observe(a.id,'=1+1');journal.observe(b.id,'card & note');journal.observe(c.id,'PRIVATE B');
 for(const locale of ['es','en','pt-BR']){const book=journal.workbook(locale,'P001'),parts=parseZip(xlsx(book)),detail=parts['xl/worksheets/sheet2.xml'];assert.equal((detail.match(/<row r=/g)||[]).length,3);assert.match(detail,/<t xml:space="preserve">=1\+1<\/t>/);assert.match(detail,/card &amp; note/);assert.doesNotMatch(detail,/PRIVATE B|<f(?:\s|>)/);}
});

test('18A XLSX sanitizes XML-invalid code points and nonfinite numbers without damaging valid Unicode or formulas',()=>{
 const {xlsx}=setup(),parts=parseZip(xlsx({Summary:[['ok\uFFFE\uFFFF\u0000\uD800😀 & <',Infinity,-Infinity,NaN,123,'=1+1']]})),xml=parts['xl/worksheets/sheet1.xml'];
 assert.doesNotMatch(xml,/[\uFFFE\uFFFF\u0000]|<v>(?:Infinity|-Infinity|NaN)<\/v>|<f(?:\s|>)/);assert.match(xml,/ok.* &amp; &lt;/);assert.match(xml,/<v>123<\/v>/);assert.match(xml,/=1\+1/);
});

test('approved session note and its confirmed rows agree in the cumulative XLSX and CSV; re-edit hides both',async()=>{
 const {draftSession}=await import('../core/session-report.mjs');
 const {journal,xlsx,storage}=setup(),key='talk-play-modular-preview-v2-full-catalog';
 const rows=[0,1].map(i=>({attemptId:'at'+i,exercise:1,attempt:i+1,target:'cat',answer:i?'cat':'dog',
   category:'Animales',activity:'vocab',offered:['Visual'],used:i?['Visual']:[],result:i?'Correcto':'Incorrecto',note:i?'QA detail · niño → ação':'',locale:'es'}));
 const session={id:'r1',patient:'P001',approved:true,activity:'vocab',category:'Animales',rows,note:draftSession(rows,'es')};
 const data={patients:[{id:'P001',name:'QA-A'},{id:'P002',name:'QA-B'}],sessions:[session,{...session,id:'r2',patient:'P002',note:'QA unrelated'}]};
 storage.setItem(key,JSON.stringify(data));
 for(const locale of ['es','en','pt-BR']){
   const book=journal.workbook(locale,'P001'),[summary,detail]=Object.values(book);
   assert.equal(detail.length,4);assert.equal(summary[7][2],2);assert.equal(summary[7][3],1);
   assert.equal(detail.filter(r=>r[35]==='professional-note'&&r[25]===session.note).length,1);
   assert.equal(detail.filter(r=>r[35]==='answer'&&r[17]==='Visual').length,1);
   const csv=journal.csv(locale,'P001','r1');assert.ok(csv.includes(session.note));assert.ok(!csv.includes('QA unrelated'));
 }
 const xml=parseZip(xlsx(journal.workbook('es','P001')))['xl/worksheets/sheet2.xml'];
 assert.match(xml,/Aciertos con esta pista: 1\/1/);assert.ok(xml.includes('QA detail · niño → ação'));assert.doesNotMatch(xml,/QA unrelated/);
 session.approved=false;session.note='QA draft';storage.setItem(key,JSON.stringify(data));
 assert.doesNotMatch(journal.csv('es','P001'),/QA draft|QA detail|QA unrelated/);
 assert.equal(Object.values(journal.workbook('es','P001'))[1].length,1);
});

test('reviewed session and cumulative XLSX agree on confirmed attempts and isolate profiles',()=>{
 const {journal,xlsx,storage}=setup();
 const session=(id,patient,approved,note)=>({
   id,patient,approved,note,activity:'vocab',category:'Animales',
   rows:['Correcto','Incorrecto','Correcto','Sin respuesta'].map((result,i)=>({
     exercise:[1,2,2,3][i],attempt:i===2?2:1,attemptId:id+'-try-'+i,activity:'vocab',
     offered:i<3?['Visual']:[],used:i===0||i===2?['Visual']:[],result
   }))
 });
 storage.setItem('talk-play-modular-preview-v2-full-catalog',JSON.stringify({
   patients:[{id:'P001',name:'A',goal:'profile-extra'},{id:'P002',name:'B'}],
   sessions:[session('one','P001',true,'Reviewed · niño → ação'),
             session('old','P001',true,'previous-note'),session('pending','P001',false,'unreviewed-note'),
             session('other','P002',true,'other-profile-note')]
 }));
 for(const id of ['one',null]){
   const book=journal.workbook('en','P001',id);
   const detail=parseZip(xlsx(book))['xl/worksheets/sheet2.xml'];
   const csv=journal.csv('en','P001',id);
   for(const data of [detail,csv]){
     assert.equal(data.split('Reviewed · niño → ação').length,2);
     assert.equal(data.includes('profile-extra'),!id);
     assert.equal(data.includes('previous-note'),!id);
     assert.doesNotMatch(data,/unreviewed-note|other-profile-note/);
   }
   const [, ...records]=book['All records'];
   const answers=records.filter(r=>r[35]==='answer');
   const factor=id?1:2;
   assert.equal(answers.length,4*factor);
   assert.equal(answers.filter(r=>r[9]===2).length,factor);
   assert.equal(answers.filter(r=>r[28]).length,3*factor);
   assert.equal(answers.filter(r=>r[17]).length,2*factor);
   const totals=book.Summary.at(-1);
   assert.deepEqual([totals[2],totals[3],totals[4],totals[5],totals[8]],
                    [4,2,1,1,2].map(n=>n*factor));
 }
});
