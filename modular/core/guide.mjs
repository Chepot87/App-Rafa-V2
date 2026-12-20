// Static instructions only. No profile, note, response or storage access.
const labels = {
  es: ['Guíame', 'Listo'],
  en: ['Guide me', 'Done'],
  'pt-BR': ['Guia rápido', 'Entendi']
};
const topics = {
  landing: [
    ['Elige un espacio', 'Para jugar con un adulto, entra al espacio infantil.', 'Para registrar una sesión de prueba, elige el profesional.', 'Para ver tareas y resúmenes compartidos, entra al familiar.'],
    ['Choose a space', 'To play with an adult, open the child space.', 'To record a demo session, choose the professional space.', 'For assignments and shared summaries, open the family space.'],
    ['Escolha um espaço', 'Para brincar com um adulto, entre no espaço infantil.', 'Para registrar uma sessão de teste, escolha o profissional.', 'Para ver tarefas e resumos compartilhados, entre no familiar.']
  ],
  pro: [
    ['Tu primera sesión', 'En Pacientes, crea o elige un perfil ficticio.', 'Abre una sesión y registra cada intento.', 'Al finalizar, revisa el borrador antes de aprobarlo.'],
    ['Your first session', 'In Patients, create or select a demo profile.', 'Start a session and record each attempt.', 'When you finish, check the draft before approving it.'],
    ['Sua primeira sessão', 'Em Pacientes, crie ou escolha um perfil fictício.', 'Inicie uma sessão e registre cada tentativa.', 'Ao finalizar, confira o rascunho antes de aprová-lo.']
  ],
  patients: [
    ['Prepara el perfil', 'Busca el alias antes de añadir otro perfil.', 'Usa solo datos ficticios. Guarda los cambios.', 'Verifica el código del perfil antes de iniciar la sesión.'],
    ['Set up a profile', 'Look up the alias before adding another profile.', 'Use fictional details only. Save your changes.', 'Check the profile code before starting a session.'],
    ['Prepare o perfil', 'Procure o apelido antes de adicionar outro perfil.', 'Use apenas dados fictícios. Salve as alterações.', 'Confira o código do perfil antes de iniciar a sessão.']
  ],
  setup: [
    ['Prepara la sesión', 'Verifica el perfil ficticio.', 'Elige categoría, actividad y cantidad de imágenes. En Animales puedes elegir un grupo.', 'Comienza la actividad y acompaña al niño.'],
    ['Set up the session', 'Check the demo profile.', 'Choose a category, activity and number of pictures. In Animals you can choose a group.', 'Start the activity and stay with the child.'],
    ['Prepare a sessão', 'Confira o perfil fictício.', 'Escolha a categoria, a atividade e o número de imagens. Em Animais, você pode escolher um grupo.', 'Inicie a atividade e acompanhe a criança.']
  ],
  child: [
    ['Vamos a jugar', 'Mira las tarjetas con un adulto.', 'Toca tu respuesta. Puedes cambiarla.', 'Cuando termines, pasa la pantalla al adulto.'],
    ['Let’s play', 'Look at the cards with an adult.', 'Tap your choice. You can change it.', 'When you are ready, give the screen back to the adult.'],
    ['Vamos brincar', 'Veja os cartões com um adulto.', 'Toque na sua escolha. Você pode mudar de ideia.', 'Quando terminar, devolva a tela ao adulto.']
  ],
  record: [
    ['Confirma un intento', 'Verifica la selección o marca que no hubo respuesta.', 'Distingue las ayudas que ofreciste de las que se usaron.', 'Guarda y avanza o repite. Para terminar, elige «Guardar y ver resumen».'],
    ['Confirm an attempt', 'Check the choice or mark no response.', 'Separate the aids you offered from those actually used.', 'Save and continue or repeat. To finish, choose “Save and review”.'],
    ['Confirme uma tentativa', 'Confira a escolha ou marque que não houve resposta.', 'Separe as ajudas oferecidas das que foram usadas.', 'Salve e avance ou repita. Para encerrar, escolha “Salvar e ver resumo”.']
  ],
  review: [
    ['Elige cómo seguir', 'Revisa el intento registrado.', 'Repite para añadir un intento al mismo ejercicio o pasa al siguiente.', 'Finaliza la sesión para crear el borrador.'],
    ['Choose what comes next', 'Check the recorded attempt.', 'Repeat to add an attempt to the same exercise or move to the next one.', 'Finish the session to create the draft.'],
    ['Escolha como continuar', 'Confira a tentativa registrada.', 'Repita para adicionar uma tentativa ao mesmo exercício ou avance.', 'Finalize a sessão para criar o rascunho.']
  ],
  report: [
    ['Revisa la nota', 'Compara el borrador con los intentos. Una selección no demuestra que se dijo la palabra.', 'Corrige lo necesario y aprueba la nota. Si la editas, vuelve a revisarla.', 'Autoriza aparte el resumen familiar. La nota profesional queda fuera.'],
    ['Review the note', 'Check the draft against the attempts. A choice does not show that a word was spoken.', 'Correct and approve the note. Review it again after any edit.', 'Share the family summary separately. It excludes the professional note.'],
    ['Revise a nota', 'Compare o rascunho com as tentativas. Uma escolha não mostra que a palavra foi dita.', 'Corrija e aprove a nota. Após editar, revise de novo.', 'Autorize o resumo familiar separadamente. Ele não inclui a nota profissional.']
  ],
  history: [
    ['Antes de exportar', 'Verifica el perfil ficticio y el alcance del archivo.', 'Abre una sesión para revisar su nota.', 'El Excel acumulativo reúne la práctica y las sesiones aprobadas del perfil.'],
    ['Before exporting', 'Check the demo profile and the scope of the file.', 'Open a session to review its note.', 'The cumulative workbook combines practice and approved sessions for that profile.'],
    ['Antes de exportar', 'Confira o perfil fictício e o conteúdo do arquivo.', 'Abra uma sessão para revisar a nota.', 'O Excel acumulado reúne a prática e as sessões aprovadas do perfil.']
  ],
  family: [
    ['Práctica en casa', 'Elige el perfil ficticio correcto.', 'Abre una tarea disponible y practica en compañía. Puedes guardar una observación.', 'Aquí solo aparecen los resúmenes que el profesional decidió compartir.'],
    ['Home practice', 'Choose the right demo profile.', 'Open an available assignment and practice together. You can save a comment.', 'Only summaries shared by the professional appear here.'],
    ['Prática em casa', 'Escolha o perfil fictício correto.', 'Abra uma tarefa disponível e pratiquem juntos. Você pode salvar uma observação.', 'Aqui só aparecem os resumos que o profissional compartilhou.']
  ],
  play: [
    ['Juega en compañía', 'Busca a un adulto para jugar contigo.', 'Elijan un juego y una categoría.', 'Mira las tarjetas con calma. Pide ayuda cuando quieras.'],
    ['Play together', 'Find an adult to play with you.', 'Choose a game and a category together.', 'Take your time with the cards. Ask for help whenever you like.'],
    ['Vamos brincar juntos', 'Chame um adulto para brincar com você.', 'Escolham um jogo e uma categoria.', 'Veja os cartões com calma. Peça ajuda quando quiser.']
  ],
  activities: [
    ['Practiquen juntos', 'Elijan una actividad y lean la consigna.', 'Den tiempo para responder. Un adulto puede acompañar y anotar lo observado.', 'Para cambiar de juego, vuelvan al espacio infantil.'],
    ['Practice together', 'Pick an activity and read the prompt.', 'Allow time to respond. An adult can help and note what happened.', 'To switch games, return to the child space.'],
    ['Pratiquem juntos', 'Escolham uma atividade e leiam a instrução.', 'Deem tempo para responder. Um adulto pode ajudar e anotar o que observou.', 'Para trocar de jogo, voltem ao espaço infantil.']
  ],
  library: [
    ['Explora las palabras', 'Filtra por categoría.', 'Revisa las palabras antes de la sesión.', 'Para registrar intentos, inicia una sesión desde el perfil.'],
    ['Explore the words', 'Filter by category.', 'Check the words before the session.', 'To record attempts, start a session from a profile.'],
    ['Explore as palavras', 'Filtre por categoria.', 'Confira as palavras antes da sessão.', 'Para registrar tentativas, inicie uma sessão pelo perfil.']
  ]
};

