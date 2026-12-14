// The visitors initiate a greeting by pressing the interaction button. A
// resident may instead initiate a short exchange when the visitor lingers.
const { hypot, cos, sin, abs, min, max } = Math;
const sat = (x) => min(1, max(0, x));
const away = (p, s) => hypot(s.x - p.x, s.y - p.y);

export function encounters() {
  const memory = new Map();
  let quietUntil = 0,
    letter = 'none';
  function info(p) {
    const name = p.r.name;
    if (!memory.has(name))
      memory.set(name, {
        visits: 0,
        replies: 0,
        met: false,
        wait: 0,
        next: 0,
        recent: [],
        mail: null,
        last: -10,
        returnBy: 0,
      });
    return memory.get(name);
  }
  function approach(p, s, dt) {
    const m = info(p),
      d = away(p, s);
    if (d > 4.65) {
      m.met = false;
      m.wait = 0;
      m.returnBy = 0;
    }
    const dx = p.x - s.x,
      dy = p.y - s.y;
    const facing = dx * sin(s.yaw) + dy * cos(s.yaw);
    const tilt = Math.atan2(p.z + p.r.eye - s.z, d);
    const welcoming = p.receiving && !m.visits && s.y < p.y;
    if (
      m.met ||
      d > (welcoming ? 3.635 : 2.65) ||
      facing < 0.67 * d ||
      abs(tilt - s.pitch) > 0.84 ||
      s.t < quietUntil ||
      m.next > s.t
    ) {
      m.wait = 0;
      return false;
    }
    m.wait += dt;
    return m.wait > (welcoming ? 0.315 : 0.46);
  }
  function notify(event) {
    if (event === 'posted') {
      letter = 'onway';
      const n = memory.get('Nora');
      if (n) n.mail = null;
    } else if (event === 'collected') letter = 'got';
    else if (event === 'delivered') letter = 'sent';
  }
  function select(p, s, isReply, weather) {
    const nora = p.r.name === 'Nora',
      m = info(p);
    const variants = nora ? ['reply', 'bag', 'eve', 'hello'] : ['reply', 'path', 'eve'];
    const contextual = nora
      ? weather.snow > 0.54
        ? 'snow'
        : letter === 'none'
          ? 'wish'
          : 'bag'
      : hypot(p.x + 6.57, p.y) < 1.9
        ? 'oven'
        : hypot(p.x - 1.771, p.y - 2.885) < 1.83
          ? 'tree'
          : weather.snow > 0.54
            ? 'snow'
            : weather.cloud < 0.095
              ? 'moon'
              : 'lights';
    let key;
    if (nora && letter !== 'none' && m.mail !== letter) {
      key = m.mail = letter;
    } else if (isReply) {
      key = variants[m.replies++ % variants.length];
      if (m.recent[0] === key) key = variants[m.replies++ % variants.length];
    } else if (!m.visits) {
      key = 'first';
    } else {
      const possibilities = [contextual, 'back', nora ? 'bag' : 'lights'];
      key =
        possibilities.find((k) => !m.recent.includes(k)) ||
        possibilities.find((k) => k !== m.recent[0]) ||
        'back';
    }
    if (!isReply) m.visits++;
    m.met = true;
    m.last = s.t;
    m.wait = 0;
    m.next = s.t + 34;
    m.recent = [key, m.recent[0]];
    m.returnBy = isReply ? 0 : s.t + 7.61;
    quietUntil = s.t + 5.73;
    return key;
  }
  return {
    info,
    approach,
    notify,
    select,
    meet(p) {
      quietUntil = 0;
      for (const m of memory.values()) {
        m.wait = 0;
        m.met = false;
        m.returnBy = 0;
      }
      info(p).met = false;
    },
  };
}

