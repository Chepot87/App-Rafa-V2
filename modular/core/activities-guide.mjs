import {installGuide} from './guide.mjs';

const syncGuide=installGuide(document.getElementById('guide-open'),()=> 'activities');
document.getElementById('language-select').addEventListener('change',syncGuide);
