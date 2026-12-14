import { bytes, clamp } from './engine.js';
import { translate as tr, locale } from './words.js';
import { lines, speechAt, sentenceStart } from './santa.js';

const $ = (q) => document.querySelector(q);
const { max, min } = Math;
export function listening(takes, audio) {
  const picker = $('#listen'),
    line = $('#caption'),
    button = $('#toggleTalk'),
    slider = $('#progress'),
    options = [...picker.querySelectorAll('[data-voice]')];
  let index = 0,
    mode = 'idle',
    generation = 0,
    offset = 0,
    origin = 0,
    source = null,
    playingOnReturn = false;
  const buffers = new Map();
  function labelVoices() {
    options.forEach((b, i) => {
      const name = takes[i].name;
      b.dataset.voice = name;
      b.querySelector('span').textContent = name;
      b.title = name + ' (' + (i + 1) + ')';
    });
  }
  labelVoices();
  function current() {
    if (mode === 'playing') return min(takes[index].seconds, max(0, audio.context.currentTime - origin));
    return offset;
  }
  function paint() {
    const running = mode === 'playing' || mode === 'loading';
    const label = running ? 'Pausa' : mode === 'finished' ? 'Riascolta' : 'Riprendi';
    button.setAttribute('aria-label', tr(label));
    button.title = tr(label) + ' (' + tr('Spazio') + ')';
    button.querySelector('use').setAttribute('href', running ? '#pauseIcon' : '#playIcon');
    options.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    picker.dataset.state = mode;
  }
  function stop() {
    generation++;
    if (source) {
      source.onended = null;
      try {
        source.stop();
      } catch {}
      source.disconnect();
      source = null;
    }
  }
  function pause() {
    offset = current();
    stop();
    mode = 'paused';
    paint();
  }
  function play(i, from = 0) {
    stop();
    const id = generation,
      track = takes[i];
    index = i;
    offset = clamp(from, 0, takes[i].seconds);
    mode = 'loading';
    paint();
    audio
      .start()
      .then(async () => {
        if (id !== generation) return;
        const ctx = audio.context;
        if (!ctx) throw Error('Missing audio output');
        if (ctx.state !== 'running') await ctx.resume();
        if (id !== generation) return;
        if (!buffers.has(track)) buffers.set(track, ctx.decodeAudioData(bytes(track.src).buffer.slice(0)));
        const buffer = await buffers.get(track);
        if (id !== generation) return;
        const node = ctx.createBufferSource();
        node.buffer = buffer;
        node.connect(audio.speech);
        node.onended = () => {
          if (id !== generation) return;
          offset = takes[i].seconds;
          mode = 'finished';
          source = null;
          node.disconnect();
          paint();
        };
        source = node;
        const start = ctx.currentTime + 0.025;
        origin = start - offset;
        mode = 'playing';
        node.start(start, offset);
        paint();
      })
      .catch(() => {
        if (id !== generation) return;
        buffers.delete(track);
        mode = 'blocked';
        paint();
      });
  }
  function language(next) {
    if (next === takes) return;
    const from = sentenceStart(takes[index], next[index], current());
    const running = mode === 'playing' || mode === 'loading';
    stop();
    takes = next;
    labelVoices();
    offset = mode === 'finished' ? takes[index].seconds : from;
    if (running) play(index, offset >= takes[index].seconds ? 0 : offset);
    paint();
    render();
  }
  function select(i) {
    if (i < 0 || i >= takes.length) return;
    const moment = speechAt(takes[index], current());
    const from = i !== index && mode === 'playing' && moment ? takes[i].cues[moment.part] : 0;
    play(i, from);
  }
  function toggle() {
    if (mode === 'playing' || mode === 'loading') pause();
    else play(index, mode === 'finished' ? 0 : offset);
  }
  function render() {
    const sec = current(),
      take = takes[index],
      act = speechAt(take, sec);
    let caption = '';
    if (mode === 'blocked') caption = 'Audio non disponibile. Premi Riprendi per riprovare.';
    if (mode === 'loading') caption = 'Preparo la voce…';
    if (mode === 'playing' || mode === 'paused') caption = lines[locale()][act?.part] || '';
    if (mode === 'finished') caption = 'Scegli un’altra voce o riascolta il saluto.';
    caption = tr(caption);
    if (caption !== line.textContent) line.textContent = caption;
    const ratio = sec / take.seconds;
    slider.value = Math.round(ratio * 1000);
    slider.style.setProperty('--pos', ratio * 100 + '%');
    slider.setAttribute(
      'aria-valuetext',
      Math.floor(sec) + ' ' + tr('secondi su') + ' ' + Math.round(take.seconds),
    );
    return mode === 'playing' || mode === 'paused' ? act : null;
  }
  slider.addEventListener('input', () => {
    const seconds = (takes[index].seconds * Number(slider.value)) / 1000;
    if (mode === 'paused') {
      offset = seconds;
      render();
    } else play(index, seconds);
  });
  button.onclick = toggle;
  $('#replay').onclick = () => play(index);
  options.forEach((b, i) => (b.onclick = () => select(i)));
  function open() {
    document.body.classList.add('audition');
    picker.hidden = false;
    play(index);
    render();
  }
  function close() {
    stop();
    offset = 0;
    mode = 'idle';
    playingOnReturn = false;
    picker.hidden = true;
    document.body.classList.remove('audition');
  }
  function overlay(on) {
    if (mode === 'idle') return;
    if (on) {
      if (mode === 'playing' || mode === 'loading') {
        playingOnReturn = true;
        pause();
      }
    } else if (playingOnReturn && !document.hidden) {
      playingOnReturn = false;
      play(index, offset);
    }
  }
  return {
    open,
    close,
    select,
    toggle,
    render,
    overlay,
    language,
    get active() {
      return mode !== 'idle';
    },
    get state() {
      return mode;
    },
    get time() {
      return current();
    },
    get voice() {
      return takes[index].name;
    },
  };
}