function position(p, s) {
  const dx = p.x - s.x,
    dy = p.y - s.y,
    d = max(0.01, hypot(dx, dy));
  const yaw = s.yaw + (s.glance || 0);
  const pan = (dx * cos(yaw) - dy * sin(yaw)) / d;
  const side = (dx * sin(yaw) + dy * cos(yaw)) / d;
  return {
    pan: 0.814 * pan,
    level: (0.81 + 0.19 * sat(0.5 + 0.5 * side)) * min(1, 2.4 / d) * (1 - sat((d - 3.1) / 3.3)),
  };
}

export function hearNeighbors(records, audio, box, actors, world) {
  const s = world.s,
    choice = encounters(),
    cache = new Map();
  const speaker = box.querySelector('b'),
    line = box.querySelector('span');
  let current = null,
    pending = null,
    restUntil = 0,
    paused = false,
    enabled = true;
  function preload() {
    let ctx = audio.context;
    if (!ctx) return;
    for (const rows of Object.values(records)) {
      for (const cue of Object.values(rows)) {
        if (cache.has(cue)) continue;
        const bytes = Uint8Array.from(atob(cue.clip), (c) => c.charCodeAt(0));
        const item = {};
        cache.set(cue, item);
        ctx
          .decodeAudioData(bytes.buffer)
          .then((buffer) => (item.buffer = buffer))
          .catch(() => (item.failed = true));
      }
    }
  }
  function stopSound(q) {
    if (!q?.source) return;
    const t = audio.context.currentTime;
    q.gain.gain.cancelScheduledValues(t);
    q.gain.gain.setTargetAtTime(0, t, 0.008);
    q.source.stop(t + 0.053);
    q.source = null;
    q.anchor = null;
  }
  function startSound(q) {
    const ctx = audio.context,
      buffer = cache.get(q.cue)?.buffer;
    if (
      !enabled ||
      !buffer ||
      !ctx ||
      ctx.state !== 'running' ||
      (q.play > 0.14 && !q.resume) ||
      q.play >= buffer.duration - 0.035
    )
      return;
    const src = ctx.createBufferSource(),
      gain = ctx.createGain(),
      panner = ctx.createStereoPanner?.();
    const pos = position(q.p, s);
    src.buffer = buffer;
    if (panner) {
      panner.pan.value = pos.pan;
      src.connect(panner);
      panner.connect(gain);
    } else src.connect(gain);
    gain.gain.value = 0;
    gain.connect(audio.speech);
    gain.gain.setTargetAtTime(pos.level * 0.967, ctx.currentTime, 0.009);
    src.onended = () => {
      src.disconnect();
      gain.disconnect();
      panner?.disconnect();
    };
    q.gain = gain;
    q.pan = panner;
    q.source = src;
    q.anchor = ctx.currentTime - q.play;
    q.resume = false;
    src.start(0, q.play);
  }
  function language(next) {
    if (records === next) return;
    records = next;
    preload();
    if (!current) return;
    // Replay the same intent. Do not select a new reply or advance the mail.
    const q = current;
    stopSound(q);
    q.cue = records[q.p.r.name][q.key];
    q.play = 0;
    q.anchor = null;
    q.resume = false;
    q.wait = 0.058;
    q.p.jaw = 0;
    q.p.speechAge = 0;
    q.p.greet = Math.max(q.p.greet, q.cue.seconds + (q.answer ? 0.631 : 1.306));
    if (!q.answer) choice.info(q.p).returnBy = s.t + 7.61;
    line.textContent = q.cue.text;
  }
  function end(reset = false) {
    if (current) {
      stopSound(current);
      current.p.jaw = 0;
      current.p.speechAge = 0;
      current.p.talking = false;
      current = null;
    }
    s.conversation = false;
    box.hidden = true;
    if (reset) {
      pending = null;
      restUntil = 0;
    } else restUntil = s.t + 0.16;
  }
  function play(p, answer, weather) {
    const key = choice.select(p, s, answer, weather);
    const cue = records[p.r.name][key];
    current = { p, cue, key, answer, play: 0, anchor: null, resume: false };
    p.greet = max(p.greet, cue.seconds + (answer ? 0.631 : 1.306));
    p.peer = 1;
    p.talking = true;
    speaker.textContent = p.r.name;
    line.textContent = cue.text;
    box.dataset.role = p.r.name;
    box.dataset.take = key;
    box.hidden = false;
    s.conversation = enabled;
    preload();
    startSound(current);
  }
  function prompt(p) {
    if (pending || current?.answer) return '';
    if (current && current.p !== p) return '';
    if (current || choice.info(p).returnBy > s.t) return 'Ricambia il saluto';
    return 'Saluta ' + p.r.name;
  }
  function greet(p) {
    if (!prompt(p)) return false;
    pending = p;
    p.greet = max(p.greet, 1.05);
    p.peer = 1;
    restUntil = max(restUntil, s.t + 0.158);
    return true;
  }
  function pause(value) {
    paused = value;
    if (current && value) {
      stopSound(current);
      current.resume = true;
    }
  }
  function step(dt, weather, ready) {
    if (paused) return;
    if (!ready || s.room || s.welcome || s.ride) {
      if (current || pending) end(true);
      return;
    }
    if (current) {
      const q = current,
        p = q.p,
        d = away(p, s);
      if (d > 6.36) {
        end(true);
        return;
      }
      if (q.wait > 0) {
        q.wait -= dt;
        return;
      }
      if (!q.source) startSound(q);
      const cached = cache.get(q.cue);
      if (!q.source && enabled && cached && !cached.buffer && !cached.failed && q.play === 0) {
        q.decoding = (q.decoding || 0) + dt;
        if (q.decoding < 0.6) return;
      }
      let ctx = audio.context;
      q.play = q.source && ctx?.state === 'running' ? max(0, ctx.currentTime - q.anchor) : q.play + dt;
      if (q.source) {
        const pos = position(p, s);
        q.gain.gain.setTargetAtTime(pos.level * 0.967, ctx.currentTime, 0.057);
        if (q.pan) q.pan.pan.setTargetAtTime(pos.pan, ctx.currentTime, 0.078);
      }
      const a = q.cue.motion,
        index = q.play * 60,
        i = Math.floor(index);
      p.speechAge = q.play;
      p.jaw = ((a[i] || 0) * (1 - index + i) + (a[i + 1] || 0) * (index - i)) / 255;
      if (q.play > q.cue.seconds + 0.194) end();
      return;
    }
    if (s.t < restUntil) return;
    if (pending) {
      let p = pending;
      pending = null;
      if (away(p, s) < 3.54 && visibleFrom(world, p, s)) play(p, true, weather);
      return;
    }
    for (const p of actors) {
      if (choice.approach(p, s, dt) && visibleFrom(world, p, s)) {
        play(p, false, weather);
        break;
      }
    }
  }
  return {
    step,
    prompt,
    pause,
    greet,
    notify: choice.notify,
    preload,
    language,
    inReach(p) {
      return visibleFrom(world, p, s);
    },
    meet(name) {
      let p = actors.find((a) => a.r.name === name);
      if (p) choice.meet(p);
    },
    cancel() {
      end(true);
    },
    voices(on) {
      enabled = on;
      if (current) {
        s.conversation = on;
        if (!enabled) stopSound(current);
        else current.resume = true;
      }
    },
    get speaking() {
      return current;
    },
    get queued() {
      return !!pending;
    },
    get ready() {
      return [...cache.values()].filter((item) => item.buffer).length;
    },
  };
}

function visibleFrom(world, p, s) {
  for (let f = 0.14; f < 0.96; f += 0.16) {
    let u = s.x + (p.x - s.x) * f,
      v = s.y + (p.y - s.y) * f;
    const [x, y] = world.resolve(u, v, 0.073);
    if (hypot(x - u, y - v) > 0.093) return false;
  }
  return true;
}
