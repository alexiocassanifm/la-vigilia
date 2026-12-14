import { series, jubilee, printByName, stamp } from './postage.js';
import { postcard, albumProof } from './stationery.js';
import { locale } from './words.js';

const shelf = 'la-vigilia.stamps.1';
const keys = new Set(series.map((r) => r[0]));

export function collection(read, write) {
  let acquired = new Set();
  function recover() {
    try {
      const items = JSON.parse(read(shelf) || '[]');
      if (Array.isArray(items)) for (const id of items) if (keys.has(id)) acquired.add(id);
    } catch {}
    return acquired;
  }
  function keep(id) {
    if (!keys.has(id) || recover().has(id)) return false;
    acquired.add(id);
    try {
      write(shelf, JSON.stringify([...acquired]));
    } catch {}
    return true;
  }
  recover();
  return { acquired, keep, recover };
}

const placeStamp = {
  Tavern: 'piano',
  Harbour: 'planetarium',
  Weavers: 'weave',
  Potters: 'glazePot',
  Inn: 'ginger',
  Post: 'mail',
  Bakery: 'stoke',
};
export function design(s, recent = 'seeds') {
  if (s.ride) return s.ride.line ? 'station' : 'sleigh';
  if (s.midnight) return 'bell';
  if (s.room) return 'sleigh';
  if (s.petting) return 'ginger';
  if (s.hall && s.stoke > 0 && s.tending === s.hall) return 'stoke';
  if (placeStamp[s.hall]) return placeStamp[s.hall];
  if (s.offering || s.robinFocus) return 'seeds';
  if (s.treat && s.t - s.treat.at < 4.2) return 'carrot';
  if (s.mail > 0.069) return 'mail';
  return keys.has(recent) ? recent : 'seeds';
}

const $ = (q) => document.querySelector(q);
const say = (it, en) => (locale() === 'en' ? en : it);
const title = (row) => row[locale() === 'en' ? 3 : 2];
function focus(el) {
  el.focus({ preventScroll: true });
}
function badge(canvas, id, w = 205) {
  canvas.width = w;
  canvas.height = Math.round(w * 1.2);
  stamp(canvas.getContext('2d'), id, w * 0.5, w * 0.6, w - 0.63, locale(), { shadow: false });
}
// The link is prepared by the same click that starts the download. The user's
// message only lives in this dialog, the canvas and the downloaded PNG.
export function download(anchor, paint) {
  const paper = document.createElement('canvas');
  try {
    paint(paper);
    const url = paper.toDataURL('image/png');
    if (url.length < 384) throw Error('Empty picture');
    anchor.href = url;
    setTimeout(() => {
      if (anchor.href === url) anchor.href = '#';
    }, 2200);
    return true;
  } catch {
    anchor.href = '#';
    return false;
  } finally {
    paper.width = paper.height = 1;
  }
}

