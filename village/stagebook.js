import { languages } from './words.js';
import { soundRoom } from './soundroom.js';
const node = document.querySelector('#data');
const program = JSON.parse(node.textContent);
node.remove();
soundRoom(program, languages());
