import { locale } from './words.js';
import { download } from './correspondence.js';
import {
  face,
  artwork,
  reply,
  vignette,
  vignetteSet,
  pencils,
  subjects,
  signs,
  requests,
  signature,
  width,
  height,
} from './letterpress.js';

const $ = (q) => document.querySelector(q);
const { min, max, hypot } = Math;
const en = () => locale() === 'en';
const say = (it, english) => (en() ? english : it);
const bound = (a, v, b) => min(b, max(a, v));
const choose = (node, flag) => node.setAttribute('aria-pressed', String(flag));
const name = (node, s) => {
  node.title = s;
  node.setAttribute('aria-label', s);
};

export function sketchbook() {
  let marks = [],
    previous = [],
    later = [];
  function commit(list) {
    previous.push(marks);
    if (previous.length > 64) previous.shift();
    marks = list;
    later = [];
  }
  function undo() {
    if (previous.length) {
      later.push(marks);
      marks = previous.pop();
    }
  }
  function redo() {
    if (later.length) {
      previous.push(marks);
      marks = later.pop();
    }
  }
  return {
    get marks() {
      return marks;
    },
    get before() {
      return previous.length > 0;
    },
    get after() {
      return later.length > 0;
    },
    undo,
    redo,
    commit,
  };
}

