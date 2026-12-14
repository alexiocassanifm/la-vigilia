import { locale, translate as tr } from './words.js';
import { lines, partAt, sentenceStart } from './phrasing.js';

const title = {
  first: 'Il primo incontro',
  back: 'Un nuovo incontro',
  snow: 'I fiocchi di neve',
  wish: 'La letterina',
  reply: 'La risposta',
  bag: 'La borsa dei desideri',
  eve: 'Gli auguri',
  onway: 'La raccolta della posta',
  got: 'La lettera in borsa',
  sent: 'La consegna',
  hello: 'Un saluto',
  lights: 'I lampioni',
  path: 'La strada',
  oven: 'Il profumo dei biscotti',
  tree: 'La stella sull’albero',
  moon: 'La luna',
};
const portraits = {
  Santa: ['Babbo Natale', 'La voce del Natale', 'Babbo Natale saluta dal banco della Bottega'],
  Timo: ['Timo', 'Il lampionaio', 'Timo saluta con la lanterna'],
  Nora: ['Nora', 'La postina', 'Nora saluta davanti alle Poste'],
};
const two = (n) => String(n).padStart(2, '0');
const clock = (n) => Math.floor(n / 60) + ':' + (n % 60).toFixed(1).padStart(4, '0');

export function soundRoom(library, language, unavailable = false) {
  document.body.className = 'simpleView';
  const pane = document.getElementById('acoustic');
  const find = (q) => pane.querySelector(q);
  const sound = find('audio'),
    seek = find('input'),
    line = find('.verse'),
    play = find('#auditionPlay');
  const selector = find('select'),
    roles = [...pane.querySelectorAll('[data-actor]')],
    buttons = [...pane.querySelectorAll('.choices button')];
  const selected = { Santa: 0, Timo: 0, Nora: 0 };
  let actor = 'Santa',
    clip,
    revision = 0,
    frame = 0;
  pane.hidden = false;
  find('.device').hidden = !unavailable;
  const bank = () => library.voices[locale()];
  const names = (who) => Object.keys(library.voices.it.piazza[who]);
  function track() {
    const i = selected[actor];
    return actor === 'Santa' ? bank().takes[i] : bank().piazza[actor][names(actor)[i]];
  }
  function paint() {
    cancelAnimationFrame(frame);
    const t = sound.currentTime || 0;
    const length = clip.seconds;
    const value = Math.min(t / length, 1);
    seek.value = Math.round(value * 1000);
    seek.style.setProperty('--pos', value * 100 + '%');
    seek.setAttribute('aria-valuetext', clock(t) + ' / ' + clock(length));
    find('#elapsed').textContent = clock(t);
    find('#length').textContent = clock(length);
    const words = actor === 'Santa' ? lines[locale()][partAt(clip, t)] : clip.text;
    if (line.textContent !== words) line.textContent = words;
    const playing = !sound.paused && !sound.ended;
    const icon = playing ? '#pauseIcon' : sound.ended ? '#again' : '#playIcon';
    if (play.dataset.icon !== icon) {
      play.querySelector('use').setAttribute('href', icon);
      play.dataset.icon = icon;
    }
    play.setAttribute('aria-label', tr(playing ? 'Pausa' : sound.ended ? 'Riascolta' : 'Riproduci'));
    if (playing) frame = requestAnimationFrame(paint);
  }
  function begin() {
    const token = revision;
    sound.play().catch(() => {
      if (token === revision) line.textContent = tr('Premi il tasto di riproduzione per ascoltare.');
    });
  }
  function show(who, index, autoplay = true, offset = 0) {
    sound.pause();
    revision++;
    actor = who;
    const santa = actor === 'Santa';
    const keys = santa ? [] : names(actor);
    const n = santa ? buttons.length : keys.length;
    selected[actor] = (index + n) % n;
    const i = selected[actor];
    clip = track();
    roles.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.actor === actor)));
    const [name, job, alt] = portraits[actor].map((w) => tr(w));
    find('h2').textContent = name;
    find('#profession').textContent = job;
    const picture = library.pictures[santa ? 'santa' : actor.toLowerCase() + '.' + locale()];
    const photo = find('img');
    if (photo.getAttribute('src') !== picture) photo.src = picture;
    photo.alt = alt;
    find('.choices').hidden = !santa;
    find('.cueChoice').hidden = santa;
    if (santa) {
      buttons.forEach((b, j) => {
        b.textContent = bank().takes[j].name;
        b.setAttribute('aria-pressed', String(j === i));
      });
    } else {
      find('#cueNumber').textContent = two(i + 1) + ' / ' + two(keys.length);
      selector.replaceChildren(...keys.map((key, k) => new Option(tr(title[key]), String(k))));
      selector.value = String(i);
    }
    const provider = locale() === 'it' ? 'OpenAI.fm' : santa && i > 0 ? 'Qwen3-TTS' : 'ElevenLabs';
    find('#recordCredit').textContent = tr('Voci IA preregistrate') + ' · ' + provider;
    sound.src = 'data:audio/mpeg;base64,' + (santa ? clip.src : clip.clip);
    sound.setAttribute('aria-label', name + ' · ' + (santa ? clip.name : tr(title[keys[i]])));
    if (offset > 0 && offset < clip.seconds) sound.currentTime = offset;
    paint();
    if (autoplay) begin();
  }
  function toggle() {
    if (sound.paused || sound.ended) begin();
    else sound.pause();
  }
  function step(d) {
    show(actor, selected[actor] + d);
  }
  play.onclick = toggle;
  find('#previous').onclick = () => step(-1);
  find('#next').onclick = () => step(1);
  selector.onchange = () => show(actor, +selector.value);
  roles.forEach((b) => (b.onclick = () => show(b.dataset.actor, selected[b.dataset.actor])));
  buttons.forEach((b, i) => (b.onclick = () => show('Santa', i)));
  for (const name of ['playing', 'pause', 'timeupdate', 'seeked', 'ended', 'loadedmetadata'])
    sound.addEventListener(name, paint);
  seek.oninput = () => {
    sound.currentTime = clip.seconds * (Number(seek.value) / 1000);
    paint();
  };
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.target.matches?.('input,select')) return;
    if (e.code === 'Space' && !e.target.closest?.('button')) {
      e.preventDefault();
      toggle();
    }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault();
      step(e.code === 'ArrowLeft' ? -1 : 1);
    }
  });
  language.onChange(() => {
    const next = track();
    const from = actor === 'Santa' ? sentenceStart(clip, next, sound.currentTime) : 0;
    show(actor, selected[actor], !sound.paused && !sound.ended, from);
  });
  show('Santa', 0, false);
}
