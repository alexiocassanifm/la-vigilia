import {
  filmRate,
  filmTime,
  printFrame,
  shutterFrame,
  cameraCuts,
  totalFrames,
  vignette,
} from './epilogue.js';
import { available, record, codec, geometry } from './cinematograph.js';
import { locale } from './words.js';
import { lines, partAt } from './phrasing.js';
import { prelude } from './origami.js';
import { pickup, atTheDesk } from './postroad.js';

const { floor, round, max, min } = Math;
const $ = (q) => document.querySelector(q);
const say = (it, en) => (locale() === 'en' ? en : it);
const selected = (element, flag) => element.setAttribute('aria-pressed', String(!!flag));
const focus = (element) => element.focus({ preventScroll: true });
const labels = {
  it: [
    'La stella sulla carta',
    'La buca delle lettere',
    'La postina',
    'Nora',
    'Di corsa',
    'Il trenino',
    'La Bottega',
    'La consegna',
    'Babbo Natale',
    'La tua letterina',
    'Accanto al fuoco',
    'Il disegno',
    'La domanda',
    'Il tuo desiderio',
  ],
  en: [
    'A star on paper',
    'The letter box',
    'The mail carrier',
    'Nora',
    'Along the lane',
    'The little train',
    'The workshop',
    'Special delivery',
    'Santa',
    'Your letter',
    'By the fireside',
    'The drawing',
    'A question',
    'Your wish',
  ],
};

export function titleForFrame(frame, bank, voice, lang) {
  const at = (frame + 0.5) / filmRate - prelude;
  const note = bank.piazza.Nora.got;
  if (at >= pickup && at < pickup + note.seconds) return note.text;
  const take = bank.takes[voice],
    t = at - atTheDesk;
  if (t >= 0 && t < take.seconds) return lines[lang][partAt(take, t)];
  return '';
}
export function lineBreaks(text, measure, width) {
  if (measure(text) <= width) return [text];
  const words = text.split(' '),
    rows = [];
  let line = '';
  for (const word of words) {
    const combined = line ? line + ' ' + word : word;
    if (line && measure(combined) > width) {
      rows.push(line);
      line = word;
    } else line = combined;
  }
  if (line) rows.push(line);
  if (rows.length === 2) {
    let best = Math.max(...rows.map(measure));
    for (let j = 1; j < words.length; j++) {
      const a = words.slice(0, j).join(' '),
        b = words.slice(j).join(' ');
      const widest = Math.max(measure(a), measure(b));
      if (widest <= best) {
        rows[0] = a;
        rows[1] = b;
        best = widest;
      }
    }
  }
  return rows;
}
function caption(context, text) {
  if (!text) return;
  const { width: w, height: h } = context.canvas;
  const tall = h > w;
  const px = round(min(w, h) * (tall ? 0.0475 : 0.042));
  const measure = (label) => context.measureText(label).width;
  context.save();
  context.font = '600 ' + px + 'px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const rows = lineBreaks(text, measure, tall ? w * 0.83 : w * 0.784);
  const length = max(...rows.map(measure)) + 1.22 * px;
  const line = px * 1.241,
    bar = line * rows.length + 0.611 * px;
  const y = h * (tall ? 0.842 : 0.928) - bar;
  context.fillStyle = 'rgba(6,14,21,.79)';
  context.beginPath();
  if (context.roundRect) context.roundRect((w - length) * 0.5, y, length, bar, 0.267 * px);
  else context.rect((w - length) * 0.5, y, length, bar);
  context.fill();
  context.fillStyle = '#fffbef';
  for (let j = 0; j < rows.length; j++)
    context.fillText(rows[j], 0.5 * w, y + bar * 0.5 + (j - (rows.length - 1) * 0.5) * line);
  context.restore();
}