export function writingDesk({ open, play, discover, audio, souvenir }) {
  const sheet = $('#letter'),
    drawing = $('#northPaper'),
    track = $('#crayonBox');
  const words = $('#pencilNote');
  const base = document.createElement('canvas'),
    result = $('#answerPaper');
  const lead = $('#lead'),
    decals = $('#decals'),
    sky = $('#sketchSky');
  const editing = $('#paperDesk'),
    answer = $('#answerDesk');
  const tip = $('#penTip'),
    title = $('#letterTitle');
  const book = sketchbook();
  let delivered = null,
    deskPage = null;
  function desk() {
    if (!delivered) return null;
    if (!deskPage || deskPage.lang !== locale()) {
      const canvas = document.createElement('canvas');
      artwork(canvas, { ...delivered, lang: locale() }, 1848);
      deskPage = { canvas, lang: locale() };
    }
    return deskPage.canvas;
  }
  const colours = [
    ['Agrifoglio', 'Holly red'],
    ['Abete', 'Fir green'],
    ['Blu notte', 'Midnight blue'],
    ['Miele', 'Honey'],
    ['Viola', 'Violet'],
    ['Seppia', 'Sepia'],
  ];
  let wish = 0,
    ink = 0,
    tool = '',
    id = null,
    inFlight = null;
  let scene = 'letter',
    ready = false,
    lastFX = -1100,
    queued = 0,
    shown = false;
  const seed = () => ({ lang: locale(), wish, note: signature(words.value), marks: book.marks });
  const pressed = () => [...sky.children].forEach((el, i) => choose(el, i === wish));
  const keyboard = { x: width / 2, y: height / 2 };
  const trackBounds = { x: 44, y: 177, w: 836, h: 345 };
  function pending() {
    return inFlight ? [...book.marks, inFlight] : book.marks;
  }
  function staticPage() {
    face(base, locale(), wish, signature(words.value));
    redraw();
  }
  function redraw() {
    if (queued) cancelAnimationFrame(queued);
    queued = 0;
    artwork(drawing, { ...seed(), marks: pending() }, 1848, base);
    $('#undoInk').disabled = !book.before;
    $('#redoInk').disabled = !book.after;
    $('#blankPage').disabled = !book.marks.length;
  }
  function requestPaint() {
    if (!queued) queued = requestAnimationFrame(redraw);
  }
  function commit(next) {
    ready = false;
    book.commit(next);
    redraw();
  }
  function toolNames() {
    for (const [i, n] of [...lead.children].entries()) {
      name(n, colours[i][Number(en())]);
      choose(n, !tool && i === ink);
    }
    for (const [i, n] of [...decals.children].entries()) {
      name(n, signs[subjects[i]][Number(en())]);
      choose(n, subjects[i] === tool);
    }
    const note = tool
      ? en()
        ? 'Place the ' + signs[tool][1].toLowerCase() + ' on the paper'
        : 'Tocca il foglio per aggiungere la figura'
      : say('Disegna accanto alla stella', 'Draw beside the star');
    $('#paintHint').textContent = note;
    track.setAttribute('aria-label', note);
    track.style.cursor = tool ? 'copy' : 'crosshair';
    tip.style.backgroundColor = pencils[ink];
    tip.hidden = true;
  }
  function select(p, c = ink) {
    tool = p;
    ink = c;
    toolNames();
  }
  function locate(x, y) {
    const b = track.getBoundingClientRect();
    return {
      x: trackBounds.x + bound(0, (x - b.x) / max(1, b.width), 1) * trackBounds.w,
      y: trackBounds.y + bound(0, (y - b.y) / max(1, b.height), 1) * trackBounds.h,
    };
  }
  function sticker(x, y) {
    const k = tool === 'flake' ? 82 : tool === 'fir' ? 161 : tool === 'cabin' ? 167 : 139;
    const r = k * 0.513;
    return {
      type: 'sticker',
      id: tool,
      size: k,
      x: bound(46 + r, x, 876 - r),
      y: bound(179 + r, y, 520 - r),
      angle: 0.041 * Math.sin(x * 0.035),
    };
  }
  function mark(p, force = 0) {
    if (!inFlight) return;
    if (tool) {
      Object.assign(inFlight, sticker(p.x, p.y));
      return;
    }
    const row = inFlight.path;
    const last = row[row.length - 1];
    if (last && hypot(last[0] - p.x, last[1] - p.y) < 1.02) return;
    const at = performance.now();
    const pressure = force > 0 ? 0.453 + 0.967 * force : 0.867;
    if (row.length >= 5400) return;
    row.push([p.x, p.y, pressure]);
    if (at - lastFX > 138 && last) {
      lastFX = at;
      audio.cue('crayon');
    }
  }
  function start(p, force = 0) {
    if (book.marks.length >= 520) return;
    inFlight = tool ? sticker(p.x, p.y) : { type: 'pencil', ink, size: 8.73, path: [] };
    mark(p, force);
    requestPaint();
  }
  function end(write) {
    const item = inFlight;
    if (id != null && track.hasPointerCapture(id)) track.releasePointerCapture(id);
    id = null;
    inFlight = null;
    if (write && item) {
      if (tool) audio.cue('sticker');
      commit([...book.marks, item]);
    } else if (item) redraw();
  }
  track.addEventListener('pointerdown', (e) => {
    if (sheet.hidden || e.button !== 0 || id != null) return;
    e.preventDefault();
    track.focus({ preventScroll: true });
    id = e.pointerId;
    if (e.isTrusted) track.setPointerCapture(id);
    start(locate(e.clientX, e.clientY), e.pressure);
  });
  track.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id || !inFlight) return;
    const list = e.getCoalescedEvents?.();
    for (const move of list?.length ? list : [e]) mark(locate(move.clientX, move.clientY), move.pressure);
    requestPaint();
  });
  track.addEventListener('pointerup', (e) => {
    if (id !== e.pointerId) return;
    mark(locate(e.clientX, e.clientY));
    end(true);
  });
  for (const action of ['pointercancel', 'lostpointercapture'])
    track.addEventListener(action, (e) => {
      if (id === e.pointerId) end(true);
    });
  track.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const d = e.shiftKey ? 33 : 9.33;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
      e.preventDefault();
      keyboard.x = bound(
        50,
        keyboard.x + (e.code === 'ArrowRight' ? d : e.code === 'ArrowLeft' ? -d : 0),
        874,
      );
      keyboard.y = bound(
        182,
        keyboard.y + (e.code === 'ArrowDown' ? d : e.code === 'ArrowUp' ? -d : 0),
        515,
      );
      if (inFlight) {
        mark(keyboard);
        requestPaint();
      }
    } else if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (e.repeat) return;
      if (inFlight) end(true);
      else {
        start(keyboard);
        if (tool || e.code === 'Enter') end(true);
      }
    } else return;
    tip.style.left = (100 * keyboard.x) / width + '%';
    tip.style.top = (100 * keyboard.y) / height + '%';
    tip.hidden = false;
  });
  track.addEventListener('blur', () => {
    tip.hidden = true;
    if (id == null && inFlight) end(true);
  });
  const button = (container, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.onclick = fn;
    container.appendChild(b);
    return b;
  };
  for (let i = 0; i < requests.length; i++) {
    const b = button(sky, () => {
      if (i === wish) return;
      wish = i;
      ready = false;
      pressed();
      staticPage();
    });
    b.dataset.wish = requests[i].mode;
  }
  pencils.forEach((v, i) => {
    const b = button(lead, () => select('', i));
    b.style.setProperty('--crayon', v);
    b.dataset.inkLead = String(i);
  });
  for (const k of subjects) {
    const b = button(decals, () => select(tool === k ? '' : k));
    b.dataset.figure = k;
    const c = document.createElement('canvas');
    c.width = c.height = 124;
    vignette(c.getContext('2d'), k, 62, 64, 101);
    b.appendChild(c);
  }
  const change = (task) => {
    end(false);
    task();
    ready = false;
    redraw();
  };
  $('#undoInk').onclick = () => change(book.undo);
  $('#redoInk').onclick = () => change(book.redo);
  $('#blankPage').onclick = () => {
    end(false);
    commit([]);
    select('');
  };
  $('#autoDrawing').onclick = () => {
    end(false);
    commit(vignetteSet(wish));
    select('');
    audio.cue('sticker');
  };
  words.addEventListener('input', () => {
    ready = false;
    staticPage();
  });
  sheet.addEventListener('keydown', (e) => {
    if (e.target === words || scene !== 'letter') return;
    if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') {
      e.preventDefault();
      change(e.shiftKey ? book.redo : book.undo);
    }
  });
  function zoom(wide) {
    sheet.classList.toggle('enlarged', wide);
    const b = $('#seeLetter');
    b.setAttribute('aria-expanded', String(wide));
    name(
      b,
      wide
        ? say('Riduci la risposta', 'Shrink the reply')
        : say('Ingrandisci la risposta', 'Enlarge the reply'),
    );
    if (wide) $('#letter').scrollTop = 0;
  }
  $('#seeLetter').onclick = () => zoom(!sheet.classList.contains('enlarged'));
  function drawAnswer() {
    const settings = seed();
    artwork(drawing, settings);
    reply(result, drawing, settings.lang, wish, 1624);
    const entry = requests[wish],
      idx = Number(en());
    result.setAttribute(
      'aria-label',
      entry.note[idx] + ' ' + entry.ending[idx] + ' ' + say('Babbo Natale', 'Santa Claus'),
    );
    $('#thankYou').textContent = entry.note[idx];
    $('#followStar').textContent = [
      ['Guarda l’aurora', 'See the aurora'],
      ['Guarda la neve', 'See the snow'],
      ['Guarda l’alba', 'Watch the sunrise'],
      ['Guarda la slitta', 'Watch the sleigh'],
    ][wish][idx];
  }
  function refresh() {
    if (!shown || sheet.hidden) return;
    words.placeholder = say('Un pensiero (facoltativo)', 'A few words (optional)');
    const edit = scene === 'letter';
    editing.hidden = !edit;
    answer.hidden = edit;
    sheet.classList.toggle('returned', !edit);
    title.textContent = edit
      ? say('Una letterina per Babbo Natale', 'A letter for Santa')
      : say('La risposta di Babbo Natale', 'A reply from Santa');
    $('#postError').hidden = true;
    if (edit) {
      [...sky.children].forEach((n, j) => (n.textContent = requests[j].names[Number(en())]));
      pressed();
      toolNames();
      staticPage();
    } else {
      zoom(sheet.classList.contains('enlarged'));
      drawAnswer();
    }
  }
  function show(editor = false) {
    scene = editor || !ready ? 'letter' : 'answer';
    zoom(false);
    shown = true;
    open('letter');
    refresh();
    $('#panels').scrollTop = sheet.scrollTop = 0;
  }
  function complete() {
    delivered = seed();
    deskPage = null;
    ready = true;
    show(false);
  }
  function dispatch() {
    if (!shown || sheet.hidden) return;
    end(true);
    play(drawing);
  }
  function close() {
    end(false);
    shown = false;
    zoom(false);
    if (queued) cancelAnimationFrame(queued);
    queued = 0;
  }
  function save(a, fn) {
    a.onclick = (e) => {
      if (!download(a, fn)) {
        e.preventDefault();
        $('#postError').hidden = false;
      }
    };
  }
  save($('#saveLetter'), (plate) => artwork(plate, seed(), 3696));
  save($('#saveAnswer'), (plate) => {
    const print = document.createElement('canvas');
    artwork(print, seed(), 2670);
    reply(plate, print, locale(), wish, 2480);
    print.width = print.height = 1;
  });
  $('#santaPortrait').onclick = (e) => {
    const a = e.currentTarget;
    try {
      const url = souvenir(drawing);
      if (!url?.startsWith('data:image/png;base64,') || url.length < 320) throw Error('Missing photograph');
      a.href = url;
      setTimeout(() => {
        if (a.href === url) a.href = '#';
      }, 2900);
    } catch {
      e.preventDefault();
      a.href = '#';
      $('#postError').hidden = false;
    }
  };
  $('#postLetter').onclick = dispatch;
  $('#replayLetter').onclick = dispatch;
  $('#reviseLetter').onclick = () => show(true);
  $('#followStar').onclick = () => discover(requests[wish].mode);
  function escape() {
    if (sheet.classList.contains('enlarged')) {
      zoom(false);
      return true;
    }
    if (inFlight) {
      end(false);
      return true;
    }
    return false;
  }
  book.commit(vignetteSet(0));
  return {
    show,
    refresh,
    close,
    complete,
    escape,
    desk,
    plate: () => artwork(drawing, seed()),
    get ready() {
      return ready;
    },
    get wish() {
      return requests[wish].mode;
    },
  };
}
