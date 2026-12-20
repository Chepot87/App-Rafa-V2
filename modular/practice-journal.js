// Local fictional-data journal. Profiles and observations are demo-only.
(function(){
 const KEY='talk-play-unified-practice-v1', OLD='talk-play-original-practice-v1', MOD='talk-play-modular-preview-v2-full-catalog';
 let catalogLabels=new Map(),animalLabels=new Map();
 function setCatalog(items=[],categories=[],groups=[]){
  animalLabels=new Map(groups.filter(g=>g.id!=='all').map(g=>[g.id,g.labels]));
  catalogLabels=new Map([...items,...categories].flatMap(x=>[[x.id,x.labels],...(x.v1Id?[[x.v1Id,x.labels]]:[])]))}
 const ids=['flashcards','quiz','match','directions','expressive','actions','vocab','navigation'];
 const names={es:['Tarjetas','Quiz','Empareja','Instrucciones','Describe y compara','Acciones','Vocabulario adicional','Navegacion'],en:['Flashcards','Quiz','Match','Directions','Describe and compare','Actions','Additional vocabulary','Navigation'],'pt-BR':['Cartoes','Quiz','Associe','Instrucoes','Descreva e compare','Acoes','Vocabulario adicional','Navegacao']};
 const copy={es:['Exportar Excel completo','Registro local de pr\u00e1ctica','No se pudo guardar todo. Exporta antes de salir.','Resumen','Todos los registros','Fecha UTC','Sesion','Actividad','Ronda','Ejercicio','Paso','Nivel','Categoria','Tipo','Control','Respuesta','Esperada','Resultado','Apoyo','Estimulo','Opciones','ID respuesta','ID esperado','ID evento','Registros','Aciertos','Errores','Observaciones del adulto','Datos ficticios; no es una evaluacion clinica.'],en:['Export full Excel','Local practice journal','Could not save everything. Export before leaving.','Summary','All records','UTC date','Session','Activity','Run','Exercise','Step','Level','Category','Type','Control','Answer','Expected','Result','Support','Stimulus','Options','Answer ID','Expected ID','Event ID','Records','Correct','Incorrect','Adult observations','Fictional data; not a clinical assessment.'],'pt-BR':['Exportar Excel completo','Registro local de pr\u00e1tica','Nao foi possivel salvar tudo. Exporte antes de sair.','Resumo','Todos os registros','Data UTC','Sessao','Atividade','Rodada','Exercicio','Etapa','Nivel','Categoria','Tipo','Controle','Resposta','Esperada','Resultado','Apoio','Estimulo','Opcoes','ID resposta','ID esperado','ID evento','Registros','Acertos','Erros','Observacoes do adulto','Dados ficticios; nao e uma avaliacao clinica.']};
 const uuid=()=>crypto.randomUUID();
 let session;try{session=sessionStorage.getItem('talk-play-practice-session');if(!session){session=uuid();sessionStorage.setItem('talk-play-practice-session',session)}}catch{session=uuid()}
 const WARN=KEY+'-incomplete', BACKUP=KEY+'-pending', OWN=BACKUP+'-'+session, EPOCH=KEY+'-generation', SHARD=KEY+'-batch-', RESET_BACKUP=OWN+'-reset-recovery', ARCHIVE=KEY+'-recovery-', writer=uuid(), MARK=OWN+'-'+writer, LEASE_MS=300000, CHUNK=64;
 let chunkKey=null,chunkRaw=null,chunkRows=[],previousMark=null;const legacySeen=new Map();
 const keys=()=>Array.from({length:localStorage.length||0},(_,i)=>localStorage.key(i)).filter(k=>typeof k==='string');
 const currentEpoch=()=>localStorage.getItem(EPOCH)||'initial';
 let epoch='initial',stale=false;try{epoch=currentEpoch()}catch{stale=true}
 let pending=[],resetRecovery=[],writeFailed=false,resetFailed=false,unrecoverable=false;const readFailures=new Set(),quarantine=new Map();let identityConflicts=[];
 const rowKey=e=>JSON.stringify([e.patient||null,e.source||"original",["session-attempt","practice-attempt"].includes(e.source)?e.run:null,e.id]);
 function pendingMarkers(){return keys().filter(k=>k.startsWith(BACKUP+'-')).flatMap(k=>{const raw=localStorage.getItem(k);if(raw===null)return [];let value;try{value=JSON.parse(raw)}catch{}if(value&&typeof value==='object'&&Array.isArray(value.rows)&&typeof value.epoch==='string'&&Number.isFinite(value.expiresAt)){return [{key:k,raw,expired:value.expiresAt<=Date.now()||value.epoch!==currentEpoch(),reason:'pending-backup'}]}if(!legacySeen.has(k)||legacySeen.get(k).raw!==raw)legacySeen.set(k,{raw,since:Date.now()});return [{key:k,raw,expired:k===OWN||Date.now()-legacySeen.get(k).since>=LEASE_MS,reason:'legacy-pending-warning'}]})}
 function persistedWarning(){try{return localStorage.getItem(WARN)==='1'||pendingMarkers().length>0}catch{return true}}
 function putVerified(storage,key,value){storage.setItem(key,value);if(storage.getItem(key)!==value)throw Error('Recovery write verification failed')}
 function clearMarker(key,expected){if(key&&localStorage.getItem(key)===expected){localStorage.removeItem(key);if(localStorage.getItem(key)!==null)throw Error('Pending cleanup failed')}}
 try{const raw=sessionStorage.getItem(OWN);if(raw){const backup=JSON.parse(raw),list=Array.isArray(backup)?backup:backup.rows,from=Array.isArray(backup)?'initial':backup.epoch;if(!Array.isArray(list))throw Error('Invalid backup');if(from===epoch){pending=list;writeFailed=!!pending.length;const k=typeof backup.marker==='string'&&backup.marker.startsWith(OWN+'-')?backup.marker:OWN;previousMark={key:k,raw:localStorage.getItem(k)}}else if(list.length){const k=typeof backup.marker==='string'&&backup.marker.startsWith(OWN+'-')?backup.marker:OWN,oldRaw=localStorage.getItem(k);let resetCopy=null;try{resetCopy=JSON.parse(sessionStorage.getItem(RESET_BACKUP)||'null')}catch{}if(Array.isArray(resetCopy)&&list.every(r=>resetCopy.some(x=>JSON.stringify(x)===JSON.stringify(r)))){previousMark={key:k,raw:oldRaw}}else{const recovered=JSON.stringify({epoch:from,expiresAt:0,rows:list,reason:'interrupted-by-reset'});try{let saved;try{saved=JSON.parse(oldRaw||'null')}catch{}if(!(saved&&Array.isArray(saved.rows)&&saved.epoch===from&&JSON.stringify(saved.rows)===JSON.stringify(list)))putVerified(localStorage,MARK,recovered)}catch{putVerified(sessionStorage,RESET_BACKUP,JSON.stringify([...Array.isArray(resetCopy)?resetCopy:[],...list]))}}sessionStorage.removeItem(OWN)}else sessionStorage.removeItem(OWN)}if(localStorage.getItem(OWN)==='1'&&!pending.length)unrecoverable=true}catch{unrecoverable=true}
 try{const saved=sessionStorage.getItem(RESET_BACKUP);if(saved){const rows=JSON.parse(saved);if(!Array.isArray(rows))throw Error('Invalid reset recovery');resetRecovery=rows}}catch{unrecoverable=true}
 function rememberPending(){const value=JSON.stringify({epoch,expiresAt:Date.now()+LEASE_MS,rows:pending,reason:'write-failed'});try{putVerified(sessionStorage,OWN,JSON.stringify({epoch,rows:pending,marker:MARK}))}catch{}try{putVerified(localStorage,MARK,value)}catch{}}
 function preserveInterrupted(){if(!pending.length)return true;const rows=[...pending];try{putVerified(localStorage,MARK,JSON.stringify({epoch,expiresAt:0,rows,reason:'interrupted-by-reset'}));sessionStorage.removeItem(OWN);pending=[];return true}catch{const seen=new Set(resetRecovery.map(r=>JSON.stringify(r)));resetRecovery.push(...rows.filter(r=>!seen.has(JSON.stringify(r))));try{putVerified(sessionStorage,RESET_BACKUP,JSON.stringify(resetRecovery));sessionStorage.removeItem(OWN);pending=[];return true}catch{writeFailed=true;return false}}}
 function checkEpoch(){try{if(currentEpoch()!==epoch){stale=true;preserveInterrupted();return false}return !stale}catch{writeFailed=true;return false}}
 const record=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
 const validId=v=>typeof v==="string"&&v.length>0;
 const validPatient=v=>typeof v==="string"&&/^(P00[123]|[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.test(v);
 const duplicates=ids=>{const seen=new Set(),bad=new Set();for(const id of ids)if(validId(id)){if(seen.has(id))bad.add(id);seen.add(id)}return bad};
 const canonical=v=>JSON.stringify(v,(_k,x)=>record(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
 const exactDistinct=rows=>{const seen=new Set();return rows.filter(x=>{const k=canonical(x);if(seen.has(k))return false;seen.add(k);return true})};
  const practiceContexts=["practice","home-practice","free-play"];
  const originalValid=x=>validId(x.id)&&(!Object.hasOwn(x,"patient")||x.patient==null||validPatient(x.patient))&&(x.context===undefined||x.context==="practice")&&(x.approved===undefined||x.approved===false)&&x.shared!==true&&(x.source===undefined||x.source==="original")&&(x.observation===undefined||typeof x.observation==="string");
  const listFields=v=>["used","offered","options"].every(k=>v[k]===undefined||Array.isArray(v[k])&&v[k].every(x=>typeof x==="string"));
 function cleanSource(key,data,fallback){let bad=false;const mark=()=>{bad=true};const list=(v,check)=>{if(!Array.isArray(v)){mark();return []}return v.filter(x=>{const ok=record(x)&&check(x);if(!ok)mark();return ok})};
  if(key===KEY||key===OLD||key.startsWith(SHARD)){data=list(data,x=>key===OLD||originalValid(x));return {data,bad}}
  if(!record(data))return {data:fallback,bad:true};
  const out={...data};for(const k of ["sessions","practiceRuns","events"]){if(Array.isArray(out[k]))out[k]=exactDistinct(out[k])}data={...out};for(const k of ["sessions","practiceRuns","events","patients","assignments"]){if(data[k]===undefined){out[k]=[];continue}out[k]=list(data[k],x=>validId(x.id)&&listFields(x)&&(k!=="sessions"||validId(x.patient))&&(k!=="practiceRuns"||x.patient==null||validId(x.patient)))}
  // Count identities in raw arrays before filtering malformed siblings. An invalid
  // duplicate must not let its remaining counterpart acquire someone else's events.
  const rawList=k=>Array.isArray(data[k])?data[k]:[];
  const dupProfiles=duplicates(rawList("patients").map(p=>p?.id));
  out.patients=out.patients.filter(p=>{const ok=validPatient(p.id)&&!dupProfiles.has(p.id);if(!ok)mark();return ok});
  const known=new Set(out.patients.map(p=>p.id));
  const validApproval=x=>["approved","shared"].every(k=>x[k]===undefined||typeof x[k]==="boolean")&&(x.shared!==true||x.approved===true);
  const runIds=[...rawList("sessions"),...rawList("practiceRuns")].map(r=>r?.id);
  if(data.resume?.active)runIds.push(data.resume.active.runId);
  const dupRuns=duplicates(runIds);
  const safePatient=p=>p===null||p===undefined||known.has(p);
  // Derived export-only counts; never expose unapproved note text.
  out.exportExclusions=rawList("sessions").filter(x=>record(x)&&validId(x.id)&&known.has(x.patient)&&!dupRuns.has(x.id)&&!validApproval(x)).map(x=>({id:x.id,patient:x.patient,malformed:true,attempts:Array.isArray(x.rows)?x.rows.filter(record).length:0}));
  out.sessions=out.sessions.filter(x=>{const attemptIds=Array.isArray(x.rows)?x.rows.map(r=>r?.attemptId):[];const ok=!dupRuns.has(x.id)&&known.has(x.patient)&&validApproval(x)&&duplicates(attemptIds).size===0;if(!ok)mark();return ok}).map(x=>({...x,rows:list(x.rows===undefined?[]:x.rows,listFields)}));
  out.practiceRuns=out.practiceRuns.filter(x=>{const ok=!dupRuns.has(x.id)&&safePatient(x.patient)&&(x.context===undefined||practiceContexts.includes(x.context));if(!ok)mark();return ok});
  const owners=new Map(out.sessions.map(s=>[s.id,{patient:s.patient,context:"session",attempts:new Set(s.rows.map(r=>r.attemptId).filter(validId))}]));
  for(const r of out.practiceRuns)owners.set(r.id,{patient:r.patient??null,context:r.context||"practice"});
  const dupAssignments=duplicates(rawList("assignments").map(a=>a?.id));
  out.assignments=out.assignments.filter(a=>{const ok=!dupAssignments.has(a.id)&&out.sessions.some(s=>s.id===a.session&&s.patient===a.patient);if(!ok)mark();return ok});
  const a=data.resume?.active,t=data.resume?.homeTask;
  if(a&&validId(a.runId)&&!dupRuns.has(a.runId)&&known.has(a.patient)&&data.resume.patient===a.patient&&duplicates([...(Array.isArray(a.rows)?a.rows:[]).map(r=>r?.attemptId),data.resume?.attempt?.id]).size===0){owners.set(a.runId,{patient:a.patient,context:"session",attempts:new Set([...(Array.isArray(a.rows)?a.rows:[]).map(r=>r?.attemptId),data.resume?.attempt?.id].filter(validId))});out.exportExclusions.push({id:a.runId,patient:a.patient,active:true,attempts:Array.isArray(a.rows)?a.rows.filter(record).length:0})}else if(a)mark();
  if(t){const patient=t.patient??null,context=t.assignment?"home-practice":"free-play",owner=owners.get(t.runId);if(!validId(t.runId)||dupRuns.has(t.runId)||!safePatient(patient)||t.assignment&&!out.assignments.some(a=>a.id===t.assignment&&a.patient===patient)||owner&&(owner.patient!==patient||!["practice",context].includes(owner.context))){mark();owners.delete(t.runId);out.sessions=out.sessions.filter(s=>s.id!==t.runId);out.practiceRuns=out.practiceRuns.filter(r=>r.id!==t.runId);out.resume=null}else if(!owner)owners.set(t.runId,{patient,context})}
  const dupEvents=duplicates(rawList("events").map(e=>e?.id));
   const sequenceKey=e=>validId(e?.runId)&&validId(e?.attemptId)&&Number.isInteger(e?.sequence)&&e.sequence>0?JSON.stringify([e.runId,e.attemptId,e.sequence]):null;
   const dupSequences=duplicates(rawList("events").map(sequenceKey));
  out.events=out.events.filter(e=>{const owner=owners.get(e.runId);const ok=!dupEvents.has(e.id)&&!dupSequences.has(sequenceKey(e))&&(data.schemaVersion!==3||validId(e.attemptId)&&Number.isInteger(e.sequence)&&e.sequence>0)&&owner&&(owner.context==="session"?e.context==="session"&&owner.attempts?.has(e.attemptId):["free-play","home-practice"].includes(e.context)&&(owner.context==="practice"||owner.context===e.context))&&(!Object.hasOwn(e,"patient")||(e.patient??null)===owner.patient);if(!ok)mark();return ok});

  for(const k of ["goals","notes"]){if(data[k]===undefined){out[k]={};continue}if(!record(data[k])){mark();out[k]={};continue}out[k]=Object.fromEntries(Object.entries(data[k]).flatMap(([id,v])=>{if(!Array.isArray(v)){mark();return []}if(!known.has(id)){mark();return []}const good=v.filter(x=>typeof x==="string");if(good.length!==v.length)mark();return [[id,good]]}))}
  if(data.resume?.homeTask&&!validId(data.resume.homeTask.runId)){mark();out.resume=null}
  return {data:out,bad};
 }
 function read(key,fallback){let raw=null;try{raw=localStorage.getItem(key);const parsed=raw===null?fallback:JSON.parse(raw);const {data,bad}=cleanSource(key,parsed,fallback);if(bad){readFailures.add(key);quarantine.set(key,{source:key,raw,reason:"malformed-records"})}else{readFailures.delete(key);quarantine.delete(key)}return data}catch{readFailures.add(key);quarantine.set(key,{source:key,raw,reason:raw===null?"unavailable":"invalid-json"});return fallback}}
 function scanSources(){checkEpoch();rows()}
 function failed(){scanSources();return stale||writeFailed||resetFailed||unrecoverable||resetRecovery.length>0||identityConflicts.length>0||readFailures.size>0||persistedWarning()}
 function archivedRecovery(){try{return keys().filter(k=>k.startsWith(ARCHIVE)).map(k=>({source:k,raw:localStorage.getItem(k),reason:"acknowledged-pending"}))}catch{return []}}
 function hasRecovery(){return archivedRecovery().length>0}
 function recoverySnapshot(){scanSources();let markers=[];try{markers=pendingMarkers().map(m=>({source:m.key,raw:m.raw,reason:m.reason}))}catch{}return {scope:"fictional-demo-recovery-only",sources:[...quarantine.values()].map(x=>({...x})),pending:pending.map(x=>({...x})),resetPending:resetRecovery.map(x=>({...x})),pendingBackups:markers,archived:archivedRecovery(),identityConflicts:identityConflicts.map(x=>({...x}))}}
 function downloadRecovery(){const data=recoverySnapshot(),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="Talk-and-Play-fictional-recovery.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 function stored(){const rows=[...read(KEY,[])];try{const prefix=SHARD+currentEpoch()+'-';const active=keys().filter(k=>k.startsWith(prefix));for(const k of [...readFailures])if(k.startsWith(SHARD)&&!active.includes(k)){readFailures.delete(k);quarantine.delete(k)}for(const k of active)rows.push(...read(k,[]));}catch{readFailures.add(EPOCH)}return rows}
 function flush(){
  if(!checkEpoch())return false;
  if(!pending.length)return !failed();
  const batch=[...pending];
  try{
   if(typeof localStorage.key!=='function')throw Error('Storage enumeration unavailable');
   while(pending.length){
    if(!checkEpoch())return false;
    // Only this runtime writes its private bounded chunk. Never reuse another
    // runtime's chunk, even when a browser clones sessionStorage into a new tab.
    if(!chunkKey||chunkRows.length>=CHUNK||localStorage.getItem(chunkKey)!==chunkRaw){chunkKey=SHARD+epoch+'-'+writer+'-'+uuid();chunkRows=[];chunkRaw=null}
    const count=Math.min(CHUNK-chunkRows.length,pending.length),next=[...chunkRows,...pending.slice(0,count)],data=JSON.stringify(next),key=chunkKey;
    localStorage.setItem(key,data);
    if(currentEpoch()!==epoch){pending=batch;checkEpoch();try{localStorage.removeItem(key)}catch{}return false}
    if(localStorage.getItem(key)!==data)throw Error('Write verification failed');
    chunkRows=next;chunkRaw=data;pending.splice(0,count);
   }
   writeFailed=false;
   const ownRaw=localStorage.getItem(MARK);if(ownRaw!==null)clearMarker(MARK,ownRaw);
   if(previousMark){clearMarker(previousMark.key,previousMark.raw);previousMark=null}
   sessionStorage.removeItem(OWN);
   // A successful write is not a statement that unrelated old sources are healthy.
   if(currentEpoch()!==epoch){pending=batch;checkEpoch();return false}return !stale
  }catch{if(!checkEpoch()){pending=batch;preserveInterrupted();return false}writeFailed=true;if(pending.length)rememberPending();else{try{localStorage.setItem(WARN,'1')}catch{}}return false}
 }
 function append(row){return appendOriginal(row,session)}
  function appendOriginal(row,ownerSession){
   if(!record(row)||row.patient!=null&&!patients().some(p=>p.id===row.patient))return null;
   const {id:_id,source:_source,context:_context,approved:_approved,shared:_shared,session:_session,date:_date,...fields}=row;
   const e={activity:"navigation",kind:"control",...fields,id:uuid(),session:ownerSession,date:new Date().toISOString(),context:"practice",approved:false,patient:row.patient??null};
   if(!originalValid(e))return null;
  if(!checkEpoch())return null;
  pending.push(e);flush();return stale?null:e;
 }
 if(pending.length)flush();
 window.addEventListener?.('beforeunload',e=>{if(pending.length||resetRecovery.length){e.preventDefault();e.returnValue=''}});
 function observe(targetId,text){const observation=typeof text==="string"?text.trim():"";if(!observation||observation.length>2000)throw Error("Invalid observation");const target=rows().find(r=>r.source==="original"&&r.id===targetId&&["answer","adult-outcome","view"].includes(r.kind));if(!target||rows().filter(r=>r.source==="original"&&r.id===targetId).length!==1)throw Error("Unknown or ambiguous response identity");return appendOriginal({activity:target.activity,patient:target.patient,session:target.session,run:target.run,exercise:target.exercise,step:target.step,language:target.language,context:target.context,kind:"response-observation",observationFor:target.id,observation},target.session);}
 function rows(){
  checkEpoch();const a=stored(),old=read(OLD,[]),m=read(MOD,{});
  const legacy=Array.isArray(old)?old.map((r,i)=>({...r,id:'legacy-'+r.run+'-'+i,session:'legacy',kind:'answer',result:r.correct===true?'correct':r.correct===false?'incorrect':'',category:r.category||'',control:'legacy',context:'practice',approved:false,patient:null})):[];
  const sessions=Array.isArray(m?.sessions)?m.sessions:[], runs=Array.isArray(m?.practiceRuns)?[...m.practiceRuns]:[];if(m?.resume?.homeTask&&!runs.some(r=>r.id===m.resume.homeTask.runId)){const t=m.resume.homeTask;runs.push({id:t.runId,patient:t.patient||null})}
  const events=Array.isArray(m?.events)?m.events:[];
  const profileList=Array.isArray(m?.patients)?m.patients:[];const assignments=Array.isArray(m?.assignments)?m.assignments:[];
  const result=v=>({'Correcto':'correct','Incorrecto':'incorrect','Sin respuesta':'no-response'}[v]||'unknown');
  const activity=v=>v==='exclude'?'quiz':v==='match'?'match':'vocab';
  const practiceSelections=events.filter(e=>e.context==='free-play'||e.context==='home-practice').map(e=>({id:e.id,session:e.runId,date:e.timestamp,activity:activity(e.activityId),run:e.runId,exercise:e.exercise,language:e.locale,category:e.categoryId,groupId:e.groupId,kind:'answer',context:'practice',patient:runs.find(r=>r.id===e.runId)?.patient||null,answer:e.response,expected:e.target,result:result(e.result),support:(e.used||[]).join(', '),offered:(e.offered||[]).join(', '),modelExposed:e.modelExposed,attemptId:e.attemptId,eventSequence:e.sequence,stimulus:e.stimulus,options:(e.options||[]).join(' | '),answerId:e.response,expectedId:e.target}));
  // Preserve raw selections; only one count per identifiable practice attempt.
   // Multiple choices have no adjudicated outcome until product/clinical review.
   const groupsByAttempt=new Map(),extra=[],practiceAttempts=[];
   for(const e of practiceSelections){const key=JSON.stringify([e.run,e.patient,validId(e.attemptId)?e.attemptId:e.id,validId(e.attemptId)]);if(!groupsByAttempt.has(key))groupsByAttempt.set(key,[]);groupsByAttempt.get(key).push(e)}
   for(const list of groupsByAttempt.values()){if(list.length===1){extra.push(list[0]);continue}for(const e of list)extra.push({...e,kind:"selection-event"});
    const first=list[0];practiceAttempts.push({id:first.attemptId,session:first.session,run:first.run,date:first.date,activity:first.activity,exercise:first.exercise,language:first.language,category:first.category,groupId:first.groupId,kind:"answer",context:"practice",patient:first.patient,attemptId:first.attemptId,result:"unknown"});
   }
   const professional=sessions.flatMap(s=>(s.rows||[]).map((r,i)=>({id:r.attemptId||s.id+'-'+i,session:s.id,run:s.id,date:events.find(e=>e.attemptId===r.attemptId&&e.runId===s.id)?.timestamp||s.date,activity:activity(r.activity),exercise:r.exercise,step:r.attempt,category:r.categoryId||r.category,groupId:s.groupId,kind:'answer',context:'session',patient:s.patient,approved:s.approved===true,answer:r.answer,expected:r.target,result:result(r.result),support:(r.used||[]).join(', '),offered:(r.offered||[]).join(', '),modelShown:r.model,modelExposed:r.exposed,attemptId:r.attemptId,mode:r.mode||'',observation:s.approved===true?r.note||'':'',answerId:r.answer,expectedId:r.target,language:r.locale,options:(r.options||[]).join(' | ')})));
  const notes=sessions.filter(s=>s.approved===true&&s.note).map(s=>({id:s.id+'-professional-note',session:s.id,run:s.id,date:s.date,activity:activity(s.activity),category:s.category,groupId:s.groupId,kind:'professional-note',context:'session',patient:s.patient,approved:true,observation:s.note}));
  // Raw selection events are traceability records, never additional scored attempts.
  const selectionEvents=events.filter(e=>e.context==='session').flatMap(e=>{
   const session=sessions.find(s=>s.id===e.runId);if(!session)return [];
   return [{id:e.id,session:session.id,run:e.runId,date:e.timestamp,activity:activity(e.activityId),exercise:e.exercise,category:e.categoryId||session.category,groupId:session.groupId,kind:'selection-event',context:'session',patient:session.patient,approved:session.approved===true,answer:e.response,expected:e.target,result:result(e.result),support:(e.used||[]).join(', '),offered:(e.offered||[]).join(', '),modelExposed:e.modelExposed,attemptId:e.attemptId,eventSequence:e.sequence,stimulus:e.stimulus,options:(e.options||[]).join(' | '),answerId:e.response,expectedId:e.target,language:e.locale}];
  });
  const goals=profileList.filter(p=>typeof p.goal==='string'&&p.goal.trim()).map(p=>({id:'profile-goal',patient:p.id,context:'profile',kind:'profile-goal',observation:p.goal}));
  const profileText=(values,kind)=>Object.entries(values||{}).flatMap(([patient,list])=>Array.isArray(list)?list.filter(x=>typeof x==='string'&&x.trim()).map((observation,i)=>({id:kind+'-'+i,patient,context:'profile',kind,observation})):[]);
  const feedback=assignments.filter(a=>typeof a.feedback==='string'&&a.feedback.trim()&&sessions.some(s=>s.id===a.session&&s.patient===a.patient&&s.approved===true)).map(a=>({id:a.id,patient:a.patient,session:a.session,assignmentId:a.id,category:a.category,groupId:a.groupId,context:'family',kind:'family-feedback',date:a.feedbackDate||'',observation:a.feedback}));
  const sources=[['profile-goal',goals],['patient-goal',profileText(m?.goals,'patient-goal')],['patient-note',profileText(m?.notes,'patient-note')],['family-feedback',feedback],['session-selection',selectionEvents],['legacy',legacy],['practice-event',extra],['practice-attempt',practiceAttempts],['session-attempt',professional],['session-note',notes],['original',[...a,...(stale?[]:pending)]]];
  const indexed=new Map(),conflicts=new Map(),invalidOriginal=[];const knownPatients=new Set(profileList.map(p=>p.id));
  for(const [source,entries] of sources)for(const e of entries){if(!e?.id)continue;if(source==="original"&&(!originalValid(e)||e.patient!=null&&!knownPatients.has(e.patient))){invalidOriginal.push({key:rowKey(e),reason:"invalid-original-context-or-patient",records:[e]});continue}const row=source==="original"?{patient:null,...e,source,context:"practice",approved:false}:{context:"practice",patient:null,...e,source},key=rowKey(row);
   if(conflicts.has(key)){conflicts.get(key).push(row);continue}
   if(!indexed.has(key)){indexed.set(key,row);continue}
   const first=indexed.get(key);if(canonical(first)!==canonical(row)){indexed.delete(key);conflicts.set(key,[first,row])}
  }
  identityConflicts=[...invalidOriginal,...[...conflicts].map(([key,records])=>({key,reason:"divergent-identity",records}))];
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
 function exportProfiles(){return patients()}
 function reset(){try{
  if(!checkEpoch())throw Error('Reload required after another tab reset');
  if(pending.length){resetRecovery=[...resetRecovery,...pending];putVerified(sessionStorage,RESET_BACKUP,JSON.stringify(resetRecovery))}
  const prior=epoch,next=uuid(),targets=[KEY,OLD,WARN,MARK,...keys().filter(k=>k.startsWith(SHARD+prior+'-'))];if(previousMark&&localStorage.getItem(previousMark.key)===previousMark.raw)targets.push(previousMark.key);if(localStorage.getItem(OWN)==='1')targets.push(OWN);
  // Capture only the old generation; a concurrent reset/writer may own a newer one.
  localStorage.setItem(EPOCH,next);if(currentEpoch()!==next)throw Error('Generation verification failed');epoch=next;pending=[];chunkKey=null;chunkRaw=null;chunkRows=[];
  for(const k of new Set(targets)){if(currentEpoch()!==next)throw Error('Concurrent reset');localStorage.removeItem(k)}
  sessionStorage.removeItem(OWN);
  if(targets.some(k=>localStorage.getItem(k)!==null)||sessionStorage.getItem(OWN)!==null||currentEpoch()!==next)throw Error('Reset verification failed');
  sessionStorage.removeItem(RESET_BACKUP);if(sessionStorage.getItem(RESET_BACKUP)!==null)throw Error('Reset recovery cleanup failed');resetRecovery=[];pending=[];previousMark=null;writeFailed=false;resetFailed=false;unrecoverable=false;readFailures.clear();quarantine.clear()
 }catch{resetFailed=true;try{localStorage.setItem(WARN,'1')}catch{}throw Error('Journal reset failed')}}
 function canAcknowledgeWarning(){scanSources();if(stale||pending.length||resetRecovery.length||identityConflicts.length||resetFailed||readFailures.size||writeFailed)return false;try{const markers=pendingMarkers();return !markers.some(m=>!m.expired)&&(unrecoverable||localStorage.getItem(WARN)==='1'||markers.length>0)}catch{return false}}
 function acknowledgeWarning(){
  if(!canAcknowledgeWarning())return false;
  try{
   const markers=pendingMarkers();if(markers.some(m=>!m.expired))return false;
   // Acknowledgement never purges the only copy of an orphaned pending payload.
   for(const m of markers){const archive=ARCHIVE+uuid();putVerified(localStorage,archive,JSON.stringify({source:m.key,raw:m.raw,acknowledgedAt:new Date().toISOString()}));clearMarker(m.key,m.raw)}
   localStorage.removeItem(WARN);if(localStorage.getItem(WARN)!==null)return false;
   unrecoverable=false;return !failed()
  }catch{return false}
 }
 function csv(locale,patient,sessionId=null){const safe=v=>{let x=String(v??'');if(/^[\s\u0000]*[=+\-@]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"'};const [summary,detail]=Object.values(workbook(locale,patient,sessionId)),head=detail[0],meta=summary.slice(3,6),extraMeta=Array.from({length:(summary[4].length-2)/2},(_,i)=>summary[4].slice(2+i*2,4+i*2)),scope=summary[1].slice(1,3);const labels=({es:['Alcance de exportacion','Codigo paciente exportado','Metadatos de exportación'],en:['Export scope','Export patient code','Export metadata'],'pt-BR':['Escopo de exportacao','Codigo paciente exportado','Metadados de exportação']})[locale]||['Export scope','Export patient code','Export metadata'];const header=[...head,...meta.map(r=>r[0]),labels[0],labels[1],...extraMeta.map(r=>r[0])];const records=detail.slice(1);if(!records.length){const empty=head.map(()=> '');empty[12]=labels[2];empty[35]='export-metadata';records.push(empty)}return '\ufeff'+[header,...records.map(r=>[...r,...meta.map(x=>x[1]),sessionId?'session':'history',scope[1]||'',...extraMeta.map(r=>r[1])])].map(r=>r.map(safe).join(',')).join('\r\n')}
 const categoryCatalog=[{"id":"animals","v1Id":"animales","labels":{"es":"Animales","en":"Animals","pt-BR":"Animais"}},{"id":"fruits","v1Id":"frutas","labels":{"es":"Frutas","en":"Fruits","pt-BR":"Frutas"}},{"id":"clothing","v1Id":"ropa","labels":{"es":"Ropa","en":"Clothing","pt-BR":"Roupas"}},{"id":"transport","v1Id":"vehiculos","labels":{"es":"Vehículos","en":"Vehicles","pt-BR":"Veículos"}},{"id":"food","v1Id":"comida","labels":{"es":"Comida","en":"Food","pt-BR":"Alimentos"}},{"id":"body","v1Id":"cuerpo","labels":{"es":"Cuerpo","en":"Body parts","pt-BR":"Partes do corpo"}},{"id":"colors","v1Id":"colores","labels":{"es":"Colores","en":"Colors","pt-BR":"Cores"}},{"id":"toys","v1Id":"juguetes","labels":{"es":"Juguetes","en":"Toys","pt-BR":"Brinquedos"}},{"id":"school","v1Id":"escuela","labels":{"es":"Escuela","en":"School supplies","pt-BR":"Materiais escolares"}},{"id":"nature","v1Id":"naturaleza","labels":{"es":"Naturaleza","en":"Nature","pt-BR":"Natureza"}},{"id":"places","v1Id":"lugares","labels":{"es":"Lugares","en":"Places","pt-BR":"Lugares"}},{"id":"home","labels":{"es":"Hogar","en":"Home","pt-BR":"Casa"}}];
 const itemCategories={"dog":"animals","animales-perro":"animals","cat":"animals","animales-gato":"animals","animales-vaca":"animals","horse":"animals","animales-caballo":"animals","bird":"animals","animales-pajaro":"animals","fish":"animals","animales-pez":"animals","rabbit":"animals","animales-conejo":"animals","animales-cerdo":"animals","apple":"fruits","frutas-manzana":"fruits","banana":"fruits","frutas-banana":"fruits","frutas-naranja":"fruits","frutas-fresa":"fruits","frutas-uvas":"fruits","frutas-pina":"fruits","frutas-mango":"fruits","frutas-melon":"fruits","shirt":"clothing","ropa-camisa":"clothing","ropa-pantalon":"clothing","shoe":"clothing","ropa-zapatos":"clothing","ropa-vestido":"clothing","ropa-sombrero":"clothing","ropa-calcetines":"clothing","ropa-bufanda":"clothing","ropa-guantes":"clothing","car":"transport","vehiculos-carro":"transport","vehiculos-autobus":"transport","plane":"transport","vehiculos-avion":"transport","vehiculos-barco":"transport","train":"transport","vehiculos-tren":"transport","vehiculos-bicicleta":"transport","vehiculos-moto":"transport","vehiculos-helicoptero":"transport","comida-pizza":"food","comida-arroz":"food","bread":"food","comida-pan":"food","comida-pollo":"food","comida-huevo":"food","comida-queso":"food","comida-sopa":"food","comida-tacos":"food","cuerpo-cabeza":"body","cuerpo-ojos":"body","cuerpo-nariz":"body","cuerpo-boca":"body","cuerpo-oreja":"body","cuerpo-mano":"body","cuerpo-pie":"body","cuerpo-dientes":"body","colores-rojo":"colors","colores-azul":"colors","colores-verde":"colors","colores-amarillo":"colors","colores-naranja":"colors","colores-morado":"colors","colores-negro":"colors","colores-blanco":"colors","ball":"toys","juguetes-pelota":"toys","juguetes-muneca":"toys","juguetes-oso":"toys","blocks":"toys","juguetes-bloques":"toys","juguetes-cometa":"toys","juguetes-yoyo":"toys","juguetes-rompecabezas":"toys","juguetes-tren":"toys","escuela-lapiz":"school","escuela-libro":"school","escuela-mochila":"school","escuela-cuaderno":"school","escuela-regla":"school","escuela-tijeras":"school","escuela-borrador":"school","escuela-marcador":"school","naturaleza-arbol":"nature","naturaleza-flor":"nature","naturaleza-sol":"nature","naturaleza-luna":"nature","naturaleza-lluvia":"nature","naturaleza-nube":"nature","naturaleza-montana":"nature","naturaleza-rio":"nature","lugares-parque":"places","lugares-cine":"places","lugares-playa":"places","lugares-rio":"places","lugares-hospital":"places","lugares-escuela":"places","lugares-aeropuerto":"places","lugares-restaurante":"places","chair":"home","table":"home"};

 const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
 const aliases=new Map(categoryCatalog.flatMap(c=>[c.id,c.v1Id,...Object.values(c.labels)].filter(Boolean).map(v=>[normalize(v),c.id])));
 const categoryId=v=>aliases.get(normalize(v));
 const animalSet=e=>categoryId(e.category)==='animals'&&animalLabels.has(e.groupId);
 const categoryGroup=e=>{
  if(animalSet(e))return e.groupId;
  if(e.kind==='professional-note'||e.context==='profile'||e.context==='family')return 'other';if(e.activity==='actions')return 'scene:'+String(e.category||e.level||'actions');if(e.activity==='navigation')return 'other';if(e.activity==='quiz')return 'intruder';
  const explicit=String(e.category??'').split('|').map(categoryId).filter(Boolean);
  if(explicit.length)return [...new Set(explicit)].length===1?explicit[0]:'mixed';
  // Match targets are category IDs; flashcards and vocabulary targets are item IDs.
  if(e.activity==='match')return categoryId(e.expectedId)||categoryId(e.expected)||'other';
  const inferred=String(e.expectedId||e.answerId||'').split('|').map(x=>itemCategories[x.trim()]).filter(Boolean);
  return [...new Set(inferred)].length>1?'mixed':inferred[0]||'other';
 };
 const categoryLabels={es:['Varias categorias','Sin categoria semantica','Resumen por categoria','Por categoria','Cat. '],en:['Multiple categories','No semantic category','Category summary','By category','Cat. '],'pt-BR':['Varias categorias','Sem categoria semantica','Resumo por categoria','Por categoria','Cat. ']};

 function workbook(locale='es',patient=null,sessionId=null){
  const l=copy[locale]||copy.es,n=names[locale]||names.es,cl=categoryLabels[locale]||categoryLabels.es;
  const profile=exportProfiles().find(p=>p.id===patient);if(patient&&!profile)throw Error('Unknown demo patient');
  const source=read(MOD,{}),counts=(source.exportExclusions||[]).filter(x=>x.patient===patient&&(!sessionId||x.id===sessionId)),malformed=counts.filter(x=>x.malformed).reduce((n,x)=>n+x.attempts,0),active=counts.filter(x=>x.active),activeAttempts=active.reduce((n,x)=>n+x.attempts,0);
  const hasSupport=e=>String(e.support??'').split(',').some(part=>{
    const key=part.trim().toLowerCase();
    return key!=='' && key!=='none';
  });
  const all=rows().filter(e=>(e.patient||null)===patient&&(!sessionId||(e.context==='session'&&e.session===sessionId))),r=all.filter(e=>(e.context!=='session'||e.approved===true)&&(!['control','setting','open','view'].includes(e.kind)||!!(typeof e.observation==='string'&&e.observation.trim()||e.result||hasSupport(e)))),excluded=all.filter(e=>e.context==='session'&&e.approved!==true&&e.kind==='answer').length+malformed+activeAttempts;
  let truncated=false;const cell=v=>{if(typeof v==='number')return v;let x=String(v??'');if(x.length>32767){truncated=true;x=x.slice(0,32767).replace(/[\uD800-\uDBFF]$/,'')}return x};
  const lang=locale==='en'?1:locale==='pt-BR'?2:0,L=(es,en,pt)=>[es,en,pt][lang];
  const groupLabel=id=>animalLabels.get(id)?.[locale]||categoryCatalog.find(c=>c.id===id)?.labels[locale]||categoryCatalog.find(c=>c.id===id)?.labels.es||(id==='intruder'?L('Intruso (exclusion)','Odd item (exclusion)','Intruso (exclusao)'):id.startsWith('scene:')?id.slice(6):id==='mixed'?cl[0]:cl[1]);
  const ctx=e=>e.context==='session'?L('Sesion profesional','Professional session','Sessao profissional'):e.context==='profile'?L('Expediente ficticio','Demo profile','Perfil ficticio'):e.context==='family'?L('Familia','Family','Familia'):L('Practica','Practice','Pratica');
  const label=id=>id==='Sin respuesta'?L('Sin respuesta','No response','Sem resposta'):catalogLabels.get(id)?.[locale]||catalogLabels.get(id)?.es||id;
  const modular=e=>['session-attempt','session-selection','practice-event','practice-attempt'].includes(e.source);
  const labelValue=(e,v)=>modular(e)?label(v):v;
  const labelOptions=e=>modular(e)&&e.options?e.options.split(' | ').map(label).join(' | '):e.options;
  const bool=v=>v===true?'YES':v===false?'NO':'';
  const dictionaries={"kind":{"answer":["Respuesta","Answer","Resposta"],"adult-outcome":["Registro del adulto","Adult observation","Registro do adulto"],"selection-event":["Evento de selección","Selection event","Evento de seleção"],"view":["Tarjeta vista","Card viewed","Cartão visto"],"control":["Control","Control","Controle"],"start":["Inicio","Start","Início"],"complete":["Finalización","Completion","Conclusão"],"exercise-complete":["Ejercicio completado","Exercise completed","Exercício concluído"],"setting":["Configuración","Setting","Configuração"],"support":["Apoyo","Support","Apoio"],"assisted-choice":["Elección asistida","Assisted choice","Escolha assistida"],"open":["Apertura","Opened","Abertura"],"professional-note":["Nota profesional","Professional note","Nota profissional"],"profile-goal":["Objetivo del perfil","Profile goal","Objetivo do perfil"],"patient-goal":["Objetivo del paciente","Patient goal","Objetivo do paciente"],"patient-note":["Nota del paciente","Patient note","Nota do paciente"],"family-feedback":["Observación familiar","Family feedback","Observação familiar"],"export-metadata":["Metadatos de exportación","Export metadata","Metadados de exportação"]},"result":{"correct":["Correcto","Correct","Correto"],"incorrect":["Incorrecto","Incorrect","Incorreto"],"no-response":["Sin respuesta","No response","Sem resposta"],"unknown":["Desconocido","Unknown","Desconhecido"],"independent":["Sin ayuda","Without help","Sem ajuda"],"cue":["Con pista","With cue","Com pista"],"model":["Con modelo","With model","Com modelo"],"practice":["Seguir practicando","Keep practicing","Continuar praticando"],"with-support":["Con apoyo","With support","Com apoio"],"first-try":["Primer intento","First try","Primeira tentativa"]},"source":{"original":["Actividad original","Original activity","Atividade original"],"legacy":["Registro anterior","Legacy record","Registro anterior"],"session-attempt":["Intento profesional","Professional attempt","Tentativa profissional"],"session-selection":["Selección profesional","Professional selection","Seleção profissional"],"practice-attempt":["Intento de practica sin adjudicar","Unadjudicated practice attempt","Tentativa de pratica sem avaliacao"],"practice-event":["Evento de práctica","Practice event","Evento de prática"],"session-note":["Nota de sesión","Session note","Nota de sessão"],"profile-goal":["Objetivo del perfil","Profile goal","Objetivo do perfil"],"patient-goal":["Objetivo del paciente","Patient goal","Objetivo do paciente"],"patient-note":["Nota del paciente","Patient note","Nota do paciente"],"family-feedback":["Observación familiar","Family feedback","Observação familiar"]},"mode":{"espontaneo":["Espontáneo","Spontaneous","Espontâneo"],"sonsacado":["Sonsacado","Elicited","Eliciado"],"manipulado":["Manipulado","Manipulated","Manipulado"],"imitado":["Imitado","Imitated","Imitado"]},"aid":{"auditory":["Auditiva","Auditory","Auditiva"],"auditiva":["Auditiva","Auditory","Auditiva"],"visual":["Visual","Visual","Visual"],"tactile":["Táctil","Tactile","Tátil"],"tactil":["Táctil","Tactile","Tátil"],"tatil":["Táctil","Tactile","Tátil"],"gesture":["Gesto","Gesture","Gesto"],"gesto":["Gesto","Gesture","Gesto"],"none":["Sin apoyo","No support","Sem apoio"],"retry":["Reintento","Retry","Nova tentativa"],"cue":["Pista","Cue","Pista"],"model":["Modelo","Model","Modelo"],"shown":["Mostrado","Shown","Exibido"],"model-or-cue":["Modelo o pista","Model or cue","Modelo ou pista"]},"scene":{"all":["Todas las escenas","All scenes","Todas as cenas"],"read":["Leer","Reading","Ler"],"kick":["Patear","Kicking","Chutar"],"water":["Regar","Watering","Regar"],"paint":["Pintar","Painting","Pintar"],"wash":["Lavar","Washing","Lavar"],"build":["Construir","Building","Construir"],"actions":["Acciones","Actions","Ações"]},"level":{"name":["Nombrar","Naming","Nomear"],"describe":["Describir","Describing","Descrever"],"compare":["Comparar","Comparing","Comparar"]}};
  const translated=(type,value)=>{if(value===undefined||value===null||value==="")return "";return dictionaries[type]?.[normalize(value)]?.[lang]??value};
  const categoryText=v=>String(v??"").split("|").map(x=>{const k=categoryId(x);return k?groupLabel(k):x.trim()}).join(" | ");
  const displayCategory=e=>animalSet(e)?groupLabel(e.groupId):e.activity==="actions"?translated("scene",e.category):categoryText(e.category);
  const displayGroup=id=>id.startsWith("scene:")?translated("scene",id.slice(6)):groupLabel(id);
  const displayAid=v=>String(v??"").split(",").map(x=>translated("aid",x.trim())).join(", ");
  const originalLabel=(v,id)=>v==null||v===""?v:catalogLabels.get(id)?.[locale]||catalogLabels.get(id)?.es||v;
  const displayAnswer=(e,v,id)=>modular(e)?label(v):e.kind==="adult-outcome"?translated("result",v):["answer","view"].includes(e.kind)?originalLabel(v,id):v;
  const head=[L('Fecha local','Local date','Data local'),l[5],L('Paciente codigo','Patient code','Codigo paciente'),L('Alias ficticio','Demo alias','Alias ficticio'),L('Contexto','Context','Contexto'),l[6],l[7],l[8],l[9],l[10],l[11],l[12],l[13],l[14],l[15],l[16],l[17],l[18],l[19],l[20],l[21],l[22],l[23],L('Idioma','Language','Idioma'),L('Modalidad','Mode','Modalidade'),L('Observacion','Observation','Observacao'),L('Grupo','Group','Grupo'),L('Fuente','Source','Fonte'),L('Ayudas ofrecidas','Offered aids','Ajudas oferecidas'),L('Modelo mostrado','Model shown','Modelo mostrado'),L('Exposicion al modelo','Model exposure','Exposicao ao modelo'),L('ID intento','Attempt ID','ID tentativa'),L('Secuencia evento','Event sequence','Sequencia evento'),L('IDs opciones','Option IDs','IDs opcoes'),L('ID asignacion','Assignment ID','ID atribuicao'),L('Codigo tipo','Type code','Codigo tipo'),L('Codigo resultado','Result code','Codigo resultado'),L('Codigo fuente','Source code','Codigo fonte')];
  const detail=r.map(e=>[e.date&&Number.isFinite(Date.parse(e.date))?new Date(e.date).toLocaleString(locale):'',e.date,patient||'',profile?.name||'',ctx(e),e.session,n[ids.indexOf(e.activity)]||e.activity,e.run,e.exercise,e.step,translated('level',e.level),displayCategory(e),translated('kind',e.kind),e.control,displayAnswer(e,e.answer,e.answerId),displayAnswer(e,e.expected,e.expectedId),translated('result',e.result),displayAid(e.support),labelValue(e,e.stimulus),labelOptions(e),e.answerId,e.expectedId,e.id,e.language,translated('mode',e.mode),e.observation,displayGroup(categoryGroup(e)),translated('source',e.source),displayAid(e.offered),bool(e.modelShown),bool(e.modelExposed),e.attemptId,e.eventSequence,modular(e)?e.options:'',e.assignmentId,e.kind,e.result,e.source].map(cell));
  const assessed=r.filter(e=>e.kind==='answer'||e.kind==='adult-outcome');const metrics=x=>{const answers=x.filter(e=>e.kind==='answer'),c=answers.filter(e=>e.result==='correct').length,w=answers.filter(e=>e.result==='incorrect').length,none=answers.filter(e=>e.result==='no-response').length;return [answers.length,c,w,none,'',x.filter(e=>e.kind==='adult-outcome').length,x.filter(e=>hasSupport(e)).length,answers.filter(e=>!['correct','incorrect','no-response'].includes(e.result)).length]};
  const mhead=[L('Intentos','Attempts','Tentativas'),l[25],l[26],L('Sin respuesta','No response','Sem resposta'),L('% pendiente de validación','% pending validation','% pendente de validação'),L('Veredictos del adulto','Adult verdicts','Vereditos do adulto'),L('Con apoyo registrado','Recorded support','Apoio registrado'),L('Resultado desconocido','Unknown result','Resultado desconhecido')];
  const groups=[...new Set(assessed.map(categoryGroup))],contexts=[...new Set(assessed.map(ctx))];
  const summary=contexts.flatMap(k=>ids.map((id,i)=>{const x=assessed.filter(e=>ctx(e)===k&&e.activity===id);return x.length?[k,n[i],...metrics(x)]:null}).filter(Boolean));
  const cats=contexts.flatMap(k=>groups.flatMap(g=>ids.map((id,i)=>{const x=assessed.filter(e=>ctx(e)===k&&e.activity===id&&categoryGroup(e)===g);return x.length?[k,displayGroup(g),n[i],...metrics(x)]:null}).filter(Boolean)));
  const book={[l[3]]:[[l[28]],[L('Paciente','Patient','Paciente'),profile?.name||L('Sin atribuir','Unassigned','Sem atribuicao'),patient||'',profile?.orphan?'QUARANTINE':''],[L('Generado UTC','Generated UTC','Gerado UTC'),new Date().toISOString(),'Talk and Play demo / journal v2',L('Generado por: portal profesional (demo)','Generated by: professional portal (demo)','Gerado por: portal profissional (demo)')],[L('Guardado incompleto','Incomplete storage','Armazenamento incompleto'),failed()?'YES':'NO'],[L('Sesiones sin aprobar excluidas (intentos)','Unapproved session attempts excluded','Tentativas de sessoes nao aprovadas excluidas'),excluded,L('Intentos con aprobacion invalida excluidos','Malformed approval attempts excluded','Tentativas com aprovacao invalida excluidas'),malformed,L('Sesiones activas excluidas','Active sessions excluded','Sessoes ativas excluidas'),active.length,L('Intentos registrados en sesion activa excluidos','Recorded active session attempts excluded','Tentativas registradas em sessao ativa excluidas'),activeAttempts],[L('Celdas truncadas','Truncated cells','Celulas truncadas'),truncated?'YES':'NO'],[L('Contexto','Context','Contexto'),l[7],...mhead],...summary],[l[4]]:[head,...detail],[cl[2]]:[[L('Contexto','Context','Contexto'),l[12],l[7],...mhead],...cats]};for(const sheet of Object.values(book))for(let i=0;i<sheet.length;i++)sheet[i]=sheet[i].map(cell);book[l[3]][5][1]=truncated?'YES':'NO';return book;
 }
 function download(locale,patient=null,format='xlsx',sessionId=null){const bytes=format==='csv'?csv(locale,patient,sessionId):window.makeOriginalXlsx(workbook(locale,patient,sessionId)),url=URL.createObjectURL(new Blob([bytes],{type:format==='csv'?'text/csv;charset=utf-8':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})),a=document.createElement('a');a.href=url;a.download='Talk-and-Play-'+(patient||'unassigned')+(sessionId?'-session-'+sessionId:'-history')+'-'+new Date().toISOString().slice(0,10)+'.'+format;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 window.addEventListener?.('storage',e=>{if(e.key===EPOCH||e.key===KEY||e.key===MOD||e.key===OLD||e.key===null||e.key?.startsWith(SHARD)){scanSources()}});
 window.TalkPlayJournal={append,observe,rows,workbook,download,csv,reset,patients,exportProfiles,setCatalog,session,labels:locale=>copy[locale]||copy.es,failed,flush,recoverySnapshot,downloadRecovery,hasRecovery,acknowledgeWarning,canAcknowledgeWarning,get stale(){checkEpoch();return stale}};
})();