export function projectionRoom({
  view,
  letters,
  voice,
  voices,
  postalCamera,
  audio,
  reels,
  open,
  restore,
}) {
  const cinema = $('#cinema'),
    poster = $('#rushes'),
    film = $('#screening'),
    trigger = $('#videoLetter');
  const options = $('#filmOptions'),
    work = $('#filmWork'),
    keepsake = $('#keepCopy');
  const action = $('#makeFilm'),
    interrupt = $('#stopFilm'),
    download = $('#keepFilm');
  const error = $('#printError'),
    instructions = $('#processing'),
    speaker = $('#reading'),
    listen = $('#hearVoice');
  const titles = $('#printSubs'),
    meter = $('#filmProgress');
  const shape = [...cinema.querySelectorAll('[data-orient]')],
    size = [...cinema.querySelectorAll('[data-height]')];
  const languageButtons = [...$('#cineLang').children];
  const profiles = new Map();
  let index = 0,
    portrait = false,
    quality = view.small ? 720 : 1080,
    controller = null;
  let stage = 'closed',
    output = null,
    sample = null,
    serial = 0,
    audition = 0;
  const catalog = (pixels, vertical) => profiles.get(pixels + ':' + vertical) || null;
  const canPrint = () => !!catalog(quality, portrait);
  async function connect() {
    if (!(await available())) return;
    for (const height of view.small ? [720, 1080] : [1080, 720, 2160]) {
      for (const tall of [false, true]) {
        const config = await codec(height, tall);
        if (config) profiles.set(height + ':' + tall, config);
      }
    }
    trigger.hidden = !profiles.size;
  }
  function release() {
    film.pause();
    film.removeAttribute('src');
    film.removeAttribute('poster');
    film.load();
    download.removeAttribute('href');
    if (output) URL.revokeObjectURL(output);
    output = null;
  }
  function stopVoice() {
    audition++;
    if (sample) {
      sample.stop();
      sample.disconnect();
      sample = null;
    }
    listen.classList.remove('playing');
    listen.querySelector('use').setAttribute('href', '#playIcon');
  }
  async function listenToVoice() {
    const playing = sample;
    stopVoice();
    if (playing || stage !== 'choose') return;
    const ticket = audition;
    try {
      await audio.start();
      const selected = voices().takes[index],
        buffer = await reels.get(selected);
      if (!audio.context || ticket !== audition || stage !== 'choose' || document.hidden) return;
      const ctx = audio.context,
        source = ctx.createBufferSource(),
        gain = ctx.createGain();
      const duration = min(selected.cues[2] - 0.047, buffer.duration);
      gain.gain.setValueAtTime(0.793, ctx.currentTime);
      gain.gain.setTargetAtTime(0, ctx.currentTime + duration - 0.116, 0.026);
      source.buffer = buffer;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        if (sample === source) {
          sample = null;
          stopVoice();
        }
      };
      sample = source;
      listen.classList.add('playing');
      listen.querySelector('use').setAttribute('href', '#pauseIcon');
      source.start(0, 0, duration);
    } catch {
      stopVoice();
    }
  }
  function spec() {
    const { width, height } = geometry(quality, portrait);
    $('#spec').textContent = width + ' × ' + height + '  ·  ' + filmTime + ' s  ·  MP4';
  }
  function panel(next) {
    stage = next;
    const active = next === 'working',
      finished = next === 'ready';
    document.body.classList.toggle('projecting', active || finished);
    cinema.classList.toggle('tall', portrait);
    cinema.classList.toggle('playing', finished);
    options.hidden = next !== 'choose';
    work.hidden = !active;
    keepsake.hidden = !finished;
    poster.hidden = finished;
    film.hidden = !finished;
    $('#cineLang').hidden = next !== 'choose';
    for (const b of languageButtons) b.disabled = next !== 'choose';
    error.hidden = true;
    instructions.textContent = active
      ? say(
          'Lascia aperta la scheda. Se passi a un’altra scheda, il lavoro si mette in pausa.',
          'Keep this tab open. Switching tabs pauses the film.',
        )
      : finished
        ? say(
            'Salva il file prima di uscire. Quando chiudi questa finestra il video si cancella.',
            'Save your file before leaving. Closing this window clears the film.',
          )
        : say(
            'Il video viene creato qui sul dispositivo. Il tuo disegno e la dedica compariranno nel film.',
            'Your device makes the film. Your drawing and message will appear in it.',
          );
    spec();
  }
  function refreshButtons() {
    const actual = size.map((button) => +button.dataset.height).filter((q) => catalog(q, portrait));
    if (!actual.length) {
      portrait = !portrait;
      return refreshButtons();
    }
    if (!canPrint()) quality = actual.includes(1080) ? 1080 : actual[0];
    for (const [i, button] of shape.entries()) {
      const tall = i === 1;
      button.disabled = !size.some((element) => catalog(+element.dataset.height, tall));
      selected(button, tall === portrait);
    }
    for (const button of size) {
      const q = +button.dataset.height;
      button.hidden = !catalog(q, portrait);
      selected(button, q === quality);
    }
    cinema.classList.toggle('tall', portrait);
    spec();
  }
  function copy(source) {
    const context = poster.getContext('2d', { alpha: false });
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, 0, 0, poster.width, poster.height);
  }
  async function camera(width, height, count, run) {
    const surface = document.createElement('canvas');
    surface.width = width;
    surface.height = height;
    const image = surface.getContext('2d', { alpha: false });
    const selectedVoice = index,
      bank = voices(),
      wish = letters.wish,
      lang = locale(),
      subtitles = titles.checked;
    const dt = 1 / (count * filmRate);
    view.inside.note(letters.plate());
    try {
      await view.exposeMovie({ width, height, count }, async (expose) => {
        await run((f) => {
          for (let i = 0; i < count; i++) {
            const scene = printFrame(
              shutterFrame(f, i, count),
              width / height,
              selectedVoice,
              bank,
              postalCamera,
              wish,
            );
            expose(scene, i, dt, image);
          }
          image.globalAlpha = 1;
          if (subtitles) caption(image, titleForFrame(f, bank, selectedVoice, lang));
          const fade = vignette(f);
          if (fade > 0) {
            image.globalAlpha = fade;
            image.fillStyle = '#04080e';
            image.fillRect(0, 0, width, height);
            image.globalAlpha = 1;
          }
          return surface;
        });
      });
    } finally {
      surface.width = surface.height = 1;
      view.inside.note(null);
      restore();
    }
  }
  async function proof() {
    if (stage !== 'choose') return;
    error.hidden = true;
    const ticket = ++serial;
    refreshButtons();
    action.disabled = true;
    const { width, height } = geometry(view.small ? 360 : 540, portrait);
    poster.width = width;
    poster.height = height;
    const cuts = cameraCuts(voices().takes[index]);
    const frame = round(cuts[11] * 0.57 + cuts[12] * 0.43);
    try {
      await camera(width, height, view.small ? 1 : 2, (paint) => copy(paint(frame)));
    } catch {
      error.textContent = say('Anteprima non disponibile. Riprova.', 'Preview unavailable. Try again.');
      error.hidden = false;
    } finally {
      if (stage === 'choose' && ticket === serial) action.disabled = !canPrint();
    }
  }
  function settings() {
    release();
    panel('choose');
    speaker.replaceChildren();
    voices().takes.forEach((take, i) => speaker.add(new Option(take.name, String(i))));
    speaker.selectedIndex = index;
    proof();
  }
  function show() {
    if (stage !== 'closed' || !profiles.size) return;
    index = voice();
    portrait = innerHeight > innerWidth;
    open('cinema');
    $('#panels').scrollTop = 0;
    settings();
  }
  function cancel() {
    if (controller) {
      interrupt.disabled = true;
      controller.abort();
    }
  }
  function leave() {
    if (stage === 'working') {
      cancel();
      return;
    }
    if (stage === 'closed') return;
    ++serial;
    release();
    stopVoice();
    stage = 'closed';
    poster.width = poster.height = 1;
    document.body.classList.remove('projecting');
    letters.complete();
    focus(trigger);
  }
  async function develop() {
    if (controller || stage !== 'choose' || action.disabled) return;
    const config = catalog(quality, portrait);
    if (!config) return;
    const lang = locale(),
      bank = voices(),
      cuts = cameraCuts(bank.takes[index]);
    const count = quality === 2160 ? 4 : view.small || quality <= 720 ? 1 : 2;
    stopVoice();
    controller = new AbortController();
    const { signal } = controller;
    film.poster = poster.toDataURL('image/jpeg', 0.9);
    panel('working');
    interrupt.disabled = false;
    meter.value = 0;
    $('#frameLabel').textContent = say('Musica e voci', 'Music and voices');
    $('#filmPercent').textContent = '0%';
    $('#filmTime').textContent = '0:00 / 0:45';
    focus(interrupt);
    try {
      const blob = await record({
        lang,
        config,
        signal,
        cuts,
        audio: reels.soundtrack(bank, index),
        source: (run) => camera(config.width, config.height, count, run),
        progress: (n, canvas) => {
          copy(canvas);
          meter.value = n;
          const shot = cuts.findLastIndex((i) => i < n);
          const title = labels[lang][shot];
          if ($('#frameLabel').textContent !== title) $('#frameLabel').textContent = title;
          $('#filmPercent').textContent = min(99, floor((n * 100) / totalFrames)) + '%';
          $('#filmTime').textContent = '0:' + String(floor(n / filmRate)).padStart(2, '0') + ' / 0:45';
        },
      });
      signal.throwIfAborted();
      output = URL.createObjectURL(blob);
      film.src = output;
      download.href = output;
      const name = say('Accanto-alla-stella', 'Beside-the-Star');
      const version = portrait ? say('-Verticale', '-Portrait') : '';
      download.download = name + version + '-' + quality + 'p.mp4';
      panel('ready');
      $('#filmCredit').textContent = say('Il tuo film è pronto.', 'Your film is ready.');
      $('#spec').textContent += '  ·  ' + (blob.size / 1000000).toFixed(1) + ' MB';
      focus(download);
    } catch (reason) {
      const stopped = signal.aborted;
      settings();
      if (!stopped) {
        error.textContent = say(
          'Il browser non è riuscito a creare il video. Prova a ridurre la risoluzione.',
          'The browser could not create the film. Try a lower resolution.',
        );
        error.hidden = false;
        console.warn('Film export', reason?.message || reason?.name);
      }
      focus(shape[Number(portrait)]);
    } finally {
      controller = null;
    }
  }
  shape.forEach(
    (button, j) =>
      (button.onclick = () => {
        portrait = !!j;
        proof();
      }),
  );
  size.forEach(
    (button) =>
      (button.onclick = () => {
        quality = +button.dataset.height;
        refreshButtons();
      }),
  );
  speaker.onchange = () => {
    stopVoice();
    index = +speaker.value;
    proof();
  };
  titles.onchange = proof;
  trigger.onclick = show;
  listen.onclick = listenToVoice;
  action.onclick = develop;
  interrupt.onclick = cancel;
  $('#newCut').onclick = () => {
    settings();
    focus(shape[Number(portrait)]);
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && stage !== 'closed') {
      stopVoice();
      film.pause();
    }
  });
  connect().catch(() => {
    trigger.hidden = true;
  });
  return {
    leave,
    get locked() {
      return stage === 'working';
    },
    language() {
      if (stage === 'choose') {
        stopVoice();
        index = voice();
        settings();
      }
    },
  };
}
