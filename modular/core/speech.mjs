// Browser speech adapter; demo pronunciation only, not a clinical model.
export function speakCatalogWord(id,locale,catalog,api=globalThis){
 const synth=api.speechSynthesis,Utterance=api.SpeechSynthesisUtterance;
 const item=catalog.find(i=>i.id===id),lang={'es':'es-US','en':'en-US','pt-BR':'pt-BR'}[locale];
 if(!synth||!Utterance||!item||!lang||!item.labels[locale])return false;
 try{const u=new Utterance(item.labels[locale]);u.lang=lang;u.rate=0.85;synth.cancel();synth.speak(u);return true}catch{return false}
}
