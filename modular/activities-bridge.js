// Use the original activity engine unchanged; synchronize the preview shell language.
(function(){
 const query=new URLSearchParams(location.search);
 const requested=query.get('lang');
 const fromShell={'es':'es','en':'en','pt-BR':'pt'}[requested];
 const shellLocale=()=>currentLanguage==='pt'?'pt-BR':currentLanguage;
 function sync(){
  document.title='Talk and Play';
  const language=shellLocale();
  try{localStorage.setItem('talk-play-modular-language-v1',language)}catch{}
  const label={'es':'Volver a las actividades','en':'Back to activities','pt-BR':'Voltar às atividades'}[language];
  const url='modular/index.html?portal=child&lang='+encodeURIComponent(language);
  document.getElementById('portal-back').textContent=label;
  document.getElementById('portal-back').href=url;
  document.getElementById('portal-home').href=url;
 }

// Anonymous practice events, isolated from clinical records.
 const historyKey='talk-play-original-practice-v1';
 let history=[],storageOk=true;
 try{const raw=localStorage.getItem(historyKey);history=raw?JSON.parse(raw):[];if(!Array.isArray(history))throw Error('Invalid history')}catch{history=[];storageOk=false}
 let runs={};
 const now=()=>new Date().toISOString();
 const newRun=kind=>runs[kind]={id:crypto.randomUUID(),kind,started:now()};
 const saveEvent=(kind,row)=>{
  const run=runs[kind]||newRun(kind);
  history.push({run:run.id,activity:kind,started:run.started,date:now(),language:shellLocale(),...row});
  if(storageOk)try{localStorage.setItem(historyKey,JSON.stringify(history))}catch{storageOk=false}
  refreshExport();
 };
 const labels={
  es:['Exportar Excel','Registro guardado en este dispositivo.','No se pudo guardar. Descarga Excel antes de salir.','Datos ficticios de pr\u00e1ctica','Ejercicio','Fecha','Idioma','Actividad','Respuesta','Esperada','Resultado','Aciertos','Errores','Correcto','Incorrecto','Quiz','Empareja','Resumen','Respuestas'],
  en:['Export Excel','Saved on this device.','Could not save. Download Excel before leaving.','Fictional practice data','Exercise','Date','Language','Activity','Answer','Expected','Result','Correct','Incorrect','Correct','Incorrect','Quiz','Match','Summary','Responses'],
  'pt-BR':['Exportar Excel','Registro salvo neste dispositivo.','N\u00e3o foi poss\u00edvel salvar. Baixe o Excel antes de sair.','Dados fict\u00edcios de pr\u00e1tica','Exerc\u00edcio','Data','Idioma','Atividade','Resposta','Esperada','Resultado','Acertos','Erros','Correto','Incorreto','Quiz','Associe','Resumo','Respostas']
 };
 const exportPanel=document.createElement('div');exportPanel.className='practice-export';exportPanel.hidden=true;exportPanel.innerHTML='<button type="button" class="secondary-btn" id="original-export"></button><small role="status" id="original-save-status"></small>';
 document.querySelector('.main-content').after(exportPanel);
 const exportBtn=exportPanel.querySelector('button'),exportStatus=exportPanel.querySelector('small');
 function refreshExport(){
  const l=labels[shellLocale()],run=runs[activeTab],rows=history.filter(r=>r.run===run?.id);
  exportPanel.hidden=!rows.length;exportBtn.textContent=l[0];exportStatus.textContent=rows.length?(storageOk?l[1]:l[2]):'';
 }
 exportBtn.addEventListener('click',()=>{
  const l=labels[shellLocale()],run=runs[activeTab],rows=history.filter(r=>r.run===run?.id);
  if(!rows.length)return;
  const detail=[[l[4],l[5],l[6],l[7],l[8],l[9],l[10],'answer_id','expected_id','run_id'],...rows.map(r=>[r.exercise,r.date,r.language,r.activity==='quiz'?l[15]:l[16],r.answer,r.expected,r.correct?l[13]:l[14],r.answerId,r.expectedId,r.run])];
  const summary=[[l[3]],[l[7],run.kind==='quiz'?l[15]:l[16]],[l[11],rows.filter(r=>r.correct).length],[l[12],rows.filter(r=>!r.correct).length]];
  const bytes=window.makeOriginalXlsx({[l[17]]:summary,[l[18]]:detail});
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const a=document.createElement('a');a.href=url;a.download='Talk-and-Play-'+run.kind+'-'+run.id+'.xlsx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
 const originalBuildQuiz=buildQuiz;buildQuiz=function(){newRun('quiz');originalBuildQuiz();refreshExport()};
 const originalBuildMatch=buildMatch;buildMatch=function(){newRun('match');originalBuildMatch();refreshExport()};
 const originalQuizAnswer=selectAnswer;selectAnswer=function(index){
  const q=quizQuestions[quizIndex];if(!q||quizAnswered||!Number.isInteger(index)||!q.options[index])return;
  const selected=q.options[index],expected=q.options[q.correctIndex];
  originalQuizAnswer(index);if(quizAnswered)saveEvent('quiz',{exercise:quizIndex+1,answer:selected.word,expected:expected.word,answerId:selected.id,expectedId:expected.id,correct:index===q.correctIndex});
 };
 const originalMatchAnswer=selectMatchAnswer;selectMatchAnswer=function(id){
  const q=matchQuestions[matchIndex],selected=q?.options.find(o=>o.id===id);if(!q||matchAnswered||!selected)return;
  const expected=q.options.find(o=>o.id===q.correctId);
  originalMatchAnswer(id);if(matchAnswered)saveEvent('match',{exercise:matchIndex+1,answer:selected.name,expected:expected.name,answerId:id,expectedId:q.correctId,correct:id===q.correctId});
 };
 const originalShowTab=showTab;showTab=function(...args){originalShowTab(...args);refreshExport()};
 const originalSetLanguage=setLanguage;setLanguage=function(...args){runs={};originalSetLanguage(...args);refreshExport()};

 if(fromShell&&fromShell!==currentLanguage)setLanguage(fromShell);
 const activity=query.get('activity');
 if(['quiz','match','directions','expressive','actions'].includes(activity))showTab(activity);
 else showTab('home',false);
 sync();
 document.getElementById('language-select').addEventListener('change',sync);
})();
