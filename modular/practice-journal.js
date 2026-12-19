// Local fictional-data journal. Profiles and observations are demo-only.
(function(){
 const KEY='talk-play-unified-practice-v1', OLD='talk-play-original-practice-v1', MOD='talk-play-modular-preview-v2-full-catalog';
 let catalogLabels=new Map();function setCatalog(items=[],categories=[]){catalogLabels=new Map([...items,...categories].map(x=>[x.id,x.labels]))}
 const ids=['flashcards','quiz','match','directions','expressive','actions','vocab','navigation'];
 const names={es:['Tarjetas','Quiz','Empareja','Instrucciones','Describe y compara','Acciones','Vocabulario adicional','Navegacion'],en:['Flashcards','Quiz','Match','Directions','Describe and compare','Actions','Additional vocabulary','Navigation'],'pt-BR':['Cartoes','Quiz','Associe','Instrucoes','Descreva e compare','Acoes','Vocabulario adicional','Navegacao']};
 const copy={es:['Exportar Excel completo','Registro local de pr\u00e1ctica','No se pudo guardar todo. Exporta antes de salir.','Resumen','Todos los registros','Fecha UTC','Sesion','Actividad','Ronda','Ejercicio','Paso','Nivel','Categoria','Tipo','Control','Respuesta','Esperada','Resultado','Apoyo','Estimulo','Opciones','ID respuesta','ID esperado','ID evento','Registros','Aciertos','Errores','Observaciones del adulto','Datos ficticios; no es una evaluacion clinica.'],en:['Export full Excel','Local practice journal','Could not save everything. Export before leaving.','Summary','All records','UTC date','Session','Activity','Run','Exercise','Step','Level','Category','Type','Control','Answer','Expected','Result','Support','Stimulus','Options','Answer ID','Expected ID','Event ID','Records','Correct','Incorrect','Adult observations','Fictional data; not a clinical assessment.'],'pt-BR':['Exportar Excel completo','Registro local de pr\u00e1tica','Nao foi possivel salvar tudo. Exporte antes de sair.','Resumo','Todos os registros','Data UTC','Sessao','Atividade','Rodada','Exercicio','Etapa','Nivel','Categoria','Tipo','Controle','Resposta','Esperada','Resultado','Apoio','Estimulo','Opcoes','ID resposta','ID esperado','ID evento','Registros','Acertos','Erros','Observacoes do adulto','Dados ficticios; nao e uma avaliacao clinica.']};
 const uuid=()=>crypto.randomUUID();
 let session;try{session=sessionStorage.getItem('talk-play-practice-session');if(!session){session=uuid();sessionStorage.setItem('talk-play-practice-session',session)}}catch{session=uuid()}
 const WARN=KEY+'-incomplete', BACKUP=KEY+'-pending', OWN=BACKUP+'-'+session, EPOCH=KEY+'-generation', SHARD=KEY+'-batch-', RESET_BACKUP=OWN+'-reset-recovery';
 const keys=()=>Array.from({length:localStorage.length||0},(_,i)=>localStorage.key(i)).filter(k=>typeof k==='string');
 const currentEpoch=()=>localStorage.getItem(EPOCH)||'initial';
 let epoch='initial',stale=false;try{epoch=currentEpoch()}catch{stale=true}
 let pending=[],resetRecovery=[],writeFailed=false,resetFailed=false,unrecoverable=false;const readFailures=new Set(),quarantine=new Map();let identityConflicts=[];
 const rowKey=e=>JSON.stringify([e.patient||null,e.source||"original",e.source==="session-attempt"?e.run:null,e.id]);
 function persistedWarning(){try{if(localStorage.getItem(WARN)==='1'||localStorage.getItem(OWN)==='1')return true;for(let i=0;i<(localStorage.length||0);i++){const k=localStorage.key(i);if(k?.startsWith(BACKUP+'-')&&localStorage.getItem(k)==='1')return true}return false}catch{return true}}
 try{const raw=sessionStorage.getItem(OWN);if(raw){const backup=JSON.parse(raw),list=Array.isArray(backup)?backup:backup.rows,from=Array.isArray(backup)?'initial':backup.epoch;if(!Array.isArray(list))throw Error('Invalid backup');if(from===epoch){pending=list;writeFailed=!!pending.length}else{sessionStorage.removeItem(OWN)}}if(localStorage.getItem(OWN)==='1'&&!pending.length)unrecoverable=true}catch{unrecoverable=true}
 try{const saved=sessionStorage.getItem(RESET_BACKUP);if(saved){const rows=JSON.parse(saved);if(!Array.isArray(rows))throw Error('Invalid reset recovery');resetRecovery=rows}}catch{unrecoverable=true}
 function rememberPending(){try{sessionStorage.setItem(OWN,JSON.stringify({epoch,rows:pending}))}catch{}try{if(currentEpoch()===epoch)localStorage.setItem(OWN,'1')}catch{}}
 function checkEpoch(){try{if(currentEpoch()!==epoch){stale=true;pending=[];writeFailed=false;unrecoverable=false;try{sessionStorage.removeItem(OWN)}catch{};return false}return !stale}catch{writeFailed=true;return false}}
 const record=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
 const validId=v=>typeof v==="string"&&v.length>0;
 const validPatient=v=>typeof v==="string"&&/^(P00[123]|[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.test(v);
 const duplicates=ids=>{const seen=new Set(),bad=new Set();for(const id of ids)if(validId(id)){if(seen.has(id))bad.add(id);seen.add(id)}return bad};
 const canonical=v=>JSON.stringify(v,(_k,x)=>record(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
 const listFields=v=>["used","offered","options"].every(k=>v[k]===undefined||Array.isArray(v[k])&&v[k].every(x=>typeof x==="string"));
 function cleanSource(key,data,fallback){let bad=false;const mark=()=>{bad=true};const list=(v,check)=>{if(!Array.isArray(v)){mark();return []}return v.filter(x=>{const ok=record(x)&&check(x);if(!ok)mark();return ok})};
  if(key===KEY||key===OLD||key.startsWith(SHARD)){data=list(data,x=>key===OLD||validId(x.id)&&(!x.patient||validId(x.patient)));return {data,bad}}
  if(!record(data))return {data:fallback,bad:true};
  const out={...data};for(const k of ["sessions","practiceRuns","events","patients","assignments"]){if(data[k]===undefined){out[k]=[];continue}out[k]=list(data[k],x=>validId(x.id)&&listFields(x)&&(k!=="sessions"||validId(x.patient))&&(k!=="practiceRuns"||x.patient==null||validId(x.patient)))}
  // Count identities in raw arrays before filtering malformed siblings. An invalid
  // duplicate must not let its remaining counterpart acquire someone else's events.
  const rawList=k=>Array.isArray(data[k])?data[k]:[];
  const dupProfiles=duplicates(rawList("patients").map(p=>p?.id));
  out.patients=out.patients.filter(p=>{const ok=validPatient(p.id)&&!dupProfiles.has(p.id);if(!ok)mark();return ok});
  const known=new Set(out.patients.map(p=>p.id));
  const runIds=[...rawList("sessions"),...rawList("practiceRuns")].map(r=>r?.id);
  if(data.resume?.active)runIds.push(data.resume.active.runId);
  const dupRuns=duplicates(runIds);
  const safePatient=p=>p===null||p===undefined||known.has(p);
  out.sessions=out.sessions.filter(x=>{const attemptIds=Array.isArray(x.rows)?x.rows.map(r=>r?.attemptId):[];const ok=!dupRuns.has(x.id)&&known.has(x.patient)&&duplicates(attemptIds).size===0;if(!ok)mark();return ok}).map(x=>({...x,rows:list(x.rows===undefined?[]:x.rows,listFields)}));
  out.practiceRuns=out.practiceRuns.filter(x=>{const ok=!dupRuns.has(x.id)&&safePatient(x.patient);if(!ok)mark();return ok});
  const owners=new Map(out.sessions.map(s=>[s.id,{patient:s.patient,context:"session",attempts:new Set(s.rows.map(r=>r.attemptId).filter(validId))}]));
  for(const r of out.practiceRuns)owners.set(r.id,{patient:r.patient??null,context:r.context||"practice"});
  const dupAssignments=duplicates(rawList("assignments").map(a=>a?.id));
  out.assignments=out.assignments.filter(a=>{const ok=!dupAssignments.has(a.id)&&out.sessions.some(s=>s.id===a.session&&s.patient===a.patient);if(!ok)mark();return ok});
  const a=data.resume?.active,t=data.resume?.homeTask;
  if(a&&validId(a.runId)&&!dupRuns.has(a.runId)&&known.has(a.patient)&&data.resume.patient===a.patient&&duplicates([...(Array.isArray(a.rows)?a.rows:[]).map(r=>r?.attemptId),data.resume?.attempt?.id]).size===0){owners.set(a.runId,{patient:a.patient,context:"session",attempts:new Set([...(Array.isArray(a.rows)?a.rows:[]).map(r=>r?.attemptId),data.resume?.attempt?.id].filter(validId))})}else if(a)mark();
  if(t){const patient=t.patient??null,context=t.assignment?"home-practice":"free-play",owner=owners.get(t.runId);if(!validId(t.runId)||dupRuns.has(t.runId)||!safePatient(patient)||t.assignment&&!out.assignments.some(a=>a.id===t.assignment&&a.patient===patient)||owner&&(owner.patient!==patient||!["practice",context].includes(owner.context))){mark();owners.delete(t.runId);out.sessions=out.sessions.filter(s=>s.id!==t.runId);out.practiceRuns=out.practiceRuns.filter(r=>r.id!==t.runId);out.resume=null}else if(!owner)owners.set(t.runId,{patient,context})}
  const dupEvents=duplicates(rawList("events").map(e=>e?.id));
  out.events=out.events.filter(e=>{const owner=owners.get(e.runId);const ok=!dupEvents.has(e.id)&&owner&&(owner.context==="session"?e.context==="session"&&owner.attempts.has(e.attemptId):["free-play","home-practice"].includes(e.context)&&(owner.context==="practice"||owner.context===e.context))&&(!Object.hasOwn(e,"patient")||(e.patient??null)===owner.patient);if(!ok)mark();return ok});

  for(const k of ["goals","notes"]){if(data[k]===undefined){out[k]={};continue}if(!record(data[k])){mark();out[k]={};continue}out[k]=Object.fromEntries(Object.entries(data[k]).flatMap(([id,v])=>{if(!Array.isArray(v)){mark();return []}if(!known.has(id)){mark();return []}const good=v.filter(x=>typeof x==="string");if(good.length!==v.length)mark();return [[id,good]]}))}
  if(data.resume?.homeTask&&!validId(data.resume.homeTask.runId)){mark();out.resume=null}
  return {data:out,bad};
 }
 function read(key,fallback){let raw=null;try{raw=localStorage.getItem(key);const parsed=raw===null?fallback:JSON.parse(raw);const {data,bad}=cleanSource(key,parsed,fallback);if(bad){readFailures.add(key);quarantine.set(key,{source:key,raw,reason:"malformed-records"})}else{readFailures.delete(key);quarantine.delete(key)}return data}catch{readFailures.add(key);quarantine.set(key,{source:key,raw,reason:raw===null?"unavailable":"invalid-json"});return fallback}}
 function scanSources(){checkEpoch();rows()}
 function failed(){scanSources();return stale||writeFailed||resetFailed||unrecoverable||resetRecovery.length>0||identityConflicts.length>0||readFailures.size>0||persistedWarning()}
 function recoverySnapshot(){scanSources();return {scope:"fictional-demo-recovery-only",sources:[...quarantine.values()].map(x=>({...x})),pending:pending.map(x=>({...x})),resetPending:resetRecovery.map(x=>({...x})),identityConflicts:identityConflicts.map(x=>({...x}))}}
 function downloadRecovery(){const data=recoverySnapshot(),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="Talk-and-Play-fictional-recovery.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 function stored(){const rows=read(KEY,[]);try{const prefix=SHARD+currentEpoch()+'-';const active=keys().filter(k=>k.startsWith(prefix));for(const k of [...readFailures])if(k.startsWith(SHARD)&&!active.includes(k)){readFailures.delete(k);quarantine.delete(k)}for(const k of active)rows.push(...read(k,[]));}catch{readFailures.add(EPOCH)}return rows}
 function flush(){
  if(!checkEpoch())return false;
  if(!pending.length)return !failed();
  try{
   const raw=localStorage.getItem(KEY),old=raw===null?[]:JSON.parse(raw);
   if(cleanSource(KEY,old,[]).bad)throw Error('Invalid journal');
   if(typeof localStorage.key!=='function')throw Error('Storage enumeration unavailable');
   const key=SHARD+epoch+'-'+uuid(),data=JSON.stringify(pending);
   localStorage.setItem(key,data);
   if(!checkEpoch()){try{localStorage.removeItem(key)}catch{}return false}
   if(localStorage.getItem(key)!==data)throw Error('Write verification failed');
   pending=[];writeFailed=false;readFailures.delete(KEY);try{sessionStorage.removeItem(OWN)}catch{}if(!unrecoverable){try{localStorage.removeItem(OWN)}catch{writeFailed=true}}
   return !failed()
  }catch{writeFailed=true;rememberPending();return false}
 }
 function append(row){
  const e={id:uuid(),session,date:new Date().toISOString(),activity:'navigation',kind:'control',...row};
  if(!checkEpoch())return null;
  pending.push(e);flush();return e;
 }
 if(pending.length)flush();
 window.addEventListener?.('beforeunload',e=>{if(pending.length||resetRecovery.length){e.preventDefault();e.returnValue=''}});
 function observe(targetId,text){const observation=typeof text==="string"?text.trim():"";if(!observation||observation.length>2000)throw Error("Invalid observation");const target=rows().find(r=>r.source==="original"&&r.id===targetId&&["answer","adult-outcome","view"].includes(r.kind));if(!target||rows().filter(r=>r.source==="original"&&r.id===targetId).length!==1)throw Error("Unknown or ambiguous response identity");return append({activity:target.activity,patient:target.patient,session:target.session,run:target.run,exercise:target.exercise,step:target.step,language:target.language,context:target.context,kind:"response-observation",observationFor:target.id,observation});}
 function rows(){
  checkEpoch();const a=stored(),old=read(OLD,[]),m=read(MOD,{});
  const legacy=Array.isArray(old)?old.map((r,i)=>({...r,id:'legacy-'+r.run+'-'+i,session:'legacy',kind:'answer',result:r.correct===true?'correct':r.correct===false?'incorrect':'',category:r.category||'',control:'legacy',context:'practice',patient:null})):[];
  const sessions=Array.isArray(m?.sessions)?m.sessions:[], runs=Array.isArray(m?.practiceRuns)?[...m.practiceRuns]:[];if(m?.resume?.homeTask&&!runs.some(r=>r.id===m.resume.homeTask.runId)){const t=m.resume.homeTask;runs.push({id:t.runId,patient:t.patient||null})}
  const events=Array.isArray(m?.events)?m.events:[];
  const profileList=Array.isArray(m?.patients)?m.patients:[];const assignments=Array.isArray(m?.assignments)?m.assignments:[];
  const result=v=>({'Correcto':'correct','Incorrecto':'incorrect','Sin respuesta':'no-response'}[v]||'unknown');
  const activity=v=>v==='exclude'?'quiz':v==='match'?'match':'vocab';
  const extra=events.filter(e=>e.context==='free-play'||e.context==='home-practice').map(e=>({id:e.id,session:e.runId,date:e.timestamp,activity:activity(e.activityId),run:e.runId,exercise:e.exercise,language:e.locale,category:e.categoryId,kind:'answer',context:'practice',patient:runs.find(r=>r.id===e.runId)?.patient||null,answer:e.response,expected:e.target,result:result(e.result),support:(e.used||[]).join(', '),offered:(e.offered||[]).join(', '),modelExposed:e.modelExposed,attemptId:e.attemptId,eventSequence:e.sequence,stimulus:e.stimulus,options:(e.options||[]).join(' | '),answerId:e.response,expectedId:e.target}));
  const professional=sessions.flatMap(s=>(s.rows||[]).map((r,i)=>({id:r.attemptId||s.id+'-'+i,session:s.id,run:s.id,date:events.find(e=>e.attemptId===r.attemptId&&e.runId===s.id)?.timestamp||s.date,activity:activity(r.activity),exercise:r.exercise,step:r.attempt,category:r.categoryId||r.category,kind:'answer',context:'session',patient:s.patient,approved:!!s.approved,answer:r.answer,expected:r.target,result:result(r.result),support:(r.used||[]).join(', '),offered:(r.offered||[]).join(', '),modelShown:r.model,modelExposed:r.exposed,attemptId:r.attemptId,mode:r.mode||'',observation:s.approved?r.note||'':'',answerId:r.answer,expectedId:r.target,language:r.locale,options:(r.options||[]).join(' | ')})));
  const notes=sessions.filter(s=>s.approved&&s.note).map(s=>({id:s.id+'-professional-note',session:s.id,run:s.id,date:s.date,activity:activity(s.activity),category:s.category,kind:'professional-note',context:'session',patient:s.patient,approved:true,observation:s.note}));
  // Raw selection events are traceability records, never additional scored attempts.
  const selectionEvents=events.filter(e=>e.context==='session').flatMap(e=>{
   const session=sessions.find(s=>s.id===e.runId);if(!session)return [];
   return [{id:e.id,session:session.id,run:e.runId,date:e.timestamp,activity:activity(e.activityId),exercise:e.exercise,category:e.categoryId||session.category,kind:'selection-event',context:'session',patient:session.patient,approved:!!session.approved,answer:e.response,expected:e.target,result:result(e.result),support:(e.used||[]).join(', '),offered:(e.offered||[]).join(', '),modelExposed:e.modelExposed,attemptId:e.attemptId,eventSequence:e.sequence,stimulus:e.stimulus,options:(e.options||[]).join(' | '),answerId:e.response,expectedId:e.target,language:e.locale}];
  });
  const goals=profileList.filter(p=>typeof p.goal==='string'&&p.goal.trim()).map(p=>({id:'profile-goal',patient:p.id,context:'profile',kind:'profile-goal',observation:p.goal}));
  const profileText=(values,kind)=>Object.entries(values||{}).flatMap(([patient,list])=>Array.isArray(list)?list.filter(x=>typeof x==='string'&&x.trim()).map((observation,i)=>({id:kind+'-'+i,patient,context:'profile',kind,observation})):[]);
  const feedback=assignments.filter(a=>typeof a.feedback==='string'&&a.feedback.trim()&&sessions.some(s=>s.id===a.session&&s.patient===a.patient&&s.approved)).map(a=>({id:a.id,patient:a.patient,session:a.session,assignmentId:a.id,category:a.category,context:'family',kind:'family-feedback',date:a.feedbackDate||'',observation:a.feedback}));
  const sources=[['profile-goal',goals],['patient-goal',profileText(m?.goals,'patient-goal')],['patient-note',profileText(m?.notes,'patient-note')],['family-feedback',feedback],['session-selection',selectionEvents],['legacy',legacy],['practice-event',extra],['session-attempt',professional],['session-note',notes],['original',[...a,...pending]]];
  const indexed=new Map(),conflicts=new Map();
  for(const [source,entries] of sources)for(const e of entries){if(!e?.id)continue;const row={context:"practice",patient:null,...e,source},key=rowKey(row);
   if(conflicts.has(key)){conflicts.get(key).push(row);continue}
   if(!indexed.has(key)){indexed.set(key,row);continue}
   const first=indexed.get(key);if(canonical(first)!==canonical(row)){indexed.delete(key);conflicts.set(key,[first,row])}
  }
  identityConflicts=[...conflicts].map(([key,records])=>({key,reason:"divergent-identity",records}));
  const records=[...indexed.values()],observations=records.filter(r=>r.source==="original"&&r.kind==="response-observation"),normal=records.filter(r=>!(r.source==="original"&&r.kind==="response-observation"));
  const byTarget=new Map();
  for(const note of observations){
   const targets=normal.filter(r=>r.source==="original"&&r.id===note.observationFor&&["answer","adult-outcome","view"].includes(r.kind));
   const target=targets[0],same=targets.length===1&&["patient","session","run","activity","exercise","step","context"].every(k=>(target[k]??null)===(note[k]??null));
   if(!same||typeof note.observation!=="string"||!note.observation.trim()||note.observation.length>2000){identityConflicts.push({key:rowKey(note),reason:"invalid-observation-reference",records:[note]});continue}
   if(!byTarget.has(target))byTarget.set(target,[]);byTarget.get(target).push(note);
  }
  return normal.map(r=>{const notes=byTarget.get(r);if(!notes)return r;notes.sort((a,b)=>String(a.date).localeCompare(String(b.date))||String(a.id).localeCompare(String(b.id)));return {...r,observation:[r.observation,...notes.map(n=>n.observation)].filter(Boolean).join("\n"),observationIds:notes.map(n=>n.id)}}).sort((x,y)=>String(x.date).localeCompare(String(y.date)));


 }
 function patients(){const m=read(MOD,{});return Array.isArray(m?.patients)?m.patients:[]}
 function exportProfiles(){const profiles=patients();const known=new Set(profiles.map(p=>p.id));return [...profiles,...[...new Set(rows().map(e=>e.patient).filter(id=>id&&!known.has(id)))].map(id=>({id,name:'Orphan / Huerfano / Orfao: '+id,orphan:true}))]}
 function reset(){try{
  if(!checkEpoch())throw Error('Reload required after another tab reset');
  if(pending.length){resetRecovery=[...resetRecovery,...pending];const backup=JSON.stringify(resetRecovery);sessionStorage.setItem(RESET_BACKUP,backup);if(sessionStorage.getItem(RESET_BACKUP)!==backup)throw Error('Reset backup verification failed')}
  const next=uuid();localStorage.setItem(EPOCH,next);if(currentEpoch()!==next)throw Error('Generation verification failed');epoch=next;pending=[];
  const targets=[KEY,OLD,WARN,OWN,...keys().filter(k=>k.startsWith(BACKUP+'-')||k.startsWith(SHARD)&&!k.startsWith(SHARD+next+'-'))];
  targets.forEach(k=>localStorage.removeItem(k));sessionStorage.removeItem(OWN);
  if(targets.some(k=>localStorage.getItem(k)!==null)||sessionStorage.getItem(OWN)!==null||currentEpoch()!==next)throw Error('Reset verification failed');
  sessionStorage.removeItem(RESET_BACKUP);if(sessionStorage.getItem(RESET_BACKUP)!==null)throw Error('Reset recovery cleanup failed');resetRecovery=[];pending=[];writeFailed=false;resetFailed=false;unrecoverable=false;readFailures.clear();quarantine.clear()
 }catch{resetFailed=true;try{localStorage.setItem(WARN,'1')}catch{}throw Error('Journal reset failed')}}
 function canAcknowledgeWarning(){scanSources();if(stale||pending.length||resetRecovery.length||identityConflicts.length||resetFailed||readFailures.size||writeFailed)return false;try{return (unrecoverable||localStorage.getItem(WARN)==='1'||localStorage.getItem(OWN)==='1')&&!keys().some(k=>k.startsWith(BACKUP+'-')&&k!==OWN&&localStorage.getItem(k)==='1')}catch{return false}}
 function acknowledgeWarning(){
  if(!canAcknowledgeWarning())return false;
  try{
   localStorage.removeItem(WARN);localStorage.removeItem(OWN);
   if(localStorage.getItem(WARN)!==null||localStorage.getItem(OWN)!==null)return false;
   unrecoverable=false;return !failed()
  }catch{return false}
 }
 function csv(locale,patient,sessionId=null){const safe=v=>{let x=String(v??'');if(/^[\s\u0000]*[=+\-@]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"'};const [summary,detail]=Object.values(workbook(locale,patient,sessionId)),head=detail[0],meta=summary.slice(3,6),scope=summary[1].slice(1,3);const header=[...head,...meta.map(r=>r[0]),'Export scope','Export patient code'];const records=detail.slice(1);if(!records.length){const empty=head.map(()=> '');empty[12]='export-metadata';records.push(empty)}return '\ufeff'+[header,...records.map(r=>[...r,...meta.map(x=>x[1]),sessionId?'session':'history',scope[1]||''])].map(r=>r.map(safe).join(',')).join('\r\n')}
 const categoryCatalog=[{"id":"animals","v1Id":"animales","labels":{"es":"Animales","en":"Animals","pt-BR":"Animais"}},{"id":"fruits","v1Id":"frutas","labels":{"es":"Frutas","en":"Fruits","pt-BR":"Frutas"}},{"id":"clothing","v1Id":"ropa","labels":{"es":"Ropa","en":"Clothing","pt-BR":"Roupas"}},{"id":"transport","v1Id":"vehiculos","labels":{"es":"Vehículos","en":"Vehicles","pt-BR":"Veículos"}},{"id":"food","v1Id":"comida","labels":{"es":"Comida","en":"Food","pt-BR":"Alimentos"}},{"id":"body","v1Id":"cuerpo","labels":{"es":"Cuerpo","en":"Body parts","pt-BR":"Partes do corpo"}},{"id":"colors","v1Id":"colores","labels":{"es":"Colores","en":"Colors","pt-BR":"Cores"}},{"id":"toys","v1Id":"juguetes","labels":{"es":"Juguetes","en":"Toys","pt-BR":"Brinquedos"}},{"id":"school","v1Id":"escuela","labels":{"es":"Escuela","en":"School supplies","pt-BR":"Materiais escolares"}},{"id":"nature","v1Id":"naturaleza","labels":{"es":"Naturaleza","en":"Nature","pt-BR":"Natureza"}},{"id":"places","v1Id":"lugares","labels":{"es":"Lugares","en":"Places","pt-BR":"Lugares"}},{"id":"home","labels":{"es":"Hogar","en":"Home","pt-BR":"Casa"}}];
 const itemCategories={"dog":"animals","animales-perro":"animals","cat":"animals","animales-gato":"animals","animales-vaca":"animals","horse":"animals","animales-caballo":"animals","bird":"animals","animales-pajaro":"animals","fish":"animals","animales-pez":"animals","rabbit":"animals","animales-conejo":"animals","animales-cerdo":"animals","apple":"fruits","frutas-manzana":"fruits","banana":"fruits","frutas-banana":"fruits","frutas-naranja":"fruits","frutas-fresa":"fruits","frutas-uvas":"fruits","frutas-pina":"fruits","frutas-mango":"fruits","frutas-melon":"fruits","shirt":"clothing","ropa-camisa":"clothing","ropa-pantalon":"clothing","shoe":"clothing","ropa-zapatos":"clothing","ropa-vestido":"clothing","ropa-sombrero":"clothing","ropa-calcetines":"clothing","ropa-bufanda":"clothing","ropa-guantes":"clothing","car":"transport","vehiculos-carro":"transport","vehiculos-autobus":"transport","plane":"transport","vehiculos-avion":"transport","vehiculos-barco":"transport","train":"transport","vehiculos-tren":"transport","vehiculos-bicicleta":"transport","vehiculos-moto":"transport","vehiculos-helicoptero":"transport","comida-pizza":"food","comida-arroz":"food","bread":"food","comida-pan":"food","comida-pollo":"food","comida-huevo":"food","comida-queso":"food","comida-sopa":"food","comida-tacos":"food","cuerpo-cabeza":"body","cuerpo-ojos":"body","cuerpo-nariz":"body","cuerpo-boca":"body","cuerpo-oreja":"body","cuerpo-mano":"body","cuerpo-pie":"body","cuerpo-dientes":"body","colores-rojo":"colors","colores-azul":"colors","colores-verde":"colors","colores-amarillo":"colors","colores-naranja":"colors","colores-morado":"colors","colores-negro":"colors","colores-blanco":"colors","ball":"toys","juguetes-pelota":"toys","juguetes-muneca":"toys","juguetes-oso":"toys","blocks":"toys","juguetes-bloques":"toys","juguetes-cometa":"toys","juguetes-yoyo":"toys","juguetes-rompecabezas":"toys","juguetes-tren":"toys","escuela-lapiz":"school","escuela-libro":"school","escuela-mochila":"school","escuela-cuaderno":"school","escuela-regla":"school","escuela-tijeras":"school","escuela-borrador":"school","escuela-marcador":"school","naturaleza-arbol":"nature","naturaleza-flor":"nature","naturaleza-sol":"nature","naturaleza-luna":"nature","naturaleza-lluvia":"nature","naturaleza-nube":"nature","naturaleza-montana":"nature","naturaleza-rio":"nature","lugares-parque":"places","lugares-cine":"places","lugares-playa":"places","lugares-rio":"places","lugares-hospital":"places","lugares-escuela":"places","lugares-aeropuerto":"places","lugares-restaurante":"places","chair":"home","table":"home"};

 const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
 const aliases=new Map(categoryCatalog.flatMap(c=>[c.id,c.v1Id,...Object.values(c.labels)].filter(Boolean).map(v=>[normalize(v),c.id])));
 const categoryId=v=>aliases.get(normalize(v));
 const categoryGroup=e=>{
  if(e.kind==='professional-note'||e.context==='profile'||e.context==='family')return 'other';if(e.activity==='actions')return 'scene:'+String(e.category||e.level||'actions');if(e.activity==='navigation')return 'other';if(e.activity==='quiz')return 'intruder';
  const explicit=String(e.category??'').split('|').map(categoryId).filter(Boolean);
  if(explicit.length)return [...new Set(explicit)].length===1?explicit[0]:'mixed';
  // Match targets are category IDs; flashcards and vocabulary targets are item IDs.
  if(e.activity==='match')return categoryId(e.expectedId)||categoryId(e.expected)||'other';
  if(e.activity==='quiz')return 'other'; // The odd item is NOT the quiz's main category.
  const inferred=String(e.expectedId||e.answerId||'').split('|').map(x=>itemCategories[x.trim()]).filter(Boolean);
  return [...new Set(inferred)].length>1?'mixed':inferred[0]||'other';
 };
 const categoryLabels={es:['Varias categorias','Sin categoria semantica','Resumen por categoria','Por categoria','Cat. '],en:['Multiple categories','No semantic category','Category summary','By category','Cat. '],'pt-BR':['Varias categorias','Sem categoria semantica','Resumo por categoria','Por categoria','Cat. ']};

 function workbook(locale='es',patient=null,sessionId=null){
  const l=copy[locale]||copy.es,n=names[locale]||names.es,cl=categoryLabels[locale]||categoryLabels.es;
  const profile=exportProfiles().find(p=>p.id===patient);if(patient&&!profile)throw Error('Unknown demo patient');
  const all=rows().filter(e=>(e.patient||null)===patient&&(!sessionId||(e.context==='session'&&e.session===sessionId))),r=all.filter(e=>e.context!=='session'||e.approved),excluded=all.filter(e=>e.context==='session'&&!e.approved&&e.kind==='answer').length;
  let truncated=false;const cell=v=>{if(typeof v==='number')return v;let x=String(v??'');if(x.length>32767){truncated=true;x=x.slice(0,32767)}return x};
  const lang=locale==='en'?1:locale==='pt-BR'?2:0,L=(es,en,pt)=>[es,en,pt][lang];
  const groupLabel=id=>categoryCatalog.find(c=>c.id===id)?.labels[locale]||categoryCatalog.find(c=>c.id===id)?.labels.es||(id==='intruder'?L('Intruso (exclusion)','Odd item (exclusion)','Intruso (exclusao)'):id.startsWith('scene:')?id.slice(6):id==='mixed'?cl[0]:cl[1]);
  const ctx=e=>e.context==='session'?L('Sesion profesional','Professional session','Sessao profissional'):e.context==='profile'?L('Expediente ficticio','Demo profile','Perfil ficticio'):e.context==='family'?L('Familia','Family','Familia'):L('Practica','Practice','Pratica');
  const label=id=>id==='Sin respuesta'?L('Sin respuesta','No response','Sem resposta'):catalogLabels.get(id)?.[locale]||catalogLabels.get(id)?.es||id;
  const modular=e=>['session-attempt','session-selection','practice-event'].includes(e.source);
  const labelValue=(e,v)=>modular(e)?label(v):v;
  const labelOptions=e=>modular(e)&&e.options?e.options.split(' | ').map(label).join(' | '):e.options;
  const bool=v=>v===true?'YES':v===false?'NO':'';
  const aidLabels={auditory:L('Auditiva','Auditory','Auditiva'),visual:L('Visual','Visual','Visual'),tactile:L('Tactil','Tactile','Tatil'),gesture:L('Gesto','Gesture','Gesto')};
  const aidText=v=>v?String(v).split(', ').map(a=>aidLabels[a]||a).join(', '):'';
  const head=[L('Fecha local','Local date','Data local'),l[5],L('Paciente codigo','Patient code','Codigo paciente'),L('Alias ficticio','Demo alias','Alias ficticio'),L('Contexto','Context','Contexto'),l[6],l[7],l[8],l[9],l[10],l[11],l[12],l[13],l[14],l[15],l[16],l[17],l[18],l[19],l[20],l[21],l[22],l[23],L('Idioma','Language','Idioma'),L('Modalidad','Mode','Modalidade'),L('Observacion','Observation','Observacao'),L('Grupo','Group','Grupo'),L('Fuente','Source','Fonte'),L('Ayudas ofrecidas','Offered aids','Ajudas oferecidas'),L('Modelo mostrado','Model shown','Modelo mostrado'),L('Exposicion al modelo','Model exposure','Exposicao ao modelo'),L('ID intento','Attempt ID','ID tentativa'),L('Secuencia evento','Event sequence','Sequencia evento'),L('IDs opciones','Option IDs','IDs opcoes'),L('ID asignacion','Assignment ID','ID atribuicao')];
  const detail=r.map(e=>[e.date&&Number.isFinite(Date.parse(e.date))?new Date(e.date).toLocaleString(locale):'',e.date,patient||'',profile?.name||'',ctx(e),e.session,n[ids.indexOf(e.activity)]||e.activity,e.run,e.exercise,e.step,e.level,e.category,e.kind,e.control,labelValue(e,e.answer),labelValue(e,e.expected),e.result,aidText(e.support),labelValue(e,e.stimulus),labelOptions(e),e.answerId,e.expectedId,e.id,e.language,e.mode,e.observation,groupLabel(categoryGroup(e)),e.source,aidText(e.offered),bool(e.modelShown),bool(e.modelExposed),e.attemptId,e.eventSequence,modular(e)?e.options:'',e.assignmentId].map(cell));
  const assessed=r.filter(e=>e.kind==='answer'||e.kind==='adult-outcome');const metrics=x=>{const answers=x.filter(e=>e.kind==='answer'),c=answers.filter(e=>e.result==='correct').length,w=answers.filter(e=>e.result==='incorrect').length,none=answers.filter(e=>e.result==='no-response').length;return [answers.length,c,w,none,'',x.filter(e=>e.kind==='adult-outcome').length,x.filter(e=>e.support&&e.support!=='none').length,answers.filter(e=>!['correct','incorrect','no-response'].includes(e.result)).length]};
  const mhead=[L('Intentos','Attempts','Tentativas'),l[25],l[26],L('Sin respuesta','No response','Sem resposta'),L('% pendiente validacion Rafa','% pending Rafa validation','% pendente validacao Rafa'),L('Veredictos del adulto','Adult verdicts','Vereditos do adulto'),L('Con apoyo registrado','Recorded support','Apoio registrado'),L('Resultado desconocido','Unknown result','Resultado desconhecido')];
  const groups=[...new Set(assessed.map(categoryGroup))],contexts=[...new Set(assessed.map(ctx))];
  const summary=contexts.flatMap(k=>ids.map((id,i)=>{const x=assessed.filter(e=>ctx(e)===k&&e.activity===id);return x.length?[k,n[i],...metrics(x)]:null}).filter(Boolean));
  const cats=contexts.flatMap(k=>groups.flatMap(g=>ids.map((id,i)=>{const x=assessed.filter(e=>ctx(e)===k&&e.activity===id&&categoryGroup(e)===g);return x.length?[k,groupLabel(g),n[i],...metrics(x)]:null}).filter(Boolean)));
  const book={[l[3]]:[[l[28]],[L('Paciente','Patient','Paciente'),profile?.name||L('Sin atribuir','Unassigned','Sem atribuicao'),patient||'',profile?.orphan?'QUARANTINE':''],[L('Generado UTC','Generated UTC','Gerado UTC'),new Date().toISOString(),'Talk and Play demo / journal v2',L('Generado por: portal profesional (demo)','Generated by: professional portal (demo)','Gerado por: portal profissional (demo)')],[L('Guardado incompleto','Incomplete storage','Armazenamento incompleto'),failed()?'YES':'NO'],[L('Sesiones sin aprobar excluidas (intentos)','Unapproved session attempts excluded','Tentativas de sessoes nao aprovadas excluidas'),excluded],[L('Celdas truncadas','Truncated cells','Celulas truncadas'),truncated?'YES':'NO'],[L('Contexto','Context','Contexto'),l[7],...mhead],...summary],[l[4]]:[head,...detail],[cl[2]]:[[L('Contexto','Context','Contexto'),l[12],l[7],...mhead],...cats]};for(const sheet of Object.values(book))for(let i=0;i<sheet.length;i++)sheet[i]=sheet[i].map(cell);book[l[3]][5][1]=truncated?'YES':'NO';return book;
 }
 function download(locale,patient=null,format='xlsx',sessionId=null){const bytes=format==='csv'?csv(locale,patient,sessionId):window.makeOriginalXlsx(workbook(locale,patient,sessionId)),url=URL.createObjectURL(new Blob([bytes],{type:format==='csv'?'text/csv;charset=utf-8':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})),a=document.createElement('a');a.href=url;a.download='Talk-and-Play-'+(patient||'unassigned')+(sessionId?'-session-'+sessionId:'-history')+'-'+new Date().toISOString().slice(0,10)+'.'+format;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 window.addEventListener?.('storage',e=>{if(e.key===EPOCH||e.key===KEY||e.key===MOD||e.key===OLD||e.key===null||e.key?.startsWith(SHARD)){scanSources()}});
 window.TalkPlayJournal={append,observe,rows,workbook,download,csv,reset,patients,exportProfiles,setCatalog,session,labels:locale=>copy[locale]||copy.es,failed,flush,recoverySnapshot,downloadRecovery,acknowledgeWarning,canAcknowledgeWarning,get stale(){checkEpoch();return stale}};
})();