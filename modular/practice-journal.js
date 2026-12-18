// Local, anonymous practice journal. No patient names, audio, or free text.
(function(){
 const KEY='talk-play-unified-practice-v1', OLD='talk-play-original-practice-v1', MOD='talk-play-modular-preview-v2-full-catalog';
 const ids=['flashcards','quiz','match','directions','expressive','actions','vocab','navigation'];
 const names={es:['Tarjetas','Quiz','Empareja','Instrucciones','Describe y compara','Acciones','Vocabulario adicional','Navegacion'],en:['Flashcards','Quiz','Match','Directions','Describe and compare','Actions','Additional vocabulary','Navigation'],'pt-BR':['Cartoes','Quiz','Associe','Instrucoes','Descreva e compare','Acoes','Vocabulario adicional','Navegacao']};
 const copy={es:['Exportar Excel completo','Registro local de pr\u00e1ctica','No se pudo guardar todo. Exporta antes de salir.','Resumen','Todos los registros','Fecha UTC','Sesion','Actividad','Ronda','Ejercicio','Paso','Nivel','Categoria','Tipo','Control','Respuesta','Esperada','Resultado','Apoyo','Estimulo','Opciones','ID respuesta','ID esperado','ID evento','Registros','Aciertos','Errores','Observaciones del adulto','Datos ficticios; no es una evaluacion clinica.'],en:['Export full Excel','Local practice journal','Could not save everything. Export before leaving.','Summary','All records','UTC date','Session','Activity','Run','Exercise','Step','Level','Category','Type','Control','Answer','Expected','Result','Support','Stimulus','Options','Answer ID','Expected ID','Event ID','Records','Correct','Incorrect','Adult observations','Fictional data; not a clinical assessment.'],'pt-BR':['Exportar Excel completo','Registro local de pr\u00e1tica','Nao foi possivel salvar tudo. Exporte antes de sair.','Resumo','Todos os registros','Data UTC','Sessao','Atividade','Rodada','Exercicio','Etapa','Nivel','Categoria','Tipo','Controle','Resposta','Esperada','Resultado','Apoio','Estimulo','Opcoes','ID resposta','ID esperado','ID evento','Registros','Acertos','Erros','Observacoes do adulto','Dados ficticios; nao e uma avaliacao clinica.']};
 const uuid=()=>crypto.randomUUID();
 let session;try{session=sessionStorage.getItem('talk-play-practice-session');if(!session){session=uuid();sessionStorage.setItem('talk-play-practice-session',session)}}catch{session=uuid()}
 let pending=[],bad=false;
 const read=(key,fallback)=>{try{const v=localStorage.getItem(key);return v?JSON.parse(v):fallback}catch{bad=true;return fallback}};
 function stored(){const r=read(KEY,[]);if(!Array.isArray(r)){bad=true;return []}return r}
 function append(row){
  const e={id:uuid(),session,date:new Date().toISOString(),activity:'navigation',kind:'control',...row};
  pending.push(e);
  try{const raw=localStorage.getItem(KEY),old=raw?JSON.parse(raw):[];if(!Array.isArray(old))throw Error('Invalid journal');const combined=[...old,...pending.filter(x=>!old.some(y=>y.id===x.id))];localStorage.setItem(KEY,JSON.stringify(combined));pending=[]}catch{bad=true}
  return e;
 }
 function rows(){
  const a=stored(),old=read(OLD,[]),m=read(MOD,{});
  const legacy=Array.isArray(old)?old.map((r,i)=>({...r,id:'legacy-'+r.run+'-'+i,session:'legacy',kind:'answer',result:r.correct===true?'correct':r.correct===false?'incorrect':'',category:r.category||'',control:'legacy'})):[];
  const extra=Array.isArray(m?.events)?m.events.filter(e=>e.context==='free-play'||e.context==='home-practice').map(e=>({id:e.id,session:'additional-practice',date:e.timestamp,activity:e.activityId==='exclude'?'quiz':e.activityId==='match'?'match':'vocab',run:e.runId,exercise:e.exercise,language:e.locale,category:e.categoryId,kind:'answer',control:'additional-practice',answer:e.response,expected:e.target,result:e.result==='Correcto'?'correct':e.result==='Incorrecto'?'incorrect':'no-response',support:(e.used||[]).join(', '),stimulus:e.stimulus,options:(e.options||[]).join(' | '),answerId:e.response,expectedId:e.target})):[];
  return [...new Map([...legacy,...extra,...a,...pending].filter(e=>e&&e.id).map(e=>[e.id,e])).values()].sort((x,y)=>String(x.date).localeCompare(String(y.date)));
 }
 function workbook(locale='es'){
  const l=copy[locale]||copy.es,n=names[locale]||names.es,r=rows();
  const head=[l[5],l[6],l[7],l[8],l[9],l[10],l[11],l[12],l[13],l[14],l[15],l[16],l[17],l[18],l[19],l[20],l[21],l[22],l[23],l[24]];
  const outcome={es:{correct:'Correcto',incorrect:'Incorrecto',independent:'Sin ayuda',cue:'Con pista',model:'Con modelo',practice:'Seguir practicando','with-support':'Con apoyo','first-try':'Primer intento','no-response':'Sin respuesta'},en:{correct:'Correct',incorrect:'Incorrect',independent:'Independent',cue:'With cue',model:'With model',practice:'More practice','with-support':'With support','first-try':'First try','no-response':'No response'},'pt-BR':{correct:'Correto',incorrect:'Incorreto',independent:'Sem ajuda',cue:'Com pista',model:'Com modelo',practice:'Mais pratica','with-support':'Com apoio','first-try':'Primeira tentativa','no-response':'Sem resposta'}}[locale]||{};const row=e=>[e.date||'',e.session||'',n[ids.indexOf(e.activity)]||e.activity,e.run||'',e.exercise??'',e.step??'',e.level??'',e.category||'',e.kind||'',e.control||'',e.answer??'',e.expected??'',outcome[e.result]||e.result||'',e.support??'',e.stimulus||'',e.options||'',e.answerId||'',e.expectedId||'',e.id,e.language||'',e.result||''];
  head[19]=locale==='en'?'Language':'Idioma';head.push(locale==='en'?'Result code':locale==='pt-BR'?'Codigo de resultado':'Codigo de resultado');
  const sheets={[l[3]]:[[l[28]],[l[7],l[24],l[25],l[26],l[27]],...ids.map((id,i)=>{const x=r.filter(e=>e.activity===id);return[n[i],x.length,x.filter(e=>e.kind==='answer'&&e.result==='correct').length,x.filter(e=>e.kind==='answer'&&e.result==='incorrect').length,x.filter(e=>e.kind==='adult-outcome').length]})],[l[4]]:[head,...r.map(row)]};
  ids.forEach((id,i)=>sheets[n[i]]=[head,...r.filter(e=>e.activity===id).map(row)]);
  return sheets;
 }
 function download(locale){const bytes=window.makeOriginalXlsx(workbook(locale)),url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})),a=document.createElement('a');a.href=url;a.download='Talk-and-Play-Registro-'+new Date().toISOString().slice(0,10)+'.xlsx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 window.TalkPlayJournal={append,rows,workbook,download,session,labels:locale=>copy[locale]||copy.es,failed:()=>bad};
})();