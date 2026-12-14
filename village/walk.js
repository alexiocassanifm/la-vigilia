import { approachCounter } from './origami.js';
import { beginFlight, follow, freeCamera } from './moonpath.js';
import { sleighPost, portrait, atTheDesk } from './postroad.js';
import { performancePost } from './dispatch.js';
import { breathe } from './bellows.js';
import { projectionRoom } from './cinema.js';
import { writingDesk } from './mailroom.js';
import { postOffice } from './correspondence.js';
import { withinReach, cuddleLength } from './ginger.js';
import { fireside } from './fireside.js';
import { promenade } from './promenade.js';
import { recital } from './recital.js';
import { provision, edition, mirrorFilm } from './delivery.js';
import { Vector3 } from './vendor/three/three.module.js';
import { chooseSky, skies } from './squalls.js';
import { audioLibrary } from './soundtrack.js';
import { makeView } from './engine.js';
import { available as canCarry, take as changeLamp, sway as swingLamp } from './wayfarer.js';
import { Walk, cartography, clamp, nearby, opening } from './trails.js';
import { community } from './neighbors.js';
import { railJourney, passageTime } from './line.js';
import { overflight, length as voyage } from './ride.js';
import { languages, locale, translate as tr } from './words.js';
import { soundRoom } from './soundroom.js';
import { Workshop } from './workshop.js';
import { Visits, atGlass, names as shopNames, street } from './visits.js';
import { listening } from './listening.js';
import { soundscape } from './sounds.js';
import { engage, duration, station } from './machinery.js';
import { approachPair, makeWay } from './herd.js';
import { atFeeder, robinView, beginOffering, carry, offeringTime } from './songbirds.js';
import { hearNeighbors } from './greetings.js';

const $ = (q) => document.querySelector(q),
  body = document.body,
  canvas = $('#village'),
  video = $('#film video');
const { sin, cos, hypot, min, max, exp, PI } = Math;
const errorText =
  'Per visitare La Vigilia apri il file in una finestra di Safari, Chrome o Firefox con WebGL 2 e accelerazione grafica attivi.';
