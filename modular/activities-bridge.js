// Integrate the unchanged original activity engine with a unified anonymous practice journal.
(function(){
 const query=new URLSearchParams(location.search),fromShell={'es':'es','en':'en','pt-BR':'pt'}[query.get('lang')];
 const J=window.TalkPlayJournal, shellLocale=()=>currentLanguage==='pt'?'pt-BR':currentLanguage;
 let runs={};const patient=J.patients().some(p=>p.id===query.get('patient'))?query.get('patient'):null;
 const newRun=k=>runs[k]=crypto.randomUUID();
 const currentKind=()=>activeTab==='home'?'navigation':activeTab;
 const catOf=id=>categories.find(c=>c.items.some(i=>i.id===id));
 const categoryOf=items=>[...new Set(items.map(i=>catOf(i.id)?.name).filter(Boolean))].join(' | ');
 const log=(kind,row)=>J.append({activity:kind,run:runs[kind]||'',language:shellLocale(),patient,context:'practice',...row});
 const start=(k,level='',category='')=>{clearNote();newRun(k);log(k,{kind:'start',level,category})};
 const context=()=>{
  let k=currentKind(),x={activity:k,run:runs[k]||'',language:shellLocale(),patient,context:'practice'};
  if(k==='flashcards'&&currentCat)Object.assign(x,{exercise:fcIndex+1,category:currentCat.name,stimulus:currentCat.items[fcIndex]?.word});
  if(k==='quiz'&&quizQuestions[quizIndex])Object.assign(x,{exercise:quizIndex+1,category:quizQuestions[quizIndex].mainCat});
  if(k==='match'&&matchQuestions[matchIndex])Object.assign(x,{exercise:matchIndex+1,stimulus:matchQuestions[matchIndex].item.word,category:matchQuestions[matchIndex].options.find(o=>o.id===matchQuestions[matchIndex].correctId)?.name});
  if(k==='directions')Object.assign(x,{exercise:directionIndex+1,step:directionStepIndex+1,level:directionsLevel,category:catOf(directionsQuestions[directionIndex]?.sequence[directionStepIndex]?.id)?.name||''});
  if(k==='expressive')Object.assign(x,expressiveContext());
  if(k==='actions')Object.assign(x,{exercise:actionState.index+1,level:actionState.level,stimulus:actionState.questions[actionState.index]?.[1]});
  return x;
 };
 // Optional, adult-entered fictional comments. Immutable annotation events are
 // joined to the exact original response/view in the cumulative export.
 let noteTarget=null,notePanel=null,noteInput=null,noteSaved=null,noteMessage=null;
 const noteCopy=()=>({
  es:['Comentario del adulto (opcional)','Escribe una observación ficticia','Guardar comentario','Comentario guardado','Comentario pendiente de guardado. Exporta antes de salir.','No se pudo guardar. Copia el comentario antes de salir.','Comentarios guardados'],
  en:['Adult comment (optional)','Enter a fictional observation','Save comment','Comment saved','Comment pending storage. Export before leaving.','Could not save. Copy the comment before leaving.','Saved comments'],
  'pt-BR':['Comentário do adulto (opcional)','Escreva uma observação fictícia','Salvar comentário','Comentário salvo','Comentário pendente. Exporte antes de sair.','Não foi possível salvar. Copie o comentário antes de sair.','Comentários salvos']
 })[shellLocale()];
 function displaySaved(){if(!noteSaved||!noteTarget)return;const row=J.rows().find(r=>r.source==='original'&&r.id===noteTarget.id&&r.patient===noteTarget.patient);noteSaved.textContent=row?.observation?noteCopy()[6]+': '+row.observation:'';noteSaved.hidden=!row?.observation}
 function saveDraft(){const text=noteInput?.value?.trim();if(!text||!noteTarget)return true;try{const saved=J.observe(noteTarget.id,text);if(!saved)throw Error('Stale journal');noteInput.value='';displaySaved();noteMessage.textContent=J.failed()?noteCopy()[4]:noteCopy()[3];refresh();return true}catch{if(noteMessage)noteMessage.textContent=noteCopy()[5];return false}}
 function clearNote(){if(!saveDraft())return false;notePanel?.remove?.();noteTarget=notePanel=noteInput=noteSaved=noteMessage=null;return true}
 function showNote(row){
  if(!row||!clearNote())return;
  const anchor=document.getElementById(({flashcards:'flashcard',quiz:'q-feedback',match:'m-feedback',directions:'d-feedback',expressive:'e-feedback',actions:'action-feedback'})[row.activity]);if(!anchor)return;
  const c=noteCopy();noteTarget=row;notePanel=document.createElement('div');notePanel.className='response-note';notePanel.id='response-note';
  const label=document.createElement('label');label.setAttribute('for','response-note-input');label.textContent=c[0];
  noteInput=document.createElement('textarea');noteInput.id='response-note-input';noteInput.rows=2;noteInput.maxLength=2000;noteInput.placeholder=c[1];noteInput.autocomplete='off';
  const save=document.createElement('button');save.type='button';save.id='response-note-save';save.className='secondary-btn';save.textContent=c[2];save.addEventListener('click',()=>saveDraft());
  noteSaved=document.createElement('p');noteSaved.className='response-note-saved';noteSaved.hidden=true;noteMessage=document.createElement('p');noteMessage.setAttribute('role','status');noteMessage.className='response-note-status';
  notePanel.append(label,noteInput,save,noteSaved,noteMessage);anchor.after(notePanel);displaySaved();
 }
 // Capture saves before controls change question/step or leave the page.
 window.addEventListener('pagehide',()=>saveDraft());
 window.addEventListener('beforeunload',e=>{if(noteInput?.value?.trim()&&!saveDraft()){e.preventDefault();e.returnValue=''}});
 const status=document.createElement('p');status.setAttribute('role','status');status.className='practice-export';document.querySelector('.main-content').after(status);
 function refresh(){const failed=J.failed();status.textContent=failed?J.labels(shellLocale())[2]:'';status.hidden=!failed}
 const groupLink=document.createElement('a');
 groupLink.id='animal-groups';
 groupLink.hidden=true;
 document.querySelector('#screen-flashcards .screen-top').after(groupLink);
 function sync(){document.title='Talk and Play';const language=shellLocale();document.documentElement.lang=language;const skip=document.getElementById('skip-link');if(skip)skip.textContent=({es:'Saltar al contenido',en:'Skip to content','pt-BR':'Ir para o conte\u00fado'})[language];const content=document.querySelector('.main-content');content?.setAttribute('id','activity-content');content?.setAttribute('tabindex','-1');if(skip)skip.onclick=e=>{e.preventDefault();content?.focus?.();content?.scrollIntoView?.({block:'start'})};try{localStorage.setItem('talk-play-modular-language-v1',language)}catch{}const label={'es':'Volver a las actividades','en':'Back to activities','pt-BR':'Voltar \u00e0s atividades'}[language];const url='modular/index.html?portal=child&lang='+encodeURIComponent(language)+'&patient='+encodeURIComponent(patient||'');document.getElementById('portal-back').textContent=label;document.getElementById('portal-back').href=url;document.getElementById('portal-home').href=url;
  groupLink.href=url+'&category=animals';
  groupLink.textContent=({es:'Jugar por grupos de animales',en:'Play by animal group','pt-BR':'Jogar por grupo de animais'})[language];
  refresh()}
 // Capture actual controls separately from assessed responses.
 document.addEventListener('click',e=>{
  const b=e.target.closest('button,a,summary');if(!b||b.disabled||b.closest('[data-guide]')||b.id==='skip-link')return;
  if(b.closest?.('.response-note'))return;if(!saveDraft()){e.preventDefault();e.stopImmediatePropagation();return}
  const ctx=context(),before=actionState?.support,choice=b.closest('#action-support .action-choice');
  J.append({...ctx,kind:'control',control:b.id||b.getAttribute('onclick')||b.className||b.tagName,answer:(b.getAttribute('aria-label')||b.textContent||'').trim().slice(0,180)});
  queueMicrotask(()=>{if(ctx.activity==='actions'&&actionState.support>before)J.append({...ctx,kind:'support',support:actionState.support===2?'model':'cue'});if(choice&&b.getAttribute('aria-pressed')==='true')J.append({...ctx,kind:'assisted-choice',answer:b.textContent.trim(),support:'cue'});refresh()});
 },true);
 document.addEventListener('change',e=>{if(e.target.id==='language-select'&&!saveDraft()){e.stopImmediatePropagation();return}if(e.target.matches('select'))J.append({...context(),kind:'setting',control:e.target.id,answer:e.target.value});queueMicrotask(refresh)},true);
 const open=openFlashcards;openFlashcards=function(id){const c=categories.find(c=>c.id===id);if(c)start('flashcards','',c.name);open(id)};
 const def=openDefaultFlashcards;openDefaultFlashcards=function(){if(!runs.flashcards)start('flashcards','',currentCat?.name||categories[0].name);def()};
 const rf=renderFlashcard;renderFlashcard=function(){rf();groupLink.hidden=currentCat?.id!=='animales';const i=currentCat?.items[fcIndex];if(i)showNote(log('flashcards',{kind:'view',exercise:fcIndex+1,category:currentCat.name,stimulus:i.word,answerId:i.id}))};
 const prev=fcPrev;fcPrev=function(){prev();refresh()};
 const next=fcNext;fcNext=function(){if(currentCat&&fcIndex===currentCat.items.length-1)log('flashcards',{kind:'complete',exercise:fcIndex+1,category:currentCat.name});next();refresh()};
 const bq=buildQuiz;buildQuiz=function(){start('quiz');bq()};
 const bm=buildMatch;buildMatch=function(){start('match');bm()};
 const qa=selectAnswer;selectAnswer=function(index){const q=quizQuestions[quizIndex];if(!q||quizAnswered||!Number.isInteger(index)||!q.options[index])return;const i=q.options[index],v=q.options[q.correctIndex];qa(index);if(quizAnswered)showNote(log('quiz',{kind:'answer',exercise:quizIndex+1,category:q.mainCat,answer:i.word,expected:v.word,answerId:i.id,expectedId:v.id,result:index===q.correctIndex?'correct':'incorrect',options:q.options.map(x=>x.word).join(' | ')}))};
 const ma=selectMatchAnswer;selectMatchAnswer=function(id){const q=matchQuestions[matchIndex],i=q?.options.find(o=>o.id===id);if(!q||matchAnswered||!i)return;const v=q.options.find(o=>o.id===q.correctId);ma(id);if(matchAnswered)showNote(log('match',{kind:'answer',exercise:matchIndex+1,category:v.name,stimulus:q.item.word,answer:i.name,expected:v.name,answerId:id,expectedId:q.correctId,result:id===q.correctId?'correct':'incorrect',options:q.options.map(o=>o.name).join(' | ')}))};
 const sd=startDirections;startDirections=function(level){start('directions',level);sd(level)};
 const da=selectDirectionItem;selectDirectionItem=function(index){const q=directionsQuestions[directionIndex],i=q?.options[index],v=q?.sequence[directionStepIndex];if(activeTab!=='directions'||directionAnswered||!i||!v||!Number.isInteger(index))return;const step=directionStepIndex+1;da(index);showNote(log('directions',{kind:'answer',exercise:directionIndex+1,step,level:directionsLevel,category:catOf(v.id)?.name||'',stimulus:directionInstruction(q.sequence),answer:i.word,expected:v.word,answerId:i.id,expectedId:v.id,result:i.id===v.id?'correct':'incorrect',support:directionHadSupport?'retry':'',options:q.options.map(o=>o.word).join(' | ')}));if(directionAnswered)log('directions',{kind:'exercise-complete',exercise:directionIndex+1,level:directionsLevel,result:directionHadSupport?'with-support':'first-try'})};
 const se=startExpressive;startExpressive=function(level){start('expressive',level);se(level)};
 function expressiveContext(){const q=expressiveQuestions[expressiveIndex];const items=q?.items||[q?.item].filter(Boolean);return {exercise:expressiveIndex+1,level:expressiveLevel,category:categoryOf(items),stimulus:items.map(i=>i.word).join(' | '),expectedId:items.map(i=>i.id).join(' | ')}}
 const sh=showExpressiveSupport;showExpressiveSupport=function(){if(!expressiveQuestions[expressiveIndex]||expressiveAnswered||expressiveSupportShown)return;sh();log('expressive',{...expressiveContext(),kind:'support',support:'model-or-cue'})};
 const eo=recordExpressiveOutcome;recordExpressiveOutcome=function(outcome){if(activeTab!=='expressive'||expressiveAnswered||!expressiveQuestions[expressiveIndex]||!['independent','cue','model','practice'].includes(outcome))return;const c=expressiveContext(),actual=expressiveSupportShown&&outcome==='independent'?'cue':outcome;eo(outcome);if(expressiveAnswered)showNote(log('expressive',{...c,kind:'adult-outcome',answer:outcome,result:actual,support:expressiveSupportShown?'shown':'none'}))};
 const sa=startActions;startActions=function(level){start('actions',level,actionState.scene);sa(level)};
 const ao=recordActionOutcome;recordActionOutcome=function(outcome){const s=actionState,q=s.questions[s.index];if(activeTab!=='actions'||s.answered||!q||![0,1,2,3].includes(outcome))return;const modes=['independent','cue','model','practice'],actual=outcome===3?3:Math.max(outcome,s.support);ao(outcome);if(s.answered)showNote(log('actions',{kind:'adult-outcome',exercise:s.index+1,level:s.level,category:s.scene,stimulus:q[1],expectedId:q[0],answer:modes[outcome],result:modes[actual],support:['none','cue','model'][s.support]}))};
 function finishHook(k,fn,getIndex,getTotal){return function(){if(!clearNote())return;const n=getIndex(),total=getTotal();fn();if(n<total&&getIndex()===total)log(k,{kind:'complete',exercise:total});refresh()}}
 nextQuestion=finishHook('quiz',nextQuestion,()=>quizIndex,()=>quizQuestions.length);
 nextMatchQuestion=finishHook('match',nextMatchQuestion,()=>matchIndex,()=>matchQuestions.length);
 nextDirectionQuestion=finishHook('directions',nextDirectionQuestion,()=>directionIndex,()=>directionsQuestions.length);
 nextExpressiveQuestion=finishHook('expressive',nextExpressiveQuestion,()=>expressiveIndex,()=>expressiveQuestions.length);
 nextAction=finishHook('actions',nextAction,()=>actionState.index,()=>actionState.questions.length);
 // Visual assessment stimuli must not announce the target as a word.
 const neutral=(es,en,pt)=>({es,en,'pt-BR':pt}[shellLocale()]);
 function visualOnly(node,label){node.setAttribute('aria-label',label);node.querySelectorAll('img,svg,.direction-visual,.expressive-visual').forEach(el=>{el.setAttribute('aria-hidden','true');if(el.tagName==='IMG')el.alt=''})}
 const rd=renderDirectionQuestion;renderDirectionQuestion=function(...args){rd(...args);document.querySelectorAll('#d-options button').forEach((b,i)=>visualOnly(b,neutral('Opcion visual ','Visual option ','Opcao visual ')+(i+1)))};
 const re=renderExpressiveQuestion;renderExpressiveQuestion=function(...args){re(...args);if(expressiveLevel==='name')document.querySelectorAll('.expressive-visual-card').forEach((b,i)=>{b.setAttribute('role','img');visualOnly(b,neutral('Imagen para nombrar','Image to name','Imagem para nomear'))})};
 const ra=renderActionQuestion;renderActionQuestion=function(...args){ra(...args);document.querySelectorAll('.action-scene').forEach(img=>{img.alt=neutral('Escena visual para describir','Visual scene to describe','Cena visual para descrever')})};
 const tab=showTab;showTab=function(...args){if(args[0]!==activeTab&&!clearNote())return;tab(...args);refresh()};
 const lang=setLanguage;setLanguage=function(...args){if(!clearNote())return;runs={};lang(...args);sync()};
 if(fromShell&&fromShell!==currentLanguage)setLanguage(fromShell);
 const activity=query.get('activity');if(['quiz','match','directions','expressive','actions'].includes(activity))showTab(activity);else showTab('home',false);
 log('navigation',{kind:'open',control:'activity-page',answer:activity||'home'});sync();
 document.getElementById('language-select').addEventListener('change',sync);
})();