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
 if(fromShell&&fromShell!==currentLanguage)setLanguage(fromShell);
 const activity=query.get('activity');
 if(['quiz','match','directions','expressive','actions'].includes(activity))showTab(activity);
 else showTab('home',false);
 sync();
 document.getElementById('language-select').addEventListener('change',sync);
})();