let library, stopSound, language;
function audioOnly(unavailable = false) {
  stopSound?.();
  soundRoom(library, language, unavailable);
}
function fail(e) {
  if (library) {
    console.warn('3D view unavailable', e);
    audioOnly(true);
    return;
  }
  console.error(e);
  $('#trouble').hidden = false;
  $('#trouble').textContent = tr(errorText);
  $('#welcome').hidden = true;
}
async function main() {
  const pkg = JSON.parse($('#data').textContent);
  $('#data').remove();
  language = languages();
  const justVoices = ['#voci', '#voices'].includes(location.hash);
  pkg.smallScreen = edition(
    location.href,
    matchMedia('(pointer:coarse)').matches,
    navigator.connection?.saveData,
  );
  let release;
  if (pkg.resources) {
    const indicator = $('#loadTrack');
    indicator.hidden = false;
    let last = -1;
    const update = (f) => {
      const p = Math.floor(100 * f);
      if (p === last) return;
      last = p;
      indicator.style.setProperty('--ready', p + '%');
      indicator.setAttribute('aria-valuenow', p);
      $('#loadPercent').textContent = p + '%';
    };
    update(0);
    try {
      if (location.protocol === 'file:') throw new Error('HTTP required');
      release = await provision(pkg, justVoices, update);
    } catch (error) {
      console.warn('Local resources unavailable', error);
      indicator.hidden = true;
      const label =
        location.protocol === 'file:'
          ? 'Per questa copia serve un server web. Apri invece il file HTML singolo.'
          : 'Il caricamento si è interrotto.';
      function retry() {
        $('#go').textContent = tr('Riprova');
        $('.hint').textContent = tr(label);
      }
      $('#start').disabled = false;
      $('#start').onclick = () => location.reload();
      $('.hint').style.visibility = 'visible';
      body.classList.add('retry');
      language.onChange(retry);
      retry();
      return;
    }
    indicator.hidden = true;
  }
  library = pkg;
  if (justVoices) {
    audioOnly();
    return;
  }
  const view = await makeView(canvas, pkg);
  release?.();
  delete pkg.sizes;
  delete pkg.hearth;
  delete pkg.mesh;
  delete pkg.maps;
  delete pkg.light;
  const w = new Walk(pkg.world, view.heights),
    s = w.s;
  const team = community(w, view);
  const visits = new Visits(w);
  s.hall = null;
  delete pkg.ceiling;
  s.welcome = true;
  const audio = soundscape(pkg);
  audio.bind(video);
  stopSound = () => {
    audio.mute(true);
    $('#tourScore').muted = true;
    video.pause();
  };
  const keys = recital(s, pkg.world.rooms.Tavern, audio, canvas, view, () => {
    visits.reset();
    cancelKeys();
    arrive = manual = 0;
    if (!steady) $('#fade').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 256 });
  });
  const currentVoices = () => pkg.voices[locale()];
  const workshop = new Workshop(s),
    player = listening(currentVoices().takes, audio);
  const village = hearNeighbors(currentVoices().piazza, audio, $('#utterance'), team.actors, w);
  const hint = $('#instructions'),
    act = $('#act'),
    tag = $('#tag'),
    feet = $('#feet');
  let muted = false,
    phase = 'welcome',
    last = performance.now();
  let manual = 0,
    arrive = 0,
    where = '',
    placeTime = 0,
    toastTime = 0,
    marker = new Vector3();
  let held = new Set(),
    sticks = [0, 0],
    finger = null,
    cursor = null;
  let focus = null,
    declined = null,
    bridgeView = false,
    freeUntil = -1;
  const lookouts = {
    robin: robinView,
    train: [2.81, 1.87, 0.646, -0.608, -0.059, 2.447, 43],
    hare: [-3.624, 7.618, 0.546, -0.413, -0.093, 0.218, 34],
    squirrel: [3.04, -1.47, 0.489, 0.767, -0.059, 0.521, 34],
  };
  let lookout = null;
  function visitDetail(id) {
    const [x, y, z, yaw, pitch, at, fov] = lookouts[id];
    w.jump('start');
    [s.x, s.y] = w.resolve(x, y);
    w.base = w.ground(s.x, s.y) + 1.642;
    // The map visit starts at the same beat regardless of the weather clock.
    s.offsets = { ...s.offsets, [id]: at - s.t };
    lookout = { id, at: s.t, z, yaw, fov, track: id !== 'robin', leave: 0 };
    Object.assign(s, { z, yaw, pitch, fov });
    composeDetail(0, false);
  }
  function composeDetail(dt, moving) {
    if (!lookout) return;
    const o = lookout;
    if (moving && !o.leave) {
      o.track = false;
      o.leave = 0.0001;
    }
    if (o.leave) o.leave = steady ? 1 : min(1, o.leave + dt * 1.6);
    const v = o.leave * o.leave * (3 - 2 * o.leave);
    if (v >= 1) {
      lookout = null;
      delete s.fov;
      delete s.robinFocus;
      return;
    }
    const portrait = innerWidth < innerHeight;
    const width = portrait ? min(79, o.fov * 1.73) : o.fov;
    s.fov = width + ((portrait ? 77 : 61) - width) * v;
    s.z = o.z + (s.z - o.z) * v;
    if (o.id === 'robin') {
      const u = s.t - (s.offering?.at ?? -21);
      const move = clamp((u - 0.714) * 1.47, 0, 1) * clamp((5.907 - u) * 1.664, 0, 1);
      s.robinFocus = 1.117 - 0.598 * move * move * (3 - 2 * move);
      if (v > 0.013 || cos(s.yaw - o.yaw) < 0.866) delete s.robinFocus;
    }
    if (o.track && !steady && o.id === 'train') {
      const u = clamp((s.t - o.at) / 2.79, 0, 1);
      s.yaw = o.yaw + 0.751 * u * u * (3 - 2 * u);
    }
  }
  function closeDetail() {
    if (!lookout) return;
    lookout = null;
    delete s.fov;
    delete s.robinFocus;
    s.z = w.base;
  }
  function releaseView(takeLook = false) {
    if (takeLook) {
      if (lookout) lookout.track = false;
      s.yaw += s.glance || 0;
      s.pitch = clamp(s.pitch + (s.tilt || 0), -1.34, 1.34);
      declined = village.speaking;
      freeUntil = s.t + 0.76;
    } else {
      declined = null;
      freeUntil = -1;
    }
    s.glance = s.tilt = 0;
    focus = null;
    bridgeView = false;
  }
  // The head may turn to listen while the visitor stands still. Locomotion
  // keeps the original bearing. A deliberate look takes over immediately.
  function attention(dt, moving) {
    if (steady || s.room || s.hall || flights || lookout || s.midnight?.track) {
      releaseView();
      return;
    }
    if (bridgeView) {
      if (s.y > 1.3 || Math.abs(s.x) > 2.25) bridgeView = false;
      else if (s.y > -11.5) {
        const ease = (u) => {
          u = clamp(u, 0, 1);
          return u * u * (3 - 2 * u);
        };
        const downhill = ease((s.y + 11.5) / 7.1) * (1 - ease((s.y + 3.46) / 4.651));
        s.pitch = opening.pitch - 0.278 * downhill;
      }
    }
    let yaw = 0,
      tilt = 0;
    const sounding = village.speaking;
    if (!moving && sounding && declined !== sounding && s.t >= freeUntil && sounding.p.distance < 3.35) {
      focus = { p: sounding.p, end: s.t + 0.382 };
    }
    if (moving || s.t > focus?.end) focus = null;
    if (focus) {
      const { p } = focus,
        d = max(0.4, p.distance);
      const a = Math.atan2(p.x - s.x, p.y - s.y) - s.yaw;
      const b = Math.atan2(p.z + p.r.eye - 0.166 - s.z, d) - s.pitch;
      const pan = Math.atan2(sin(a), cos(a));
      if (Math.abs(pan) < 0.917 && Math.abs(b) < 0.974) {
        yaw = pan;
        tilt = b;
      }
    }
    const k = 1 - exp(-dt * (focus ? 5.71 : 5.07));
    s.glance = (s.glance || 0) * (1 - k) + yaw * k;
    s.tilt = (s.tilt || 0) * (1 - k) + tilt * k;
  }
  let busy = false,
    steady = ($('#steady').checked = matchMedia('(prefers-reduced-motion: reduce)').matches);
  let gates = {},
    flights = null,
    flyYaw = 0,
    flyPitch = 0;
  const down = (...codes) => Number(codes.some((code) => held.has(code)));
  const mapPosition = cartography($('#atlas'), w, jump, team.actors);
  const isLocked = () => document.pointerLockElement === canvas;
  const mobile = () => matchMedia('(pointer:coarse),(max-width:660px)').matches;
  let notice = '';
  function toast(str, d = 2.9) {
    notice = str;
    $('#message').textContent = tr(str);
    toastTime = s.t + d;
    $('#message').style.opacity = 1;
  }
  function soundLabels() {
    $('#clipSound use').setAttribute('href', muted ? '#muted' : '#aud');
    $('#clipSound').setAttribute('aria-label', tr(muted ? 'Attiva suono' : 'Disattiva suono'));
    $('#audio use').setAttribute('href', muted ? '#muted' : '#aud');
    $('#audio').setAttribute('aria-label', tr(muted ? 'Attiva suono' : 'Disattiva suono'));
    $('#dry').title = tr(s.clean ? 'Ripristina musica e ambiente' : 'Escludi musica e ambiente');
  }
  function silence() {
    muted = !muted;
    audio.mute(muted);
    guide.mute(muted);
    firewatch.refresh();
    soundLabels();
    if (!muted && phase !== 'welcome') {
      audio.start(phase === 'fireside');
      village.preload();
    }
  }
  function removeStick() {
    finger = null;
    sticks[0] = sticks[1] = 0;
    $('#feet div').style.transform = '';
  }
  function cancelKeys() {
    held.clear();
    removeStick();
    cursor = null;
    w.velX = w.velY = workshop.velX = workshop.velY = 0;
  }
  const movie = mirrorFilm(pkg.film);
  let screening = 0;
  function projection() {
    const token = ++screening;
    const label = $('#projection');
    const play = (src) => {
      if (phase !== 'film' || token !== screening) return;
      label.hidden = true;
      if (!video.hasAttribute('src')) video.src = src;
      video.muted = true;
      if (!document.hidden) video.play().catch(() => {});
    };
    if (movie.ready) play(movie.ready);
    else {
      label.hidden = false;
      $('#movieWait').hidden = false;
      $('#movieRetry').hidden = true;
      movie
        .load()
        .then(play)
        .catch(() => {
          if (phase !== 'film' || token !== screening) return;
          $('#movieWait').hidden = true;
          $('#movieRetry').hidden = false;
        });
    }
  }
  $('#movieRetry').onclick = projection;
  let routeToSanta = null;
  const postalCamera = (t, aspect, still, voice = 0) =>
    (routeToSanta ??= sleighPost(w, team, view)).shoot(currentVoices(), locale(), t, aspect, still, voice);
  const post = postOffice(s, modal, jump, () => steady);
  const preferred = () =>
    max(
      0,
      currentVoices().takes.findIndex((v) => v.name === player.voice),
    );
  function souvenir(paper) {
    const voice = preferred(),
      marks = currentVoices().takes[voice].cues;
    const at = atTheDesk + marks[4] + (marks[5] - marks[4]) * 0.716;
    const frame = portrait(postalCamera(at, 16 / 9, false, voice));
    view.inside.note(paper);
    try {
      return view.picture(
        frame,
        { still: true, width: 1920, height: 1080, zoom: 1, top: 0, left: 0 },
        { x: 0.616, y: 0.58 },
      );
    } finally {
      placeLetter();
      view.render(s, 0);
    }
  }
  const reels = audioLibrary(pkg.winterletter);
  const letters = writingDesk({
    audio,
    open: modal,
    souvenir,
    play: (canvas) => courier.play(canvas),
    discover: (mode) => {
      if (mode === 'midnight') {
        setWeather('clear');
        jump('midnight', true);
      } else {
        setWeather(mode);
        jump('winterSky', true);
      }
    },
  });
  function placeLetter() {
    view.inside.note(s.room ? letters.desk() : null);
  }
  const cinema = projectionRoom({
    view,
    letters,
    voice: preferred,
    voices: currentVoices,
    postalCamera,
    audio,
    reels,
    open: modal,
    restore() {
      routeToSanta?.finish();
      placeLetter();
      view.render(s, 0);
    },
  });
  const courier = performancePost({
    view,
    audio,
    reels,
    voices: currentVoices,
    postalCamera,
    ready: letters.plate,
    muted: () => muted,
    steady: () => steady,
    index: preferred,
    silence,
    start() {
      if (player.active) endGreeting();
      modal('');
      audio.start();
      phase = 'dispatch';
      village.pause(true);
      cancelKeys();
      if (!steady) $('#fade').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 317 });
      post.keep('mail');
    },
    stop() {
      phase = 'play';
      routeToSanta?.finish();
      village.notify('delivered');
      letters.complete();
      placeLetter();
      view.render(s, 0);
    },
  });
  function writeLetter() {
    if (busy || s.piano || !['play', 'album'].includes(phase)) return;
    letters.show();
  }
  $('#writeSanta').onclick = $('#writeFromBook').onclick = writeLetter;
  function firstLetter() {
    if (phase !== 'welcome' || $('#start').disabled) return;
    begin();
    writeLetter();
  }
  $('#firstNote').onclick = firstLetter;
  function modal(which) {
    if (phase === 'letter' && which !== 'letter') letters.close();
    cancelKeys();
    if (isLocked()) document.exitPointerLock();
    if (phase === 'film') {
      screening++;
      video.pause();
      if (video.readyState > 0) video.currentTime = 0;
    }
    if (phase === 'framed') {
      post.discard();
      $('#framed img').removeAttribute('src');
      $('#save').removeAttribute('href');
      sensor = null;
      plate = null;
    }
    const showing = !!which;
    for (let section of document.querySelectorAll('#panels section')) section.hidden = section.id !== which;
    $('#panels').hidden = !showing;
    body.classList.toggle('modal', showing);
    phase = which || 'play';
    if (which === 'mapPanel') {
      mapPosition();
      post.syncCount();
    }
    if (which === 'album') post.showBook();
    if (which === 'commands') $('#menuHearth').hidden = $('#menuTour').hidden = !canTour();
    if (which) $('#' + which + ' .exit').focus({ preventScroll: true });
    else canvas.focus({ preventScroll: true });
    if (which === 'film') projection();
    village.pause(showing || document.hidden);
    audio.pause(showing, which === 'film');
    player.overlay(showing);
    last = performance.now();
  }
  document.addEventListener('visibilitychange', () => village.pause(document.hidden || phase !== 'play'));
  function toggle(which) {
    if (phase === 'play') modal(which);
    else if (phase === which) modal('');
  }
  function begin(direct = false) {
    if (phase !== 'welcome' || $('#start').disabled) return;
    body.classList.remove('welcome');
    phase = 'play';
    s.welcome = false;
    village.pause(document.hidden);
    if (!muted) {
      audio.start().then(() => audio.cue('enter'));
      village.preload();
    }
    bridgeView = !direct && !steady;
    arrive = steady ? 0 : 1;
    manual = s.t + 5.4;
    last = performance.now();
    canvas.focus({ preventScroll: true });
    if (direct === true) enterShop(true);
  }
  function enterShop(immediate = false) {
    if (busy || s.room || s.hall || flights) return;
    closeDetail();
    village.cancel();
    cancelKeys();
    busy = true;
    if (isLocked()) document.exitPointerLock();
    releaseView();
    arrive = manual = toastTime = 0;
    if (!immediate && !steady) s.crossing = s.t;
    function cross() {
      delete s.crossing;
      w.jump('workshop');
      w.outside = { x: s.x, y: s.y, yaw: s.yaw };
      workshop.enter();
      placeLetter();
      if (!movie.ready) movie.load().catch(() => {});
      navRoom();
      body.classList.add('indoors');
      body.classList.remove('fading');
      $('#message').style.opacity = 0;
      where = '';
      act.hidden = true;
      busy = false;
      canvas.focus({ preventScroll: true });
      last = performance.now();
    }
    if (immediate || steady) cross();
    else
      setTimeout(() => {
        body.classList.add('fading');
        setTimeout(cross, 247);
      }, 742);
  }
  function endGreeting() {
    if (!player.active) return;
    player.close();
    workshop.close();
    cancelKeys();
    canvas.focus({ preventScroll: true });
  }
  function leaveShop() {
    if (!s.room) return;
    endGreeting();
    w.outside = null;
    s.room = s.audition = false;
    view.inside.note(null);
    s.speech = null;
    delete s.fov;
    body.classList.remove('indoors');
    $('#roomNav').hidden = true;
  }
  function greetSanta() {
    if (!s.room || busy || player.active) return;
    if (isLocked()) document.exitPointerLock();
    cancelKeys();
    workshop.approach(steady);
    player.open();
    canvas.focus({ preventScroll: true });
  }
  function trainSeat() {
    const camera = railJourney(w.world.line, flights.t, flyYaw, flyPitch, steady, flights.front);
    s.offsets = { ...s.offsets, rail: camera.ride.time - s.t };
    Object.assign(s, camera);
  }
  function changeSeat() {
    if (!flights?.line || phase !== 'play' || busy) return;
    flights.front = !flights.front;
    flyYaw = flyPitch = 0;
    trainSeat();
    canvas.focus({ preventScroll: true });
  }
  $('#seat').onclick = changeSeat;
  function board(line = false) {
    if (busy || flights) return;
    village.cancel();
    busy = true;
    cancelKeys();
    arrive = 0;
    manual = toastTime = 0;
    releaseView();
    body.classList.add('fading');
    setTimeout(
      () => {
        flights = { t: 0, turn: 0, until: 0, line, front: false };
        body.classList.toggle('byTrain', line);
        $('#seat').hidden = !line;
        flyYaw = flyPitch = 0;
        where = '';
        busy = false;
        if (line) trainSeat();
        else Object.assign(s, overflight(0, 0, 0, steady));
        body.classList.remove('fading');
        body.classList.add('riding');
        canvas.focus({ preventScroll: true });
        audio.cue(line ? 'platform' : 'sleigh');
        post.keep(line ? 'station' : 'sleigh');
      },
      steady ? 0 : 249,
    );
  }
  function fly(dt) {
    const turn = down('ArrowRight', 'KeyD') - down('ArrowLeft', 'KeyA');
    const pitch = down('PageUp', 'KeyW', 'ArrowUp') - down('PageDown', 'KeyS', 'ArrowDown');
    if (turn || pitch) {
      flyYaw = clamp(flyYaw + turn * dt * 1.41, -2.36, 1.56);
      flyPitch = clamp(flyPitch + pitch * dt * 1.14, -0.751, 1.274);
      flights.until = flights.t + 3.53;
    }
    flights.t += dt;
    if (flights.t > flights.until && !cursor && !isLocked()) {
      flyYaw *= exp(-dt * 1.48);
      flyPitch *= exp(-dt * 1.48);
    }
    if (flights.line) {
      trainSeat();
      if (flights.t >= passageTime) jump('station');
    } else {
      Object.assign(s, overflight(flights.t, flyYaw, flyPitch, steady));
      if (flights.t >= voyage) jump('sleigh');
    }
  }
  function navRoom() {
    const hall = !!s.hall;
    body.classList.toggle('indoors', !!s.room || hall);
    body.classList.toggle('shopFloor', hall);
    $('#roomNav').hidden = !hall && !s.room;
    $('#glass').hidden = hall;
    $('#outdoor').hidden = hall;
    $('#street').hidden = !hall;
    $('#writeSanta').hidden = s.hall !== 'Post' && !s.room;
    where = '';
  }
  function finishDoor() {
    navRoom();
    cancelKeys();
    busy = false;
    canvas.focus({ preventScroll: true });
  }
  function through(name) {
    if (busy || flights || s.room) return;
    cancelKeys();
    closeDetail();
    releaseView(true);
    village.cancel();
    busy = true;
    arrive = manual = toastTime = 0;
    act.hidden = true;
    tag.style.opacity = 0;
    audio.cue('shop');
    if (steady) {
      if (s.hall) visits.outside(name);
      else visits.inside(name);
      finishDoor();
    } else visits.start(name);
  }
  function jump(id, reprise = false) {
    if (busy) return;
    audio.endCoda();
    village.cancel();
    cancelKeys();
    busy = true;
    if (phase !== 'play') modal('');
    releaseView();
    body.classList.add('fading');
    setTimeout(
      () => {
        flights = null;
        s.ride = null;
        body.classList.remove('riding', 'byTrain');
        $('#seat').hidden = true;
        delete s.offering;
        delete s.petting;
        if (s.midnight) {
          delete s.midnight;
          delete s.fov;
          gates.bell = -150;
        }
        delete s.wishAt;
        const leaving = id === 'square';
        const former = s.hall;
        leaveShop();
        closeDetail();
        s.hall = null;
        delete s.entry;
        delete s.lastEntry;
        if (id === 'Workshop') {
          busy = false;
          enterShop(true);
          return;
        }
        if (id === 'street' && former) {
          visits.outside(former);
          audio.cue('shop');
        } else if (id === 'winterSky') {
          w.jump('start');
          s.pitch = s.forecast?.mode === 'dawn' ? 0.183 : 0.316;
          s.yaw = 0.015;
          if (s.forecast?.mode === 'clear') s.wishAt = s.t;
          if (!reprise) audio.cue('star');
        } else if (id === 'fireside') {
          visits.inside('Inn');
          const inn = visits.rooms.Inn;
          const [u, v] = inn.fire;
          [s.x, s.y] = street(inn, u, v - 1.228);
          s.yaw = -inn.theta;
          s.pitch = -0.469;
          audio.cue('shop');
        } else if (shopNames[id]) {
          visits.inside(id);
          audio.cue('shop');
        } else if (atGlass[id]) visits.glass(id);
        else if (id === 'midnight') {
          w.jump('bell');
          beginFlight(s);
          gates.bell = s.t + 3.72;
          post.keep('bell');
          audio.cue('bell');
        } else if (id === 'station') {
          w.jump(id);
          s.offsets = { ...s.offsets, rail: 0.78 - s.t };
        } else if (id === 'crossing') {
          w.jump('start');
          s.x = 17.631;
          s.y = -6.271;
          s.z = w.base = w.ground(s.x, s.y) + 1.642;
          s.yaw = -2.837;
          s.pitch = -0.186;
          s.yielding = 0;
          delete s.treat;
          s.offsets = { ...s.offsets, crossing: 41.43 - s.t };
        } else if (lookouts[id]) visitDetail(id);
        else if (leaving) {
          w.jump('workshop');
          s.yaw += PI;
          s.pitch = 0.001;
        } else if (!team.meet(id)) w.jump(id);
        else village.meet(id);
        if (reprise === true) {
          const at = s.t;
          reels
            .music()
            .then((buffer) => {
              if (phase === 'play' && !busy && !s.room && !s.hall && s.t - at < 0.619)
                audio.reprise(buffer, s.t - at);
            })
            .catch(() => {});
        }
        navRoom();
        arrive = 0;
        where = '';
        manual = toastTime = 0;
        busy = false;
        body.classList.remove('fading');
        canvas.focus({ preventScroll: true });
      },
      steady ? 0 : 255,
    );
  }
  let sensor = null,
    plate = null;
  const print = $('#framed img'),
    rack = $('#lens'),
    resetLens = $('#clarity'),
    point = $('#reticle');
  function expose(target) {
    if (!sensor || phase !== 'framed') return;
    sensor.mark = target
      ? { x: sensor.left + target.x / sensor.zoom, y: sensor.top + target.y / sensor.zoom }
      : null;
    let uri = target ? view.picture(s, sensor, target) : plate;
    if (!uri) uri = plate = view.picture(s, sensor, null);
    post.exposing();
    print.src = uri;
    $('#save').href = uri;
    resetLens.hidden = !target;
    $('#lensHint').textContent = tr(target ? 'Fuoco selezionato' : 'Tocca la foto per mettere a fuoco');
    $('#lensGuide').classList.toggle('lockedLens', !!target);
    for (const key of optics) key.setAttribute('aria-pressed', String(+key.dataset.mm === sensor.zoom));
    point.hidden = !target;
    if (target) {
      point.style.left = target.x * 100 + '%';
      point.style.top = target.y * 100 + '%';
      if (!steady)
        point.animate(
          [
            { opacity: 1, transform: 'translate(-50%,-50%) scale(1.45)' },
            { opacity: 1, offset: 0.36, transform: 'translate(-50%,-50%)' },
            { opacity: 0 },
          ],
          { duration: 880 },
        );
    }
  }
  const optics = document.querySelectorAll('#optics button');
  function focalLength(zoom) {
    if (!sensor || phase !== 'framed' || sensor.zoom === zoom) return;
    const { left, top, mark } = sensor;
    const principal = mark || { x: left + 0.5 / sensor.zoom, y: top + 0.5 / sensor.zoom };
    const crop = (t) => clamp(t - 0.5 / zoom, 0, 1 - 1 / zoom);
    sensor.left = crop(principal.x);
    sensor.top = crop(principal.y);
    sensor.zoom = zoom;
    plate = null;
    expose(mark ? { x: (mark.x - sensor.left) * zoom, y: (mark.y - sensor.top) * zoom } : null);
  }
  for (const key of optics) key.onclick = () => focalLength(+key.dataset.mm);
  rack.addEventListener('click', (e) => {
    const rect = print.getBoundingClientRect();
    let x = 0.5,
      y = 0.5;
    if (e.detail !== 0 && rect.width > 0 && rect.height > 0) {
      x = clamp((e.clientX - rect.left) / rect.width, 0.002, 0.998);
      y = clamp((e.clientY - rect.top) / rect.height, 0.002, 0.998);
    }
    expose({ x, y });
  });
  resetLens.onclick = () => {
    expose(null);
    rack.focus({ preventScroll: true });
  };
  function locationName() {
    return tr(
      flights?.line
        ? 'Espresso del Nord'
        : flights
          ? 'Sopra i tetti'
          : s.room
            ? 'La Bottega'
            : shopNames[s.hall] || w.place(),
    );
  }
  function photo() {
    if (phase !== 'play' || busy) return;
    sensor = {
      width: window.innerWidth,
      height: window.innerHeight,
      still: true,
      zoom: 1,
      top: 0,
      left: 0,
      mark: null,
    };
    $('#framed figcaption span').textContent = locationName();
    post.prepare(locationName());
    modal('framed');
    expose(null);
  }
  function nearest() {
    const kitten = withinReach(s, pkg.world.rooms.Inn);
    if (kitten) return kitten;
    const tool = station(s, visits.rooms[s.hall]);
    if (tool) return tool;
    const hearth = visits.rooms[s.hall]?.fire;
    if (s.room || hearth) {
      let [x, y, z] = s.room
        ? [-2.56, 1.53, 0.81]
        : [...street(visits.rooms[s.hall], hearth[0], hearth[1] + 0.19), hearth[2] + 0.18];
      const d = hypot(x - s.x, y - s.y);
      if (
        d < 2.642 &&
        cos(Math.atan2(x - s.x, y - s.y) - s.yaw) > 0.866 &&
        Math.abs(Math.atan2(z - s.z, d) - s.pitch) < 0.56
      ) {
        return { a: { id: 'stoke', p: [x, y, z] }, d, active: true };
      }
    }
    if (s.room) return workshop.area();
    const bird = atFeeder(s, pkg.world);
    if (bird) return bird;
    const pair = approachPair(s);
    if (pair) return pair;
    const pane = view.panes.focus(s);
    if (pane && !flights) return pane;
    const threshold = visits.door();
    if (s.hall) {
      if (threshold) return threshold;
      if (s.hall === 'Post') {
        const writing = approachCounter(s, visits.rooms.Post);
        const [u, v, z] = visits.rooms.Post.detail;
        const [x, y] = street(visits.rooms.Post, u, v),
          d = hypot(s.x - x, s.y - y);
        if (d < 1.743 && cos(Math.atan2(x - s.x, y - s.y) - s.yaw) > 0.808 && s.pitch < 0.21) {
          const alignment =
            cos(Math.atan2(x - s.x, y - s.y) - s.yaw) * cos(Math.atan2(z - s.z, d) - s.pitch);
          if (s.pitch > -0.178 || !writing || alignment > writing.aim)
            return { a: { id: 'deskBell', p: [x, y, z] }, d, active: true };
        }
        if (writing) return writing;
      }
      return null;
    }
    let place = w.area();
    const person = team.close();
    if (threshold) {
      const diff = ({
        a: {
          p: [x, y],
        },
      }) => 1 - cos(Math.atan2(x - s.x, y - s.y) - s.yaw);
      if (!place?.active || diff(threshold) < diff(place)) place = threshold;
    }
    if (!person || !village.inReach(person.person)) return place;
    if (village.speaking?.p === person.person && !village.speaking.answer) return person;
    if (!place?.active) return person;
    const score = (p) => {
      let [x, y, z] = p.a.p;
      let a = Math.atan2(x - s.x, y - s.y) - s.yaw,
        b = Math.atan2(z - s.z, p.d) - s.pitch;
      return 1 - cos(a) * cos(b) + 0.079 * p.d;
    };
    return score(person) < score(place) ? person : place;
  }
  function leaveMoon() {
    const cue = s.midnight;
    if (!cue?.track) return;
    s.yaw = cue.yaw;
    s.pitch = cue.pitch;
    delete s.fov;
    delete s.midnight;
    gates.bell = -150;
    if (!steady) $('#fade').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 187 });
  }
  function trigger() {
    if (phase !== 'play' || busy || lookout?.track) return;
    if (s.midnight?.track) {
      leaveMoon();
      return;
    }
    if (s.petting) {
      delete s.petting;
      return;
    }
    if (player.active) {
      endGreeting();
      return;
    }
    if (flights) {
      jump(flights.line ? 'station' : 'sleigh');
      return;
    }
    let zone = nearest();
    if (!zone || !zone.active) return;
    manual = 0;
    arrive = 0;
    let id = zone.a.id;
    if (id === 'write') {
      writeLetter();
      return;
    }
    if (zone.shop) {
      through(zone.shop);
      return;
    }
    if (id === 'clearPane') {
      wipe(zone);
      return;
    }
    if (zone.person) {
      if (!village.greet(zone.person)) return;
      team.greet(zone.person);
      manual = 0;
      if (!steady) {
        declined = null;
        freeUntil = -1;
        focus = { p: zone.person, end: s.t + 0.86 };
      }
      return;
    }
    if (id === 'sleigh' || id === 'station') {
      board(id === 'station');
      return;
    }
    if (id === 'workshop') {
      enterShop();
      return;
    }
    if (id === 'door') {
      jump('square');
      return;
    }
    if (id === 'mirror') {
      modal('film');
      return;
    }
    if (id === 'listen') {
      greetSanta();
      return;
    }
    if (id === 'piano') {
      cancelKeys();
      releaseView(true);
      manual = arrive = 0;
      if (isLocked()) document.exitPointerLock();
      if (!steady) $('#fade').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 279 });
      keys.sit();
      post.keep('piano');
      return;
    }
    if (gates[id] > s.t) return;
    post.keep(id);
    if (id === 'bell') {
      closeDetail();
      releaseView(true);
      cancelKeys();
      beginFlight(s);
    }
    if (id === 'seeds') beginOffering(s);
    if (id === 'ginger') {
      releaseView(true);
      cancelKeys();
      s.petting = { at: s.t, track: true };
      audio.cue(id);
      return;
    }
    if (id === 'carrot') {
      s.treat = {
        i: zone.i,
        at: s.t,
        from: [
          s.x + 0.471 * sin(s.yaw) + 0.194 * cos(s.yaw),
          s.y + 0.471 * cos(s.yaw) - 0.194 * sin(s.yaw),
          s.z - 0.624,
        ],
      };
    }
    if (id === 'stoke') {
      s.tending = s.room ? 'Atelier' : s.hall;
      const [x, y, z] = zone.a.p;
      if (!steady) s.breathing = { at: s.t, x, y, z, place: s.tending };
    }
    engage(s, id);
    const seconds =
      duration(id) ||
      {
        seeds: offeringTime,
        carrot: 4.157,
        stoke: 4.7,
        bell: 3.72,
        deer: 2.41,
        bakery: 4.59,
        mail: 4.46,
        sleigh: 1,
      }[id] ||
      1;
    gates[id] = s.t + seconds;
    audio.cue(id);
    if (id === 'mail') {
      village.notify('posted');
      team.posted();
      toast('Nora porterà la letterina alla bottega.', 3.1);
    }
  }
  function animate(dt) {
    const age = (k) => s.t - (gates[k] || -150);
    let u = age('bell') + 3.72;
    s.swing = u > 4 ? 0 : sin(u * 6.522) * exp(-1.04 * u) * 0.73;
    s.bell = u > 14 ? 0 : min(1, u * 2.7) * clamp((14 - u) * 0.13, 0, 1);
    u = age('deer') + 2.41;
    s.sniff = u > 2.41 ? 0 : sin((u * PI) / 2.41) ** 2 * (0.9 + 0.215 * sin(u * 15));
    u = age('bakery') + 4.59;
    s.bake = u > 4.59 ? 0 : sin((u * PI) / 4.59) * (0.69 + 0.31 * cos(u * 26.4));
    s.musicBox = u > 4.59 ? 0 : u / 4.59;
    u = age('mail') + 4.46;
    s.mail = u > 4.46 ? 0 : u / 4.46;
  }
  function look(x, y, p = 1) {
    if (player.active) return;
    if (phase !== 'play' || busy) return;
    arrive = 0;
    releaseView(true);
    freeCamera(s);
    if (s.petting && (x || y)) delete s.petting;
    let k = p === 1 ? 0.0032 : 2.22 / max(innerHeight, 493);
    if (flights) {
      flyYaw = clamp(flyYaw + x * k, -2.36, 1.56);
      flyPitch = clamp(flyPitch - y * k, -0.751, 1.274);
      flights.until = flights.t + 3.53;
      return;
    }
    s.yaw += x * k;
    s.pitch = clamp(s.pitch - y * k, -1.34, 1.34);
  }
  function drive(dt) {
    if (player.active) {
      workshop.follow(dt);
      s.speech = player.render();
      return;
    }
    if (arrive > 0) {
      arrive = max(0, arrive - dt * 0.72);
      s.pitch = opening.pitch + 0.073 * arrive ** 2;
    }
    const a = down('ArrowRight') - down('ArrowLeft');
    const pitch = down('PageUp') - down('PageDown');
    if (a || pitch) {
      arrive = 0;
      releaseView(true);
      s.yaw += a * dt * 1.63;
      s.pitch = clamp(s.pitch + pitch * dt * 1.1, -1.34, 1.34);
    }
    const f = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') + sticks[1];
    const r = down('KeyD') - down('KeyA') + sticks[0];
    const speed = down('ShiftLeft', 'ShiftRight') ? 4.7 : 2.76;
    if (a || pitch || f || r) {
      freeCamera(s);
      delete s.petting;
    }
    attention(dt, a || pitch || f || r);
    if (s.hall) {
      visits.tick(dt, f, r, speed, steady, audio.step);
      return;
    }
    if (s.room) {
      s.fov = workshop.lens();
      workshop.tick(dt, f, r, speed * 0.62, steady, (_, fast) => audio.step(true, fast));
      return;
    }
    w.tick(dt, f, r, speed, steady, (bridge, run) => {
      view.traces.step(w);
      audio.step(bridge, run);
    });
    composeDetail(dt, !!(f || r));
    swingLamp(s, w.stride, w.bob, dt);
    if (w.walked > 2 || a || pitch) manual = 0;
  }
  const nightLight = $('#nightLight');
  const outdoors = () => !flights && !lookout?.track && canCarry(s);
  function showLantern() {
    const visible = outdoors();
    if (visible === nightLight.hidden) nightLight.hidden = !visible;
    if (!visible) return;
    const on = !!s.carry?.on;
    const label = tr(on ? 'Riponi la lanterna' : 'Accendi la lanterna');
    if (nightLight.getAttribute('aria-label') === label) return;
    nightLight.setAttribute('aria-label', label);
    nightLight.title = label + ' (H)';
    nightLight.setAttribute('aria-pressed', String(on));
  }
  function nightWalk() {
    if (phase !== 'play' || busy || !outdoors()) return;
    changeLamp(s);
    audio.cue(s.carry.on ? 'lantern' : 'lower');
    showLantern();
    hint.style.opacity = 0;
  }
  nightLight.onclick = nightWalk;
  function hud() {
    showLantern();
    if (busy) {
      act.hidden = true;
      hint.style.opacity = 0;
      tag.style.opacity = 0;
      return;
    }
    body.classList.toggle('byFire', !!s.petting);
    if (s.petting) {
      hint.style.opacity = tag.style.opacity = 0;
      act.hidden = false;
      act.dataset.id = 'leaveGinger';
      $('#act span').textContent = tr('Alzati');
      return;
    }
    body.classList.toggle('watchingSky', !!s.midnight?.track);
    if (s.midnight?.track) {
      hint.style.opacity = 0;
      tag.style.opacity = 0;
      act.hidden = false;
      act.dataset.id = 'backToBell';
      $('#act span').textContent = tr('Torna alla campana');
      return;
    }
    const place = locationName();
    if (place !== where) {
      where = place;
      $('#location span').textContent = place;
      placeTime = s.t + 3.2;
    }
    $('#location').classList.toggle('show', s.t < placeTime);
    if (s.t >= toastTime) $('#message').style.opacity = 0;
    if (flights) {
      tag.style.opacity = 0;
      hint.style.opacity = 0;
      act.hidden = false;
      act.dataset.id = 'ride';
      $('#act span').textContent = tr(flights.line ? 'Scendi dal treno' : 'Scendi dalla slitta');
      if (flights.line) $('#seat span').textContent = tr(flights.front ? 'Carrozza' : 'Locomotiva');
      return;
    }
    if (lookout && lookout.track) {
      act.hidden = true;
      hint.style.opacity = 0;
      tag.style.opacity = 0;
      return;
    }
    const zone = nearest();
    const prompt = tr(zone?.person ? village.prompt(zone.person) : nearby[zone?.a.id]);
    const can = zone?.active && !!prompt && !(gates[zone.a.id] > s.t);
    act.hidden = !can;
    if (can && (act.dataset.id !== zone.a.id || act.lastElementChild.textContent !== prompt)) {
      act.dataset.id = zone.a.id;
      $('#act span').textContent = prompt;
    }
    hint.style.opacity = manual > s.t && !can && !village.speaking ? 1 : 0;
    hint.style.visibility = can ? 'hidden' : 'visible';
    let alpha = 0;
    if (zone && !zone.active && zone.d < 6.7) {
      marker.fromArray(zone.a.p);
      marker.z += 0.449;
      marker.project(view.camera);
      if (marker.z < 1 && marker.z > 0 && Math.abs(marker.x) < 0.926 && Math.abs(marker.y) < 0.789) {
        tag.style.left = (marker.x + 1) * 50 + '%';
        tag.style.top = (1 - marker.y) * 50 + '%';
        alpha = clamp(6.7 - zone.d, 0, 1) * (0.87 + 0.127 * sin(3.43 * s.t));
      }
    }
    tag.style.opacity = alpha;
  }
  let origin = 'welcome';
  const canTour = () =>
    !busy && !flights && !s.piano && !s.petting && !s.midnight?.track && !visits.path && !player.active;
  const guide = promenade(pkg, view, (place) => {
    last = performance.now();
    phase = origin;
    audio.pause(false, false);
    village.pause(document.hidden);
    if (phase === 'welcome') {
      body.classList.add('welcome');
      if (place) begin();
      else $('#guide').focus({ preventScroll: true });
    } else {
      if (!muted) audio.start();
      canvas.focus({ preventScroll: true });
    }
    if (!steady) $('#fade').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 317 });
    if (place === 'workshop') {
      if (s.room) workshop.approach(steady);
      else {
        if (s.hall) {
          s.hall = null;
          delete s.entry;
          delete s.lastEntry;
          navRoom();
        }
        enterShop(true);
      }
    } else if (place) jump(place);
    else view.render(s, 0);
  });
  const firewatch = fireside({
    room: pkg.world.rooms.Inn,
    view,
    audio,
    quiet: () => muted,
    wake: silence,
    exit(explore) {
      last = performance.now();
      phase = origin;
      village.pause(document.hidden);
      if (origin === 'welcome') {
        body.classList.add('welcome');
        if (explore) begin();
        else $('#firstHearth').focus({ preventScroll: true });
      } else {
        canvas.focus({ preventScroll: true });
      }
      if (explore) jump('fireside');
      else {
        if (!steady) $('#fade').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 313 });
        view.render(s, 0);
      }
    },
  });
  function rest() {
    if (!canTour() || $('#firstHearth').disabled || !['play', 'commands', 'welcome'].includes(phase))
      return;
    if (phase === 'commands') modal('');
    origin = phase;
    if (isLocked()) document.exitPointerLock();
    cancelKeys();
    body.classList.remove('welcome');
    phase = 'fireside';
    village.pause(true);
    firewatch.open(steady);
    if (!steady) $('#fade').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 426 });
  }
  function takeTour() {
    if (!canTour() || $('#guide').disabled || !['play', 'commands', 'welcome'].includes(phase)) return;
    if (phase === 'commands') modal('');
    origin = phase;
    if (isLocked()) document.exitPointerLock();
    cancelKeys();
    body.classList.remove('welcome');
    phase = 'promenade';
    village.pause(true);
    audio.pause(true, true);
    canvas.focus({ preventScroll: true });
    if (!steady) $('#fade').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 309 });
    guide.run(steady, muted);
  }
  function step(now) {
    try {
      if (phase === 'fireside') {
        firewatch.frame(now);
        last = now;
        requestAnimationFrame(step);
        return;
      }
      if (phase === 'dispatch') {
        if (!document.hidden) courier.paint(now);
        last = now;
        requestAnimationFrame(step);
        return;
      }
      if (phase === 'promenade') {
        if (!document.hidden) {
          if (origin === 'welcome' && guide.playing) {
            const dt = clamp((now - last) * 0.001, 0, 0.086);
            s.t += dt;
            team.step(dt);
          }
          guide.paint(now);
        }
        last = now;
        requestAnimationFrame(step);
        return;
      }
      if (document.hidden || !(phase === 'welcome' || phase === 'play')) {
        last = now;
        requestAnimationFrame(step);
        return;
      }
      const dt = min(0.086, max(0, (now - last) * 0.001));
      if (phase === 'welcome' && dt < 0.032) {
        requestAnimationFrame(step);
        return;
      }
      last = now;
      s.t += dt;
      if (phase === 'welcome') {
        s.pitch = opening.pitch + 0.073 + (steady ? 0 : 0.003 * sin(s.t * 0.35));
        s.yaw = steady ? 0 : 0.014 * sin(s.t * 0.28);
      } else if (visits.path) {
        if (visits.advance()) finishDoor();
      } else if (!busy) {
        if (s.piano) keys.tick();
        else if (flights) fly(dt);
        else drive(dt);
      }
      if (s.petting && (s.hall !== 'Inn' || s.t - s.petting.at >= cuddleLength)) delete s.petting;
      follow(s, innerWidth / innerHeight, steady);
      makeWay(w, dt);
      carry(s);
      s.steady = steady;
      const stokeAge = s.t - (gates.stoke ?? -20) + 4.7;
      s.stoke = stokeAge >= 0 && stokeAge < 4.7 ? breathe(stokeAge).power : 0;
      if (
        s.breathing &&
        (s.t - s.breathing.at >= 4.196 || s.breathing.place !== (s.room ? 'Atelier' : s.hall) || steady)
      )
        delete s.breathing;
      if (!s.room) {
        animate(dt);
        const event = team.step(dt);
        if (event) village.notify(event);
        village.step(dt, view.weather.now, phase === 'play' && !busy && !s.hall);
        if (event === 'collected' && s.t > toastTime) toast('Nora ha ritirato la tua letterina.');
        if (event === 'delivered') {
          toast('La tua letterina è arrivata da Babbo Natale!', 4.1);
          audio.cue('delivered');
        }
        if (!s.hall && !visits.path) team.space();
      }
      view.render(s, dt);
      if (phase === 'play') {
        if (!s.piano) hud();
        audio.update(s, dt, view.weather.now);
      }
      requestAnimationFrame(step);
    } catch (e) {
      fail(e);
    }
  }
  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (document.fullscreenEnabled) document.documentElement.requestFullscreen().catch(() => {});
  }
  $('#expand').hidden = !document.fullscreenEnabled;
  $('#expand').onclick = fullscreen;
  $('#audio').onclick = $('#clipSound').onclick = silence;
  $('#guide').onclick = $('#menuTour').onclick = takeTour;
  $('#firstHearth').onclick = $('#menuHearth').onclick = rest;
  $('#start').onclick = () => begin();
  $('#direct').onclick = () => begin(true);
  $('#stepBack').onclick = endGreeting;
  $('#portraitLens').onclick = () => {
    workshop.portraitView(!workshop.portrait, steady);
    $('#portraitLens').setAttribute('aria-pressed', String(workshop.portrait));
  };
  $('#dry').onclick = () => {
    s.clean = !s.clean;
    $('#dry').setAttribute('aria-pressed', String(s.clean));
    soundLabels();
  };
  $('#outdoor').onclick = () => jump('square');
  $('#street').onclick = () => {
    if (s.hall && visits.door()) through(s.hall);
    else jump('street');
  };
  $('#glass').onclick = () => {
    if (s.room && !busy) modal('film');
  };
  $('#mapButton').onclick = () => modal('mapPanel');
  $('#how').onclick = () => modal('commands');
  $('#reset').onclick = () => jump('start');
  act.onclick = trigger;
  for (const tab of document.querySelectorAll('[data-group]'))
    tab.onclick = () => {
      for (const choice of document.querySelectorAll('[data-group]'))
        choice.setAttribute('aria-pressed', String(choice === tab));
      for (const button of document.querySelectorAll('#lookouts button'))
        button.hidden = (button.dataset.set || 'views') !== tab.dataset.group;
      $('#lookouts').dataset.section = tab.dataset.group;
      $('#lookouts').setAttribute('aria-labelledby', tab.id);
    };
  for (const button of document.querySelectorAll('#lookouts button'))
    button.onclick = () => jump(button.dataset.view);
  const modes = [...document.querySelectorAll('button[data-quality]')];
  const qualityKey = 'vigilia.graphics';
  function displayMode(profile, save) {
    if (!modes.some((b) => b.dataset.quality === profile)) profile = view.profile;
    for (const option of modes)
      option.setAttribute('aria-pressed', String(option.dataset.quality === profile));
    if (profile !== view.profile || !save) view.mode(profile);
    if (save) {
      try {
        localStorage.setItem(qualityKey, profile);
      } catch {}
      view.render(s, 0);
    }
  }
  for (const option of modes) option.onclick = () => displayMode(option.dataset.quality, true);
  let preference;
  try {
    preference = localStorage.getItem(qualityKey);
  } catch {}
  displayMode(preference, false);
  addEventListener('resize', () => {
    if (!['play', 'welcome', 'fireside', 'dispatch', 'promenade'].includes(phase) && !cinema.locked)
      view.render(s, 0);
  });
  $('#groundSnow').onchange = (e) => {
    s.frost = e.target.checked;
    view.render(s, 0);
  };
  $('#townVoices').onchange = (e) => village.voices(e.target.checked);
  $('#steady').onchange = (e) => (steady = e.target.checked);
  $('#picture').onclick = photo;
  const conditionsButtons = [...document.querySelectorAll('#snowfall button')];
  function setWeather(mode) {
    chooseSky(s, mode);
    for (const key of conditionsButtons) key.setAttribute('aria-pressed', String(key.dataset.sky === mode));
    if (phase === 'play')
      toast(
        {
          auto: 'Nevicata variabile',
          snow: 'Neve fitta',
          clear: 'Cielo sereno con aurora boreale',
          dawn: 'Le prime luci sulle montagne',
        }[mode],
        1.68,
      );
  }
  for (const btn of conditionsButtons) btn.onclick = () => setWeather(btn.dataset.sky);
  $('#panels').onclick = (e) => {
    if (e.target === $('#panels') || e.target.closest('.exit')) {
      if (phase === 'cinema') cinema.leave();
      else modal('');
    }
  };
  video.onended = () => {
    if (phase === 'film') modal('');
  };
  const arrows = [
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'PageUp',
    'PageDown',
    'KeyW',
    'KeyS',
    'KeyA',
    'KeyD',
    'ShiftLeft',
    'ShiftRight',
  ];
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || busy || body.classList.contains('simpleView')) return;
    const code = e.code;
    if (e.isComposing) return;
    if (e.target.closest?.('#writeDesk input,#letter input') && !['Escape', 'Tab'].includes(code)) return;
    if (phase === 'cinema' && code !== 'Tab') {
      if (code === 'Escape' && !e.repeat && !document.fullscreenElement) {
        e.preventDefault();
        cinema.leave();
      }
      return;
    }
    if (courier.key(e)) return;
    if (code === 'KeyJ' && !e.repeat && phase === 'welcome') {
      firstLetter();
      return;
    }
    if (code === 'KeyJ' && !e.repeat && ['play', 'album'].includes(phase) && !s.piano) {
      writeLetter();
      return;
    }
    if (firewatch.key(e)) return;
    if (guide.key(e)) return;
    if (keys.key(e)) return;
    if (code === 'KeyG' && !e.repeat) {
      takeTour();
      return;
    }
    if (code === 'KeyK' && !e.repeat) {
      rest();
      return;
    }
    if (code === 'Tab' && phase !== 'promenade' && phase !== 'play' && phase !== 'welcome') {
      let btns = [
        ...document.querySelectorAll(
          '#' +
            phase +
            ' button,#' +
            phase +
            ' input,#' +
            phase +
            ' a,#' +
            phase +
            ' video,#' +
            phase +
            ' select,#' +
            phase +
            ' canvas[tabindex="0"]',
        ),
      ].filter((el) => !el.disabled && el.offsetWidth > 0);
      let i = btns.indexOf(document.activeElement);
      if (i < 0 || (!e.shiftKey && i === btns.length - 1) || (e.shiftKey && i === 0)) {
        e.preventDefault();
        btns[e.shiftKey ? btns.length - 1 : 0]?.focus();
      }
      return;
    }
    if (code === 'KeyB' && !e.repeat && phase === 'play' && !s.room) {
      s.frost = s.frost === false;
      $('#groundSnow').checked = s.frost;
      toast(s.frost ? 'Brina e riflessi' : 'Superfici originali', 1.42);
      return;
    }
    if (code === 'KeyN' && !e.repeat && (phase === 'play' || phase === 'commands')) {
      const i = skies.indexOf(s.forecast?.mode || 'auto');
      setWeather(skies[(i + 1) % skies.length]);
      return;
    }
    if (code === 'KeyV' && !e.repeat) {
      silence();
      return;
    }
    if (code === 'KeyF' && !e.repeat) {
      fullscreen();
      return;
    }
    if (phase === 'welcome') {
      if ((code === 'Enter' || code === 'Space') && !e.target.closest?.('button')) {
        e.preventDefault();
        begin();
      }
      return;
    }
    if (code === 'Escape' && !e.repeat) {
      if (phase === 'letter' && letters.escape()) {
        e.preventDefault();
        return;
      }
      if (phase === 'framed' && post.closeDesk()) {
        e.preventDefault();
        return;
      }
      if (phase === 'album') {
        e.preventDefault();
        $('#backToMap').click();
        return;
      }
      if (s.petting && phase === 'play') {
        trigger();
        return;
      }
      if (s.midnight?.track && phase === 'play') {
        leaveMoon();
        return;
      }
      if (player.active && phase === 'play') {
        endGreeting();
        return;
      }
      if (isLocked()) document.exitPointerLock();
      else if (flights && phase === 'play') jump(flights.line ? 'station' : 'sleigh');
      else if (s.hall && phase === 'play') jump('street');
      else modal(phase === 'play' ? 'commands' : '');
      return;
    }
    if (code === 'KeyM' && !e.repeat) {
      if (phase === 'album') {
        $('#backToMap').click();
        return;
      }
      toggle('mapPanel');
      return;
    }
    if (code === 'KeyC' && !e.repeat) {
      toggle('commands');
      return;
    }
    if (phase !== 'play') return;
    if (code === 'KeyH' && !e.repeat) {
      nightWalk();
      return;
    }
    if (s.room && !e.repeat && /^Digit[123]$/.test(code)) {
      if (!player.active) greetSanta();
      player.select(+code.slice(-1) - 1);
      return;
    }
    if (player.active) {
      if (code === 'KeyZ') {
        if (!e.repeat) $('#portraitLens').click();
        return;
      }
      if (e.target.matches?.('input[type=range]') && code.startsWith('Arrow')) return;
      if (code === 'Space' && !e.target.closest?.('button')) {
        e.preventDefault();
        if (!e.repeat) player.toggle();
        return;
      }
      if (arrows.includes(code)) {
        e.preventDefault();
        return;
      }
    }
    if (arrows.includes(code)) {
      e.preventDefault();
      held.add(code);
      return;
    }
    if (e.repeat) return;
    if (code === 'KeyT' && flights?.line) {
      changeSeat();
      return;
    }
    if (code === 'KeyP') {
      photo();
      return;
    }
    if (code === 'KeyR') {
      jump('start');
      return;
    }
    if (code === 'KeyE' || (code === 'Space' && !e.target.closest?.('button'))) {
      e.preventDefault();
      trigger();
    }
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', cancelKeys);
  document.addEventListener('visibilitychange', () => {
    cancelKeys();
    last = performance.now();
    if (document.hidden && phase === 'film') video.pause();
    player.overlay(document.hidden || phase !== 'play');
  });
  document.addEventListener('pointerlockchange', () => {
    cancelKeys();
    body.classList.toggle('locked', isLocked());
  });
  document.addEventListener('mousemove', (e) => {
    if (isLocked()) look(e.movementX, e.movementY);
  });
  let rubbed = -100;
  function wipe(zone, quick = false) {
    view.panes.wipe(zone, s.t, quick);
    if (!quick || s.t - (s.knock?.at ?? -20) > 3.491) s.knock = { at: s.t, id: zone.item.id };
    if (s.t - rubbed > 0.302) {
      audio.cue('cloth');
      rubbed = s.t;
    }
  }
  function touchGlass(e) {
    if (s.room || flights || lookout?.track || busy) return null;
    const rect = canvas.getBoundingClientRect();
    const x = (2 * (e.clientX - rect.left)) / rect.width - 1,
      y = 1 - (2 * (e.clientY - rect.top)) / rect.height;
    // Keep an outer strip free for turning on touch screens, even up close.
    if (Math.abs(x) > 0.842 || Math.abs(y) > 0.824) return null;
    return view.panes.pointAt(s, x, y, view.camera);
  }
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.addEventListener('pointerdown', (e) => {
    if (s.piano || phase !== 'play' || cursor || busy || player.active || e.button !== 0) return;
    if (isLocked()) {
      if (!flights) trigger();
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    const pane = touchGlass(e);
    cursor = { x: e.clientX, y: e.clientY, id: e.pointerId, d: 0, pane };
    if (pane) wipe(pane);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!cursor || e.pointerId !== cursor.id || isLocked()) return;
    let x = e.clientX - cursor.x,
      y = e.clientY - cursor.y;
    cursor.x = e.clientX;
    cursor.y = e.clientY;
    cursor.d += hypot(x, y);
    if (cursor.pane) {
      const hit = touchGlass(e);
      if (hit?.item === cursor.pane.item) wipe(hit, true);
      return;
    }
    look(x, y, e.pointerType === 'touch' ? 2 : 1);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (cursor?.id !== e.pointerId) return;
    let click = cursor.d < 4 && !cursor.pane;
    cursor = null;
    if (click && !flights && nearest()?.active) trigger();
  });
  canvas.addEventListener('pointercancel', () => (cursor = null));
  canvas.addEventListener('dblclick', (e) => {
    if (
      phase === 'play' &&
      !player.active &&
      !s.piano &&
      !mobile() &&
      !nearest()?.active &&
      !isLocked() &&
      canvas.requestPointerLock
    ) {
      e.preventDefault();
      try {
        canvas.requestPointerLock()?.catch(() => {});
      } catch {}
    }
  });
  function moveStick(e) {
    if (e.pointerId !== finger) return;
    let box = feet.getBoundingClientRect();
    let x = e.clientX - box.x - box.width * 0.5,
      y = e.clientY - box.y - box.height * 0.5;
    let d = max(34, hypot(x, y));
    x /= d;
    y /= d;
    sticks = [x, -y];
    $('#feet div').style.transform = 'translate(' + x * 34 + 'px,' + y * 34 + 'px)';
  }
  feet.addEventListener('pointerdown', (e) => {
    if (phase !== 'play' || finger !== null) return;
    finger = e.pointerId;
    feet.setPointerCapture(finger);
    moveStick(e);
  });
  feet.addEventListener('pointermove', moveStick);
  for (let type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    feet.addEventListener(type, (e) => {
      if (e.pointerId === finger) removeStick();
    });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    $('#trouble').hidden = false;
    $('#trouble').textContent = tr('Ripristino della grafica in corso…');
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  if (LOCAL_INSPECTION && location.hash === '#debug')
    window.walk = {
      postalCamera,
      letters,
      courier,
      souvenir,
      village,
      nearest,
      visits,
      w,
      s,
      workshop,
      player,
      get takes() {
        return currentVoices().takes;
      },
      jump,
      trigger,
      view,
      audio,
      team,
      held,
      modal,
      guide,
      firewatch,
      get mode() {
        return phase;
      },
      setTime(t) {
        flights.t = t;
      },
    };
  function refreshLanguage() {
    post.language();
    letters.refresh();
    keys.show();
    const { takes, piazza } = currentVoices();
    view.lettering(locale());
    player.language(takes);
    village.language(piazza);
    if (player.active) s.speech = player.render();
    soundLabels();
    $('#go').textContent = tr('Esplora il villaggio');
    $('#message').textContent = tr(notice);
    where = '';
    mapPosition();
    if (phase === 'fireside') {
      firewatch.refresh();
      return;
    }
    if (phase === 'promenade') {
      guide.refresh();
      return;
    }
    if (phase === 'dispatch') {
      courier.language();
      return;
    }
    if (phase === 'cinema') {
      cinema.language();
      return;
    }
    if (s.room) placeLetter();
    if (phase !== 'welcome' && !busy) hud();
    if (phase === 'framed' && sensor) {
      $('#framed figcaption span').textContent = locationName();
      post.refresh(locationName());
      const mark = sensor.mark;
      plate = null;
      expose(
        mark ? { x: (mark.x - sensor.left) * sensor.zoom, y: (mark.y - sensor.top) * sensor.zoom } : null,
      );
    }
    if (phase !== 'play' && phase !== 'welcome') view.render(s, 0);
  }
  language.onChange(refreshLanguage);
  refreshLanguage();
  s.pitch = opening.pitch + 0.073;
  team.atBridge();
  team.step(0);
  view.render(s, 0);
  $('#firstHearth').disabled =
    $('#firstNote').disabled =
    $('#start').disabled =
    $('#guide').disabled =
    $('#direct').disabled =
      false;
  body.classList.remove('loading');
  requestAnimationFrame(step);
}
main().catch(fail);