export function postOffice(state, open, jump, steady) {
  const book = collection(
    (k) => localStorage.getItem(k),
    (k, v) => localStorage.setItem(k, v),
  );
  let choice = 0,
    scene = '',
    current = 'seeds',
    ink = 0,
    selected = false,
    pending = 0,
    writing = false,
    hide = 0;
  const image = $('#framed img');
  const paper = $('#cardPreview'),
    form = $('#writeDesk');
  const note = $('#wishText'),
    signature = $('#wishName');
  const board = $('#albumGrid'),
    labels = [],
    badgeRow = $('#stampNews');
  const stamps = () => (book.acquired.size === series.length ? [...series, jubilee] : series);
  const counter = () => book.acquired.size + ' / ' + series.length;
  const nextKey = () => series.findIndex((row) => !book.acquired.has(row[0]));

  function syncCount() {
    $('#stampNumber').textContent = counter();
    $('#openBook').setAttribute(
      'aria-label',
      say('Album dei francobolli', 'Stamp album') + ', ' + counter(),
    );
  }
  function keep(id) {
    if (!book.keep(id)) return;
    selected = false;
    syncCount();
    const finished = book.acquired.size === series.length;
    badge($('#stampNews canvas'), finished ? 'star' : id, 149);
    $('#stampNews strong').textContent = finished
      ? say('Collezione completa', 'Collection complete')
      : title(printByName[id]);
    $('#stampNews small').textContent = say('Album', 'Album') + '  ·  ' + counter();
    badgeRow.hidden = false;
    clearTimeout(hide);
    hide = setTimeout(
      () => {
        badgeRow.hidden = true;
      },
      finished ? 4200 : 2280,
    );
    if (!steady() && badgeRow.animate)
      badgeRow.animate(
        [
          { opacity: 0, transform: 'translateY(-7px)' },
          { opacity: 1, transform: 'none', offset: 0.19 },
          { opacity: 1, offset: 0.81 },
          { opacity: 0 },
        ],
        { duration: finished ? 4210 : 2310, easing: 'ease-in-out' },
      );
  }
  function pick(j) {
    selected = true;
    choice = j;
    const row = series[j],
      owned = book.acquired.has(row[0]);
    for (const [i, tile] of labels.entries()) tile.setAttribute('aria-pressed', String(j === i));
    $('#stampInfo').textContent = row[locale() === 'en' ? 5 : 4];
    $('#stampName').textContent = title(row);
    $('#stampState').textContent = owned ? say('Raccolto', 'Collected') : say('Da trovare', 'To collect');
    $('#stampState').dataset.in = String(owned);
    $('#stampPlace').setAttribute('aria-label', say('Vai alla tappa', 'Go to stop') + ' · ' + title(row));
  }
  function showBook(reset = true) {
    book.recover();
    syncCount();
    if (!labels.length)
      for (const [i, row] of series.entries()) {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.dataset.issue = row[0];
        tile.append(document.createElement('canvas'), document.createElement('i'));
        tile.children[1].setAttribute('aria-hidden', 'true');
        board.appendChild(tile);
        labels.push(tile);
        tile.onclick = () => pick(i);
      }
    if (reset || !selected) choice = Math.max(0, nextKey());
    for (const [j, row] of series.entries()) {
      const tile = labels[j],
        owned = book.acquired.has(row[0]);
      tile.classList.toggle('collected', owned);
      badge(tile.firstChild, row[0]);
      const label =
        title(row) + ' · ' + (owned ? say('Raccolto', 'Collected') : say('Da trovare', 'To collect'));
      tile.title = label;
      tile.setAttribute('aria-label', label);
    }
    pick(choice);
    const full = book.acquired.size === series.length;
    $('#earnedTotal').textContent = counter();
    $('#bookHint').textContent = full
      ? say(
          'Hai sbloccato il francobollo dorato per le cartoline.',
          'You unlocked the golden stamp for your postcards.',
        )
      : say('Scegli una tappa e compi il gesto indicato.', 'Choose a stop and follow the clue.');
    $('#bookNotice').hidden = true;
  }
  $('#openBook').onclick = () => open('album');
  $('#backToMap').onclick = () => {
    open('mapPanel');
    focus($('#openBook'));
  };
  $('#stampPlace').onclick = () => jump(series[choice][1]);
  $('#keepBook').onclick = (e) => {
    const ok = download(e.currentTarget, (sheet) => albumProof(sheet, book.acquired, locale()));
    $('#bookNotice').hidden = ok;
    if (!ok) e.preventDefault();
  };
  const inks = [...form.querySelectorAll('button[data-ink]')];
  function settings() {
    return { key: current, ink, lang: locale(), place: scene, greeting: note.value, name: signature.value };
  }
  function render() {
    if (!writing) return;
    const label = title(printByName[current]);
    $('#onCard').textContent = label;
    note.placeholder = say('Buon Natale!', 'Merry Christmas!');
    signature.placeholder = scene;
    paper.setAttribute(
      'aria-label',
      say('Cartolina', 'Postcard') +
        ' · ' +
        label +
        ' · ' +
        (note.value.trim() || note.placeholder) +
        ' · ' +
        (signature.value.trim() || scene),
    );
    for (const [j, btn] of inks.entries()) btn.setAttribute('aria-pressed', String(ink === j));
    if (!image.complete || !image.naturalWidth) return;
    postcard(
      paper,
      image,
      settings(),
      Math.max(1080, Math.min(2180, Math.max(innerWidth, innerHeight) * 1.56)),
    );
  }
  function schedule() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(render);
  }
  function choose(delta) {
    const rows = stamps(),
      index = rows.findIndex((row) => row[0] === current);
    current = rows[(index + delta + rows.length) % rows.length][0];
    render();
  }
  function magnify(wide) {
    form.classList.toggle('readingCard', wide);
    const button = $('#proofPane');
    button.setAttribute('aria-expanded', String(wide));
    button.setAttribute(
      'aria-label',
      wide
        ? say('Torna alla dedica', 'Back to the greeting')
        : say('Ingrandisci la cartolina', 'Enlarge the postcard'),
    );
  }
  $('#proofPane').onclick = () => magnify(!form.classList.contains('readingCard'));
  function desk(active, restore = true) {
    magnify(false);
    writing = active;
    $('#framed').classList.toggle('writing', writing);
    form.hidden = !active;
    $('#cardNotice').hidden = true;
    if (writing) {
      render();
      focus($('#toPhoto'));
    } else if (restore) focus($('#composeCard'));
  }
  $('#composeCard').onclick = () => desk(true);
  $('#toPhoto').onclick = () => desk(false);
  $('#earlierStamp').onclick = () => choose(-1);
  $('#laterStamp').onclick = () => choose(1);
  inks.forEach(
    (b, j) =>
      (b.onclick = () => {
        ink = j;
        render();
      }),
  );
  for (const input of [note, signature]) {
    input.oninput = schedule;
    input.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        focus(input === note ? signature : $('#keepCard'));
      }
    });
  }
  $('#keepCard').onclick = (e) => {
    if (!image.complete || !image.naturalWidth) {
      e.preventDefault();
      return;
    }
    const cap = Math.min(3840, Math.max(1600, image.naturalWidth, image.naturalHeight));
    const ok = download(e.currentTarget, (sheet) => postcard(sheet, image, settings(), cap));
    $('#cardNotice').hidden = ok;
    if (!ok) e.preventDefault();
  };
  function exposing() {
    $('#composeCard').disabled = true;
    $('#keepCard').setAttribute('aria-disabled', 'true');
  }
  function refresh(place) {
    scene = place;
    if (writing) schedule();
  }
  function prepare(place) {
    scene = place;
    ink = 0;
    book.recover();
    current = design(state, [...book.acquired].at(-1));
    exposing();
  }
  function discard() {
    if (writing) desk(false, false);
    cancelAnimationFrame(pending);
    paper.width = paper.height = 1;
    paper.removeAttribute('aria-label');
    note.value = signature.value = '';
    $('#keepCard').href = '#';
    scene = '';
  }
  image.addEventListener('load', () => {
    $('#composeCard').disabled = !image.naturalWidth;
    $('#keepCard').setAttribute('aria-disabled', String(!image.naturalWidth));
    if (writing) schedule();
  });
  image.addEventListener('error', exposing);
  addEventListener('storage', (e) => {
    if (e.key === shelf) {
      book.recover();
      syncCount();
      if (!$('#album').hidden) showBook(false);
    }
  });
  addEventListener('resize', () => {
    if (writing) schedule();
  });
  function closeDesk() {
    if (!writing) return false;
    if (form.classList.contains('readingCard')) magnify(false);
    else desk(false);
    return true;
  }
  function language() {
    if (!$('#album').hidden) showBook(false);
    syncCount();
    if (writing) {
      magnify(form.classList.contains('readingCard'));
      schedule();
    }
  }
  syncCount();
  return { keep, prepare, exposing, discard, showBook, closeDesk, refresh, language, syncCount };
}