const routes = {
  patientNew:'patients', patientEdit:'patients', detail:'patients',
  childHome:'play', childCategories:'play', animalMenu:'play', animalChoice:'play', practice:'play', practiceReport:'history'
};

export function guideFor(page, locale) {
  const key = Object.hasOwn(labels,locale) ? locale : 'es';
  const topic = Object.hasOwn(routes,page) ? routes[page] : page;
  const content = Object.hasOwn(topics,topic) ? topics[topic] : topics.landing;
  const [title,...steps] = content[['es','en','pt-BR'].indexOf(key)];
  const [label,done] = labels[key];
  return {label,title,steps,done};
}

export function installGuide(button, currentPage) {
  const doc=button?.ownerDocument;
  if (!doc || typeof HTMLDialogElement==='undefined') return ()=>{};
  const element=(tag,text)=>{
    const el=doc.createElement(tag);
    if (text) el.textContent=text;
    return el;
  };
  const dialog=element('dialog');
  if (typeof dialog.showModal!=='function') return ()=>{};
  dialog.className='tp-guide';
  dialog.setAttribute('aria-labelledby','guide-title');
  dialog.setAttribute('aria-describedby','guide-steps');
  dialog.dataset.guide='';
  const title=element('h2'),steps=element('ol'),done=element('button');
  title.id='guide-title';
  title.tabIndex=-1;
  steps.id='guide-steps';
  done.type='button';
  done.id='guide-done';
  dialog.append(title,steps,done);
  doc.body.append(dialog);
  const caption=element('span');
  button.append(caption);
  const content=()=>guideFor(currentPage(),doc.documentElement.lang);
  const sync=()=>{
    const {label}=content();
    caption.textContent=button.title=label;
    button.setAttribute('aria-label',label);
  };
  button.addEventListener('click',()=>{
    const copy=content();
    title.textContent=copy.title;
    steps.replaceChildren(...copy.steps.map(text=>element('li',text)));
    done.textContent=copy.done;
    dialog.showModal();
    title.focus();
    dialog.scrollTop=0;
  });
  done.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>button.focus({preventScroll:true}));
  sync();
  button.hidden=false;
  return sync;
}
